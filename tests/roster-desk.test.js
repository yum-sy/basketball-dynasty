import test from 'node:test';
import assert from 'node:assert/strict';
import {getPresets,savePreset,orderedRoster,stars,toggleStar} from '../src/roster-desk.js';
import {createGame} from '../src/game.js';

test('roster sort and favorites do not mutate lineups or influence match RNG',()=>{
  const s=createGame('legendary','DEN',3);
  const before=structuredClone(s);
  const favorite=s.roster.at(-1);
  for(const key of ['growth','fit','energy']){
    const rows=orderedRoster(s,key,new Set());
    assert.equal(rows.length,s.roster.length);
    rows.forEach((r,i)=>assert.ok(!i||rows[i-1].metrics[key]>=r.metrics[key]));
  }
  assert.equal(orderedRoster(s,'favorite',new Set([favorite.identityId]))[0].p.id,favorite.id);
  assert.deepEqual(s,before);
});

test('device slots isolate clubs and modes, rebind a focus safely and reject invalid records',()=>{
  const memory=new Map();
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)
  }});
  try{
    const s=createGame('legendary','DEN',3);
    const p=s.roster.at(-1);
    const plan={offense:'Five Out',defense:'Man to Man',tempo:1,outside:-1,focusId:p.id};
    assert.ok(savePreset(s,1,plan));
    assert.ok(toggleStar(s,p));
    assert.deepEqual(getPresets(s)[1],{...plan,missing:false});
    for(const other of [{...s,team:'ATL'},{...s,mode:'career'}]){
      assert.equal(getPresets(other)[1],null);
      assert.equal(stars(other).size,0);
    }
    const replacement={...p,id:'next-year'};
    assert.equal(getPresets({...s,roster:[replacement]})[1].focusId,replacement.id);
    assert.ok(stars(s).has(replacement.identityId));
    assert.deepEqual(getPresets({...s,roster:[]})[1],{...plan,focusId:'',missing:true});
    assert.ok(savePreset(s,1,{...plan,offense:'corrupted'}));
    assert.equal(getPresets(s)[1],null);
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  }
});
