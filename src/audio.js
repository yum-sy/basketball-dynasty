import {pref,pulse} from './preferences.js';
// Original scores and court Foley, rendered locally on the Web Audio clock.
let context, musicBus, effectsBus, courtBus, noiseBuffer, timer, nextTime=0, step=0, scene='title';
const defaults={music:.25,effects:.35,master:1,court:1,crowd:1,machine:1};
const volume={...defaults};
const channels={};
const courtVoices=new Set();
let onCourt=false, bounceIndex=0;
const musicLevel=()=>volume.music*(onCourt && pref("duck")==="on" ? .63 : 1);
try{
  for(const kind of Object.keys(volume)){
    const saved=localStorage.getItem('dynasty-volume-'+kind);
    if(saved!==null && Number.isFinite(Number(saved)))volume[kind]=Math.max(0,Math.min(1,Number(saved)));
  }
}catch{/* Session defaults are sufficient. */}

function voice(source,output,bus,time,length,level,attack=.006){
  const env=context.createGain();
  env.gain.setValueAtTime(.0001,time);
  env.gain.exponentialRampToValueAtTime(level,time+attack);
  env.gain.exponentialRampToValueAtTime(.0001,time+length);
  output.connect(env);env.connect(bus);
  source.start(time);source.stop(time+length+.005);
  const active=(bus===courtBus || bus===channels.crowd)?{source,env,start:time}:null;
  if(active)courtVoices.add(active);
  source.onended=()=>{courtVoices.delete(active);source.disconnect();output.disconnect();env.disconnect();};
}
function tone(bus,time,hz,length,level,type='triangle',end=hz){
  const osc=context.createOscillator();osc.type=type;
  osc.frequency.setValueAtTime(hz,time);osc.frequency.exponentialRampToValueAtTime(end,time+length);
  voice(osc,osc,bus,time,length,level);
}
function noise(bus,time,hz,q,length,level,attack=.006){
  const source=context.createBufferSource(),filter=context.createBiquadFilter();
  source.buffer=noiseBuffer;source.loop=true;
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
  source.connect(filter);voice(source,filter,bus,time,length,level,attack);
}
const hz=midi=>440*2**((midi-69)/12);
// Eight bars of open-voiced arpeggios, with a pickup into each answering phrase.
const titleChords=[[50,57,61,66],[47,54,57,62],[43,54,59,62],[45,52,59,61],
  [50,57,62,66],[42,52,57,61],[43,50,57,59],[45,52,55,61]];
const lead=[[0,69,1.5],[3,66,1],[6,64,2],[9,62,2],[13,66,1],[15,69,1],
  [16,71,3],[21,69,2],[26,66,2],[30,64,2]];
const bassLine=[[0,0,2],[3,12,1],[6,7,2],[10,0,1],[13,10,1],[15,7,1]];
function musicStep(t,n,unit){
  const beat=n%16,bar=Math.floor(n/16)%8;
  const note=(pitch,duration,level,type)=>tone(musicBus,t,hz(pitch),unit*duration,level,type);
  if(scene==='title'){
    const chord=titleChords[bar];
    if(beat%2===0)note(chord[[0,1,2,3,1,2,3,2][beat/2]],2.8,.16,'triangle');
    if(beat===0 || beat===8)note(chord[0]-12,5,.22,'sine');
    const phrase=lead.find(([at])=>at===n%32);
    if(phrase)note(phrase[1]+[0,0,-2,-2,0,0,-5,-5][bar],phrase[2]*1.7,.044,'square');
    if(beat===0 || beat===10)tone(musicBus,t,106,.14,.19,'sine',49);
    if(beat===4 || beat===12)noise(musicBus,t,1900,.7,.11,.19);
  }else{
    const root=[38,38,41,36,38,43,41,36][bar];
    const bass=bassLine.find(([at])=>at===beat);
    if(bass)note(root+bass[1],bass[2],.28,'triangle');
    if([0,6,10,bar%2?15:13].includes(beat))tone(musicBus,t,148,.16,.38,'sine',42);
    if(beat===4 || beat===12){noise(musicBus,t,2100,.7,.14,.39);tone(musicBus,t,177,.09,.12,'triangle',103);}
    if(beat===3 || beat===11){note(root+19,1.1,.052,'square');note(root+27,1.3,.075,'triangle');}
    if(beat%2===0 || (bar%2 && beat===15))noise(musicBus,t,6900,1,.055,.13);
  }
}
function schedule(){
  if(!volume.music || document.hidden || context.state!=='running')return;
  const unit=60/(scene==='title'?96:88)/4;
  nextTime=Math.max(nextTime,context.currentTime+.015);
  while(nextTime<context.currentTime+.14){
    musicStep(nextTime,step,unit);
    nextTime+=unit*(scene==='game'?(step%2?.89:1.11):1);
    step=(step+1)%128;
  }
}
function activate(){
  const Audio=window.AudioContext || window.webkitAudioContext;
  if(!Audio)return false;
  if(!context){
    context=new Audio();musicBus=context.createGain();effectsBus=context.createGain();
    musicBus.gain.value=musicLevel();effectsBus.gain.value=volume.effects;
    channels.master=context.createGain();
    channels.master.connect(context.destination);
    channels.master.gain.value=volume.master;
    musicBus.connect(channels.master);effectsBus.connect(channels.master);
    channels.music=musicBus;channels.effects=effectsBus;
    for(const key of ['court','crowd','machine']){
      channels[key]=context.createGain();channels[key].connect(effectsBus);
      channels[key].gain.value=volume[key];
    }
    courtBus=channels.court;
    noiseBuffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
    const samples=noiseBuffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  if(context.state==='suspended')context.resume().catch(()=>{});
  if(volume.music && !timer)timer=setInterval(schedule,60);
  return true;
}
for(const event of ['click','keydown'])document.addEventListener(event,()=>{if(volume.music || volume.effects)activate();},{capture:true});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopCourtSounds();context?.suspend().catch(()=>{});}
  else if(context && (volume.music || volume.effects))activate();
});
export function setMusicScene(next,court=false){
  if(court!==onCourt){
    onCourt=court;
    if(context)musicBus.gain.setTargetAtTime(musicLevel(),context.currentTime,.065);
  }
  if(scene===next)return;
  scene=next;step=0;
}
const machine={coin:[[1100,.05],[1600,.09]],lever:[[160,.06],[95,.06]],capsule:[[310,.04],[200,.05],[130,.08]],reveal:[[330,.09],[415,.09],[494,.09],[660,.19]]};
export function stopCourtSounds(){
  for(const {source,env,start} of courtVoices){
    const now=context.currentTime;
    if(now<=start || document.hidden){
      source.stop(now);
    }else{
      if(env.gain.cancelAndHoldAtTime)env.gain.cancelAndHoldAtTime(now);
      else env.gain.cancelScheduledValues(now);
      env.gain.setTargetAtTime(.0001,now,.003);
      source.stop(now+.012);
    }
  }
  courtVoices.clear();
}
export function playSound(name,texture){
  if(document.hidden)return;
  if(name==='lever'||name==='reveal')pulse();
  const channel=name==='crowd'?'crowd':Object.hasOwn(machine,name)?'machine':'court';
  if(!volume.master || !volume.effects || !volume[channel] || !activate())return;
  const t=context.currentTime+.005,b=channels[channel];
  switch(name){
    case 'whistle':tone(b,t,2030,.29,.23,'sine',2260);tone(b,t+.015,2450,.25,.09,'sine',2510);break;
    case 'crowd':noise(b,t,970,.5,1.18,.8,.085);noise(b,t+.08,1710,.8,.94,.48,.20);break;
    case 'sneaker':tone(b,t,1250,.105,.15,'triangle',2380);tone(b,t+.105,1800,.075,.1,'sine',990);break;
    case 'net':noise(b,t,4050,.8,.17,.85);noise(b,t+.04,1820,1.2,.12,.37);break;
    case 'buzzer':tone(b,t,122,.57,.24,'sawtooth');tone(b,t,183,.55,.11,'square');break;
    case 'dribble':{
      const accent=[1,.78,.90][bounceIndex++%3];
      // A quiet descending resonance keeps the drive audible above a phone's bass cutoff.
      const drive=texture==='drive';
      tone(b,t,155,.115*accent,(drive ? .4798 : .48)*accent,'sine',49);
      if(drive)tone(b,t,675,.115*accent,.012*accent,'sine',395);
      const contact=texture==='transition' ? 2100 : drive ? 540 : 760;
      noise(b,t,contact*accent,.9*contact/760,.038,.24*accent,texture==='transition' ? .010 : .006);break;
    }
    default:{
      let at=t;
      for(const [pitch,length] of machine[name]??[]){tone(b,at,pitch,length,.12);at+=length*.88;}
    }
  }
}
export function getVolume(kind){return volume[kind];}
export function setVolume(kind,value){
  if(!Object.hasOwn(volume,kind)||!Number.isFinite(Number(value)))return;
  volume[kind]=Math.max(0,Math.min(1,Number(value)));
  try{localStorage.setItem('dynasty-volume-'+kind,String(volume[kind]));}catch{/* Session volume still applies. */}
  if(!activate())return;
  if(kind==="effects" && !volume.effects)stopCourtSounds();
  channels[kind].gain.setTargetAtTime(kind==='music'?musicLevel():volume[kind],context.currentTime,.015);
  if(!volume.music && timer){clearInterval(timer);timer=undefined;}
}

export function resetVolume(){
  for(const key of Object.keys(defaults))setVolume(key,defaults[key]);
}
