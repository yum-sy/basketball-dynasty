import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, command } from '../src/game.js';
import {
  afterGame,
  available,
  conditionEfficiency,
  freshHealth,
  intervalDays,
  treatment,
} from '../src/health.js';

function injured(p, kind, days) {
  p.health = freshHealth(p);
  p.health.kind = kind;
  p.health.daysRemaining = days;
  p.injury = 1;
}
test('same duration heals in calendar days and legacy absences stay meaningful', () => {
  const c = createGame('career', 'ATL', 12),
    l = createGame('legendary', 'ATL', 12);
  const cp = structuredClone(l.roster[0]),
    lp = structuredClone(cp);
  injured(cp, 'moderate', 30);
  injured(lp, 'moderate', 30);
  afterGame(cp, c, 0, false);
  afterGame(lp, l, 0, false);
  assert.equal(intervalDays(c), 10);
  assert.equal(intervalDays(l), 2);
  assert.ok(cp.health.daysRemaining < lp.health.daysRemaining);
  assert.ok(cp.injury < lp.injury);
  delete cp.health;
  cp.injury = 3;
  treatment(cp, c, 9);
  assert.equal(cp.health.daysRemaining, 21);
  assert.equal(cp.injury, 3);
  treatment(cp, c, 21);
  assert.equal(cp.health.kind, null);
  assert.equal(cp.injury, 0);
});
test('severe absences block tipoff and legendary medical wait restores only the required five', () => {
  const s=createGame('legendary','BOS',550);
  s.roster.forEach((p,i)=>injured(p,'severe',30+i));
  for(const action of ['startMatch','step','skip'])assert.throws(()=>command(s,action),/출전 가능한 선수/);
  const waited=command(s,'waitForFive');
  assert.equal(waited.roster.filter(available).length,5);
  assert.equal(waited.games,0);
  assert.equal(waited.medicalDay,34);
  assert.throws(()=>command(waited,'waitForFive'));
  assert(command(waited,'startMatch').match);
});
test('either side plays short and forfeits at two even with a score lead', () => {
  for(const side of [0,1]){
    let s=command(createGame('legendary','ATL',921),'startMatch');
    for(const n of [4,3,2]){
      const m=s.match;
      const players=m.sides[side];
      for(const p of players.slice(n))m.box[side][p.id].pf=6;
      m.dead=true;
      m.score[side]=100;
      s=command(s,'step');
      if(n>=3){
        assert.equal(s.match.active[side].length,n);
        assert(s.match.active[side].every(id=>players.slice(0,n).some(p=>p.id===id)));
      }else{
        assert.equal(s.lastMatch.forfeitSide,side);
        assert.equal(s.history.at(-1).won,side===1);
        assert.equal(s.table[s.team][side===1?'w':'l'],1);
        assert.equal(s.reward.won,side===1);
      }
    }
  }
});
test('minor injury opt-in is explicit and readiness efficiency stays bounded', () => {
  const s = createGame('legendary', 'MIA', 1),
    p = s.roster[0];
  injured(p, 'minor', 4);
  assert.equal(available(p), false);
  const out = command(s, 'availability', { id: p.id, playThrough: true });
  assert.equal(available(out.roster[0]), true);
  injured(p, 'severe', 50);
  assert.throws(() => command(s, 'availability', { id: p.id, playThrough: true }));
  assert.equal(conditionEfficiency({ condition: 0 }), 0.6);
  assert.equal(conditionEfficiency({ condition: 100 }), 1);
  assert.equal(conditionEfficiency({ condition: 60 }), 0.9);
});
test('seeded controlled load produces simulated illness and recurrent injury with bounded recovery', () => {
  const s = createGame('legendary', 'DEN', 34),
    p = s.roster[0],
    kinds = new Set();
  s.medicalDay = 0;
  for (let game = 0; game < 20000; game++) {
    afterGame(p, s, p.injury ? 0 : 44, true);
    s.medicalDay += intervalDays(s);
    if (p.health.history.length) kinds.add(p.health.history.at(-1).kind);
  }
  for (const kind of ['minor', 'moderate', 'severe', 'illness', 'recurring'])
    assert.ok(kinds.has(kind), kind);
  assert.ok(p.health.residualDurability < p.health.baseDurability);
  assert.ok(p.health.history.length <= 12);
  assert.ok(p.health.history.every((h) => h.provenance === 'GAME_DESIGN' && h.duration > 0));
});

test('live injury removes the player from subsequent possessions and persists after settlement',()=>{
  const s=createGame('legendary','ATL',77);
  const done=command(s,'skip');
  const events=done.lastMatch.events;
  const index=events.findIndex(e=>e.injuries?.some(hit=>hit.side===0));
  assert(index>=0 && index<events.length-1);
  const id=events[index].injuries.find(hit=>hit.side===0).id;
  assert(events.slice(index+1).every(e=>!e.court.active[0].includes(id)));
  assert.equal(done.roster.find(p=>p.id===id).health.incidents,1);
  const live=command(s,'step',{count:index+1});
  assert.equal(live.match.active[0].includes(id),false);
  assert.deepEqual(command(JSON.parse(JSON.stringify(live)),'skip'),done);
});

test('the sixth foul on the third remaining player ends that possession without consuming another clock tick',()=>{
  const s=command(createGame('legendary','ATL',8),'startMatch');
  s.match.sides[0].forEach((p,i)=>{s.match.box[0][p.id].pf=i<3?5:6;});
  const result=command(s,'step');
  assert.equal(result.lastMatch.forfeitSide,0);
  assert.equal(result.lastMatch.forfeitExit.reason,"fouls");
  assert.equal(result.lastMatch.forfeitExit.remaining,2);
  assert.equal(result.lastMatch.events.length,1);
  assert.equal(result.lastMatch.active[0].length,2);
  assert.equal(result.lastMatch.clock,result.lastMatch.last.clock);
});

test('a live injury ends a three-on-three game at the first unavailable player',()=>{
  const s=command(createGame('legendary','ATL',8),'startMatch');
  for(const [side,players] of s.match.sides.entries()){
    for(const p of players.slice(3))s.match.box[side][p.id].pf=6;
  }
  s.match.medicalRng=634785765; // Next medical draw is zero, forcing the first on-court injury.
  const result=command(s,'step');
  assert.equal(result.lastMatch.forfeitSide,0);
  assert.deepEqual(result.lastMatch.active.map(ids=>ids.length),[2,3]);
  assert.equal(result.lastMatch.forfeitExit.reason,"injury");
  assert.equal(result.lastMatch.forfeitExit.id,result.lastMatch.last.injuries[0].id);
});

test('the final regular game grants a single pre-tower recovery before choosing a reward',()=>{
  const s=createGame('legendary','ATL',713);
  s.games=81;
  const result=command(s,'skip');
  assert.equal(result.lastMatch.restDays,7);
  assert.equal(result.medicalDay-(s.medicalDay??0),9);
  const next=command(result,'reward',{choice:'draw'});
  assert.equal(next.phase,'tower');
  assert.equal(next.medicalDay,result.medicalDay);
});
