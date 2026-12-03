import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame,previewTraining} from '../src/game.js';
import {assemble} from '../src/league.js';

function club(){
  const s=createGame('career','BOS',23);
  s.roster=assemble(s,s.team,s.season);
  return s;
}
test('Training forecasts every affected rating and workload without changing the save',()=>{
  const s=club(),original=structuredClone(s);
  for(const category of ['general','shooting','defense','tactics','recovery']){
    const options={category,team:true,intensity:'normal'};
    const expected=previewTraining(s,options);
    assert.deepEqual(s,original);
    const after=command(s,'train',options);
    assert.deepEqual(after.lastTraining,expected);
    assert(after.lastTraining.players.length===s.roster.length);
    for(const row of after.lastTraining.players){
      const updated=after.roster.find(p=>p.id===row.id);
      assert.equal(row.after.ovr,updated.ovr);
      assert.equal(row.after.fatigue,updated.fatigue);
      for(const [key,value] of Object.entries(row.after.attributes))assert.equal(value,updated.attributes[key]);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(after)).lastTraining,after.lastTraining);
  }
});
test('Team training skips completed and injured players and recovery allows injury treatment',()=>{
  const s=club();
  s.roster[0].trainedAt=s.trainingDay;
  s.roster[1].injury=2;
  Object.assign(s.roster[1].health,{kind:'moderate',daysRemaining:11});
  s.roster[2].fatigue=80;
  const options={team:true};
  const forecast=previewTraining(s,options);
  assert.equal(forecast.players.length,s.roster.length-3);
  const recovery=command(s,'train',{...options,category:'recovery'}).lastTraining;
  assert.equal(recovery.players.length,s.roster.length-1);
  const injured=recovery.players.find(p=>p.id===s.roster[1].id);
  assert.equal(injured.before.injuryDays,11);
  assert.equal(injured.after.injuryDays,10);
  assert.equal(injured.after.injury,1);
  const fatigued=recovery.players.find(p=>p.id===s.roster[2].id);
  assert.equal(fatigued.after.fatigue,68);
});
test('High-load preview does not expose the medical roll but the actual report includes an incident',()=>{
  const s=club();
  const player=s.roster[0];
  player.fatigue=55;
  s.rng=1972;
  while(((Math.imul(s.rng,1664525)+1013904223)>>>0)/4294967296>=.007)s.rng++;
  const options={id:player.id,intensity:'high',category:'physical'};
  const preview=previewTraining(s,options);
  assert.equal(preview.players[0].after.injury,0);
  assert(preview.players[0].after.durability<preview.players[0].before.durability);
  const actual=command(s,'train',options);
  assert(actual.lastTraining.players[0].after.injury>0);
  assert.equal(actual.lastTraining.players[0].after.injury,actual.roster[0].injury);
});
