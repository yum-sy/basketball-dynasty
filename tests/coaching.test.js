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
