import test from 'node:test';
import assert from 'node:assert/strict';
import {courtFrame} from '../src/choreography.js';
import {athletePose} from '../src/athlete.js';

const active=[['a','b','c','d','e'],['f','g','h','i','j']];
const play={side:0,playerId:'a',defenderId:'f',court:{active,offense:'Five Out'}};
const actor=(e,t,id)=>courtFrame(e,t).players.find(p=>p.id===id);

test('inbounder plants outside and extends both arms through the release',()=>{
  const basket={...play,type:'make',shotType:'inside'};
  const next={...play,side:1,playerId:'h',defenderId:'b'};
  const thrower=courtFrame(next,.12,basket).players.find(p=>p.pass===1);
  assert.equal(thrower.pose,'inbound');
  assert(thrower.x>1);
  const rig=athletePose(thrower.pose,thrower);
  assert(rig.arms.every(a=>a[2][0]>4));
});

test('poke first, clear the handler, then secure the steal',()=>{
  const e={...play,type:'steal'};
  assert.equal(actor(e,.66,'f').poke,1);
  assert.equal(courtFrame(e,.84).holder,null);
  assert.equal(courtFrame(e,.85).holder.id,'f');
  for(let i=66;i<=100;i++){
    const a=actor(e,i/100,'a'),b=actor(e,i/100,'f');
    assert(Math.abs(a.x-b.x)>.017||Math.abs(a.y-b.y)>.16);
  }
});

test('block meets one hand, bounces, and is scooped without a second jump',()=>{
  for(const [rebounderId,reboundSide] of [['f',1],['a',0],['j',1],['b',0]]){
    const e={...play,type:'block',shotType:'inside',rebounderId,reboundSide};
    const defender=actor(e,.81,'f');
    const rig=athletePose('block',defender);
    assert(rig.arms[1][2][1]+10<rig.arms[0][2][1]);
    assert(courtFrame(e,.81).ball.x<defender.x);
    assert(courtFrame(e,.935).ball.z<.03);
    const winner=actor(e,.95,rebounderId);
    assert.equal(winner.lift,0);
    assert(winner.catch>0);
    assert.deepEqual(courtFrame(e,1).holder,{id:rebounderId,side:reboundSide});
  }
});
