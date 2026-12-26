import test from 'node:test';
import assert from 'node:assert/strict';
import {oppositionRead,executionPath} from '../src/broadcast-read.js';
import {callReport} from '../src/call-report.js';
import {command,createGame} from '../src/game.js';

const en=(_,v)=>v, ko=k=>k;
test('called offense faces the recorded defense, called defense faces the recorded offense',()=>{
  const event={side:0,court:{offense:'Pick and Roll',defense:'Switch Defense'}};
  assert.equal(oppositionRead(event,en),'vs Switch');
  assert.equal(oppositionRead({...event,side:1},ko),'상대 공격 · 픽 앤 롤');
  const press={...event,court:{...event.court,defense:'3-2 Zone',closeOut:true}};
  assert.equal(oppositionRead(press,en),'vs Closeout');
  assert.equal(oppositionRead({},en),'');
});
test('solo perimeter shot is not a post kick-out or a forced miss',()=>{
  const e={type:'miss',shotType:'threePoint',points:0,side:0,playerId:'a',court:{offense:'Post Up',defense:'2-3 Zone'}};
  const sides=[[{id:'a',attributes:{ballHandling:60}}],[]];
  const path=event=>executionPath(event,callReport(event,sides,en),en);
  assert.equal(path(e),'Outside three');
  assert.equal(path({...e,assistId:'b'}),'Post → Kickout');
  assert.equal(path({...e,type:'steal'}),'');
  assert.equal(path({...e,court:{offense:'Pick and Roll'}}),'Pull-up 3');
});
test('opposition ticker is independent of score, rebound and eventual shot type',()=>{
  const result=command(command(createGame('legendary','DEN',12),'startMatch'),'skip');
  const events=result.lastMatch.events;
  assert(events.length>100);
  for(const event of events){
    for(const t of [en,ko]){
      const snapshot={side:event.side,court:event.court};
      assert(oppositionRead(event,t));
      assert.equal(oppositionRead(snapshot,t),oppositionRead(event,t));
    }
  }
});

test('compressed modes show each actual opponent coverage change without changing the simulation',async()=>{
  const {planClip}=await import('../src/watch-playback.js');
  const initial=command(createGame('legendary','ATL',6),'startMatch');
  const reference=command(initial,'skip').lastMatch.events;
  const changes=[];
  let last;
  reference.forEach((event,index)=>{
    if(event.side!==0)return;
    if(last && event.court.defense!==last){
      assert.equal(event.court.previousCover,last);
      assert.match(oppositionRead(event,ko),/수비 변경/);
      changes.push(index);
    }else assert.equal(event.court.previousCover,undefined);
    last=event.court.defense;
  });
  assert.ok(changes.length);
  for(const mode of ['FAST','SMART','CLUTCH']){
    let s=initial;
    const shown=[];
    while(s.match){
      const clip=planClip(s,mode);
      s=clip.next;
      if(clip.event.court.previousCover && clip.detailed)shown.push((s.match??s.lastMatch).events.length-1);
    }
    assert.deepEqual(shown,changes);
    assert.deepEqual(s.lastMatch.events,reference);
  }
});
