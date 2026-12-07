import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {teams} from '../src/data.js';
import {generated} from '../src/league.js';
import {legendaryPool} from '../src/legend-rosters.js';
import {trainingRoom} from '../src/training-caps.js';
import {exportSave,importSave} from '../src/storage.js';

test('all thirty Legendary starting lineups draft historical teammates in the same four tiers',()=>{
  for(const [i,team] of teams.entries()){
    const pool=new Map(legendaryPool(team).map(p=>[p.id,p]));
    const draws=new Set();
    for(let seed=i+100;seed<i+103;seed++){
      const {roster}=createGame('legendary',team,seed);
      const ids=roster.map(p=>p.identityId);
      assert.equal(new Set(ids).size,12);
      assert(roster.filter(p=>p.age<=25&&trainingRoom(p)>=1).length>=2);
      draws.add(ids.join('|'));
      assert.equal(new Set(roster.slice(0,5).map(p=>p.pos)).size,5);
      for(const pos of ['PG','SG','SF','PF','C'])assert(roster.filter(p=>p.pos===pos).length>=2);
      assert.deepEqual([75,68,60,0].map((level,j,levels)=>roster.filter(p=>p.ovr>=level&&(!j||p.ovr<levels[j-1])).length),[1,4,4,3]);
      for(const p of roster){
        const original=pool.get(p.sourceSeasonId);
        assert.equal(p.team,team);
        assert.equal(p.name,original.name);
        assert.deepEqual(p.attributes,original.attributes);
        assert.notEqual(p.attributes,original.attributes);
        assert.equal(p.ovr,original.ovr);
        assert.equal(p.salary,undefined);
        assert.equal(p.legendary,false);
      }
      assert.deepEqual(createGame('legendary',team,seed).roster,roster);
    }
    assert.equal(draws.size,3);
  }
});

test('a surviving inherited center replaces the lead slot and the other eleven franchise picks are fresh',()=>{
  const s=createGame('legendary','MIA',19);
  const center=s.roster.find(p=>p.pos==='C');
  center.age=20;s.rng=64;s.phase='ended';s.reason='towerLoss';
  const previous=new Set(s.roster.map(p=>p.identityId));
  const roster=command(importSave(exportSave(s)),'inherit',{id:center.id}).roster;
  assert.equal(roster[0].identityId,center.identityId);
  assert.equal(new Set(roster.slice(0,5).map(p=>p.pos)).size,5);
  assert(roster.slice(1).every(p=>!previous.has(p.identityId)&&p.team==='MIA'));
});

test('a legacy generated Legendary lineup resumes in place',()=>{
  const old=createGame('legendary','POR',35);
  old.roster=old.roster.map((p,i)=>generated(old,p.pos,60+i));
  const restored=importSave(exportSave(old));
  assert.deepEqual(restored.roster,old.roster);
  assert.deepEqual(command(restored,'startMatch').match.sides[0].map(p=>p.id),old.roster.map(p=>p.id));
});
