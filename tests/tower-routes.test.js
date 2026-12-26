import test from 'node:test';
import assert from 'node:assert/strict';
import {courtFrame} from '../src/choreography.js';

const plays={triangle:'Triangle Offense',split:'Motion Offense',showtime:'Run and Gun',
  post:'Post Up',swing:'Motion Offense',drive:'Pick and Roll',spread:'Five Out',press:'Pick and Roll'};
const active=[['a','b','c','d','e'],['f','g','h','i','j']];
const sides=active.map(team=>team.map((id,i)=>({id,pos:['PG','SG','SF','PF','C'][i],ovr:80})));
const play=(id,side=1)=>({quarter:1,side,playerId:active[side][0],assistId:active[side][1],
  defenderId:active[1-side][0],type:'make',shotType:'layup',
  court:{rivalStyle:id,offense:plays[id],defense:'Man to Man',active}});
const frame=(e,t,prior)=>courtFrame(e,t,prior,sides);
const rival=(e,t)=>frame(e,t).players.filter(p=>p.side===1);

test('tower formations separate all eight attacks with the same actors and score',()=>{
  const profiles=new Set();
  for(const id of Object.keys(plays)){
    const e=play(id);
    const baseline=structuredClone(e);
    const sequence=[.32,.43,.52,.611].map(t=>rival(e,t).map(p=>[p.x,p.y,p.pose]));
    profiles.add(JSON.stringify(sequence));
    assert.equal(frame(e,id==='showtime'?.18:.333).holder.id,e.assistId);
    assert.equal(frame(e,.663).holder.id,e.playerId);
    assert.equal(frame(e,.70).phase,'shot');
    assert.equal(frame(e,1).ball.x,1-.953);
    assert.deepEqual(e,baseline);
  }
  assert.equal(profiles.size,8);
  const a=play('triangle');
  a.court.rivalLead='j';
  const post=rival(a,.35).find(p=>p.id==='j');
  assert(post.x<.14 && post.pose==='post');
  a.court.rivalLead='h';
  assert.equal(rival(a,.48).find(p=>p.id==='h').pose,'sprint');
  assert.equal(rival(play('split'),.38).find(p=>p.id==='j').pose,'screen');
  assert(rival(play('drive'),.43).some(p=>p.pose==='sprint'&&p.id!=='f'));
});

test('a split give-and-go and a third-man reversal end at the real assisting player',()=>{
  const prior=play('drive',0);
  for(const id of ['split','swing','triangle']){
    const e=play(id);
    const at=t=>frame(e,t,prior);
    assert.equal(at(.15).phase,'inboundPass');
    assert.equal(at(.198).holder.id,id==='split'?'f':'h');
    assert.equal(at(.248).phase,'pass');
    assert.equal(at(.34).holder.id,'g');
    assert.equal(at(.421).phase,'pass');
    assert.equal(at(.58).holder.id,'f');
    for(const t of [.19,.205,.322,.36,.54]){
      const a=at(t-1e-7),b=at(t+1e-7);
      assert(['x','y','z'].every(k=>Math.abs(a.ball[k]-b.ball[k])<.001));
    }
    e.assistId=null;
    assert.equal(at(.25).holder.id,'f');
  }
});

test('a tower trap around a user pick leaves the original screen, ball and player routes intact',()=>{
  const e=play('press',0);
  Object.assign(e.court,{styleActive:true,styleId:'bench',styleCrew:['c','d'],defense:'Full Court Press'});
  for(const assists of [true,false]){
    if(!assists)e.assistId=null;
    const prior=structuredClone(e);
    delete prior.court.rivalStyle;
    const a=frame(e,.35),b=frame(prior,.35);
    assert.deepEqual(a.players.filter(p=>!p.side),b.players.filter(p=>!p.side));
    assert.deepEqual(a.ball,b.ball);
    assert(a.players.some(p=>p.pose==='screen'));
    assert(a.players.filter(p=>p.side && p.pose==='press').length>=2);
  }
});

test('short units, free throws and rebounds retain their actual participants across styles',()=>{
  for(const id of Object.keys(plays))for(const side of [0,1]){
    const e=play(id,side);
    e.court.active=active.map(team=>team.slice(0,3));
    Object.assign(e.court,{defense:'Full Court Press',styleActive:true,styleId:side?'press':'motion'});
    for(const t of [.19,.31,.34,.42,.53,.61,.68,.7,.9,1]){
      const f=frame(e,t);
      assert.equal(f.players.length,6);
      for(const p of [...f.players,f.ball])assert([p.x,p.y].every(n=>n>=0&&n<=1));
    }
    e.type='miss';e.reboundSide=1-side;e.rebounderId=active[1-side][2];
    assert.equal(frame(e,1).holder.id,e.rebounderId);
    e.type='free';e.assistId=null;e.court.freeThrows=[true,false];
    const base=structuredClone(e);
    delete base.court.rivalStyle;
    assert.deepEqual(frame(e,.45),frame(base,.45));
  }
});

test('low block, elbow hub, trailing big and stretch four have distinct season routes',()=>{
  for(const [id,variant] of [['triangle','low'],['post','elbow'],['showtime','trail'],['swing','stretch']]){
    const e=play(id);
    e.court.rivalLead='j';
    const base=rival(e,.41);
    e.court.rivalVariant=variant;
    assert.notDeepEqual(rival(e,.41),base);
    const big=t=>rival(e,t).find(p=>p.id==='j');
    if(variant==='low')assert(big(.38).x<.11);
    if(variant==='elbow')assert(big(.38).x>.19&&big(.38).pose==='post');
    if(variant==='trail'||variant==='stretch'){
      assert.equal(big(.33).pose,'screen');
      assert(big(.58).x>big(.33).x+.07);
    }
    assert.equal(frame(e,.66).holder.id,e.playerId);
    assert.equal(frame(e,1).ball.x,1-.953);
  }
});
