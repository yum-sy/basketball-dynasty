import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame,previewTraining} from '../src/game.js';
import {assemble} from '../src/league.js';
import {random} from '../src/rules.js';
import {trainingChance} from '../src/training.js';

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
    assert.deepEqual(after.lastTraining.players.map(p=>p.id),expected.players.map(p=>p.id));
    assert.deepEqual(command(JSON.parse(JSON.stringify(original)),'train',options).lastTraining,after.lastTraining);
    if(category==='tactics' || category==='recovery')assert.deepEqual(after.lastTraining,expected);
    for(const row of after.lastTraining.players){
      const forecast=expected.players.find(p=>p.id===row.id);
      assert.equal(row.chance,forecast.chance);
      assert.deepEqual(row.before,forecast.before);
      if(row.outcome==='success')assert.deepEqual(row.after,forecast.after);
      if(row.outcome==='failure')assert.deepEqual(row.after.attributes,row.before.attributes);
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
  assert.deepEqual(forecast.players.map(row=>row.id),s.roster.slice(3).filter(p=>trainingChance(p,"general")>0).map(p=>p.id));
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
  s.rng=0;
  while(true){
    const probe={rng:s.rng};
    if(random(probe)>=trainingChance(player,'physical','high') && random(probe)<.007)break;
    s.rng++;
  }
  const options={id:player.id,intensity:'high',category:'physical'};
  const preview=previewTraining(s,options);
  assert.equal(preview.players[0].after.injury,0);
  assert(preview.players[0].after.durability<preview.players[0].before.durability);
  const actual=command(s,'train',options);
  assert.equal(actual.lastTraining.players[0].outcome,'failure');
  assert(actual.lastTraining.players[0].after.injury>0);
  assert.equal(actual.lastTraining.players[0].after.injury,actual.roster[0].injury);
});

test('Failure spends the session and workload; a capped player spends nothing in a team session',()=>{
  const s=club(),[active,capped]=s.roster;
  capped.potential=capped.ovr;
  const options={category:'shooting',intensity:'normal',team:true};
  // For this fixed opening roster, choose a seed whose first attempt fails.
  s.rng=0xffff;
  while(random({rng:s.rng})<trainingChance(active,'shooting','normal'))s.rng++;
  const next=command(s,'train',options);
  const receipt=next.lastTraining.players.find(p=>p.id===active.id);
  assert.equal(receipt.outcome,'failure');
  assert(receipt.after.fatigue>receipt.before.fatigue);
  assert.deepEqual(receipt.after.attributes,receipt.before.attributes);
  assert.equal(next.roster[0].trainedAt,s.trainingDay);
  assert.equal(next.roster[0].growth,active.growth);
  assert.deepEqual(next.roster[0].specialization,active.specialization);
  assert.throws(()=>command(next,'train',{id:active.id}));
  assert.deepEqual(next.roster[1],capped);
  assert(!next.lastTraining.players.some(p=>p.id===capped.id));
  assert(next.lastTraining.players.some(p=>p.outcome==='success'));
  assert(command(next,'train',{category:'recovery',id:capped.id}).lastTraining.players.length===1);
});
test('Development odds decline with high ratings, little room, fatigue and intensity',()=>{
  const p=club().roster[0];
  const young={...p,ovr:75,potential:99,fatigue:0};
  const elite={...p,ovr:98,potential:99,fatigue:0};
  assert(trainingChance(young,'general')>trainingChance(elite,'general'));
  assert(trainingChance(elite,'general')<.20);
  assert(trainingChance(young,'general','low')>trainingChance(young,'general','high'));
  assert(trainingChance({...young,fatigue:60},'general')<trainingChance(young,'general'));
});
