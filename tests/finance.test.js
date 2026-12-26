import {signStartingFive} from './fixtures/match-roster.js';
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

test('playoff ticket receipts follow seed and game number in each series',async()=>{
  const {setOpponent}=await import('../src/league.js');
  const s=createGame('career','ATL',8);
  s.phase='playoffs';
  for(const round of [1,4])for(const higher of [true,false]){
    s.table.ATL.w=higher?25:18;s.table.BOS.w=higher?18:25;
    const series={a:'BOS',b:'ATL',aw:0,bw:0};
    s.playoffs={round,series:[series]};
    const venues=round===4?[true,true,false,false,true]:[true,false,true];
    for(const [i,topHome] of venues.entries()){
      series.aw=Math.floor(i/2);series.bw=i-series.aw;
      setOpponent(s);
      assert.equal(s.opponent,'BOS');
      assert.equal(s.home,higher===topHome);
      const tickets=s.finance?.tickets??0;
      bookGame(s,true,true);
      assert.equal(s.finance.tickets>tickets,s.home);
    }
  }
});

test('all franchises get fourteen or fifteen home gates in a full regular season',()=>{
  const s=createGame('career','ATL',88);
  for(const team of Object.keys(s.table)){
    const count=s.calendar.filter(round=>round.some(([home])=>home===team)).length;
    assert([14,15].includes(count),team+' has '+count+' home games');
  }
});

test('recruitment spends the payroll floor allowance before adding cash costs',()=>{
  const s=createGame('career','ATL',12);
  s.roster=[{salary:90,ovr:75}];
  assert.equal(gameCostChange(s,10),0);
  assert.equal(gameCostChange(s,20),5/29);
  bookGame(s,false);
  assert.equal(s.finance.minimum,-15/29);
  assert.equal(s.finance.operations,-15/29);
});

test('opening-season opponents keep their franchise roster and contracts for a playoff rematch',()=>{
  const first=command(signStartingFive(createGame('career','ATL',77)),'startMatch');
  const team=first.opponent;
  const roster=first.aiRosters[team];
  assert(roster.every(p=>p.team===team));
  assert.deepEqual(first.match.sides[1].map(p=>p.id),roster.map(p=>p.id));
  const checkpoint=JSON.parse(JSON.stringify(first));
  checkpoint.phase='playoffs';
  checkpoint.match=null;
  checkpoint.playoffs={round:1,series:[{a:'ATL',b:team,aw:0,bw:0}]};
  const rematch=command(checkpoint,'startMatch');
  assert.equal(rematch.serial,checkpoint.serial);
  assert.deepEqual(rematch.match.sides[1].map(p=>[p.id,p.salary]),roster.map(p=>[p.id,p.salary]));
});

test('a long break resolves financial recovery and the bankruptcy deadline in chronological order',async()=>{
  const {financialClock}=await import('../src/finance.js');
  for(const [positiveDays,ended] of [[20,true],[80,false],[85,false]]){
    const s=createGame('career','MEM',72);
    Object.assign(s,{day:720,crisisDay:0,money:8,positiveDays});
    financialClock(s,75);
    assert.equal(s.phase==='ended',ended);
    assert.equal(s.day,ended?730:795);
    assert.equal(s.positiveDays,ended?30:0);
    assert.equal(s.crisisDay,ended?0:null);
  }
});

test('career review uses the user series and current season even after AI completes the bracket',async()=>{
  const {careerPlayoffResult}=await import('../src/league.js');
  const s=createGame('career','CHI',5);
  s.history=[{season:s.season-1,phase:'playoffs',opponent:'BOS',won:true}];
  assert.deepEqual(careerPlayoffResult(s),{round:0,series:undefined,champion:false});
  for(const [opponent,results] of [['ATL',[true,true]],['BOS',[false,true,false]]]){
    for(const won of results)s.history.push({season:s.season,phase:'playoffs',opponent,won});
  }
  s.champion='OKC';
  assert.deepEqual(careerPlayoffResult(s),{round:2,series:{opponent:'BOS',wins:1,losses:2},champion:false});
});

test('offseason bankruptcy closes the finished season before issuing new contracts and coins',()=>{
  const s=command(createGame('career','MEM',72),'emergency');
  Object.assign(s,{phase:'offseason',season:2022,champion:'BOS',day:1020,crisisDay:325,money:4,positiveDays:20});
  const next=command(s,'nextSeason');
  assert.equal(next.phase,'ended');
  assert.equal(next.reason,'bankruptcy');
  assert.equal(next.day,1055);
  assert.equal(next.season,s.season);
  assert.equal(next.seasons.at(-1).champion,'BOS');
  assert.equal(next.roster[0].years,s.roster[0].years);
  assert.equal(next.coins,s.coins);
});

test('club investment budget prices only actual remaining home games and honors repeater tax',async()=>{
  const {investmentPlan}=await import('../src/finance.js');
  const s=createGame('career','ATL',217);
  const opening=investmentPlan(s);
  assert.equal(opening.key,'stadium');
  assert.equal(opening.breakEven,9);
  const expanded=command(s,'upgrade',{key:'stadium'});
  assert(Math.abs(investmentPlan(expanded).projected-opening.after)<1e-8);
  s.round=28;
  s.roster=[{salary:180,ovr:90,injury:1}];
  s.taxStreak=2;
  const one=investmentPlan(s);
  assert.equal(one.games,1);
  assert.equal(one.key,'medical');
  s.home=one.home===1;
  bookGame(s,false);
  assert(Math.abs(one.projected-s.money)<1e-8);
  s.phase='offseason';
  assert.equal(investmentPlan(s).projected,s.money);
  s.money=1;
  assert.equal(investmentPlan(s).key,undefined);
});
