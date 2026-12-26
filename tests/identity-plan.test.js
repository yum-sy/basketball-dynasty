import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,command} from '../src/game.js';
import {identityPlan,identityUsage} from '../src/identity-plan.js';
import {identityFit,identities} from '../src/identity.js';
import {exportSave,importSave} from '../src/storage.js';

test('identity coaching previews run real tactic commands, keep RNG and the original bench',()=>{
  for(const {id} of identities){
    const s=createGame('legendary','DEN',11);
    s.identity={id,level:1};
    s.familiarity=77;
    const before=structuredClone(s);
    const {next,before:fit,after,scheme,swap}=identityPlan(s,id);
    assert.deepEqual(s,before);
    assert.equal(s.rng,next.rng);
    assert(after>=fit);
    assert.equal(after,identityFit(next,id));
    if(scheme && scheme!=='deep')assert.equal(next.familiarity,65);
    if(swap)assert.equal(swap.in.pos,swap.out.pos);
    if(id==='bench')assert.equal(next.rotationStrategy,'deep');
    const manual=command(s,'rotation',{id:s.roster[0].id,minutes:21});
    const safe=identityPlan(manual,id);
    assert.equal(safe.next.roster[0].minutes,21);
    assert(!safe.swap);
  }
});
test('record actual style triggers across a save, independent from the subsequent identity',()=>{
  for(const {id} of identities){
    const s=createGame('legendary','ATL',19);
    s.identity={id,level:1};
    const initial=identityPlan(s,id).next;
    const match=command(initial,'skip').lastMatch;
    const usage=identityUsage(match);
    assert.equal(usage.id,id);
    assert(usage.total>=usage.active && usage.active>0);
    assert.equal(usage.active,match.events.filter(e=>e.court.styleActive).length);
    if(id==='towers')assert.equal(usage.total,match.events.length);
    if(id==='bench')assert(usage.active<usage.total);
    const mid=command(initial,'step',{count:27});
    assert.deepEqual(identityUsage(command(importSave(exportSave(mid)),'skip').lastMatch),usage);
  }
});
test('mismatched, penalty-only play is not credited, and legacy games never invent counts',()=>{
  const s=createGame('legendary','ATL',12);
  assert.equal(identityUsage(command(s,'skip').lastMatch),null);
  s.identity={id:'motion',level:1};
  const match=command(command(s,'tactics',{offense:'Isolation'}),'skip').lastMatch;
  assert.equal(identityUsage(match).active,0);
});
