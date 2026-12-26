import {signStartingFive} from './fixtures/match-roster.js';
import test from 'node:test';
import {decisionEffect} from '../src/events.js';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
test('career offers actionable events and preserves the old checkpoint on failed choice',()=>{
  let s=signStartingFive(createGame('career','ATL',39));
  for(let i=0;i<3;i++)s=command(s,'skip');
  assert(s.event.title.length);
  assert.throws(()=>command(s,'event',{choice:'invalid'}));
  const prior=s.event;
  const message=decisionEffect(s,'accept');
  const after=command(s,'event',{choice:'accept'});
  assert.equal(s.event,prior);
  assert.equal(after.event,null);
  assert(after.news.at(-1).includes(prior.title));
  assert(after.news.at(-1).endsWith(message));
});
test('emergency signing chooses position and staff changes replace previous assignments',()=>{
  let s=command(createGame('career','ATL',5),'emergency',{pos:'C'});
  assert.equal(s.roster[0].pos,'C');assert.equal(s.money,149.75);
  s=command(s,'coach',{role:'head',profile:'prospect'});
  s=command(s,'coach',{role:'head',profile:'morale'});
  assert.deepEqual(s.coachProfiles,{head:'morale'});assert.equal(s.money,145.75);
  s=command(s,'release',{id:s.roster[0].id});assert.equal(s.roster.length,0);
});
