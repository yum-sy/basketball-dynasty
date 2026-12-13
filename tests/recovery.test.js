import {signStartingFive} from './fixtures/match-roster.js';
import {profileName} from '../src/data.js';
import 'fake-indexeddb/auto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {load,save,exportSave,importSave} from '../src/storage.js';
import {createGame,command} from '../src/game.js';
test('a damaged current snapshot falls back to the preceding atomic draw',async()=>{
  let state=createGame('career','BOS',84);
  await load();
  state=command(state,'draw',{count:10});
  await save(state);
  await save(command(state,'sign',{index:0,years:1}));
  const db=await new Promise((res,rej)=>{const r=indexedDB.open(profileName==='original'?'basketball-dynasty':'basketball-dynasty-'+profileName);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
  await new Promise((res,rej)=>{
    const t=db.transaction('slots','readwrite'),store=t.objectStore('slots'),read=store.get('career');
    read.onsuccess=()=>store.put({...read.result,current:'broken'},'career');
    t.oncomplete=res;t.onabort=rej;
  });
  assert.deepEqual(await load(),state);
  await save(state);
  assert.deepEqual(importSave(exportSave(state)).pending,state.pending);
  db.close();
});
test('a three-player lineup survives a real save export and resume',()=>{
  let s=command(createGame('legendary','ATL',12),'startMatch');
  for(const p of s.match.sides[0].slice(3))s.match.box[0][p.id].pf=6;
  s=command(s,'step',{count:4});
  assert.equal(s.match.active[0].length,3);
  const restored=importSave(exportSave(s));
  assert.deepEqual(command(restored,'skip'),command(s,'skip'));
});

test('imports reject corrupted on-court IDs before replacing the current slot',()=>{
  const state=command(signStartingFive(createGame('career','BOS',3)),'step');
  const file={game:'basketball-dynasty',profile:profileName,schemaVersion:0,state};
  state.match.active[0][0]='missing-player';
  assert.throws(()=>importSave(JSON.stringify(file)),/손상/);
  state.match.active[0][0]=state.match.active[0][1];
  assert.throws(()=>importSave(JSON.stringify(file)),/손상/);
});
