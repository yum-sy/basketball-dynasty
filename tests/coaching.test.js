import {signStartingFive} from './fixtures/match-roster.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {instructedAccuracy} from '../src/match.js';
import {exportSave,importSave} from '../src/storage.js';

const start=()=>command(createGame('legendary','BOS',917),'startMatch');

test('Live instructions apply to the changed side and timeouts double without stacking',()=>{
  let s=start();
  assert.equal(command(s,'tactics',s.tactics).match.instructions,undefined);
  s=command(s,'tactics',{tempo:1});
  assert.deepEqual(s.match.instructions,[1,0]);
  s=command(s,'timeout');
  s=command(s,'tactics',{defense:'2-3 Zone'});
  assert.deepEqual(s.match.instructions,[2,2]);
  s=JSON.parse(JSON.stringify(s));
  while(s.match.instructions.every(Boolean))s=command(s,'step');
  assert.deepEqual([...s.match.instructions].sort(),[0,2]);
  while(s.match.instructions.some(Boolean))s=command(s,'step');
  assert.deepEqual(s.match.instructions,[0,0]);
});

test('Timeout doubles the live improvement to scoring or stopping a typical shot',()=>{
  for(const side of [0,1]){
    const live=instructedAccuracy(.4,side,1)-.4;
    const timeout=instructedAccuracy(.4,side,2)-.4;
    assert(Math.abs(live-(side===0?.04:-.06))<1e-9);
    assert(Math.abs(timeout-2*live)<1e-9);
  }
});

test('career coaching allocates minutes by difficulty without modifying opponent cards',()=>{
  const open=level=>command(signStartingFive(createGame('career','DEN',2020,level)),'startMatch').match.sides[1];
  const easy=open('Easy'),hard=open('Hard');
  assert(easy.every(p=>p.minutes===20));
  assert.equal(hard.filter(p=>p.minutes>=32).length,5);
  for(const p of hard){
    const same=easy.find(other=>other.id===p.id);
    assert.equal(p.ovr,same.ovr);
    assert.deepEqual(p.attributes,same.attributes);
  }
});

test('career difficulty preserves the opening draw and only high-level coaches respond to results',async()=>{
  const {coachingAttention}=await import('../src/ai.js');
  let opening;
  for(const level of ['Easy','Normal','Hard','Legendary','Dynamic']){
    const state=createGame('career','CHI',567,level);
    const cards=command(state,'draw',{count:10}).pending.map(p=>p.id);
    if(!opening)opening=cards;
    assert.deepEqual(cards,opening);
    const low=coachingAttention({...state,wins:2,games:20}),high=coachingAttention({...state,wins:18,games:20});
    if(['Hard','Legendary','Dynamic'].includes(level))assert(high>low);
    else assert.equal(high,low);
  }
});

test('Legendary career alumni use a real same-franchise card under both payroll limits',async()=>{
  const {poolFor,recruitFranchiseAlumnus,snapshot}=await import('../src/league.js');
  const {economy}=await import('../data/economy.js');
  const s=createGame('career','ATL',678,'Legendary');
  const card=poolFor('BOS').toSorted((a,b)=>b.ovr-a.ovr)[0];
  const base=snapshot(card,s,2);
  Object.assign(base,{ovr:card.ovr-4,id:'prior-version',salary:base.salary-3});
  const roster=[base];
  recruitFranchiseAlumnus(s,'BOS',roster,base.salary,card.year+1);
  assert(roster[0].salary<=base.salary);
  roster[0]=base;
  recruitFranchiseAlumnus(s,'BOS',roster,180,card.year+1);
  assert.equal(roster[0].id,card.id);
  assert(roster[0].salary-base.salary<=150*economy.alumniPayrollShare);
  assert.deepEqual(roster[0].attributes,card.attributes);
});

test('recovery support changes postgame fatigue while preserving the player card',async()=>{
  const {afterGame}=await import('../src/health.js');
  const base=command(createGame('career','BOS',212),'emergency');
  const fatigue=[];
  for(const level of ['Easy','Normal','Hard','Legendary']){
    const s=structuredClone(base);
    s.difficulty=level;
    const p=s.roster[0],ratings={...p.attributes};
    p.fatigue=40;
    afterGame(p,s,34,true);
    fatigue.push(p.fatigue);
    assert.deepEqual(p.attributes,ratings);
  }
  assert(fatigue[0]<fatigue[1] && fatigue[1]<fatigue[2]);
  assert.equal(fatigue[2],fatigue[3]);
});

test('a sideline call plays the selected set once, survives a save and leaves the game plan alone',()=>{
  const base=start(), {ball}=base.match;
  const options=['Five Out','Full Court Press'];
  const original=structuredClone(base.tactics);
  let s=command(base,'callPlay',{side:0,tactic:'Isolation'});
  for(const side of [0,1])s=command(s,'callPlay',{side,tactic:options[side]});
  assert.equal(s.rng,base.rng);
  assert.equal(s.familiarity,base.familiarity);
  assert.equal(base.match.playCalls,undefined);
  const live=command(s,'step');
  const restored=command(importSave(exportSave(s)),'step');
  assert.deepEqual(live.match.last,restored.match.last);
  assert.equal(live.rng,restored.rng);
  assert.deepEqual(live.tactics,original);
  const event=live.match.last;
  assert.equal(event.court.playCall,options[ball]);
  assert.equal(event.court[ball===0?'offense':'defense'],options[ball]);
  assert.equal(live.match.playCalls[ball],null);
  assert.equal(live.match.playCalls[1-ball],options[1-ball]);
  s=live;
  while(s.match.ball!==ball)s=command(s,'step');
  const next=command(s,'step').match.last;
  assert.equal(next.court.playCall,undefined);
  assert.equal(next.court[ball===0?'offense':'defense'],original[ball===0?'offense':'defense']);
  assert.throws(()=>command(s,'callPlay',{side:1,tactic:'Five Out'}));
  assert.throws(()=>command(s,'callPlay',{side:2,tactic:'Five Out'}));
});

test('a turnover exhausts a called play but preserves timeout preparation for the first shot',()=>{
  let s=command(createGame('legendary','BOS',9),'startMatch');
  const side=s.match.ball;
  s=command(s,'timeout');
  s=command(s,'callPlay',{side,tactic:'Full Court Press'});
  s=command(s,'step');
  assert.equal(s.match.last.type,'steal');
  assert.equal(s.match.last.court.playCall,'Full Court Press');
  assert.equal(s.match.last.court.instruction,undefined);
  assert.equal(s.match.playCalls[side],null);
  assert.equal(s.match.instructions[side],2);
  do { s=command(s,'step'); } while(s.match.instructions[side]!==0);
  assert.equal(s.match.last.side,side);
  assert.equal(s.match.last.court.playCall,undefined);
  assert.equal(s.match.last.court.instruction,2);
});

test('reaffirming the base play leaves odds and RNG identical to watching',()=>{
  for(const side of [0,1]){
    const s=start();
    s.match.ball=side;
    const tactic=side===0?s.tactics.offense:s.tactics.defense;
    const manual=command(command(s,'callPlay',{side,tactic}),'step');
    const watched=command(s,'step');
    const actual=structuredClone(manual.match.last);
    assert.equal(actual.court.playCall,tactic);
    delete actual.court.playCall;
    assert.equal(actual.court.instruction,undefined);
    assert.deepEqual(actual,watched.match.last);
    assert.equal(manual.rng,watched.rng);
  }
});

test('ordinary execution rewards each actual scheme once per side per period, even with alternating calls',()=>{
  let s=start();
  const calls=['Five Out','Post Up'].filter(t=>t!==s.tactics.offense);
  if(calls.length<2)calls.push('Isolation');
  const expected=new Set(calls), rewarded=[];
  for(let i=0;i<60 && s.match.quarter===1;i++){
    if(s.match.ball===0){
      const t=calls[i%2];
      s=command(s,'callPlay',{side:0,tactic:t});
    }
    s=command(s,'step');
    if(s.match.last.side===0 && s.match.last.court.instruction===1)
      rewarded.push(s.match.last.court.offense);
  }
  assert.deepEqual(new Set(rewarded),expected);
  assert.equal(rewarded.length,expected.size);
});

test('held play does not earn another bonus at a quarter break or after save and restore',()=>{
  let s=start(),count=0;
  const tactic=s.tactics.offense==='Five Out'?'Post Up':'Five Out';
  while(s.match.quarter<3){
    if(s.match.ball===0)s=command(s,'callPlay',{side:0,tactic});
    s=command(s,'step');
    if(s.match.last.side===0 && s.match.last.court.instruction===1)count++;
    if(s.match.quarter===2 && s.match.clock===720)s=importSave(exportSave(s));
  }
  assert.equal(count,1);
});

test('reversing edits cancels unspent ordinary coaching, repeated slider changes cannot farm the scheme, and timeout still works',()=>{
  let s=start();
  const original=s.tactics.tempo??0,alternate=original===1?-1:1;
  s=command(command(s,'tactics',{tempo:alternate}),'tactics',{tempo:original});
  assert.equal(s.match.instructions[0],0);
  s=command(s,'tactics',{tempo:alternate});
  while(!s.match.last?.court.instruction)s=command(s,'step');
  assert.equal(s.match.last.court.instruction,1);
  s=importSave(exportSave(s));
  s=command(s,'tactics',{tempo:original});
  assert.equal(s.match.instructions[0],0);
  s=command(s,'tactics',{outside:.5});assert.equal(s.match.instructions[0],0);
  s=command(s,'timeout');assert.deepEqual(s.match.instructions,[2,2]);
  s=command(s,'tactics',{outside:.7});assert.deepEqual(s.match.instructions,[2,2]);
});

test('a timeout protects familiarity while the new scheme is explained',()=>{
  const s=start();
  s.familiarity=50;
  const change={offense:s.tactics.offense==='Five Out'?'Post Up':'Five Out'};
  assert.equal(command(s,'tactics',change).familiarity,38);
  assert.equal(command(command(s,'timeout'),'tactics',change).familiarity,50);
});
