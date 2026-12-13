import {signStartingFive} from './fixtures/match-roster.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {updateSpecial,specialOptions} from '../src/special.js';
test('special recruitment windows persist and rotate unlocked themes in order',()=>{
  let s=signStartingFive(createGame('career','BOS',88));
  s=command(s,'skip');
  delete s.special;s.achievements=['어시스트 12개','리그 우승'];
  updateSpecial(s);assert.equal(specialOptions(s).remaining,50);assert.equal(s.special.queue[0],'mvp');
  for(let n=0;n<50;n++)updateSpecial(s,true);
  assert.equal(s.special.active.id,'mvp');assert.equal(specialOptions(s).remaining,50);
  assert(specialOptions(s).pool.every(p=>p.awards.includes('mvp')));
  assert(s.special.eligibleAt.playmakers>=80);
  assert.equal(specialOptions(createGame('legendary')),null);
});
