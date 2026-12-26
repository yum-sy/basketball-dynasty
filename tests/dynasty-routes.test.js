import test from 'node:test';
import assert from 'node:assert/strict';
import {courtFrame} from '../src/choreography.js';

const systems={
  iso:['triangle','Isolation'],post:['triangle','Post Up'],highLow:['showtime','Post Up'],
  cut:['split','Motion Offense'],kick:['drive','Five Out'],roll:['spread','Pick and Roll'],
  swing:['post','Motion Offense'],run:['swing','Run and Gun']
};
const active=[['a','b','c','d','e'],['f','g','h','i','j']];
const sides=active.map(unit=>unit.map((id,i)=>({id,ovr:75,pos:['PG','SG','SF','PF','C'][i]})));
function example(plan,n=5){
  const [rivalStyle,offense]=systems[plan];
  return {side:1,type:'make',quarter:2,shotType:'layup',playerId:'g',assistId:'f',defenderId:'b',
    court:{offense,defense:'Man to Man',rivalPlan:plan,rivalStyle,rivalLead:plan==='highLow'?'j':'g',
      active:active.map(team=>team.slice(0,n))}};
}
const at=(e,t,previous=null)=>courtFrame(e,t,previous,sides);
const visitors=(e,t)=>at(e,t).players.filter(p=>p.side===1);

test('dynasty counters show eight different support patterns but preserve the recorded finish',()=>{
  const patterns=new Set();
  for(const plan of Object.keys(systems)){
    const e=example(plan);
    const before=structuredClone(e);
    const phase=plan==='run'?.18:.34;
    assert.equal(at(e,phase).holder.id,'f');
    assert.equal(at(e,.67).holder.id,'g');
    assert.equal(at(e,.70).phase,'shot');
    assert.equal(at(e,1).ball.x,1-.953);
    patterns.add(JSON.stringify([.33,.43,.53].map(t=>visitors(e,t))));
    assert.deepEqual(e,before);
  }
  assert.equal(patterns.size,8);
  const iso=example('iso');
  iso.assistId=null;
  iso.court.rivalLead='j';
  const spaced=visitors(iso,.41);
  assert(spaced.filter(p=>p.id!=='g').every(p=>p.y>.5));
  assert(spaced.find(p=>p.id==='g').y<.5);
  const seal=visitors(example('post'),.34).find(p=>p.id==='g');
  assert.equal(seal.pose,'post');
  const bigs=visitors(example('highLow'),.38).filter(p=>p.pose==='post');
  assert.equal(bigs.length,2);
  assert(Math.abs(bigs[0].x-bigs[1].x)>.10 && (bigs[0].y-.5)*(bigs[1].y-.5)<0);
  assert.equal(at(example('cut'),.24).phase,'pass');
  assert.equal(visitors(example('roll'),.41).find(p=>p.id==='g').pose,'screen');
});

test('counter replay respects short teams, rebounds, player screens, and the free throw line',()=>{
  for(const plan of Object.keys(systems))for(const n of [3,4,5]){
    const e=example(plan,n);
    e.type='miss';e.reboundSide=0;e.rebounderId='c';
    Object.assign(e.court,{styleActive:true,styleId:'press'});
    for(const t of [.145,.265,.33,.385,.54,.66,.70,.91]){
      const f=at(e,t);
      assert.equal(f.players.length,n*2);
      for(const p of [...f.players,f.ball])assert([p.x,p.y].every(v=>v>=0&&v<=1));
    }
    assert.equal(at(e,1).holder.id,'c');
    e.type='free';e.assistId=null;e.court.freeThrows=[true,false];
    const plain=structuredClone(e);
    delete plain.court.rivalPlan;
    assert.deepEqual(at(e,.45),at(plain,.45));
    e.side=0;e.type='make';e.playerId='a';e.defenderId='f';
    e.court.styleId='bench';
    e.court.offense='Pick and Roll';
    const home=structuredClone(e);
    delete home.court.rivalPlan;
    assert.deepEqual(at(e,.39),at(home,.39));
  }
});
