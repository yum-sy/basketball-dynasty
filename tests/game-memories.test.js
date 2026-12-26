import test from 'node:test';
import assert from 'node:assert/strict';
import {matchMemory,nextChallenge} from '../src/game-memories.js';
import {createGame,command} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';

const fixture=()=>({
  sides:[[{id:'guard',identityId:'guard',name:'Home guard'}]],
  box:[{guard:{seconds:80,pts:8,reb:1,ast:1}}],
  starters:[['other']],
  events:[{side:0,playerId:'guard',clock:9,quarter:4,score:[100,99],points:3}]
});
test('only the last unbroken lead counts as a winner; forfeit and tied shots never qualify',()=>{
  const m=fixture();
  const s={records:{}};
  assert.equal(matchMemory(s,m,true).kind,'winner');
  assert.equal(matchMemory(s,m,true).bench,true);
  m.events.push({side:1,quarter:4,clock:4,score:[100,100],points:1});
  assert.equal(matchMemory(s,m,true),null);
  m.events.push({side:0,playerId:'guard',clock:0,quarter:4,score:[102,100],points:2});
  assert.equal(matchMemory(s,m,true).clock,0);
  m.forfeitSide=1;
  assert.equal(matchMemory(s,m,true),null);
});
test('personal highs and triples are supported by the player stat line',()=>{
  const m=fixture();
  m.events=[];
  const s={records:{guard:{high:32}}};
  m.box[0].guard.pts=31;
  assert.equal(matchMemory(s,m,false),null);
  m.box[0].guard.pts=33;
  assert.equal(matchMemory(s,m,false).value,33);
  Object.assign(m.box[0].guard,{reb:11,ast:12});
  assert.deepEqual(matchMemory(s,m,false).line,[['pts',33],['reb',11],['ast',12]]);
});
test('the best play survives a legendary restart, and the next goal follows the personal best',()=>{
  const s=createGame('legendary','DEN',8);
  s.phase='ended';
  s.reason='towerLoss';
  s.floor=6;
  s.history.push({memory:matchMemory(s,fixture(),true),opponent:'ATL',score:[100,99]});
  const next=importSave(exportSave(command(s,'inherit')));
  assert.deepEqual(next.seasons[0].moment,s.history[0]);
  assert.deepEqual(nextChallenge(next),{kind:'floor',value:7});
  next.floor=15;
  assert.deepEqual(nextChallenge(next),{kind:'clear'});
  next.reason='clear';
  assert.deepEqual(nextChallenge(next),{kind:'repeat',value:2});
});
test('a comeback requires an actual absence on the same team this season',()=>{
  const m=fixture();
  m.events=[];
  const prior=fixture();
  prior.sides[0][0].injury=1;
  const s={season:2020,history:[{season:2020}],lastMatch:prior,records:{}};
  assert.equal(matchMemory(s,m,true),null);
  prior.box[0].guard.seconds=0;
  assert.equal(matchMemory(s,m,true).kind,'return');
  s.season++;
  assert.equal(matchMemory(s,m,true),null);
});
