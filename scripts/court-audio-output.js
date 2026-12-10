// Render the actual synthesis graph to PCM without requiring a speaker on CI.
import assert from 'node:assert/strict';

export async function verifyCourtOutput(browser,base){
  const page=await browser.newPage();
  try{
    await page.goto(base);
    const readings=await page.evaluate(async()=>{
      const sampleRate=24000;
      localStorage.setItem('dynasty-volume-music','0');
      localStorage.setItem('dynasty-volume-effects','1');
      let recorder;
      window.AudioContext=class extends OfflineAudioContext{
        constructor(){super(1,sampleRate*10,sampleRate);recorder=this;}
        // The test advances the offline clock explicitly at each scene boundary.
        resume(){return Promise.resolve();}
      };
      const audio=await import('/src/audio.js?court-output-check');
      const cues=['whistle','crowd','sneaker','net','buzzer','dribble'];
      audio.playSound(cues[0]);
      const actions=cues.slice(1).map((name,i)=>[i+1,()=>audio.playSound(name)]);
      actions.push([6,()=>audio.playSound('crowd')],[6.15,()=>audio.stopCourtSounds()],
        [7,()=>{audio.setVolume('effects',0);audio.playSound('buzzer');}],
        [8,()=>{audio.setVolume('effects',1);audio.playSound('reveal');audio.stopCourtSounds();}]);
      const pauses=actions.map(([time])=>recorder.suspend(time));
      const result=recorder.startRendering();
      for(const [i,pause] of pauses.entries()){
        await pause;
        actions[i][1]();
        await OfflineAudioContext.prototype.resume.call(recorder);
      }
      const samples=(await result).getChannelData(0);
      const peak=(from,to)=>samples.subarray(from*sampleRate,to*sampleRate)
        .reduce((max,v)=>Math.max(max,Math.abs(v)),0);
      return {cues:cues.map((name,i)=>[name,peak(i+.025,i+.13)]),
        beforePause:peak(6.04,6.13),afterPause:peak(6.20,6.75),muted:peak(7.04,7.5),capsule:peak(8.025,8.25)};
    });
    for(const [name,peak] of readings.cues)assert(peak>.001 && peak<1,name+' output');
    assert(readings.beforePause>.001 && readings.afterPause<.0001,'Interrupted crowd should decay to silence');
    assert(readings.muted<.0001,'Muted effects should produce silence');
    assert(readings.capsule>.001,'Court interruption must preserve capsule sounds');
    console.log('Six court waveforms, pause tail, effects mute and independent capsule output verified.');
  }finally{await page.close();}
}
