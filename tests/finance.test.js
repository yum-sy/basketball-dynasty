import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {players} from '../src/data.js';
import {bookGame,recruitmentBudget,gameCostChange,currentTax,planClub} from '../src/finance.js';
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

test('only the roster for each game is charged, including taxed playoff payroll',()=>{
  const s=createGame('career','ATL',12);
  s.roster=[{salary:145,ovr:75}];
  bookGame(s,true);
  const marginal=gameCostChange(s,20);
  s.roster=[{salary:165,ovr:75}];
  bookGame(s,false);
  const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-9);
  close(s.finance.salary,-(145+165)/29);
  close(s.finance.tax,-22.5/29);
  close(marginal,(20+22.5)/29);
  bookGame(s,false,true);
  close(s.finance.postseason,-(165+22.5)/29);
  close(s.finance.salary,-(145+165)/29);
});
test('an offseason veteran signing reaches the next opening day on a one-year deal',()=>{
  const s=createGame('career','ATL',12);
  s.phase='offseason';s.pending=[players.find(p=>p.version==='VETERAN')];
  const signed=command(s,'sign');
  const veteran=signed.roster[0];
  assert.throws(()=>command(signed,'renew',{id:veteran.id,years:4}));
  const next=command(JSON.parse(JSON.stringify(signed)),'nextSeason');
  assert.equal(next.roster.find(p=>p.id===veteran.id).years,1);
  assert.equal(next.finance.salary??0,0);
});

test('scouting budget scales unrounded tax-inclusive changes by remaining games',()=>{
  const s=createGame('career','ATL',8);
  s.games=10;s.roster=[{salary:165}];s.taxStreak=2;
  const saving=recruitmentBudget(s,-20);
  assert.equal(saving.max,19);
  assert(Math.abs(saving.longTotal+(20+22.5*1.25)*19/29)<1e-9);
  s.phase='playoffs';s.playoffs={round:2,series:[{a:'BOS',b:'ATL',aw:1,bw:0}]};
  const playoff=recruitmentBudget(s,10);
  assert.deepEqual([playoff.min,playoff.max],[1,10]);
  s.phase='offseason';
  assert.equal(recruitmentBudget(s,10).longTotal,0);
});
