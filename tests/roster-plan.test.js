import test from 'node:test';
import assert from 'node:assert/strict';
import {autoAssignments,rosterAssignments,rotationSlots} from '../src/roster-plan.js';
import {importSave,exportSave} from '../src/storage.js';
import {createGame,command} from '../src/game.js';
import {players} from '../src/data.js';

const player=(id,pos,ovr,attributes={})=>({id,pos,ovr,attributes});
test('Automatic starting fives use OVR, positional balance or the current playbook',()=>{
  const roster=[player('pg','PG',90),player('sg','SG',89),player('sf','SF',88),player('pf','PF',87),
    player('small','SG',86),player('post','C',80,{postScoring:99,strength:99,threePoint:36,offBallMovement:40}),
    player('stretch','C',79,{postScoring:35,strength:40,threePoint:99,offBallMovement:99})];
  const s={roster,tactics:{offense:'Post Up',defense:'Man to Man'}};
  const overall=autoAssignments(s,'overall');
  assert.deepEqual(new Set(rotationSlots.slice(0,5).map(slot=>overall[slot])),new Set(['pg','sg','sf','pf','small']));
  assert.equal(autoAssignments(s,'balanced')['starter-C'],'post');
  assert.equal(autoAssignments(s,'tactical')['starter-C'],'post');
  s.tactics.offense='Five Out';
  assert.equal(autoAssignments(s,'tactical')['starter-C'],'stretch');
  s.roster[0].injury=1;
  assert(!Object.entries(autoAssignments(s,'overall')).some(([slot,id])=>slot.startsWith('starter')&&id==='pg'));
});
test('Manual roles swap uniquely, survive a reload and govern the five who take the floor',()=>{
  let s=createGame('legendary','BOS',205);
  s=command(s,'autoLineup',{mode:'balanced'});
  const plan=rosterAssignments(s);
  s=command(s,'assignRole',{id:plan.sixth,slot:'starter-C'});
  assert.equal(rosterAssignments(s).sixth,plan['starter-C']);
  assert.equal(new Set(Object.values(rosterAssignments(s))).size,12);
  s=command(importSave(exportSave(s)),'startMatch');
  s=command(s,'step');
  assert.deepEqual(s.match.active[0],rotationSlots.slice(0,5).map(slot=>s.rotationPlan[slot]));
  s=command(s,'assignRole',{id:plan.sixth,slot:'backup-SF'});
  assert.equal(s.match.sides[0].find(p=>p.id===plan.sixth).rotationSlot,'backup-SF');
  s=command(s,'skip');
  const seconds=s.lastMatch.box[0];
  assert(seconds[s.rotationPlan.sixth].seconds>seconds[s.rotationPlan.reserve].seconds);
});

test('Sparse manual squads replace absent and injured starters with distinct eligible players',()=>{
  let s=createGame('legendary','BOS',701);
  s.roster=s.roster.slice(0,6);
  s=command(s,'autoLineup',{mode:'balanced'});
  const pg=s.rotationPlan['starter-PG'];
  s=command(s,'assignRole',{id:pg,slot:'backup-PG'});
  s.roster.find(p=>p.id===s.rotationPlan['starter-C']).injury=2;
  s=command(s,'step');
  assert.equal(s.match.active[0].length,5);
  assert.equal(new Set(s.match.active[0]).size,5);
  assert(s.match.active[0].includes(pg));
  assert(!s.match.active[0].includes(s.rotationPlan['starter-C']));
  assert(s.match.active[0].every(id=>s.roster.some(p=>p.id===id)));
  s.match.box[0][pg].pf=6;s.match.dead=true;
  s=command(s,'autoLineup',{mode:'overall'});
  s=command(s,'step');
  assert.equal(new Set(s.match.active[0]).size,4);
  assert(!s.match.active[0].includes(pg));
});

test('Releases clear saved role IDs and newly signed players fill only vacancies',()=>{
  let s=createGame('career','BOS',145);
  for(let i=0;i<7;i++)s=command(s,'emergency');
  s=command(s,'autoLineup',{mode:'balanced'});
  const plan=rosterAssignments(s);
  s=command(s,'release',{id:plan.sixth});
  s=importSave(exportSave(s));
  assert(!Object.values(s.rotationPlan).includes(plan.sixth));
  s=command(s,'emergency');
  assert(s.rotationPlan.sixth && s.rotationPlan.sixth!==plan.sixth);
  for(const slot of rotationSlots.filter(slot=>slot!=='sixth'))assert.equal(s.rotationPlan[slot],plan[slot]);
});

test('a healthy reserve replaces a zero-minute starter, including at tipoff',()=>{
  let s=command(createGame('legendary','BOS',318),'autoLineup',{mode:'balanced'});
  const id=s.rotationPlan['starter-PG'];
  s=command(s,'rotation',{id,minutes:0});
  const automatic=command(s,'autoLineup',{mode:'overall'});
  assert(!rotationSlots.slice(0,5).some(slot=>automatic.rotationPlan[slot]===id));
  const finished=command(s,'skip').lastMatch;
  assert(!finished.starters[0].includes(id));
  assert.equal(finished.box[0][id].seconds,0);
  s.roster=s.roster.slice(0,5);
  assert(command(s,'step').match.active[0].includes(id));
});

test('opening recruits earn their positions even when the strongest player arrives twelfth',()=>{
  let s=createGame('career','LAC',275);
  for(const pos of ['C','C','PF','PF','SF','SG','PG','PF','C','SF','SG'])s=command(s,'emergency',{pos});
  s=importSave(exportSave(s));
  const guard=players.find(p=>p.pos==='PG' && p.ovr>=80);
  s=command({...s,pending:[guard]},'sign');
  assert.equal(s.rotationPlan['starter-PG'],guard.id);
  assert.deepEqual(s.roster.slice(0,5).map(p=>p.pos),['PG','SG','SF','PF','C']);
  assert.deepEqual(s.rotationPlan,autoAssignments(s,'balanced'));
  const live=command(s,'step');
  assert.equal(live.openingAutoFit,undefined);
  assert.deepEqual(live.match.active[0],s.roster.slice(0,5).map(p=>p.id));
});

test('an explicit opening role or saved order survives subsequent recruitment',()=>{
  let s=createGame('career','BOS',166);
  for(let i=0;i<6;i++)s=command(s,'emergency');
  const center=s.rotationPlan['starter-C'];
  let manual=command(s,'assignRole',{slot:'starter-PG',id:center});
  manual=command(importSave(exportSave(manual)),'emergency',{pos:'PG'});
  assert.equal(manual.rotationPlan['starter-PG'],center);
  const ordered=command(s,'lineup',{ids:[center]});
  assert.equal(command(ordered,'emergency').roster[0].id,center);
});
