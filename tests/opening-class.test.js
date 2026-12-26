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
