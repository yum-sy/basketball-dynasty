import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
test('career offers actionable events and preserves the old checkpoint on failed choice',()=>{
  let s=createGame('career','ATL',39);
  for(let i=0;i<3;i++)s=command(s,'skip');
  assert(s.event.title.length);
  assert.throws(()=>command(s,'event',{choice:'invalid'}));
  const prior=s.event;
  const after=command(s,'event',{choice:'accept'});
  assert.equal(s.event,prior);
  assert.equal(after.event,null);
  assert(after.news.at(-1).includes(prior.title));
});
