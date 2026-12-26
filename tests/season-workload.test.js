import test from 'node:test';
import assert from 'node:assert/strict';
import {afterGame,projectedFatigue} from '../src/health.js';
import {createGame} from '../src/game.js';
import {assemble} from '../src/league.js';
import {seasonMinutes,settleOpponent} from '../src/opponent-load.js';

test('short shifts still cost energy and the preview matches both player and CPU settlement',()=>{
  const s=createGame('career','ATL',120,'Normal');
  const roster=assemble(s,'DEN',s.season);
  const p=roster[0];
  p.fatigue=30;
  const at=minutes=>projectedFatigue(p,s,minutes);
  for(let n=0;n<48*4;n++)assert(at(n/4)<=at((n+1)/4));
  assert(at(0)<p.fatigue && at(26)>p.fatigue && at(31)>at(26) && at(38)>at(31));
  const forecast=at(26);
  const clone=structuredClone(p);
  afterGame(clone,s,26,true,true);
  assert.equal(clone.fatigue,forecast);
  s.aiRosters={DEN:roster};
  s.aiTactics=s.tactics;
  settleOpponent(s,'DEN',true,{sides:[[],[p]],box:[{},{[p.id]:{seconds:26*60}}]});
  assert.equal(s.aiRosters.DEN[0].fatigue,forecast);
});
test('Normal rivals change playing time with workload and still allocate 240 minutes',()=>{
  const s=createGame('career','ATL',120,'Normal');
  const roster=assemble(s,'DEN',s.season);
  const fresh=[...seasonMinutes(s,roster).values()];
  for(const p of roster)p.fatigue=40;
  const tired=[...seasonMinutes(s,roster).values()];
  assert(Math.max(...tired)<Math.max(...fresh));
  for(let n=5;n<=12;n++){
    const minutes=[...seasonMinutes(s,roster.slice(0,n)).values()];
    assert(Math.abs(minutes.reduce((a,b)=>a+b,0)-240)<1e-8);
    assert(minutes.every(m=>m<=48 && m>=0 && m<=minutes[0]+1e-8));
  }
});
