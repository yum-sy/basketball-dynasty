import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame,rewardOffers} from '../src/game.js';
import {matchBrief,preparedOutside} from '../src/match-prep.js';
import {exportSave,importSave} from '../src/storage.js';

test('declined briefs cool down across reloads, a quiet night keeps the opponent report',()=>{
  let s=createGame('legendary','BOS',194);
  const offered=matchBrief(s);
  assert.equal(offered.plan,'matchup');
  s=command(s,'skip');
  s=command(s,'reward',{choice:rewardOffers(s.reward).find(type=>!type.endsWith('Draw'))});
  s=importSave(exportSave(s));
  assert.deepEqual(s.lastMatch.prepOffers,['matchup']);
  assert.notEqual(matchBrief(s).plan,offered.plan);
  // A neutral last game, no tired player and a recent matchup.
  for(const p of s.roster){p.condition=100;p.fatigue=0;}
  s.lastMatch.box=[{a:{threeAtt:31,threeMade:12,fga:84,tov:8,reb:32,oreb:6}},{b:{oreb:4}}];
  const quiet=matchBrief(s);
  assert.equal(quiet.plan,'report');
  assert.equal(quiet.player,null);
  assert(quiet.threat.id);
  assert.throws(()=>command(s,'prepareMatch',{selected:true}));
  assert(command(s,'skip').lastMatch.done);
});

test('early relief moves eight target minutes for one fixture, not the saved rotation',()=>{
  const s=command(createGame('legendary','BOS',195),'rotationStrategy',{strategy:'deep'});
  s.lastMatch={box:[{},{}]};
  const tired=s.roster[0];
  tired.condition=61;tired.fatigue=65;
  const brief=matchBrief(s),reserve=brief.player.id;
  assert.equal(brief.plan,'spark');
  const base=command(s,'startMatch'),live=command(command(s,'prepareMatch',{selected:true}),'startMatch');
  const target=(state,id)=>state.match.sides[0].find(p=>p.id===id).minutes;
  assert.equal(target(live,tired.id),target(base,tired.id)-8);
  assert.equal(target(live,reserve),target(base,reserve)+8);
  assert.deepEqual(base.roster,live.roster);
  const a=command(base,'skip'),b=command(live,'skip');
  assert(b.lastMatch.box[0][tired.id].seconds<a.lastMatch.box[0][tired.id].seconds);
  assert(b.roster.find(p=>p.id===tired.id).fatigue<a.roster.find(p=>p.id===tired.id).fatigue);
  assert.equal(b.lastMatch.prepResult.minutesDown,8);
  assert.deepEqual(b.roster.map(p=>p.minutes),s.roster.map(p=>p.minutes));
});

test('inside plan needs a cold perimeter and only shifts its finisher while the coach is silent',()=>{
  const s=createGame('legendary','BOS',195);
  const line={threeAtt:50,threeMade:23,fga:84};
  s.lastMatch={box:[{a:line},{}]};
  assert.notEqual(matchBrief(s).plan,'inside');
  line.threeMade=14;
  const b=matchBrief(s);
  assert.equal(b.plan,'inside');
  const m={prep:{plan:b.plan,playerId:b.player.id},quarter:1,clock:570,active:[[b.player.id]]};
  const tactics={outside:.5};
  assert.equal(preparedOutside(m,0,tactics,null,b.player.id),-1);
  assert.equal(preparedOutside(m,0,tactics,null,'someone else'),.5);
  assert.equal(preparedOutside(m,0,tactics,'Five Out',b.player.id),.5);
  m.quarter=2;
  assert.equal(preparedOutside(m,0,tactics,null,b.player.id),.5);
});
