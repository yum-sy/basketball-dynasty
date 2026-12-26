import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {runRule,rivalTeam,freshDuo} from '../src/run-rules.js';
import {gameGoal,settleRunGoal} from '../src/tower-goals.js';
import {scoutCost} from '../src/run-plan.js';
import {setOpponent} from '../src/league.js';
import {exportSave,importSave} from '../src/storage.js';

test('new run goals pay a second stamp on two themed cards without repricing an older save',()=>{
  const s=createGame('legendary','DEN',14);
  assert.equal(runRule(createGame('career','DEN',14)),null);
  const old=structuredClone(s);
  delete old.runRulesVersion;
  const deck=s=>Array.from({length:9},(_,games)=>gameGoal({...s,games}));
  const next=deck(s),legacy=deck(old);
  assert.deepEqual(next.map(x=>x.key),legacy.map(x=>x.key));
  assert.equal(legacy.find(x=>x.key==='bench').target,30);
  assert.equal(next.find(x=>x.key==='bench').target,35);
  assert.deepEqual(next.filter(x=>x.stamps===2).map(x=>x.key).sort(),[...runRule(s).keys].sort());
  const earned=next.find(x=>x.stamps===2);
  earned.hit=true;
  settleRunGoal(s,earned,true);
  assert.equal(s.stamps,2);
  s.stamps=5;
  settleRunGoal(s,earned,true);
  assert.equal(s.stamps,6);
  assert.equal(earned.gain,1);
  assert.equal(s.rng,old.rng);
});

test('only a real credited three-assist pair cuts the next scouting bill; old pair expires',()=>{
  let s=createGame('legendary','BOS',101);
  for(let i=0;i<20;i++){
    s=command(s,'skip');
    if(freshDuo(s))break;
    s=command(s,'reward',{choice:'draw'});
    s=command(s,'sign',{action:'pass'});
  }
  const duo=freshDuo(s);
  assert.ok(duo);
  const counts={};
  for(const e of s.lastMatch.events)if(e.side===0&&e.points&&e.assistId){
    const key=[e.assistId,e.playerId].map(id=>s.lastMatch.sides[0].find(p=>p.id===id).identityId).join('>');
    counts[key]=(counts[key]??0)+1;
  }
  assert.equal(counts[duo.key],duo.count);
  assert.equal(Math.max(...Object.values(counts)),duo.count);
  s=command(s,'reward',{choice:'draw'});
  s=command(s,'sign',{action:'pass'});
  s.stamps=1;
  const saved=importSave(exportSave(s));
  assert.equal(scoutCost(saved),1);
  const paid=command(saved,'scoutOpponent');
  assert.equal(paid.stamps,0);
  assert.throws(()=>command(paid,'scoutOpponent'));
  paid.history.push({phase:'tower'});
  assert.equal(scoutCost(paid),2);
});

test('a past tower loss can surface as a rematch route and rewards one revenge win',()=>{
  const s=createGame('legendary','ATL',93);
  for(let i=41;i<81;i++){
    s.games=i;
    const trial=structuredClone(s);
    setOpponent(trial);
    if(trial.alternate){
      s.seasons=[{result:'towerLoss',lastDuel:{team:trial.alternate.team}}];
      setOpponent(s);
      break;
    }
  }
  assert.equal(s.alternate.team,rivalTeam(s));
  const rematch=command(s,'changeOpponent');
  const g={hit:false};
  settleRunGoal(rematch,g,false);
  assert.equal(rematch.stamps??0,0);
  settleRunGoal(rematch,g,true);
  assert.equal(rematch.stamps,1);
  assert.equal(rivalTeam(rematch),null);
  settleRunGoal(rematch,{hit:false},true);
  assert.equal(rematch.stamps,1);
});
