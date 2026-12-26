import assert from 'node:assert/strict';
import test from 'node:test';
import {gameGoal} from '../src/tower-goals.js';
import {createGame,command} from '../src/game.js';

const deck=m=>Object.fromEntries(Array.from({length:9},(_,games)=>{
  const goal=gameGoal({games,goalSeed:512},m);
  return [goal.key,goal];
}));

test('legendary goals use the actual starters and compare box scores without rewarding empty rates',()=>{
  const s=command(createGame('legendary','DEN',11),'startMatch');
  const m=s.match;
  for(const g of Object.values(deck(m))){
    assert.equal(g.value,0);
    assert(!g.hit);
  }
  const [ours,theirs]=m.box;
  m.starters=m.box.map(side=>Object.keys(side).slice(0,5));
  const first=ours[m.starters[0][0]];
  const bench=Object.values(ours).find(p=>!m.starters[0].includes(p.id));
  Object.assign(first,{pts:70,ast:18,fgm:30,fga:60,threeMade:9,threeAtt:25,oreb:9,reb:40,tov:11,blk:7});
  Object.assign(bench,{pts:30});
  Object.assign(theirs[m.starters[1][0]],{reb:39,oreb:8,tov:12,blk:8});
  const result=deck(m);
  const values=d=>Object.fromEntries(Object.entries(d).map(([k,g])=>[k,g.value]));
  assert.deepEqual(values(result),{ast:60,bench:30,threeMade:36,oreb:22,ace:70,blk:-1,reb:1,tov:1,two:60});
  assert(result.bench.hit && result.ast.hit && result.threeMade.hit && !result.blk.hit);
  m.forfeitSide=0;
  assert(Object.values(deck(m)).every(g=>!g.hit));
});

test('speeding up both teams equally cannot turn a missed objective into a success',()=>{
  const m=command(createGame('legendary','DEN',11),'skip').lastMatch;
  const original=deck(m);
  for(const side of m.box)for(const row of Object.values(side)){
    for(const key of ['ast','fgm','fga','threeMade','threeAtt','oreb','reb','pts','blk','tov'])row[key]*=2;
  }
  for(const goal of Object.values(deck(m)))assert.equal(goal.hit,original[goal.key].hit);
});
