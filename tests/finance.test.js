import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {currentTax,planClub} from '../src/finance.js';
test('career ledger reconciles cash and separates the market from fan approval',()=>{
  let s=createGame('career','ATL',88);
  for(let i=0;i<5;i++)s=command(s,'emergency');
  const opening=s.money;
  s=command(s,'skip');
  const total=Object.values(s.finance).reduce((a,b)=>a+b,0);
  assert(Math.abs(s.money-opening-total)<.00001);
  assert(s.fanbase!==s.fans);
  assert.equal(currentTax({...s,taxStreak:2},180),75);
  assert.equal(currentTax(s,180),60);
});
test('a distressed AI franchise cuts its budget while remaining in the league',()=>{
  const s=createGame('career','ATL',8);
  s.aiAccounts={BOS:{cash:-150}};
  assert.equal(planClub(s,'BOS',[{salary:45,ovr:80,age:32}]).strategy,'recovery');
  assert(s.aiAccounts.BOS.budget<150);
});
