import {signature} from "../src/showcase.js";
import test from "node:test";
import assert from "node:assert/strict";
import {createGame,command} from "../src/game.js";
import {planClip,moment,playTimeline,progressAt,timeAt,highlightIndex,highlightDetails,highlightLabel,isClutch,superClutch,matchKey} from "../src/watch-playback.js";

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
  // Fixture with a multi-play highlight before a mandatory coverage cut.
  let s=command(createGame("legendary","BOS",1),"startMatch"),through=0,context=0;
  for(let i=0;i<40&&s.match;i++){
    const prev=eventsOf(s).length,c=planClip(s,"SMART",through);
    const preview=eventsOf(command(s,"step",{count:22})).slice(prev);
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
for(const q of [1,2,3,4,5,6]){
  test("Clutch includes the threshold-crossing possession and every closing play in period "+q,()=>{
    const cutoff=q<=3?30:60;
    assert(!isClutch({quarter:q,clock:cutoff+1}));
    assert(isClutch({quarter:q,clock:cutoff}));
    let s=fromClock(q,cutoff+37,[101,73]),previousIndex=null,gameTime=0;
    while(s.match && s.match.quarter===q){
      const c=planClip(s,"CLUTCH");
      if(isClutch(c.event)){
        if(previousIndex===null)assert(c.startClock>cutoff);
        else assert.equal(c.index,previousIndex+1);
        previousIndex=c.index;
        assert(c.detailed);
        assert.equal(moment(c,progressAt(c,0)).clock,c.startClock);
        assert.equal(moment(c,progressAt(c,c.duration)).clock,c.event.clock);
        assert.deepEqual(moment(c,1).score,c.event.score);
        gameTime+=c.startClock-c.event.clock;
      }
      s=c.next;
    }
    assert(gameTime>cutoff);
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

test("The highlight reel ranks record moments, swing baskets and genuine basketball finishes",()=>{
  const three={quarter:2,clock:240,side:0,type:"make",points:3,shotType:"threePoint",score:[30,24]};
  const steal={...three,side:1,type:"steal",points:0,shotType:null,defenderId:"D"};
  const kick={...three,shotType:"dunk",points:2,clock:211};
  assert.equal(highlightIndex([three,steal,kick]),2);
  assert.equal(highlightDetails(steal,kick)[0].playerId,"D");
  assert.deepEqual(highlightDetails(steal,{...kick,quarter:3}),[]);
  assert.deepEqual(highlightDetails({...three,type:"free",court:{andOne:false}}),[]);
  assert.equal(highlightDetails({...three,type:"free",court:{andOne:true}})[0].kind,"three");
  const clutch={...three,quarter:4,clock:2,score:[101,100]};
  assert.equal(highlightDetails(clutch)[0].kind,"goAhead");
  assert.equal(highlightDetails({...clutch,score:[101,101]})[0].kind,"tie");
  assert.equal(highlightIndex([three,clutch]),1);
  const record={...three,highlights:[{kind:"doubleDouble"},{kind:"tripleDouble"}]};
  assert.equal(highlightDetails(record)[0].kind,"tripleDouble");
  assert.equal(highlightIndex([clutch,record]),1);
  assert.equal(highlightIndex([record,{...three,highlights:[{kind:"careerMilestone"}]}]),0);
  assert.equal(highlightLabel({kind:"careerMilestone",stat:"reb",value:1000},"en"),"1,000 career rebounds");
  assert.deepEqual(highlightDetails({...three,type:"miss",points:0,clock:0}),[]);
});
test("Featured plays are only announced on their own clip, with same-period follow-up",()=>{
  let s=started(),through=0,found=0;
  while(s.match){
    const c=planClip(s,"SMART",through);
    if(c.beat==="직전 플레이")assert.equal(c.highlight,null);
    if(c.beat==="후속 플레이" && c.previousHighlight){
      assert.equal(s.match.last.quarter,c.event.quarter);
      assert.deepEqual(c.previousHighlight,highlightDetails(s.match.last,c.event)[0]);
      found++;
    }
    if(c.event.clock===0)assert(c.through<=c.index);
    through=c.through;s=c.next;
  }
  assert(found>0);
});
test("Quick tactics show the first matching possession in detail and retain complete clutch plays",()=>{
  for(const mode of ["FAST","SMART","CLUTCH"]){
    for(const side of [0,1]){
      let s=fromClock(4,57,[75,80]);
      let clip;
      do {
        clip=planClip(s,mode,0,false,[side]);
        assert.equal(clip.count,1);
        s=clip.next;
      } while(clip.event.side!==side);
      assert(clip.detailed);
      if(mode==="CLUTCH")assert(isClutch(clip.event));
    }
  }
});

test("Full-court inbound, cross-court advance and shots have independently timed stages",()=>{
  const previous={quarter:3,type:"make",side:1};
  const event={quarter:3,type:"make",side:0,shotType:"threePoint",points:3};
  const clip={timeline:playTimeline(event,previous,22,true)};
  const at=p=>timeAt(clip,p);
  assert(at(.19)>=800 && at(.19)<=1200);
  assert(at(.36)-at(.19)>=1000);
  assert(at(.9)-at(.68)>=650 && at(.9)-at(.68)<=850);
  assert(at(1)-at(.9)<250);
  assert(at(1)>=4000 && at(1)<=6000);
  for(let i=0;i<=40;i++)assert(Math.abs(progressAt(clip,at(i/40))-i/40)<1e-8);
  const short={timeline:playTimeline({...event,shotType:"dunk"},null,5,true)};
  assert(timeAt(short,.90)-timeAt(short,.68)<400);
});
test("Free-throw scoring, stopped clock and made-basket inbound survive retiming",()=>{
  const event={quarter:2,type:"free",side:0,score:[53,55],clock:18,points:3,court:{andOne:true,freeThrows:[true]}};
  const clip={event,startClock:30,score:[50,55],clockStart:.19*.60,clockStop:.54,
    timeline:playTimeline(event,{quarter:2,type:"free",side:1,court:{freeThrows:[true]}},12,true)};
  const read=ms=>moment(clip,progressAt(clip,ms));
  assert.equal(read(500).clock,30);
  assert.deepEqual(read(timeAt(clip,.54)+1).score,[52,55]);
  assert.equal(read(timeAt(clip,.93)).clock,18);
  assert.deepEqual(read(timeAt(clip,.96)+1).score,[53,55]);
  assert(timeAt(clip,.96)-timeAt(clip,.60)<1500);
});

test("Super Clutch uses the boundary score once per period, including exact-clock baskets",()=>{
  for(const quarter of [1,2,3,4,5,6]){
    const threshold=quarter<=3?60:120;
    const crossing={quarter,clock:threshold-2,score:[63,50],points:3,side:0};
    const later={...crossing,clock:10,score:[80,50]};
    assert(superClutch(later,[crossing,later]));
    assert(!superClutch(later,[{...crossing,clock:threshold},later]));
    assert(!superClutch(later,[{...crossing,score:[64,50]}, {...later,score:[55,50]}]));
    let s=fromClock(quarter,threshold+17,[60,60]),seen=0;
    while(s.match?.quarter===quarter){
      const clip=planClip(s,"CLUTCH");
      if(clip.event.clock<=threshold){
        assert(clip.superClutch && clip.detailed);
        if(seen)assert.equal(clip.count,1);
        seen++;
      }
      s=clip.next;
    }
    assert(seen>1);
  }
});

test("optional bench stop ends the compressed clip at the first close-game decision",()=>{
  for(const mode of ["FAST","SMART","CLUTCH"]){
    for(const quarter of [4,5]){
      let s=fromClock(quarter,73,[84,84]);
      const key=matchKey(s);
      const eligible=e=>e.clock>0 && e.clock<=60 && Math.abs(e.score[0]-e.score[1])<=3;
      const events=eventsOf(command(s,"step",{count:12}));
      const first=events.findIndex(eligible);
      assert(first>=0);
      let clip;
      do {
        clip=planClip(s,mode,clip?.through??0,false,[],true);
        assert(clip.index<=first+1);
        s=clip.next;
      }while(clip.index<first+1);
      assert.deepEqual(clip.event,events[first]);
      assert.notEqual(matchKey(s),key);
    }
  }
});
test("a dead-ball forfeit ends every watch mode without inventing a play",()=>{
  const s=started();
  for(const player of s.match.sides[0].slice(2))s.match.box[0][player.id].pf=6;
  for(const mode of ["FAST","SMART","CLUTCH"]){
    const clip=planClip(s,mode);
    assert.equal(clip.event,null);
    assert.equal(clip.next.lastMatch.events.length,0);
    assert.equal(clip.next.lastMatch.forfeitSide,0);
  }
});

test("Fast watch stays at tip until both teams attack, even after an offensive board",()=>{
  let s=command(createGame("legendary","BOS",6),"startMatch");
  const events=command(s,"step",{count:12}).match.events;
  const firstAnswer=events.findIndex(e=>e.side!==events[0].side);
  assert.equal(events[0].type,"offReb");
  assert(firstAnswer>1);
  for(let i=0;i<=firstAnswer;i++){
    const c=planClip(s,"FAST");
    assert(c.detailed);
    assert.equal(c.count,1);
    assert.deepEqual(c.event,events[i]);
    s=c.next;
  }
});

test("Default broadcast preserves signature finishes, linked steals, records and quarter action",()=>{
  const s0=started();
  let s=s0,through=0;
  const shown=new Map();
  while(s.match){
    const c=planClip(s,"FAST",through);
    shown.set(c.index-1,c);
    through=c.through;s=c.next;
  }
  const events=s.lastMatch.events;
  for(const [i,e] of events.entries()){
    if(e.highlights?.length) assert(shown.get(i)?.detailed);
  }
  for(const q of [1,2,3,4]){
    const i=events.findIndex(e=>e.quarter===q && e.clock<=600 &&
      (e.type==="block" || e.type==="steal" ||
        e.shotType==="dunk" && (e.type==="make"||e.court?.andOne)));
    if(i<0)continue;
    assert(shown.get(i)?.detailed);
    if(events[i].type==="steal")assert(shown.get(i+1)?.detailed);
  }
  const first=events.findIndex(e=>e.side===0 && (e.type==="make" || e.court?.andOne) &&
    (s0.tactics.focusId===e.playerId || signature(s0.match.sides[0].find(p=>p.id===e.playerId),e.shotType)));
  assert(first>=0 && shown.get(first)?.detailed);
  assert.deepEqual(s.lastMatch,command(s0,"skip").lastMatch);
});

test("Fast watch keeps every play in a close last minute, even after resuming or falling behind",()=>{
  for(const q of [4,5]){
    let s=fromClock(q,73,[91,91]),inWindow=false;
    while(s.match?.quarter===q){
      const c=planClip(s,"FAST",0,false,[],!inWindow);
      if(c.event.clock<=60){
        assert(c.detailed);
        assert.equal(c.count,1);
        if(!inWindow)assert(c.startClock>60);
        inWindow=true;
      }
      s=c.next;
    }
    assert(inWindow);
  }
});

test("Highlight setup trims the approach but keeps the actual shot at broadcast pace",()=>{
  const e={type:"make",side:1,quarter:2,shotType:"threePoint"};
  const previous={quarter:2,type:"make",side:0};
  const full={timeline:playTimeline(e,previous,17,true)};
  const build={timeline:playTimeline(e,previous,17,true,true)};
  assert(timeAt(build,.68)<timeAt(full,.68)/2);
  assert.equal(Math.round(timeAt(build,.9)-timeAt(build,.68)),760);
});

test("After reopening, persistent scheme reviews and pending boosts still show the next matching play",()=>{
  const s=command(started(),"step",{count:27});
  for(const field of ["reviewPlans","instructions"]){
    const saved=structuredClone(s);
    saved.match[field]=[null,null];
    saved.match[field][saved.match.ball]=field==="reviewPlans"?"previous plan":2;
    for(const mode of ["FAST","CLUTCH","SMART"]){
      const c=planClip(saved,mode);
      assert.equal(c.count,1);
      assert(c.detailed);
    }
  }
});
