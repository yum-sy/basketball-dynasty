import test from 'node:test';
import assert from 'node:assert/strict';
import {reserveOption,callFit,spaceRead,callAdvice} from '../src/call-context.js';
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
test('a single call grade includes available personnel and preserves explicit defensive reads',()=>{
  const me={driving:65,postScoring:84,interiorDefense:64};
  const opp={perimeterDefense:79,interiorDefense:73,insideScoring:84};
  const m={sides:[[{id:1,attributes:me}],[{id:2,attributes:opp}]],active:[[1],[2]],box:[{},{}]};
  const read=()=>callAdvice(m,0,'Switch Defense','Isolation',false,t);
  assert.equal(read().tactic,'Post Up');
  assert.equal(read().symbol,'★');
  me.postScoring=65;
  assert.equal(read().symbol,'△');
  me.postScoring=57;
  assert.equal(read().symbol,'!');
  const answer=callAdvice(m,1,'Post Up','2-3 Zone',false,t);
  assert.equal(answer.tactic,'2-3 Zone');
  assert.equal(answer.level,'risk');
});
test('a stronger reserve is kept separate from the five and must be eligible',()=>{
 const m={sides:[[{id:'a',name:'starter',attributes:{passing:94}},{id:'b',name:'guard',attributes:{passing:89}}]],active:[['a']],box:[{b:{pf:5}}]};
 const fit={us:{key:'passing',value:78},edge:-1};
 assert.equal(reserveOption(m,fit).name,'guard');
 m.box[0].b.pf=6;
 assert.equal(reserveOption(m,fit),undefined);
});
