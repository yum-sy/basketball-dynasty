import test from "node:test";
import assert from "node:assert/strict";
import {createGame,command} from "../src/game.js";
import {planClip,moment,highlightIndex,isClutch,matchKey} from "../src/watch-playback.js";

const started=()=>command(createGame("legendary","BOS",917),"startMatch");
const eventsOf=s=>(s.match??s.lastMatch).events;
function fromClock(quarter,clock,score){
  const s=started();
  s.match.quarter=quarter;s.match.clock=clock;s.match.score=[...score];
  s.match.periods=Array.from({length:quarter},()=>[0,0]);
  return s;
}
test("Fast watch compresses actual events while preserving the game's deterministic result",()=>{
  const original=started(), expected=command(original,"skip");
  let s=original, clips=0;
  while(s.match){
    const key=matchKey(s),c=planClip(s,"FAST");
    assert.equal(matchKey(s),key);
    assert.equal(c.index,eventsOf(c.next).length);
    const shown=eventsOf(c.next).slice(eventsOf(s).length);
    assert(!shown.slice(0,-1).some(e=>e.clock===0));
    s=c.next;clips++;
  }
  assert(clips<expected.lastMatch.events.length/2);
  assert.deepEqual(s.lastMatch,expected.lastMatch);
});
test("Highlights retain the setup, decisive play and follow-through in sequence",()=>{
  let s=started(),through=0,context=0;
  for(let i=0;i<40&&s.match;i++){
    const prev=eventsOf(s).length,c=planClip(s,"SMART",through);
    const preview=eventsOf(command(s,"step",{count:12})).slice(prev);
    if(prev<through){assert.equal(c.count,1);}
    else{
      const feature=highlightIndex(preview.slice(0,preview.some(e=>e.clock===0)?preview.findIndex(e=>e.clock===0)+1:preview.length));
      if(feature>0){
        assert.equal(c.index,prev+feature,"immediate preceding event first");
        context++;
      }
    }
    through=c.through;s=c.next;
  }
  assert(context>0);
});
for(const q of [4,5]){
  test("Clutch includes the threshold-crossing possession and every play through the Q"+q+" horn",()=>{
    let s=fromClock(q,149,[101,73]),previousIndex=null,totalTime=0,shown=0;
    while(s.match && s.match.quarter===q){
      const c=planClip(s,"CLUTCH");
      if(isClutch(c.event)){
        if(previousIndex===null)assert(c.startClock>120);
        else assert.equal(c.index,previousIndex+1);
        previousIndex=c.index;shown++;
        assert.equal(c.duration,Math.max(350,(c.startClock-c.event.clock)*1000/c.clockStop));
        const mid=moment(c,.5);
        assert.equal(mid.clock,Math.ceil(c.startClock+(c.event.clock-c.startClock)*Math.min(1,.5/c.clockStop)));
        assert.deepEqual(mid.score,c.score);
        assert.deepEqual(moment(c,1).score,c.event.score);
        totalTime+=c.startClock-c.event.clock;
      }
      s=c.next;
    }
    assert(shown>1);
    assert(totalTime>120);
    assert.equal(eventsOf(s).at(-1).clock,0);
    assert.equal(previousIndex,eventsOf(s).length);
  });
}
test("A manual possession can be planned at any point without advancing the save twice",()=>{
  const s=started(),one=planClip(s,"FAST",0,true);
  assert.equal(one.count,1);
  assert.deepEqual(one.next,command(s,"step",{count:1}));
  const changed=command(s,"tactics",{offense:"Five Out"});
  assert.equal(one.before,s);
  const coached=planClip(changed,"SMART");
  assert.equal(coached.before.tactics.offense,"Five Out");
  assert.equal(s.match.events.length,0);
});

test("The scoreboard credits the field goal and each successful free throw at the rim",()=>{
  const clip={startClock:109,score:[47,51],clockStop:.54,event:{side:0,quarter:4,clock:97,score:[50,51],type:"free",points:3,court:{andOne:true,freeThrows:[true]}}};
  assert.deepEqual(moment(clip,.53).score,[47,51]);
  assert.deepEqual(moment(clip,.55).score,[49,51]);
  assert.deepEqual(moment(clip,.95).score,[49,51]);
  assert.deepEqual(moment(clip,.97).score,[50,51]);
  assert.equal(moment(clip,.8).clock,97);
  clip.clockStop=.68;
  clip.event={...clip.event,score:[49,51],points:2,court:{freeThrows:[true,false,true]}};
  assert.deepEqual(moment(clip,.76).score,[48,51]);
  assert.deepEqual(moment(clip,.84).score,[48,51]);
  assert.deepEqual(moment(clip,.90).score,[49,51]);
});

test("A stop and transition or an offensive rebound and second chance lead a highlights segment",()=>{
  const make={quarter:2,clock:240,side:0,type:"make",points:3,shotType:"threePoint",score:[30,24]};
  const steal={...make,clock:226,side:1,type:"steal",points:0,shotType:null};
  const finish={...make,clock:211,type:"miss",shotType:"layup",points:0};
  assert.equal(highlightIndex([make,steal,finish]),1);
  assert.equal(highlightIndex([make,{...steal,type:"offReb"}, {...finish,side:1}]),1);
  assert.equal(highlightIndex([make,steal,{...finish,quarter:3}]),0);
});
test("Quick tactics show the first matching possession in detail and keep clutch seconds intact",()=>{
  for(const mode of ["FAST","SMART","CLUTCH"]){
    for(const side of [0,1]){
      let s=fromClock(4,117,[75,80]);
      let clip;
      do {
        clip=planClip(s,mode,0,false,[side]);
        assert.equal(clip.count,1);
        s=clip.next;
      } while(clip.event.side!==side);
      assert(clip.detailed);
      if(mode==="CLUTCH")assert.equal(clip.duration,(clip.startClock-clip.event.clock)*1000/clip.clockStop);
    }
  }
});
