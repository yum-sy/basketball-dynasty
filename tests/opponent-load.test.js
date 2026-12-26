import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {assemble} from '../src/league.js';
import {exportSave,importSave} from '../src/storage.js';

test('career carries actual and scheduled opponent workloads across saves',()=>{
  const s=createGame('career','ATL',714,'Hard');
  s.roster=assemble(s,s.team,s.season);
  const first=command(s,'skip');
  assert.equal(Object.keys(first.aiRosters).length,29);
  const opponent=first.aiRosters[s.opponent];
  assert(opponent.some(p=>p.fatigue>0));
  const next=first.aiRosters[first.opponent];
  assert(next.some(p=>p.fatigue>0));
  const before=structuredClone(next);
  const restored=importSave(exportSave(first));
  const live=command(restored,'startMatch');
  assert.deepEqual(live.match.sides[1].map(p=>p.fatigue),next.map(p=>p.fatigue));
  const second=command(live,'skip');
  assert.deepEqual(next,before);
  assert.deepEqual(second.aiRosters,command(first,'skip').aiRosters);
  assert.notDeepEqual(second.aiRosters[s.opponent],opponent);
});

test('legendary opponents do not accumulate medical records between rounds',()=>{
  const s=command(createGame('legendary','ATL',714),'skip');
  assert.equal(s.aiRosters,undefined);
  assert.equal(s.clubMedicalRng,undefined);
});

test('advanced teams widen a tired rotation without losing minutes or resetting fatigue',async()=>{
  const {seasonMinutes}=await import('../src/opponent-load.js');
  for(const difficulty of ['Hard','Legendary']){
    const s=createGame('career','ATL',714,difficulty);
    const roster=assemble(s,'BOS',s.season);
    const fresh=seasonMinutes(s,roster);
    assert.equal([...fresh.values()].filter(Boolean).length,9);
    for(const player of roster)player.fatigue=40;
    const tired=seasonMinutes(s,roster);
    assert.equal([...tired.values()].filter(Boolean).length,12);
    assert(Math.max(...tired.values())<Math.max(...fresh.values()));
    assert(roster.every(p=>p.fatigue===40));
    for(const count of [5,6,8,10,12]){
      const minutes=[...seasonMinutes(s,roster.slice(0,count)).values()];
      assert(Math.abs(minutes.reduce((a,b)=>a+b,0)-240)<1e-6);
      assert(minutes.every(n=>n>=0 && n<=48));
    }
  }
});

test('late-season career rivals still field rested players after 28 scheduled games',()=>{
  let s=createGame('career','ATL',714,'Legendary');
  s.roster=assemble(s,s.team,s.season);
  for(let i=0;i<28;i++)s=command(s,'skip');
  const opponents=Object.values(s.aiRosters);
  const starters=opponents.flatMap(roster=>roster.slice(0,5));
  assert(starters.reduce((sum,p)=>sum+p.fatigue,0)/starters.length<25);
});
