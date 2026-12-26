import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';

test('post entries create kick-outs, cuts and deep seals, with a distinct shot diet from Five Out',()=>{
  const types=new Set();
  let kickouts=0,cuts=0,arc=0,post=0,closeOuts=0;
  for(let seed=1;seed<=10;seed++){
    const s=createGame('legendary','DEN',seed);
    s.games=10;
    s.tactics.offense='Post Up';
    s.identity={id:'towers',level:1};
    const inside=command(s,'skip').lastMatch;
    for(const e of inside.events){
      if(e.side!==0||!e.shotType)continue;
      types.add(e.shotType);
      if(e.shotType==='threePoint')post++;
      if(!e.assistId)continue;
      const passer=inside.sides[0].find(p=>p.id===e.assistId);
      assert.notEqual(passer.id,e.playerId);
      assert(e.court.active[0].includes(passer.id));
      if(['PF','C'].includes(passer.pos)){
        if(e.shotType==='threePoint')kickouts++;
        if(['dunk','inside','layup'].includes(e.shotType))cuts++;
      }
    }
    s.tactics.offense='Five Out';
    s.identity={id:'arc',level:1};
    for(const e of command(s,'skip').lastMatch.events){
      if(e.side!==0)continue;
      if(e.shotType==='threePoint')arc++;
      if(e.court.closeOut){
        assert.equal(e.court.defense,'3-2 Zone');
        assert(e.quarter>=2);
        closeOuts++;
      }
    }
  }
  for(const type of ['post','threePoint','dunk','inside','layup'])assert(types.has(type),type);
  assert(kickouts>0&&cuts>0);
  assert(arc>post*1.5);
  assert(closeOuts>0);
});

test('the same ace gets more assists as the hub and more attempts as the closer',()=>{
  const sample=branch=>{
    let assists=0,attempts=0;
    for(let seed=1;seed<=10;seed++){
      const s=createGame('legendary','DEN',seed);
      s.identity={id:'ace',level:2,branch};
      s.tactics.offense='Isolation';
      s.tactics.focusId=s.roster[0].id;
      const m=command(s,'skip').lastMatch;
      const row=m.box[0][s.tactics.focusId];
      assists+=row.ast;
      attempts+=row.fga;
    }
    return {assists,attempts};
  };
  const hub=sample('hub'),closer=sample('slash');
  assert(hub.assists>closer.assists);
  assert(closer.attempts>hub.attempts);
});
