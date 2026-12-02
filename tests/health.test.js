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
import { openMatch, possession } from '../src/match.js';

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
test('severe absences receive match-only replacements, restore deterministically, and earn no player records', () => {
  let s = createGame('legendary', 'BOS', 550);
  for (const p of s.roster) injured(p, 'severe', 90);
  const ids = s.roster.map((p) => p.id);
  let step = command(s, 'startMatch');
  step = command(step, 'step', { count: 12 });
  assert.ok(step.match.active[0].every((id) => id.startsWith('reserve-')));
  assert.ok(ids.every((id) => step.match.box[0][id].seconds === 0));
  const skipped = command(s, 'skip');
  const restored = command(JSON.parse(JSON.stringify(step)), 'skip');
  assert.deepEqual(restored, skipped);
  assert.equal(skipped.roster.length, 12);
  assert.equal(Object.keys(skipped.records).length, 0);
  for (const p of skipped.roster) assert.equal(p.health.kind, 'severe');
});
test('six fouls and severe injuries cannot put an ineligible player back on court', () => {
  const s = createGame('legendary', 'ATL', 921);
  const opponents = structuredClone(s.roster);
  const m = openMatch(s, opponents);
  for (const [index, p] of m.sides[0].entries()) {
    if (index < 6) m.box[0][p.id].pf = 6;
    else injured(p, 'severe', 70);
  }
  possession(s, m);
  assert.equal(new Set(m.active[0]).size, 5);
  assert.ok(m.active[0].every((id) => m.sides[0].find((p) => p.id === id).temporary));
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
