import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame} from '../src/game.js';
import {openingClass} from '../src/opening-class.js';
import {formDecision} from '../src/form-swap.js';
import {trainingRestriction} from '../src/training.js';
import {attributeCeiling} from '../src/training-caps.js';
function opened(seed){
  let s=createGame('career','ATL',seed);
  for(let i=0;i<2;i++)s=openingClass(command(s,'draw',{machine:'general',count:10}),true).next;
  return command(s,'skip');
}
test('office proposal respects current roles and requires explicit acceptance to change the starting five',()=>{
  const s=opened(6),before=structuredClone(s);
  const tip=formDecision(s,'ast',-4);
  assert.equal(tip.key,'passing');
  assert(tip.after>tip.before);
  assert.deepEqual(s,before);
  const old=Object.keys(s.rotationPlan).find(slot=>s.rotationPlan[slot]===tip.player.id);
  assert(!old.startsWith('starter-'));
  const next=command(s,'assignRole',{slot:tip.slot,id:tip.player.id});
  assert.equal(next.rotationPlan[old],tip.starter.id);
  assert(command(next,'skip').lastMatch.starters[0].includes(tip.player.id));
  assert.deepEqual(command(next,'assignRole',{slot:old,id:tip.player.id}).rotationPlan,s.rotationPlan);
  for(const override of [{minutes:0},{injury:2},{fatigue:90},{ovr:tip.starter.ovr-7}]){
    const copy=structuredClone(s);
    Object.assign(copy.roster.find(p=>p.id===tip.player.id),override);
    const revised=formDecision(copy,'ast',-4);
    assert(!revised?.slot||revised.player.id!==tip.player.id);
  }
});
test('no swaps or drills off a non-deficit; fallback drill requires growth room and availability',()=>{
  const s=opened(2);
  for(const gap of [0,3])assert.equal(formDecision(s,'reb',gap),null);
  for(const extra of [{match:{}},{mode:'legendary'},{pending:[{}]},{phase:'ended'}])
    assert.equal(formDecision({...s,...extra},'reb',-2),null);
  const tip=formDecision(s,'reb',-2);
  assert.equal(tip.category,'rebounding');
  assert.equal(trainingRestriction(tip.player,s,tip.category),'');
  assert(attributeCeiling(tip.player,tip.key)>tip.player.attributes[tip.key]);
  for(const p of s.roster)p.trainedAt=s.trainingDay;
  assert.equal(formDecision(s,'reb',-2),null);
});
