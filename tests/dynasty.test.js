import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';
import {settleDynasty} from '../src/dynasty.js';

test('second sets count whole possessions and need a fresh drought after cooldown',()=>{
  for(const final of [false,true]){
    const m={bossTier:final?15:14,rivalStyle:'triangle',opponent:'CHI',rivalYear:1996};
    const play=(points=0,end=true)=>{
      m.last={points,side:1};settleDynasty(m,end);
    };
    play(2,false);play(1,false);play(1);
    for(let i=1;i<(final?4:5);i++)play();
    assert.equal(m.dynasty.left,0);
    play();
    assert.equal(m.dynasty.left,final?9:6);
    play(0,false);
    for(let i=0;i<(final?9:6);i++)play();
    assert.equal(m.dynasty.cooldown,final?5:7);
    for(let i=0;i<8+(final?0:3);i++)play();
    assert.equal(m.dynasty.left,0);
    play();
    assert.equal(m.dynasty.plan,'post');
    assert.ok(m.dynasty.left);
  }
});

test('final scouting forgets a streak after a changed play',()=>{
  const m={bossTier:15,rivalStyle:'triangle'};
  for(const offense of ['A','A','A','B']){
    m.last={side:0,court:{offense}};
    settleDynasty(m,true);
    if(offense==='B')assert.equal(m.dynasty.read,1);
  }
});

test('mid-switch save replays exactly and old matches stay on original rules',()=>{
  const start=command({...createGame('legendary','DEN',11),phase:'tower',games:82,opponent:'CHI',opponentYear:1996,floor:15},'startMatch');
  const full=command(start,'skip');
  const index=full.lastMatch.events.findIndex(e=>e.court.rivalSwitch);
  assert.ok(index>0);
  const mid=command(start,'step',{count:index+1});
  assert.equal(mid.match.dynasty.plan,'post');
  const restored=command(importSave(exportSave(mid)),'skip');
  assert.equal(restored.rng,full.rng);
  assert.deepEqual(restored.lastMatch.events,full.lastMatch.events);
  delete start.match.bossTier;
  assert.ok(command(start,'skip').lastMatch.events.every(e=>!e.court.rivalPlan&&!e.court.rivalRead));
});
