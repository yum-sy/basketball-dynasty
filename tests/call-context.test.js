import test from 'node:test';
import assert from 'node:assert/strict';
import {callFit,spaceRead} from '../src/call-context.js';
import {createGame,command} from '../src/game.js';

const t=(_,en)=>en;
test('matchup uses the visible floor and excludes fouled out, injured and resting players',()=>{
  const side=[92,86,68,97].map((driving,id)=>({id,name:String(id),attributes:{driving}}));
  side[1].injury=2;
  const m={sides:[side,[{id:7,name:'D',attributes:{perimeterDefense:78}}]],active:[[0,1,2],[7]],box:[{0:{pf:6}},{}]};
  const fit=callFit(m,'Isolation',t);
  assert.equal(fit.us.name,'2');
  assert.equal(fit.edge,-1);
  m.active[0]=[3];
  assert.equal(callFit(m,'Isolation',t).edge,1);
  assert.equal(callFit(m,'unknown',t),null);
});
test('shot pressure reads only recorded geometry, including no label for free throws',()=>{
  const m=command(createGame('legendary','DEN',12),'skip').lastMatch;
  const event=m.events.find(e=>e.type==='make'&&!e.court.andOne&&spaceRead(e,m.sides,t));
  assert.ok(event);
  assert.equal(spaceRead(event,m.sides,t),spaceRead({...event,points:0,type:'miss'},m.sides,t));
  assert.equal(spaceRead({...event,type:'free'},m.sides,t),'');
  assert.equal(spaceRead({},m.sides,t),'');
});
