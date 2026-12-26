import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {benchCoverage} from '../src/match.js';
import {identityPlay,identityFit,identities} from '../src/identity.js';
import {exportSave,importSave} from '../src/storage.js';

const team=()=>createGame('legendary','DEN',11);
function opening(s){
  const {bench,cover}=benchCoverage(s);
  const five=cover.map(r=>s.roster.find(p=>p.id===r.starter.id));
  const m={starters:[five.map(p=>p.id)],sides:[s.roster],quarter:1};
  return {m,five,subs:s.roster.filter(p=>bench.some(sub=>sub.id===p.id))};
}

test('hero usage follows the active focus or a starter, not the highest bench OVR',()=>{
  const s=team();
  s.identity={id:'ace',level:1};
  const {m,five,subs}=opening(s);
  const fit=identityFit(s,'ace');
  subs[0].ovr=100;
  subs[0].attributes.ballHandling=100;
  assert.equal(identityFit(s,'ace'),fit);
  const auto=identityPlay(s,m,five,0,'Isolation');
  assert.equal(auto.crew[0].ovr,Math.max(...five.map(p=>p.ovr)));
  s.tactics.focusId=subs[0].id;
  assert(identityPlay(s,m,five,0,'Isolation').accuracy<0);
  const switched=identityPlay(s,m,[...five.slice(1),subs[0]],0,'Isolation');
  assert.equal(switched.aceId,subs[0].id);
  assert(switched.accuracy>0);
  subs[0].minutes=0;
  assert.equal(identityFit(s,'ace'),0);
});

test('second wave requires two actual reserves and respects custom minutes',()=>{
  const s=team();
  s.identity={id:'bench',level:1};
  s.roster[0].minutes=0;
  const {m,five,subs}=opening(s);
  const duo=subs.filter(p=>p.minutes!==0).slice(0,2);
  assert(identityPlay(s,m,five,0,'Pick and Roll').accuracy<0);
  const bench=identityPlay(s,m,[...duo,...five.slice(2)],0,'Pick and Roll');
  assert.deepEqual(bench.crew,duo);
  assert(bench.usage>0);
  const match=command(s,'skip').lastMatch;
  assert.equal(match.box[0][s.roster[0].id].seconds,0);
});

test('live scheme and lineup trigger bonuses and advancement does not scale the costs',()=>{
  const s=team();
  const {m,five}=opening(s);
  const play=scheme=>identityPlay(s,m,five,0,scheme);
  s.identity={id:'break',level:1};
  assert.equal(play('Run and Gun'),null);
  m.last={type:'steal',quarter:1,side:1};
  assert(play('Run and Gun').rim>play('Post Up').rim);
  m.quarter=2;
  assert.equal(play('Run and Gun'),null);
  s.identity={id:'arc',level:1};
  const first=play('Five Out');
  s.identity.level=2;
  const second=play('Five Out');
  assert(Math.abs(second.three/first.three-1.25)<1e-9);
  assert.equal(second.board,first.board);
  s.identity={id:'towers',level:1};
  assert.equal(playWithGuards(),null);
  function playWithGuards(){
    return identityPlay(s,m,five.map(p=>({...p,pos:'PG'})),0,'Post Up');
  }
  s.identity={id:'press',level:2};
  assert.equal(play('Post Up'),null);
  const defense=identityPlay(s,m,five,1,'Full Court Press');
  assert(defense.turnover>0&&defense.rim>0);
  s.identity={id:'motion',level:2};
  assert(play('Motion Offense').assist>0 && play('Isolation').accuracy<0);
  s.mode='career';
  assert.equal(play('Motion Offense'),null);
});

test('each identity survives a midgame save without changing simulation or lineup',()=>{
  for(const {id} of identities){
    const s=team();
    s.identity={id,level:2};
    const original=structuredClone(s);
    const value=identityFit(s,id);
    assert(value>=0&&value<=100);
    assert.deepEqual(s,original);
    const plain=command(s,'skip');
    const midway=command(s,'step',{count:73});
    const restored=command(importSave(exportSave(midway)),'skip');
    assert.deepEqual(restored.lastMatch.score,plain.lastMatch.score,id);
    assert.deepEqual(restored.lastMatch.box,plain.lastMatch.box,id);
    assert.equal(restored.rng,plain.rng,id);
  }
});
