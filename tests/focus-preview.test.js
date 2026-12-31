import assert from 'node:assert/strict';
import test from 'node:test';
import {command,createGame} from '../src/game.js';
import {benchCoverage} from '../src/match.js';
import {rosterAssignments} from '../src/roster-plan.js';
import {focusPreview} from '../src/focus-preview.js';
import {projectedMinutes} from '../src/rotation-strategy.js';

test('bench focus projects an eligible partner but only commits the scorer',()=>{
  const s=command(createGame('legendary','ATL',12),'rotationStrategy',{strategy:'balanced',benchOffense:'Five Out'});
  const five=benchCoverage(s).cover.map(r=>r.starter);
  const focus=rosterAssignments(s).sixth;
  const prior=structuredClone(s);
  const hint=focusPreview(s,five,'Pick and Roll',focus);
  assert.equal(hint.minutes,projectedMinutes(s)[focus]);
  assert.equal(hint.slot,'sixth');
  assert.equal(hint.onFloor,false);
  assert.equal(hint.bench,'Five Out');
  assert.equal(hint.pair.q.id,focus);
  assert.notEqual(hint.pair.p.id,focus);
  assert.deepEqual(s,prior);
  const applied=command(s,'tactics',{focusId:focus});
  assert.deepEqual(applied.tactics,{...s.tactics,focusId:focus});
  const game=command(applied,'skip').lastMatch;
  assert.ok(game.events.some(e=>e.side===0&&e.court?.active[0].includes(focus)&&e.court.benchOffense==='Five Out'));
});

test('check absences, foul trouble, no minutes and actual reserve count',()=>{
  const s=command(createGame('legendary','ATL',12),'rotationStrategy',{strategy:'starters',benchOffense:'Five Out'});
  const five=benchCoverage(s).cover.map(r=>r.starter);
  const idle=rosterAssignments(s).reserve;
  assert.equal(focusPreview(s,five,'Pick and Roll',idle).reason,'idle');
  const start=command(s,'startMatch');
  assert.ok(focusPreview(start,five,'Pick and Roll',five[0].id).pair);
  const live=command(start,'step');
  const m=live.match;
  const bench=m.sides[0].filter(p=>!m.starters[0].includes(p.id)&&p.minutes>0);
  const q=bench[0], unit=[...bench.slice(0,2),...five.slice(0,3)];
  const read=()=>focusPreview(live,unit,'Pick and Roll',q.id);
  assert.equal(read().activeBench,'Five Out');
  assert.equal(read().pair.key,'threePoint');
  m.foulRest=[{id:q.id}];assert.equal(read().reason,'rest');delete m.foulRest;
  m.box[0][q.id].pf=6;assert.equal(read().reason,'fouled');
  m.box[0][q.id].pf=0;q.injury=3;assert.equal(read().reason,'out');
});
