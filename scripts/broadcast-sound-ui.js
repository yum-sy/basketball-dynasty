// Probe the real Web Audio graph without substituting for the game's sound dispatcher.
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
import {createServer} from "vite";
import {verifyCourtOutput} from "./court-audio-output.js";

function installAudioProbe(){
  localStorage.setItem("dynasty-volume-music","0");
  localStorage.setItem("dynasty-volume-effects",".75");
  const starts=new WeakMap(), filters=new WeakMap(), voices=new WeakMap();
  const traces=[],shown=new Set();
  window.soundProbe={traces,shown};
  function mark(name,source,time){
    const voice={name,start:time,end:time};
    voices.set(source,voice);traces.push(voice);
    queueMicrotask(()=>{
      const data=document.querySelector(".live-match")?.dataset;
      voice.event=Number(data?.watchEvent)||0;voice.phase=Number(data?.watchProgress)||0;
    });
  }
  const stop=AudioScheduledSourceNode.prototype.stop;
  AudioScheduledSourceNode.prototype.stop=function(time){
    const voice=voices.get(this);if(voice)voice.end=time;
    return stop.call(this,time);
  };
  const originalValue=AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime=function(value,time){
    starts.set(this,value);return originalValue.call(this,value,time);
  };
  const originalConnect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(destination,...args){
    if(this instanceof AudioBufferSourceNode && destination instanceof BiquadFilterNode)
      filters.set(this,destination);
    return originalConnect.call(this,destination,...args);
  };
  const oscStart=OscillatorNode.prototype.start, noiseStart=AudioBufferSourceNode.prototype.start;
  OscillatorNode.prototype.start=function(...args){
    const pitch=starts.get(this.frequency);
    const name={2030:"whistle",122:"buzzer",1250:"sneaker",155:"bounce"}[pitch];
    if(name)mark(name,this,args[0]);
    return oscStart.apply(this,args);
  };
  AudioBufferSourceNode.prototype.start=function(...args){
    const name={4050:"net",970:"crowd"}[filters.get(this)?.frequency.value];
    if(name)mark(name,this,args[0]);
    return noiseStart.apply(this,args);
  };
  new MutationObserver(()=>{
    const id=Number(document.querySelector(".live-match")?.dataset.watchEvent);
    if(id)shown.add(id);
  }).observe(document,{attributes:true,subtree:true,attributeFilter:["data-watch-event"]});
}

const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0,watch:null,hmr:false}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const base=server.resolvedUrls.local[0];
  await verifyCourtOutput(browser,base);
  const newPage=async()=>{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
    await page.addInitScript(installAudioProbe);await page.goto(base);await page.locator(".entryGate").waitFor();return page;
  };
  const names=page=>page.evaluate(()=>window.soundProbe.traces.map(c=>c.name));
  const act=(page,name)=>page.locator('[data-act="'+name+'"]:visible').first();
  for(const mode of ["career","legendary"]){
    const page=await newPage();
    await page.evaluate(async mode=>{
      const {createGame}=await import("/src/game.js"),{save}=await import("/src/storage.js");
      const {assemble}=await import("/src/league.js");
      const state=createGame(mode,mode==="career"?"BOS":"ATL",mode==="career"?50:396);
      if(mode==="career")state.roster=assemble(state,state.team,state.season);
      await save(state);
    },mode);
    await page.goto(base+"#"+mode+"/home");await page.reload();
    await act(page,"openmatch").click();await page.locator(".live-match").waitFor();
    const tail=cue=>page.evaluate(name=>{
      const voice=window.soundProbe.traces.find(c=>c.name===name);return voice.end-voice.start;
    },cue);
    assert(await tail("whistle")>.25 && await tail("crowd")>1,"navigation must preserve tip-off tails");
    assert.equal((await names(page)).filter(n=>n==="whistle").length,1);
    assert.equal((await names(page)).filter(n=>n==="crowd").length,1);
    // Go back to the office and reopen the already active fixture.
    await page.locator('nav a[href$="/home"]').click();await act(page,"openmatch").click();
    assert.equal((await names(page)).filter(n=>n==="whistle").length,1);
    await page.evaluate(()=>{window.soundProbe.traces.length=0});
    await act(page,"timeout").click();await act(page,"resumeCourt").waitFor();
    // An already running possession now plays out before the huddle.
    const timeoutAudio=await names(page);
    assert.equal(timeoutAudio.at(-1),"buzzer");
    assert.equal(timeoutAudio.filter(n=>n==="buzzer").length,1);
    assert(!timeoutAudio.includes("whistle"),"A timeout never restarts the match");
    assert(await tail("buzzer")>.5,"timeout modal must preserve the horn tail");
    await act(page,"resumeCourt").click();
    await page.evaluate(()=>{window.soundProbe.traces.length=0});
    await act(page,"skip").click();await page.locator(".live-match").waitFor({state:"detached"});
    assert.equal((await names(page)).filter(n=>n==="buzzer").length,1,"skip emits one final horn");
    // Save the true possession before Q1 expires and resolve it with a single step.
    const lastPlay=await page.evaluate(async mode=>{
      const {createGame,command}=await import("/src/game.js"),{save}=await import("/src/storage.js");
      let s=createGame(mode,"ATL",19);
      if(mode==="career")s=(await import("/tests/fixtures/match-roster.js")).signStartingFive(s);
      s=command(s,"startMatch");
      for(;;){
        const next=command(s,"step");
        if(next.match.quarter===2){await save(s);return next.match.last;}
        s=next;
      }
    },mode);
    await page.goto(base+"#"+mode+"/match");await page.reload();
    if(mode==="career"){
      await act(page,"focusCourt").click();
      await act(page,"step").click();
      await page.waitForFunction(()=>document.querySelector(".live-match")?.dataset.watchQuarter==="2");
      const stepSounds=await names(page);
      assert.equal(stepSounds.filter(n=>n==="buzzer").length,1,"manual quarter-ending step");
      assert.equal(stepSounds.filter(n=>n==="net").length,Number(lastPlay.points>0),"manual result shows scoring once");
      assert(!stepSounds.includes("bounce") && !stepSounds.includes("sneaker"),"manual cuts have no running animation");
    }
    await page.locator("#settings").click();
    await page.locator("#effects").focus();await page.keyboard.press("Home");
    assert.equal(await page.locator("#effects").inputValue(),"0");
    await page.locator(".dialoghead button").click();
    await page.evaluate(()=>{window.soundProbe.traces.length=0;});
    await act(page,"skip").click();await page.locator(".live-match").waitFor({state:"detached"});
    assert.deepEqual(await names(page),[],"final horn must respect effects mute");
    await page.close();
  }
  for(const mode of ["career","legendary"]){
    for(const watch of ["FAST","SMART","CLUTCH"]){
      const page=await newPage();
      const expected=await page.evaluate(async({mode,watch})=>{
        const {createGame,command}=await import("/src/game.js"),{save}=await import("/src/storage.js");
        const {assemble}=await import("/src/league.js");
        let s=createGame(mode,mode==="career"?"BOS":"ATL",mode==="career"?50:396);
        if(mode==="career")s.roster=assemble(s,s.team,s.season);
        s=command(s,"startMatch");
        while(s.match.quarter<4 || s.match.clock>115)s=command(s,"step");
        await save(s);localStorage.setItem("bd-watch-mode",watch);
        const last=command(s,"skip").lastMatch;
        return {events:last.events,quarters:last.quarter-3,score:last.score};
      },{mode,watch});
      await page.goto(base+"#"+mode+"/match");await page.reload();await page.locator(".live-match").waitFor();
      await page.clock.install();
      await act(page,"play").click();
      await page.clock.fastForward(150);await act(page,"play").click();
      const paused=await names(page);await page.clock.fastForward(600);
      assert.deepEqual(await names(page),paused,"pause should schedule no court sounds");
      await act(page,"play").click();
      for(let n=0;n<750 && await page.locator(".live-match").count();n++)await page.clock.fastForward(350);
      await page.locator(".live-match").waitFor({state:"detached",timeout:2000});
      const {traces,shown}=await page.evaluate(()=>({traces:window.soundProbe.traces,shown:[...window.soundProbe.shown]}));
      assert(shown.length>0);
      const score=await page.evaluate(async mode=>(await (await import("/src/storage.js")).load(mode)).lastMatch.score,mode);
      assert.deepEqual(score,expected.score,"audio playback must preserve the simulated result");
      assert.equal(traces.filter(c=>c.name==="buzzer").length,expected.quarters,mode+" "+watch+" period horns");
      for(const id of shown){
        const event=expected.events[id-1],sounds=traces.filter(c=>c.event===id);
        const makes=event.type==="free"?Number(!!event.court.andOne)+event.court.freeThrows.filter(Boolean).length:Number(event.type==="make");
        assert.equal(sounds.filter(c=>c.name==="net").length,makes,mode+" "+watch+" #"+id+" "+event.type+" made baskets");
        if(event.type==="make" && ["dunk","threePoint"].includes(event.shotType))
          assert.equal(sounds.filter(c=>c.name==="crowd").length,1,mode+" "+watch+" #"+id+" crowd for "+event.shotType);
      }
      for(const cue of traces.filter(c=>c.name!=="buzzer"))assert(shown.includes(cue.event),"Only televised possessions may produce court cues");
      console.log(mode,watch,shown.length+" possessions",expected.quarters+" horns",Object.fromEntries([...new Set(traces.map(c=>c.name))].map(name=>[name,traces.filter(c=>c.name===name).length])));
      await page.close();
    }
  }
}finally{await browser?.close();await server.close();}
