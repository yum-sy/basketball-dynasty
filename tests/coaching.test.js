import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {instructedAccuracy} from '../src/match.js';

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
  const open=level=>command(createGame('career','DEN',2020,level),'startMatch').match.sides[1];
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
