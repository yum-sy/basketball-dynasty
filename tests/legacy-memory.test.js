import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame,inheritancePreview} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';
import {legacyMemory,heirChoices} from '../src/legacy-memory.js';

test('final duel uses the opponent and actual direction of the gap, not a favorite highlight',()=>{
  const s={mode:'legendary',phase:'ended',reason:'towerLoss',history:[{opponentYear:1986}],
    identity:{id:'motion',level:2},lastMatch:{opponent:'BOS',score:[89,106],box:[{a:{reb:45,tov:18}},{b:{reb:31,tov:10}}]}};
  const {lastDuel}=legacyMemory(s);
  assert.deepEqual(lastDuel,{team:'BOS',year:1986,score:[89,106],identity:{id:'motion',level:2},contrast:{key:'tov',values:[18,10]}});
  s.lastMatch.score.reverse();
  s.reason='clear';
  assert.deepEqual(legacyMemory(s).lastDuel.contrast,{key:'reb',values:[45,31]});
  assert.deepEqual(lastDuel.score,[89,106]);
  s.lastMatch.forfeitSide=0;
  assert.deepEqual(legacyMemory(s).lastDuel.contrast,{key:'forfeit',side:0});
  assert.deepEqual(legacyMemory({...s,mode:'career'}),{});
});

test('last reward recipient stays visible and the final opponent survives inheritance and reload',()=>{
  let s=createGame('legendary','DEN',11);
  const claim=()=>s=command(s,'reward',{choice:s.reward.offers.find(k=>!k.endsWith('Draw'))});
  for(let i=0;i<82;i++){s=command(s,'skip');claim();}
  s=command(s,'enterTower');
  while(s.phase==='tower'){s=command(s,'skip');claim();}
  const target=s.roster.at(-1);
  s.finalTraining={id:target.id,category:'exchange',gains:{passing:.5}};
  const before=exportSave(s);
  const picks=heirChoices(s,inheritancePreview);
  assert.equal(picks[0].player.id,target.id);
  assert.equal(new Set(picks.map(p=>p.player.id)).size,3);
  assert.deepEqual(picks[0].next,inheritancePreview(s,target.id));
  assert.equal(exportSave(s),before);
  const next=importSave(exportSave(command(s,'inherit',{id:target.id})));
  const duel=next.seasons.at(-1).lastDuel;
  assert.equal(duel.team,s.lastMatch.opponent);
  assert.deepEqual(duel.score,s.lastMatch.score);
  assert.equal(duel.year,s.history.at(-1).opponentYear);
});

test('season and final leaders survive player replacement without inflating the winning streak',async()=>{
  const {runLeaders}=await import('../src/legacy-memory.js');
  const a={name:'A',pts:32},b={name:'B',pts:1000};
  const result=runLeaders({history:[true,false,true,true].map(won=>({won})),
    seasonRecords:{a,b},lastMatch:{box:[{a}]}});
  assert.deepEqual(result,{longest:2,scorer:b,last:a});
});
