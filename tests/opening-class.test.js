import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame} from '../src/game.js';
import {openingClass,openingImpact} from '../src/opening-class.js';
import {importSave,exportSave} from '../src/storage.js';
test('opening class is a cancellable projection, resolves every capsule and restores',()=>{
 for(const seed of [11,29,110,205,31012]){
  let s=createGame('career','ATL',seed);
  for(let i=0;i<3;i++){
   s=command(s,'draw',{machine:'general',count:10});
   const {next,decisions}=openingClass(s);
   assert.equal(s.pending.length,10);
   assert.equal(next.pending.length,0);
   assert.equal(decisions.length,10);
   assert.equal(next.roster.length,new Set(next.roster.map(p=>p.identityId)).size);
   assert.equal(next.roster.length,Object.keys(next.rotationPlan).length);
   assert.ok(next.coins>=s.coins); // earned milestones may pay out
   assert.equal(decisions.filter(d=>d.release).length,s.roster.filter(p=>!next.roster.some(q=>q.id===p.id)).length);
   s=importSave(exportSave(next));
  }
  assert.equal(s.roster.length,12);
  assert.equal(openingClass(s),null);
 }
});

test('opening summary separates five-starter mean from whole roster coverage',()=>{
  const roster=['PG','PG','SG','PF','C','SG'].map((pos,i)=>({pos,ovr:70+i}));
  assert.deepEqual(openingImpact({roster}),{mean:72,gaps:['SF']});
  roster[5].secondaryPositions=['SF'];
  assert.deepEqual(openingImpact({roster}),{mean:72,gaps:[]});
  assert.equal(openingImpact({roster:roster.slice(0,4)}).mean,null);
});

test('opening top-up costs exactly the missing singles and preserves ordinary RNG',()=>{
  const first=openingClass(command(createGame('career','ATL',11),'draw',{count:10})).next;
  assert.equal(first.roster.length,10);
  const fill=command(first,'draw',{count:2});
  const a=command(first,'draw'),b=command(command(a,'sign',{action:'pass',index:0}),'draw');
  assert.deepEqual(fill.pending,[a.pending[0],b.pending[0]]);
  assert.equal(fill.rng,b.rng);
  assert.equal(fill.coins,first.coins-2);
  assert.equal(openingClass(fill).next.roster.length,12);
  for(const opts of [{count:3},{count:2,machine:'enhanced'}])assert.throws(()=>command(first,'draw',opts));
  assert.throws(()=>command({...first,games:1},'draw',{count:2}));
  assert.throws(()=>command({...first,coins:1},'draw',{count:2}));
});

test('incumbents survive the opening draft unless explicitly optimizing',()=>{
  const first=openingClass(command(createGame('career','ATL',11),'draw',{count:10})).next;
  const second=command(first,'draw',{count:10});
  assert.equal(openingClass(second).next.roster.length,12);
  assert.ok(openingClass(second).decisions.every(d=>!d.release&&d.action!=='replace'));
  assert.ok(openingClass(second,true).decisions.some(d=>d.release));
});
