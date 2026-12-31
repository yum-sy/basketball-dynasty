import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame} from '../src/game.js';
import {draftOptions} from '../src/run-plan.js';
import {exportSave,importSave} from '../src/storage.js';

test('tower lesson preserves the shuffled three and guarantees a distinct fourth without stacking',()=>{
  const s=createGame('legendary','DEN',11);
  s.games=5;
  const byGap={reb:'towers',ast:'motion',bench:'bench',forfeit:'bench',threeMade:'arc',fta:'ace',tov:'motion'};
  for(let goalSeed=1;goalSeed<=80;goalSeed++){
    const base={...s,goalSeed},original=draftOptions(base);
    assert.equal(original.length,3);
    for(const [key,style] of Object.entries(byGap)){
      const last={result:'towerLoss',lastDuel:{contrast:{key}}};
      const state={...base,seasons:[last,last]};
      const ids=draftOptions(state);
      assert.deepEqual(ids.slice(0,3),original);
      assert.equal(new Set(ids).size,4);
      assert(ids.includes(style));
      assert.deepEqual(draftOptions({...state,mode:'career'}),[]);
    }
    for(const result of ['towerLoss','clear']){
      const ids=draftOptions({...base,seasons:[{result}]});
      assert.equal(new Set(ids).size,4);
      assert.deepEqual(ids.slice(0,3),original);
    }
  }
});

test('an actual tower loss unlocks one more opening choice, never a free level or another midseason choice',()=>{
  let s=createGame('legendary','DEN',11);
  function play(){
    s=command(s,'skip');
    s=command(s,'reward',{choice:s.reward.offers.find(k=>!k.endsWith('Draw'))});
  }
  for(let i=0;i<82;i++)play();
  s=command(s,'enterTower');
  while(s.phase==='tower')play();
  assert.equal(s.reason,'towerLoss');
  s=command(s,'inherit',{id:s.roster[0].id});
  for(let i=0;i<5;i++){
    assert.deepEqual(draftOptions(s),[]);
    play();
  }
  const ids=draftOptions(s);
  assert.equal(ids.length,4);
  assert.deepEqual(draftOptions(importSave(exportSave(s))),ids);
  const before=structuredClone(s);
  const next=command(s,'chooseIdentity',{id:ids[3]});
  assert.deepEqual(s,before);
  assert.equal(next.identity.id,ids[3]);
  assert.equal(next.identity.level,1);
  assert.equal(next.rng,s.rng);
  assert.deepEqual(next.roster,s.roster);
  assert.deepEqual(draftOptions(next),[]);
  next.games=41;
  assert.equal(draftOptions(next).length,3);
});
