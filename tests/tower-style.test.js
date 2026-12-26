import test from 'node:test';
import assert from 'node:assert/strict';
import {towerStyle} from '../src/tower-style.js';
import {towerCandidates} from '../src/tower.js';
import {legendarySeasons} from '../src/legend-rosters.js';
import {assemble} from '../src/league.js';
import {rules} from '../src/rules.js';

function fixture(opponent,opponentYear){
  const s={mode:'legendary',phase:'tower',opponent,opponentYear,rng:1};
  const roster=assemble(s,opponent,opponentYear);
  return {s,roster,plan:towerStyle(s,roster)};
}

test('every eligible season has a legal repeatable profile and only real available leads',()=>{
  const upper=new Set([13,14,15].flatMap(f=>towerCandidates(legendarySeasons,f)));
  const seen=new Set();
  for(const row of legendarySeasons.filter(row=>row.playoffs)){
    const {s,roster,plan}=fixture(row.team,row.year);
    const rng=s.rng;
    seen.add(plan.id);
    assert(rules.offense.includes(plan.offense));
    assert(rules.defense.includes(plan.defense));
    assert(Math.abs(plan.outside)<=1 && Math.abs(plan.tempo)<=1);
    if(row.year<1979)assert.equal(plan.outside,-1);
    if(upper.has(row))assert(plan.curated,row.team+row.year);
    assert(plan.focusId===null||roster.some(p=>p.id===plan.focusId));
    assert.deepEqual(towerStyle(s,[...roster].reverse()),plan);
    assert.equal(s.rng,rng);
  }
  assert.equal(seen.size,8);
});

test('different eras of the same franchise retain different offensive and personnel signatures',()=>{
  const cases=[
    ['LAL',1948,'post','mikange01'],['LAL',1971,'showtime','westje01'],
    ['LAL',1986,'showtime','johnsma02'],['LAL',1999,'triangle','onealsh01'],['LAL',2008,'triangle','bryanko01'],
    ['SAS',1998,'post','duncati01'],['SAS',2013,'swing'],['BOS',1985,'swing','birdla01'],['BOS',2023,'spread'],
    ['CHI',1995,'triangle','jordami01'],['PHI',1966,'post','chambwi01'],['GSW',2016,'split','curryst01'],
    ['MIL',2020,'drive','antetgi01'],['OKC',2024,'press','gilgesh01']
  ];
  for(const [team,year,id,lead] of cases){
    const {plan,roster,s}=fixture(team,year);
    assert.equal(plan.id,id);
    if(lead){
      assert.equal(roster.find(p=>p.id===plan.focusId)?.identityId,'h-'+lead);
      const after=towerStyle(s,roster.filter(p=>p.id!==plan.focusId),plan.id);
      assert.equal(after.id,plan.id);
      assert.notEqual(after.focusId,plan.focusId);
    }
  }
  assert(fixture('PHX',2004).plan.outside>fixture('LAL',1986).plan.outside);
});

test('tower inference ignores unplayed contexts and keeps an inferred family through injury',()=>{
  const {s,roster,plan}=fixture('ATL',2014);
  assert(!plan.curated);
  for(const patch of [{mode:'career'},{phase:'regular'},{opponent:null},{opponentYear:undefined}]){
    assert.equal(towerStyle({...s,...patch},roster),null);
  }
  assert.equal(towerStyle(s,[]),null);
  assert.equal(towerStyle(s,roster.slice(3,7),plan.id).id,plan.id);
  assert.deepEqual(towerStyle(s,roster,'outdated'),plan);
});
