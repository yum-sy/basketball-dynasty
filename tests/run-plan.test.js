import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {draftOptions,scouting} from '../src/run-plan.js';
import {importSave,exportSave} from '../src/storage.js';

const seed=()=>createGame('legendary','DEN',11);
test('two decisions per run; midseason switch costs the second level',()=>{
  const s=seed();
  assert.deepEqual(draftOptions(s),[]);
  s.games=5;
  const ids=draftOptions(s);
  assert.equal(new Set(ids).size,3);
  assert.deepEqual(draftOptions(importSave(exportSave(s))),ids);
  assert.throws(()=>command(s,'chooseIdentity',{id:'fake'}));
  const first=command(s,'chooseIdentity',{id:ids[1]});
  assert.equal(first.rng,s.rng);
  assert.deepEqual(draftOptions(first),[]);
  first.games=41;
  const second=draftOptions(first);
  assert.equal(second[0],ids[1]);
  for(const id of second){
    const next=command(first,'chooseIdentity',{id});
    assert.equal(next.identity.level,id===ids[1]?2:1);
    assert.deepEqual(draftOptions(next),[]);
  }
  s.games=41;
  const late=command(s,'chooseIdentity',{id:ids[2]});
  assert.deepEqual(draftOptions(late),[]);
  late.games++;
  assert.equal(draftOptions(late).length,3);
  assert.deepEqual(draftOptions({...late,phase:'tower'}),[]);
  assert.deepEqual(draftOptions({...late,mode:'career'}),[]);
});
test('scout costs once and predicts the actual opening scheme without advancing the game',()=>{
  const s=seed();
  assert.throws(()=>command(s,'scoutOpponent'));
  s.stamps=6;
  const paid=importSave(exportSave(command(s,'scoutOpponent')));
  assert.equal(paid.stamps,4);
  assert.throws(()=>command(paid,'scoutOpponent'));
  const report=scouting(paid);
  assert.equal(paid.rng,s.rng);
  assert.deepEqual(report.plan,command(paid,'startMatch').aiTactics);
  const r=command(paid,'skip');
  assert.throws(()=>command(r,'scoutOpponent'));
  assert.notEqual(r.scoutedGame,r.history.length);
});
test('keep either slot and its terms, including training and themed ticket filters',()=>{
 let s=seed();
 const seen=new Set();
 for(let i=0;i<22;i++){
   s=command(s,'skip');
   s.stamps=6;
   const r=s.reward;
   for(const [index,keep] of r.offers.entries()){
     const fresh=command(s,'refreshOffers',{keep});
     assert.equal(fresh.stamps,3);
     assert.equal(fresh.reward.offers[index],keep);
     assert(!r.offers.includes(fresh.reward.offers[1-index]));
     assert(fresh.reward.offers.some(k=>!k.endsWith('Draw')));
     if(keep==='growth')assert.equal(fresh.reward.category,r.category);
     if(keep==='filterDraw')assert.deepEqual(fresh.reward.ticketFilters,r.ticketFilters);
     assert.throws(()=>command(fresh,'refreshOffers'));
     seen.add(keep);
   }
   s=command(s,'reward',{choice:r.offers.find(k=>!k.endsWith('Draw'))});
 }
 assert(seen.has('growth') && seen.has('filterDraw'));
});
