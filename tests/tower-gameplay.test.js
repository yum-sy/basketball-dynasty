import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';
import {scouting} from '../src/run-plan.js';
import {matchBrief} from '../src/match-prep.js';
import {coachPlan} from '../src/ai.js';

const game=(opponent,opponentYear,seed=77)=>({...createGame('legendary','DEN',seed),
  opponent,opponentYear,phase:'tower',floor:7,games:82});

test('tower game, pregame and replay retain the same era across halftime and reload',()=>{
  for(const [team,year,id,variant] of [['LAL',1986,'showtime'],['LAL',1999,'triangle','low'],
    ['DEN',2022,'post','elbow'],['PHX',2004,'showtime','trail'],['DAL',2010,'swing','stretch'],['GSW',2016,'split']]){
    const s=game(team,year);
    assert.equal(matchBrief(s).rivalStyle,id);
    assert.equal(scouting(s).plan.rivalStyle,id);
    const full=command(s,'skip');
    const restored=command(importSave(exportSave(command(s,'step',{count:63}))),'skip');
    assert.equal(restored.rng,full.rng);
    assert.deepEqual(restored.lastMatch.events,full.lastMatch.events);
    for(const e of full.lastMatch.events){
      assert.equal(e.court.rivalStyle,id);
      assert.equal(e.court.rivalVariant,variant);
      if(e.court.rivalLead)assert(e.court.active[1].includes(e.court.rivalLead));
    }
  }
});

test('pre-arc visitors use twos while the home roster and pre-feature saves keep modern rules',()=>{
  const s=game('PHI',1966);
  const m=command(s,'skip').lastMatch;
  assert(!m.events.some(e=>e.side===1 && e.shotType==='threePoint'));
  assert(m.events.some(e=>e.side===0 && e.shotType==='threePoint'));
  const legacy=command(s,'startMatch');
  delete legacy.match.rivalStyle;
  delete legacy.aiTactics.rivalStyle;
  assert(command(legacy,'skip').lastMatch.events.every(e=>!e.court.rivalStyle));
});

test('a vintage coach can counter a repeated set without abandoning its offensive system',()=>{
  const s=command(game('CHI',1995),'startMatch'),m=s.match;
  s.floor=15;
  const {offense}=s.tactics;
  m.events=Array.from({length:5},()=>({side:0,court:{offense}}));
  m.quarter=3;
  s.rng=1;
  const response=coachPlan(s,m.sides[1],m);
  assert.equal(response.offense,'Triangle Offense');
  assert.equal(response.defense,'Switch Defense');
  m.events.length=1;
  s.rng=1;
  assert.equal(coachPlan(s,m.sides[1],m).defense,'Man to Man');
});
