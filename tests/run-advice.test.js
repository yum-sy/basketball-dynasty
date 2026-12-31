import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame} from '../src/game.js';
import {legendOdds} from '../src/legend-rosters.js';
import {shotHint,routePair,rivalMemory} from '../src/run-advice.js';
import {exportSave,importSave} from '../src/storage.js';

test('previewing a route is free and respects unavailable players and zero minutes',()=>{
  const s=createGame('legendary','DEN',11);
  const pool=legendOdds(s.opponent,s.opponentYear);
  const first=routePair(s,pool);
  assert.notEqual(first.a.id,first.b.id);
  first.a.injury=3;
  first.b.minutes=0;
  const before=structuredClone(s);
  const pair=routePair(s,pool,first);
  for(const p of [pair.a,pair.b,shotHint(s,'threeMade'),shotHint(s,'two')]){
    assert.notEqual(p.id,first.a.id);
    assert.notEqual(p.id,first.b.id);
  }
  assert.deepEqual(s,before);
});

test('rival reads credit actual field goals by scorer and scheme and survive reload',()=>{
  const s=command(createGame('legendary','DEN',11),'skip');
  const saved=importSave(exportSave(s));
  const play=saved.history[0].rivalPlay;
  const m=s.lastMatch;
  const scorer=m.sides[1].find(p=>p.name===play.name);
  const pts=m.events.filter(e=>e.side===1&&e.playerId===scorer.id&&e.court?.offense===play.offense&&e.points>=2&&e.type!=='free').reduce((n,e)=>n+e.points,0);
  assert.equal(play.points,pts);
  assert.ok(pts>0);
  assert.deepEqual(rivalMemory({...m,forfeitSide:0}),{});
  assert.deepEqual(rivalMemory({}),{});
});
