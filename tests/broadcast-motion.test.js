import test from 'node:test';
import assert from 'node:assert/strict';
import {courtFrame,movementRead} from '../src/choreography.js';
import {command,createGame} from '../src/game.js';
import {rules} from '../src/rules.js';

const sides=['abcde','fghij'].map(line=>[...line].map((id,i)=>({
  id,attributes:{ballHandling:i===0?89:63,passing:85,offBallMovement:89,strength:i===3?94:70,speed:84}
})));
const active=sides.map(line=>line.map(p=>p.id));
const frame=(e,t)=>courtFrame(e,t,null,sides);
const actor=(e,id,t)=>frame(e,t).players.find(p=>p.id===id);
const play=(offense,shotType,assistId=null,defense='Man to Man')=>({
  court:{active,offense,defense},type:'make',side:0,quarter:1,playerId:'a',defenderId:'f',assistId,shotType
});

test('on-ball screens keep the hand and screener apart, release towards rim or perimeter',()=>{
  const drive=play('Pick and Roll','layup');
  const set=frame(drive,.42);
  assert.equal(set.players.find(p=>p.pose==='screen').id,'d');
  assert.equal(set.holder.id,'a');
  assert.ok(Math.abs(actor(drive,'d',.42).y-actor(drive,'a',.42).y)>.18);
  const pop=play('Pick and Roll','threePoint','c');
  const roll=play('Pick and Roll','layup','c');
  for(const e of [pop,roll]){
    assert.equal(frame(e,.41).holder.id,'c');
    assert.equal(frame(e,.57).phase,'pass');
    assert.equal(frame(e,.66).holder.id,'a');
    assert.deepEqual(actor(e,'a',.34),actor(e,'a',.49));
  }
  assert.ok(actor(pop,'a',.66).x<.71);
  assert.ok(actor(roll,'a',.66).x>.89);
});

test('recorded post assist moves through the hub and draws help before the kick or cut',()=>{
  const kick=play('Post Up','threePoint','e','Double Team');
  const cut=play('Post Up','layup','e','Double Team');
  const post=play('Post Up','post');
  assert.equal(actor(post,'a',.47).pose,'post');
  assert.equal(movementRead(kick,sides),'postKick');
  assert.equal(movementRead(cut,sides),'postCut');
  const hub=actor(kick,'e',.348);
  assert.equal(hub.pose,'post');
  assert.equal(frame(kick,.348).holder.id,hub.id);
  assert.ok(['f','g'].every(id=>Math.abs(actor(kick,id,.348).x-hub.x)<.059));
  assert.ok(Math.abs(actor(kick,'a',.64).y-.5)>.39);
  assert.ok(Math.abs(actor(cut,'a',.64).y-.5)<.105);
  assert.equal(actor(cut,'f',.73).pose,'contest');
});

test('the same three-point shooter relocates after a pass and steps back off the dribble',()=>{
  const off=play('Five Out','threePoint','b'),on=play('Five Out','threePoint');
  assert.equal(movementRead(off,sides),'flare');
  assert.equal(movementRead(on,sides),'stepBack');
  assert.equal(actor(off,'d',.4).pose,'screen');
  assert.deepEqual(actor(off,'d',.33),actor(off,'d',.43));
  assert.ok(actor(on,'a',.52).x>actor(on,'a',.66).x+.06);
  const slower=structuredClone(sides);
  slower[0][0].attributes.offBallMovement=51;
  assert.ok(actor(off,'a',.65).x-courtFrame(off,.65,null,slower).players[0].x>.15);
  const miss={...on,type:'miss',rebounderId:'j',reboundSide:1};
  assert.equal(actor(miss,'j',.82).pose,'boxOut');
  assert.equal(actor(miss,'j',.95).pose,'rebound');
  assert.equal(frame(miss,1).holder.id,'j');
});

test('real lineups reduce ball congestion without changing any release, possession or saved event',()=>{
  for(const offense of rules.offense){
    const state=createGame('legendary','GSW',2);
    state.tactics.offense=offense;
    const m=command(state,'skip').lastMatch;
    const saved=JSON.stringify(m);
    let old=0,now=0;
    const crowded=f=>{
      const p=f.players.find(a=>a.id===f.holder?.id);
      const x=a=>(a.x-.5)*(726+124*a.y);
      return p && f.players.some(q=>q!==p&&Math.abs(x(q)-x(p))<17&&Math.abs(p.y-q.y)<.147);
    };
    for(const [index,e] of m.events.entries()){
      if(e.side!==0 || !e.shotType || e.type==='free')continue;
      const previous=m.events[index-1];
      for(const t of [.33,.4,.45,.54,.63,.68,.9,1]){
        const before=courtFrame(e,t,previous), after=courtFrame(e,t,previous,m.sides);
        assert.equal(after.phase,before.phase);
        assert.deepEqual(after.holder,before.holder);
        assert.ok(after.players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
        if(t<.68){if(crowded(before))old++;if(crowded(after))now++;}
      }
      if(e.type==='make')assert.equal(courtFrame(e,.9,previous,m.sides).ball.x,.953);
      if(m.events[index+1]?.quarter===e.quarter){
        const next=courtFrame(m.events[index+1],0,e,m.sides);
        assert.deepEqual(next.ball,courtFrame(e,1,previous,m.sides).ball);
      }
    }
    assert.ok(now<old,offense+' crowded samples '+now+' vs '+old);
    assert.equal(JSON.stringify(m),saved);
  }
});

import {playerStyle,finishingMove} from '../src/showcase.js';
test('position breaks ties but an exceptional skill pair overrides it',()=>{
  const p={pos:'C',attributes:{}};
  assert.deepEqual(['PG','SG','SF','PF','C'].map(pos=>playerStyle({...p,pos})),['creator','shooter','slasher','power','pivot']);
  const stretch={...p,attributes:{threePoint:94,offBallMovement:91}};
  assert.equal(playerStyle(stretch),'shooter');
  assert.equal(finishingMove(stretch,'threePoint'),'snap');
  assert.equal(finishingMove(p,'threePoint'),'set');
  assert.equal(finishingMove(p,'free'),'');
});

test('live instructions, both ends, preserve shot, pass and arrival timing with individual motion',()=>{
  let s=command(createGame('legendary','DEN',27),'startMatch');
  const seen=new Set();
  for(let i=0;i<40;i++){
    const side=s.match.ball;
    const tactic=side? '2-3 Zone':'Pick and Roll';
    s=command(s,'callPlay',{side,tactic});
    s=command(s,'step');
    const m=s.match,e=m.events.at(-1);
    assert.equal(e.court.playCall,tactic);
    assert.equal(side?e.court.defense:e.court.offense,tactic);
    if(e.type!=='make')continue;
    const shot=courtFrame(e,.75,null,m.sides);
    const shooter=shot.players.find(p=>p.role==='shooter');
    assert.ok(shooter.release>0 && shooter.move && shooter.gait);
    seen.add(side);
    for(const t of [.38,.61,.75,.9,1]){
      const f=courtFrame(e,t,null,m.sides);
      assert.equal(f.phase,courtFrame(e,t).phase);
      assert.ok(f.players.every(p=>Number.isFinite(p.lift)));
      if(t===.9)assert.equal(f.ball.z,.16);
    }
  }
  assert.equal(seen.size,2);
});
