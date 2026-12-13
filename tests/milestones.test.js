import {signStartingFive} from './fixtures/match-roster.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, command } from '../src/game.js';
import {
  franchiseMilestones,
  onSigning,
  recordMilestones,
  finishFranchiseSeason,
} from '../src/milestones.js';
import { players } from '../src/data.js';

test('franchise collection requires separate eras and grants each reward once', () => {
  assert.equal(franchiseMilestones.length, 210);
  assert.equal(new Set(franchiseMilestones.map((m) => m.id)).size, 210);
  const s = createGame('career', 'BOS', 1);
  const p = { ...players[0], team: 'BOS', awards: ['mvp'] };
  for (const year of [1983, 1985, 1999, 2013, 2013]) onSigning(s, { ...p, year });
  assert.equal(s.franchiseProgress.eras.BOS.length, 3);
  assert.equal(s.achievements.length, 2);
  const coins = s.coins;
  onSigning(s, p);
  assert.equal(s.coins, coins);
  onSigning(s, { ...p, team: 'LAL', emergency: true });
  assert.equal(s.franchiseProgress.eras.LAL, undefined);
});
test('franchise dynasty requires three complete championship seasons of exclusive playing time', () => {
  const s = createGame('career', 'BOS', 2);
  const roster = Array.from({ length: 6 }, (_, i) => ({
    id: 'p' + i,
    identityId: 'p' + i,
    team: 'BOS',
  }));
  const m = {
    sides: [roster],
    starters: [roster.slice(0, 5).map((p) => p.id)],
    box: [Object.fromEntries(roster.map((p, i) => [p.id, { seconds: i === 5 ? 0 : 2880 }]))],
  };
  for (let i = 0; i < 4; i++) {
    s.season = 2020 + i;
    for (let n = 0; n < 29; n++) {
      roster[0].team = i === 0 && n === 10 ? 'LAL' : 'BOS';
      recordMilestones(s, m);
    }
    s.phase = 'offseason';
    s.champion = s.team;
    finishFranchiseSeason(s, m);
    assert.equal(s.franchiseProgress.streak.BOS, i);
  }
  assert.ok(s.achievements.includes('BOS · 단일 프랜차이즈 3연패'));
});
test('award ballots span both conferences, persist across seasons, and leave historical awards untouched', () => {
  const initial = players.map((p) => JSON.stringify(p.awards));
  let state = createGame('career', 'BOS', 1001);
  while(state.roster.length<12)state=command(state,'emergency');
  for (let i = 0; i < 28; i++) state = command(state, 'skip');
  assert.equal(state.seasonAwards, undefined);
  const resumed = JSON.parse(JSON.stringify(state));
  state = command(state, 'skip');
  assert.deepEqual(command(resumed, 'skip').seasonAwards, state.seasonAwards);
  const awards = state.seasonAwards;
  assert.ok(awards.mvp.name && awards.dpoy.name);
  assert.equal(new Set(awards.allLeague.map((p) => p.pos)).size, 5);
  assert.equal(awards.allStars.length, 12);
  assert.ok(
    awards.allStars.every(
      (p) => p.source === (p.team === state.team ? 'BOX_SCORE' : 'BOX_SCORE_AND_PROJECTION'),
    ),
  );
  while (state.phase === 'playoffs') state = command(state, 'skip');
  assert.equal(state.seasonAwards.finalsMvp.team, state.champion);
  const next = command(state, 'nextSeason');
  assert.deepEqual(next.seasons.at(-1).awards, state.seasonAwards);
  assert.equal(next.seasonAwards, null);
  assert.deepEqual(
    players.map((p) => JSON.stringify(p.awards)),
    initial,
  );
});
test('offensive and defensive event identities come from the measured possession', () => {
  const s = command(createGame('legendary', 'CHI', 721), 'skip');
  const match = s.lastMatch;
  const assists = new Map(),
    rebounds = new Map();
  for (const event of match.events) {
    assert.ok(match.box[1 - event.side][event.defenderId]);
    if (event.assistId) {
      const k = event.side + '/' + event.assistId;
      assists.set(k, (assists.get(k) ?? 0) + 1);
    }
    if (event.rebounderId) {
      const k = event.reboundSide + '/' + event.rebounderId;
      rebounds.set(k, (rebounds.get(k) ?? 0) + 1);
    }
  }
  for (const [side, box] of match.box.entries())
    for (const r of Object.values(box)) {
      const key = side + '/' + r.id;
      assert.equal(assists.get(key) ?? 0, r.ast);
      assert.equal(rebounds.get(key) ?? 0, r.reb);
    }
});
test('recovery milestone requires the actual financial clock to clear', () => {
  let s = signStartingFive(createGame('career', 'CHI', 123));
  s.money = 12;
  s.crisisDay = 0;
  s.positiveDays = 80;
  s = command(s, 'skip');
  assert.equal(s.crisisDay, null);
  assert.ok(s.achievements.includes('90일 재정 회복'));
  const saved = structuredClone(s);
  s = command(s, 'skip');
  assert.equal(s.achievements.filter((x) => x === '90일 재정 회복').length, 1);
  assert.equal(saved.crisisDay, null);
});
