import test from 'node:test';
import assert from 'node:assert/strict';
import { courtFrame } from '../src/choreography.js';
import { rules } from '../src/rules.js';

const active = [['a','b','c','d','e'],['f','g','h','i','j']];
const event = {side:0,type:'make',playerId:'b',assistId:'d',defenderId:'f',shotType:'threePoint',court:{active}};
test('court positions follow the recorded lineups and mirror away possessions',()=>{
  for(const t of [0,.25,.45,.68,.8,1]){
    const home = courtFrame(event,t);
    const away = courtFrame({...event,side:1,court:{active:[active[1],active[0]]}},t);
    assert.deepEqual(home,courtFrame(event,t));
    assert.equal(home.players.length,10);
    for(const p of home.players){
      const q=away.players.find(a=>a.id===p.id);
      assert.ok(Math.abs(p.x+q.x-1)<1e-10);
      assert.equal(p.y,q.y);
      assert.notEqual(p.side,q.side);
    }
    for(const n of Object.values(home.ball))assert.ok(n>=0&&n<=1);
  }
  assert.equal(courtFrame(event,.45).phase,'pass');
  assert.equal(courtFrame(event,1).ball.x,.953);
});
test('each offensive and defensive play has its own spacing or movement',()=>{
  for(const kind of ['offense','defense']){
    const paths=rules[kind].map(play=>[.2,.48,.64].map(t=>courtFrame({...event,court:{active,[kind]:play}},t).players.filter(p=>p.side===Number(kind==='defense')).map(p=>[p.x,p.y])));
    assert.equal(new Set(paths.map(p=>JSON.stringify(p))).size,rules[kind].length);
  }
});
test('stolen and rebounded balls end with the recorded player',()=>{
  for(const [type,id,side] of [['miss','j',1],['block','c',0],['offReb','d',0],['steal','f',1],['free','i',1]]){
    const freeThrows=type==='free'?[true,false]:null;
    const frame=courtFrame({...event,type,shotType:type==='steal'?null:'inside',rebounderId:type==='steal'?null:id,reboundSide:side,court:{active,freeThrows}},1);
    const actor=frame.players.find(p=>p.id===id&&p.side===side);
    assert.equal(frame.ball.x,actor.x);
    assert.equal(frame.ball.y,actor.y);
  }
});
test('legacy and opening frames render ten players without changing the source',()=>{
  for(const old of [null,{playerId:'old',name:'player',type:'make'}]){
    const frame=courtFrame(old,.5);
    assert.equal(frame.players.length,10);
    if(old) assert.ok(frame.players.some(p=>p.id==='old'));
  }
});
