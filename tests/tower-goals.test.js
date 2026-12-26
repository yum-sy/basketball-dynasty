import test from 'node:test';
import assert from 'node:assert/strict';
import {gameGoal,entryFloor} from '../src/tower-goals.js';
import {command,createGame} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';

test('each nine-game deck is complete, with no repeat at a boundary',()=>{
  for(let goalSeed=0;goalSeed<20;goalSeed++){
    const keys=Array.from({length:82},(_,games)=>gameGoal({games,goalSeed}).key);
    assert(keys.every((key,i)=>key!==keys[i-1]));
    for(let i=0;i<81;i+=9)assert.equal(new Set(keys.slice(i,i+9)).size,9);
  }
});
test('reroll spends three, keeps the basic draw and objective, and persists once',()=>{
  let s=createGame('legendary','DEN',11);
  while(!(s.stamps>=3 && s.reward?.canRefresh)){
    if(s.reward)s=command(s,'reward',{choice:s.reward.offers.find(k=>!k.endsWith('Draw'))});
    const before=gameGoal(s);
    s=command(s,'skip');
    assert.equal(s.reward.goal.key,before.key);
    assert(s.games<40);
  }
  const fresh=importSave(exportSave(command(s,'refreshOffers')));
  assert.equal(fresh.stamps,s.stamps-3);
  assert.deepEqual(fresh.reward.goal,s.reward.goal);
  assert(fresh.reward.offers.every(key=>!s.reward.offers.includes(key)));
  assert.throws(()=>command({...fresh,stamps:6},'refreshOffers'));
  assert.equal(command(fresh,'reward',{choice:'draw'}).pending.length,1);
});
test('tower seeding persists across the last draw, signing and entry',()=>{
  assert.deepEqual([1,2,5,6,10,11,30].map(entryFloor),[4,3,3,2,2,1,1]);
  let s=createGame('legendary','DEN',11);
  for(let i=0;i<82;i++){
    s=command(s,'skip');
    s=command(s,'reward',{choice:i===81?'draw':s.reward.offers.find(k=>!k.endsWith('Draw'))});
  }
  assert.equal(s.phase,'tower');
  assert.equal(s.floor,entryFloor(s.towerEntry.rank));
  assert.throws(()=>command(s,'enterTower'));
  s=importSave(exportSave(command(s,'sign',{action:'sign',releaseId:s.roster.at(-1).id})));
  assert.equal(s.towerEntry.seen,false);
  const next=command(s,'enterTower');
  assert.equal(next.rng,s.rng);
  assert.equal(importSave(exportSave(next)).towerEntry.seen,true);
  assert.equal(command(next,'skip').reward.floor,s.floor);
});
