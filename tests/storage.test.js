import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {load,save,exportSave,importSave} from '../src/storage.js';

const base = {mode:'career',team:'A',roster:[],history:[],season:2020,games:0,phase:'regular',rng:41};
test('independent atomic slots, resume and stale-writer protection',async () => {
  assert.equal(await load(),null);
  await save(base);
  const other = await import('../src/storage.js?tab=other');
  await other.load();
  const next = {...base,games:1,rng:42,pending:[{id:'chosen'}]};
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
  assert.deepEqual(importSave(JSON.stringify({game:file.game,schemaVersion:0,state:base})),base);
});
