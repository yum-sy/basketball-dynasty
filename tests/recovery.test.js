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
test('match-only replacements survive a real save export and resume',()=>{
  let s=createGame('legendary','ATL',12);
  for(const p of s.roster)p.injury=10;
  s=command(s,'step',{count:4});
  assert(s.match.sides[0].some(p=>p.temporary));
  const restored=importSave(exportSave(s));
  assert.deepEqual(command(restored,'skip'),command(s,'skip'));
});
