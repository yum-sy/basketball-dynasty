import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {futureCommitments} from '../src/finance.js';
import {assemble,poolFor} from '../src/league.js';
import {positions,teams} from '../src/data.js';
import {importSave,exportSave} from '../src/storage.js';
import {initialContractYears} from '../src/rules.js';

test('commitments count next-season acquisitions, omit expiring veterans and project repeater status',()=>{
  const s=createGame('career','BOS',934);
  Object.assign(s,{games:28,taxStreak:1,finance:{salary:-147},roster:[{years:1,salary:24},{years:2,salary:160}]});
  assert.deepEqual(futureCommitments(s),{places:1,salary:160,tax:18.75,cost:178.75});
  s.phase='offseason';
  assert.deepEqual(futureCommitments(s),{places:1,salary:160,tax:15,cost:175});
  const fresh=[{years:1,contractStartSeason:s.season+1,salary:30}];
  assert.deepEqual(futureCommitments(s,fresh),{places:1,salary:30,tax:0,cost:105});
});

test('front offices use real franchise cards, preserve position depth and keep the same lineage through save/load',()=>{
  let s=createGame('career','DEN',1215);
  const systems=new Set(),plans=new Set();
  for(let y=0;y<3;y++){
    s.phase='offseason';
    s.day=s.games=0;
    s.roster=assemble(s,s.team,s.season);
    for(const [i,t] of teams.entries())s.table[t]={w:i,l:29-i,diff:i-15};
    s=command(importSave(exportSave(s)),'nextSeason');
    for(const [team,a] of Object.entries(s.aiAccounts)){
      const roster=s.aiRosters[team];
      assert.equal(roster.length,12);
      assert.equal(new Set(roster.map(p=>p.identityId)).size,12);
      assert.deepEqual(roster.slice(0,5).map(p=>p.pos),positions);
      assert.equal(a.committed,roster.reduce((n,p)=>n+p.salary,0));
      assert.ok(a.committed<=a.budget);
      systems.add(a.system);
      plans.add(a.strategy);
      for(const id of a.arrivals){
        const card=poolFor(team).find(p=>p.id===id);
        assert.ok(card);
        const p=roster.find(p=>p.id===id);
        assert.equal(p.years,initialContractYears(card.version));
        assert.deepEqual(p.attributes,card.attributes);
      }
    }
  }
  assert.ok(systems.size>=3 && plans.size>=3);
});
