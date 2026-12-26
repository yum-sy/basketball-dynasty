import test from 'node:test';
import assert from 'node:assert/strict';
import {lineupFit,shotFit} from '../src/lineup-fit.js';
import {afterGame} from '../src/health.js';
import {createGame} from '../src/game.js';

const player=(id,attributes)=>({id,attributes});

test('screen and roll needs two teammates and changes only their finishes at the rim',()=>{
  const passer=player('passer',{passing:90,strength:87,insideScoring:88});
  const roller=player('roller',{strength:80,insideScoring:85});
  const wing=player('wing',{threePoint:90});
  const attack=[passer,roller,wing];
  const shot=(p,three,rim)=>shotFit(attack,[],'Pick and Roll','Man to Man',p,null,three,rim);
  assert.deepEqual(lineupFit([passer,wing],{offense:'Pick and Roll'}),[]);
  assert.deepEqual(lineupFit(attack,{offense:'Pick and Roll'})[0].ids,['passer','roller']);
  assert(shot(roller,false,true).delta>0);
  assert.equal(shot(wing,false,true),undefined);
  assert.equal(shot(passer,true,false),undefined);
});

test('star conflict is reversible through roles, and help defense depends on guarding the shooter',()=>{
  const team=['a','b','c'].map(id=>({...player(id,{}),role:'core'}));
  const defender=player('guard',{perimeterDefense:89});
  const big=player('big',{interiorDefense:87,block:90});
  const shot=guard=>shotFit(team,[defender,big],'Isolation','Man to Man',team[0],guard,false,true);
  assert.equal(shot(defender).key,'crowded');
  team[2].role='support';
  assert.equal(shot(defender).key,'cover');
  assert.equal(shot(null),undefined);
});

test('legendary ordinary minutes settle below exhaustion while heavy workloads still cost fatigue',()=>{
  const state=createGame('legendary','ATL',58);
  const regular=state.roster[0],heavy=state.roster[1];
  for(let i=0;i<25;i++){
    afterGame(regular,state,32,true,true);
    afterGame(heavy,state,42,true,true);
  }
  assert(regular.fatigue>=50 && regular.fatigue<80);
  assert(heavy.fatigue>regular.fatigue);
});
