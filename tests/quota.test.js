import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {load,save} from '../src/storage.js';

test('failed save keeps the preceding checkpoint and deterministic unpaid draw',async()=>{
  const before=createGame('career','BOS',31);
  await load();await save(before);
  const next=command(before,'draw',{count:10});
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(){
    this.transaction.abort();
    return {};
  };
  try{await assert.rejects(save(next),/저장/);}
  finally{IDBObjectStore.prototype.put=put;}
  const recovered=await load();
  assert.deepEqual(recovered,before);
  assert.deepEqual(command(recovered,'draw',{count:10}),next);
  await save(next);assert.equal((await load()).coins,90);
});
