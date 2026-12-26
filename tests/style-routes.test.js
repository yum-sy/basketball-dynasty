import assert from 'node:assert/strict';
import test from 'node:test';
import {courtFrame} from '../src/choreography.js';
import {identities,specializations} from '../src/identity-play.js';

const active=[['a','b','c','d','e'],['f','g','h','i','j']];
const sides=active.map(ids=>ids.map((id,i)=>({id,pos:['PG','SG','SF','PF','C'][i],ovr:80})));
const event=(id,branch,side=0)=>({side,quarter:1,type:'make',shotType:'layup',
  playerId:active[side][0],assistId:active[side][1],defenderId:active[1-side][0],
  court:{active,offense:'Motion Offense',styleActive:true,styleId:id,styleBranch:branch,
    styleCrew:['d','e'],styleSpark:'e',styleAce:'a'}});
const view=(e,t,prior)=>courtFrame(e,t,prior,sides);
const unit=(e,t)=>view(e,t).players.filter(p=>p.side===0);
const member=(e,t,id)=>unit(e,t).find(p=>p.id===id);

test('the same assisted basket uses different spacing and supporting movement for each philosophy and branch',()=>{
  const profiles=new Set();
  for(const {id} of identities){
    const paths=specializations[id].map(b=>b.key);
    const samples=[undefined,...paths].map(branch=>{
      const e=event(id,branch,id==='press'?1:0);
      const frames=[.31,.396,.484,.55,.644,.76].map(t=>unit(e,t).map(p=>[p.x,p.y,p.pose]));
      assert.equal(view(e,1).ball.x,e.side ? 1-.953 : .953);
      return JSON.stringify(frames);
    });
    assert.notEqual(samples[1],samples[2],id);
    profiles.add(samples[0]);
  }
  assert.equal(profiles.size,7);
  const weak=event('towers');
  weak.playerId='e';
  weak.court.offense='Post Up';
  const big=member(weak,.389,'d');
  assert.ok(big.x>.84 && big.y>.56 && big.pose==='post');
  const trap=event('press',null,1);
  assert.equal(unit(trap,.325).filter(p=>p.pose==='press').length,2);
  assert.equal(unit(event('bench'),.461).filter(p=>p.pose==='sprint'&&['d','e'].includes(p.id)).length,2);
  const hero=event('ace');
  assert.ok(unit(hero,.48).filter(p=>p.role==='teammate').every(p=>p.y<.5));
});

test('moving five relay connects the inbound to the recorded passer and shooter, including a swing',()=>{
  const prior=event(undefined,undefined,1);
  for(const branch of ['cut','swing']){
    const e=event('motion',branch);
    const at=t=>view(e,t,prior);
    assert.equal(at(.16).phase,'inboundPass');
    assert.equal(at(.2).holder.id,branch==='swing'?'c':'a');
    assert.equal(at(.255).phase,'pass');
    assert.equal(at(.332).holder.id,'b');
    assert.equal(at(.445).phase,'pass');
    assert.equal(at(.58).holder.id,'a');
    assert.equal(at(.7).phase,'shot');
    for(const t of [.19,.205,.322,.36,.54]){
      const a=at(t-1e-7),b=at(t+1e-7);
      assert.ok(Math.abs(a.handOffset-b.handOffset)<.001);
      assert.ok(['x','y','z'].every(k=>Math.abs(a.ball[k]-b.ball[k])<.001));
    }
    e.assistId=null;
    assert.equal(at(.255).holder.id,'a');
  }
});

test('philosophy routes preserve called picks, free throws, short units, and the recorded rebound',()=>{
  for(const {id} of identities){
    const e=event(id,undefined,id==='press'?1:0);
    e.court.offense='Pick and Roll';
    e.court.active=active.map(ids=>ids.slice(0,3));
    const frame=view(e,.412);
    assert.equal(frame.players.length,6);
    assert.equal(frame.holder.id,e.assistId);
    assert.equal(frame.players.find(p=>p.pose==='screen').id,e.playerId);
    assert.equal(view(e,.55).phase,'pass');
    e.type='miss';e.reboundSide=1;e.rebounderId='h';
    const end=view(e,1);
    assert.equal(end.holder.id,'h');
    assert.equal(end.ball.x,end.players.find(p=>p.id==='h').x);
    e.type='free';e.court.freeThrows=[false,true];e.assistId=null;
    assert.deepEqual(view(e,.44),view({...e,court:{...e.court,styleActive:false}},.44));
  }
});
