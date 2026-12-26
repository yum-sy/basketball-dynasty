import test from 'node:test';
import assert from 'node:assert/strict';
import { courtFrame, dribbleTroughs, reducedCourtProgress, shotArrivalPhase } from '../src/choreography.js';
import { moment } from '../src/watch-playback.js';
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
test('pick and roll plants a screen next to the defender before the handler turns and roller releases',()=>{
  const pick={...event,court:{active,offense:'Pick and Roll'}};
  const player=(id,t)=>courtFrame(pick,t).players.find(p=>p.id===id);
  const screener='b',handler='d';
  assert.deepEqual(player(screener,.34),player(screener,.50));
  const screen=player(screener,.42);
  const held=courtFrame(pick,.42).players.filter(p=>p.side===1).some(p=>Math.hypot(p.x-screen.x,p.y-screen.y)<.03);
  assert.ok(held);
  assert.ok(player(handler,.34).x<screen.x && player(handler,.51).x>screen.x);
  assert.ok(player(screener,.64).x>screen.x+.1);
  assert.equal(courtFrame(pick,.58).phase,'pass');
});
test('run and gun wings accelerate ahead of the handler and receive an early lead pass',()=>{
  const run={...event,court:{active,offense:'Run and Gun'}};
  const advance=id=>courtFrame(run,.17).players.find(p=>p.id===id).x-courtFrame(run,0).players.find(p=>p.id===id).x;
  assert.ok(advance('b')>advance('d')+.12);
  assert.equal(courtFrame(run,.27).phase,'pass');
});
test('retained board continues from the actual previous actors and ball coordinates',()=>{
  const board={...event,type:'offReb',rebounderId:'c',reboundSide:0,quarter:1};
  const next={...event,quarter:1,court:{active:[['e','b','c','d','a'],active[1]]}};
  const prior=courtFrame(board,1),start=courtFrame(next,0,board);
  for(const p of start.players){
    const q=prior.players.find(q=>q.id===p.id&&q.side===p.side);
    assert.deepEqual([p.x,p.y],[q.x,q.y]);
  }
  assert.deepEqual(start.ball,prior.ball);
});
test('an and-one shows the field goal at the rim before the free throw',()=>{
  const andOne={...event,type:'free',court:{active,andOne:true,freeThrows:[true]}};
  assert.equal(courtFrame(andOne,.48).phase,'shot');
  assert.equal(courtFrame(andOne,.60).ball.x,.953);
  assert.equal(courtFrame(andOne,.92).phase,'freeThrow');
});
test('inbounds after makes have separate retrieval, gather, flight and dribble frames',()=>{
  const basket={...event,quarter:1};
  const next={...event,side:1,quarter:1,playerId:'g',assistId:'i',defenderId:'a'};
  const frame=t=>courtFrame(next,t,basket);
  assert.equal(frame(0).phase,'retrieve');
  assert.deepEqual(frame(0).ball,courtFrame(basket,1).ball);
  assert.deepEqual(frame(.11).holder,{id:'j',side:1});
  assert.equal(frame(.11).phase,'inbound');
  const flight=frame(.15);
  assert.equal(flight.phase,'inboundPass');
  assert.equal(flight.holder,null);
  assert.deepEqual(frame(.20).holder,{id:'i',side:1});
  assert.equal(frame(.20).phase,'advance');
});
test('screen cue and holder cue are distinct and flight has no holder',()=>{
  const pick={...event,court:{active,offense:'Pick and Roll'}};
  const set=courtFrame(pick,.43),carrier=set.players.find(p=>p.id===set.holder.id);
  const screen=set.players.find(p=>p.pose==='screen');
  assert.notEqual(carrier.id,screen.id);
  assert.ok(Math.abs(carrier.y-screen.y)>.085);
  assert.equal(courtFrame(pick,.58).holder,null);
  assert.equal(courtFrame(pick,.80).holder,null);
});
test('returning inbounder collects a stationary ball, steps out and plants until the catch',()=>{
  const basket={...event,quarter:1};
  const next={...event,side:1,quarter:1,playerId:'g',assistId:'i',defenderId:'a',
    court:{active:[active[0],['j','newcomer','g','i','h']],offense:'Run and Gun'}};
  const f=t=>courtFrame(next,t,basket);
  const end=courtFrame(basket,1),receiver='i';
  const eligible=end.players.filter(p=>p.side===1 && p.id!==receiver && next.court.active[1].includes(p.id));
  const distance=p=>Math.hypot(p.x-end.ball.x,(p.y-end.ball.y)*.53);
  const inbounder=eligible.sort((a,b)=>distance(a)-distance(b))[0].id;
  const actor=(t,id)=>f(t).players.find(p=>p.id===id);
  assert.deepEqual(f(.042).ball,end.ball);
  assert.ok(Math.abs(actor(.065,inbounder).x-end.ball.x)<1e-10);
  assert.equal(actor(.065,inbounder).y,end.ball.y);
  assert.equal(f(.10).holder.id,inbounder);
  assert.ok(actor(.12,inbounder).x>1);
  assert.deepEqual(actor(.12,inbounder),actor(.18,inbounder));
  assert.ok(actor(.19,receiver).x>.5);
  assert.equal(f(.19).holder.id,receiver);
  assert.equal(f(.248).phase,'pass');
  for(const cut of [.065,.12,.19,.245,.28,.36,.68]){
    const a=f(cut-1e-7),b=f(cut+1e-7);
    assert.ok(Math.hypot(a.ball.x-b.ball.x,a.ball.y-b.ball.y,a.ball.z-b.ball.z)<1e-4,'ball at '+cut);
    assert.ok(Math.abs(a.handOffset-b.handOffset)<1e-4,'hand displacement at '+cut);
  }
});

test('scouted three-two closeout sends perimeter defenders out and holds the back line',()=>{
  const court={active,offense:'Five Out',defense:'3-2 Zone'};
  const zone=courtFrame({...event,court},.48).players.filter(p=>p.side===1);
  const close=courtFrame({...event,court:{...court,closeOut:true}},.48).players.filter(p=>p.side===1);
  assert.deepEqual(zone.slice(3),close.slice(3));
  for(let i=0;i<3;i++)assert(Math.hypot(zone[i].x-close[i].x,zone[i].y-close[i].y)>.01);
});

test('made shots reach the drawn rim on each score change, including intermediate free throws and reduced motion',()=>{
  for(const e of [
    {...event,points:3},
    {...event,type:'free',points:3,court:{active,andOne:true,freeThrows:[true]}},
    {...event,type:'free',points:2,court:{active,freeThrows:[true,false,true]}},
    {...event,type:'free',points:2,court:{active,freeThrows:[false,true,true]}},
    {...event,side:1,type:'free',points:2,court:{active,freeThrows:[true,true]}},
  ]){
    const score=[40,40],ending=[...score];ending[e.side]+=e.points;
    const play={...e,quarter:2,clock:121,score:ending};
    const clip={event:play,score,startClock:135,clockStop:1};
    const compare=(phase,made)=>{
      const before=moment(clip,phase-1e-6).score[e.side];
      const after=moment(clip,phase+1e-6).score[e.side];
      assert.equal(after-before,made);
      for(const pose of [phase+1e-6,reducedCourtProgress(play,phase+1e-6)]){
        const ball=courtFrame(play,pose).ball;
        const atRim=Math.abs(ball.x-(e.side===1?.047:.953))<1e-4 &&
          Math.abs(ball.y-.5)<1e-4 && Math.abs(ball.z-.16)<1e-4;
        assert.equal(atRim,Boolean(made),JSON.stringify({pose,play,ball}));
      }
    };
    if(e.type==='make' || e.court.andOne)compare(shotArrivalPhase(play),e.points-(e.court.freeThrows??[]).filter(Boolean).length);
    const throws=e.court.freeThrows??[];
    throws.forEach((hit,i)=>{
      const arrival=shotArrivalPhase(play,i+1);
      compare(arrival,Number(hit));
      if(hit && i<throws.length-1){
        const linger=courtFrame(play,arrival+.012).ball;
        assert(Math.abs(linger.x-(e.side===1?.047:.953))<1e-8);
        assert(linger.z<=.16 && linger.z>=.135);
      }
    });
  }
});

test('reduced-motion fast breaks and drives use the actual handling pose at each bounce',()=>{
  const run={...event,quarter:1,court:{active,offense:'Run and Gun'}};
  const previous={...event,quarter:1,side:1};
  for(const e of [run,{...run,type:'free',court:{...run.court,andOne:true,freeThrows:[true]}}]){
    for(const trough of dribbleTroughs){
      const at=trough*(e.court.andOne?.60:1);
      assert.deepEqual(courtFrame(e,reducedCourtProgress(e,at),previous),courtFrame(e,at,previous));
    }
  }
  const free={...run,type:'free',court:{active,freeThrows:[true,true]}};
  assert.equal(reducedCourtProgress(free,dribbleTroughs[0]),.125);
});

test('short-handed possessions animate only the eligible actors through the inbound and set',()=>{
  for(const a of [3,4,5])for(const b of [3,4,5]){
    const line=[active[0].slice(0,a),active[1].slice(0,b)];
    const previous={...event,quarter:2,court:{active:line}};
    for(const defense of rules.defense){
      const next={...event,quarter:2,side:1,playerId:'f',assistId:'h',defenderId:'a',
        court:{active:line,offense:'Pick and Roll',defense,closeOut:true}};
      for(const t of [.09,.18,.45,.8,1]){
        const frame=courtFrame(next,t,previous);
        assert.deepEqual(new Set(frame.players.map(p=>p.id)),new Set(line.flat()));
        assert(frame.players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
        assert(Object.values(frame.ball).every(Number.isFinite));
      }
    }
  }
});

test('deflections, takeaways, dunks and contested boards each read at contact',()=>{
  const block={...event,type:'block',rebounderId:'f',reboundSide:1};
  const contact=courtFrame(block,.81);
  assert.equal(contact.impact,'block');
  assert.equal(contact.players.find(p=>p.id==='f').pose,'block');
  assert(courtFrame(block,.92).ball.x<contact.ball.x);
  const steal={...event,type:'steal',shotType:null,assistId:null};
  assert.equal(courtFrame(steal,.72).impact,'steal');
  assert(courtFrame(steal,1).ball.x<courtFrame(steal,.85).ball.x);
  const dunk={...event,shotType:'dunk'};
  assert.equal(courtFrame(dunk,.90).impact,'dunk');
  assert(courtFrame(dunk,.83).ball.z>courtFrame(dunk,.90).ball.z);
  const board=courtFrame({...event,type:'miss',rebounderId:'f',reboundSide:1},.95);
  assert.equal(board.impact,'board');
  assert.equal(board.players.find(p=>p.id==='f').pose,'rebound');
});
