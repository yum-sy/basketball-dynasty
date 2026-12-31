import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {load,save,exportSave,importSave} from '../src/storage.js';

import {createGame,command} from '../src/game.js';
const base = createGame('career','ATL',41);
test('independent atomic slots, resume and stale-writer protection',async () => {
  assert.equal(await load(),null);
  await save(base);
  const other = await import('../src/storage.js?tab=other');
  await other.load();
  const next = command(base,'draw',{count:1});
  await save(next);
  await assert.rejects(other.save(base),/다른 창/);
  assert.deepEqual(await load(),next);
  await save({...base,mode:'legendary'});
  assert.deepEqual(await load(),next);
  assert.equal((await load('legendary')).mode,'legendary');
});
test('checksum, version rejection, v0 import',() => {
  const file = JSON.parse(exportSave(base));
  assert.deepEqual(importSave(JSON.stringify(file)),base);
  assert.throws(()=>importSave(JSON.stringify({...file,data:file.data+' '})));
  assert.throws(()=>importSave(JSON.stringify({...file,schemaVersion:999})));
  assert.deepEqual(importSave(JSON.stringify({game:file.game,profile:file.profile,schemaVersion:0,state:base})),base);
});

test('older slots remain unassigned and invalid season film references and style totals are rejected',()=>{
  assert.equal(importSave(exportSave(base)).coachStyle,undefined);
  for(const extra of [
    {coachStyle:'unavailable'},
    {history:[{coach:{id:'arc',hits:5,total:4}}]},
    {seasonCards:{'p:1':[null]}},
    {seasonCards:{'p:1':Array(2).fill({id:'a',team:'ATL',year:2020})}}
  ])assert.throws(()=>exportSave({...base,...extra}));
});
