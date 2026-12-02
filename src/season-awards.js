import { teams } from './data.js';
import { markAcademyMvp } from './milestones.js';

const fields = ['pts', 'reb', 'ast', 'stl', 'blk', 'tov'];
const rating = (p, key) => p.attributes?.[key] ?? p.ovr;
const total = (items, get) => items.reduce((n, x) => n + get(x), 0);
const impact = (stats) =>
  stats.pts + 1.15 * stats.reb + 1.5 * stats.ast + 2.4 * (stats.stl + stats.blk) - 1.7 * stats.tov;
const statLine = (row) => Object.fromEntries(fields.map((k) => [k, row[k] ?? 0]));
const plus = (a, b) => Object.fromEntries(fields.map((k) => [k, (a?.[k] ?? 0) + (b[k] ?? 0)]));
const playerKey = (team, p) => team + '/' + p.identityId;

function descriptor(p, bench) {
  return {
    identityId: p.identityId,
    name: p.name,
    pos: p.pos,
    bench,
    rookie: p.age <= 24 && p.version === 'ROOKIE',
  };
}
// Ratings determine a share of a finite team budget. Unobserved background games
// use this projection while both sides of the manager's match retain their measured stats.
function projectionWeights(p, index) {
  const minutes = p.minutes ?? (index < 5 ? 32 : 12);
  const usage = 0.7 + (p.tendencies?.usage ?? 0.5) * 0.65;
  return {
    pts: minutes * usage * Math.max(1, rating(p, 'insideScoring') + rating(p, 'threePoint') - 65),
    ast: minutes * Math.max(1, rating(p, 'passing') - 37) * (p.pos === 'PG' ? 1.7 : 1),
    reb:
      minutes *
      Math.max(1, rating(p, 'defensiveRebound') - 30) *
      (['C', 'PF'].includes(p.pos) ? 1.55 : 1),
    stl: minutes * Math.max(1, rating(p, 'steal') - 35),
    blk: minutes * Math.max(1, rating(p, 'block') - 35) * (p.pos === 'C' ? 1.6 : 1),
    tov: minutes * usage,
  };
}
export function collectAwardGame(s, m) {
  if (s.mode !== 'career') return;
  const isFinal = s.phase === 'playoffs' && s.playoffs?.round === 4;
  if (s.phase !== 'regular' && !isFinal) return;
  if (isFinal) {
    s.finalsBallot ??= {};
    for (const [k, club] of [s.team, m.opponent].entries())
      for (const [index, p] of m.sides[k].entries()) {
        const row = m.box[k][p.id],
          key = playerKey(club, p),
          prior = s.finalsBallot[key];
        if (p.temporary || !row.seconds) continue;
        s.finalsBallot[key] = {
          ...descriptor(p, index >= 5),
          team: club,
          games: (prior?.games ?? 0) + 1,
          stats: plus(prior?.stats, row),
        };
      }
    return;
  }
  s.awardSamples ??= {};
  s.userAwardRoles ??= {};
  for (const [index, p] of m.sides[0].entries()) {
    if (p.temporary || !m.box[0][p.id].seconds) continue;
    const prior = s.userAwardRoles[p.identityId];
    s.userAwardRoles[p.identityId] = {
      ...descriptor(p, index >= 5),
      starts:
        (prior?.starts ?? 0) +
        Number((m.starters?.[0] ?? m.sides[0].slice(0, 5).map((x) => x.id)).includes(p.id)),
    };
  }
  s.awardSamples[m.opponent] = {
    margin: m.score[1] - m.score[0],
    players: m.sides[1]
      .filter((p) => !p.temporary)
      .map((p, i) => ({
        ...descriptor(p, i >= 5),
        weights: projectionWeights(p, i),
        line: statLine(m.box[1][p.id]),
      })),
  };
}
function recipient(p) {
  if (!p) return null;
  const { name, identityId, team, pos, source, perGame } = p;
  return { name, identityId, team, pos, source, perGame };
}
function candidate(team, meta, stats, source, wins) {
  const perGame = Object.fromEntries(fields.map((k) => [k, Number((stats[k] / 29).toFixed(2))]));
  const production = impact(stats) / 29;
  const score = production + (4 * wins) / 29;
  return { ...meta, team, source, perGame, production, score };
}
function projectedCandidates(s, team, sample) {
  const row = s.table[team],
    games = row.w + row.l - 1;
  const model = {
    pts: Math.max(0, 111 * games + (row.diff - sample.margin) / 2),
    reb: 44 * games,
    ast: 25 * games,
    stl: 7.5 * games,
    blk: 4.9 * games,
    tov: 13.8 * games,
  };
  const sums = Object.fromEntries(
    fields.map((k) => [k, total(sample.players, (p) => p.weights[k])]),
  );
  return sample.players.map((p) => {
    const stats = Object.fromEntries(
      fields.map((k) => [k, p.line[k] + (model[k] * p.weights[k]) / Math.max(1, sums[k])]),
    );
    return candidate(team, p, stats, 'BOX_SCORE_AND_PROJECTION', row.w);
  });
}
function selectByPosition(candidates, count) {
  const selected = [];
  for (const pos of ['PG', 'SG', 'SF', 'PF', 'C']) {
    const best = candidates.find((p) => p.pos === pos);
    if (best) selected.push(best);
  }
  for (const p of candidates)
    if (selected.length < count && !selected.includes(p)) selected.push(p);
  return selected.map(recipient);
}
export function issueSeasonAwards(s) {
  if (s.mode !== 'career' || s.games !== 29 || s.seasonAwards?.season === s.season) return;
  const candidates = [];
  for (const [id, stats] of Object.entries(s.seasonRecords ?? {})) {
    const p = s.userAwardRoles?.[id];
    if (!p) continue;
    candidates.push(
      candidate(
        s.team,
        { ...p, bench: p.starts * 2 < stats.games },
        stats,
        'BOX_SCORE',
        s.table[s.team].w,
      ),
    );
  }
  for (const team of teams) {
    const sample = s.awardSamples?.[team];
    if (sample) candidates.push(...projectedCandidates(s, team, sample));
  }
  // A save imported mid-season before league awards existed cannot produce a 30-team ballot.
  if (Object.keys(s.awardSamples ?? {}).length !== teams.length - 1) return;
  candidates.sort((a, b) => b.score - a.score || a.identityId.localeCompare(b.identityId));
  const defense = (p) => p.perGame.blk * 2.5 + p.perGame.stl * 2.2 + p.perGame.reb * 0.35;
  const dpoy = [...candidates].sort((a, b) => defense(b) - defense(a))[0];
  const improvements = candidates
    .map((p) => ({
      p,
      delta: p.production - (s.lastAwardProduction?.[playerKey(p.team, p)] ?? Infinity),
    }))
    .filter((r) => r.delta > 0)
    .sort((a, b) => b.delta - a.delta);
  s.seasonAwards = {
    season: s.season,
    mvp: recipient(candidates[0]),
    dpoy: recipient(dpoy),
    rookie: recipient(candidates.find((p) => p.rookie)),
    sixth: recipient(candidates.find((p) => p.bench)),
    improved: recipient(improvements[0]?.p),
    allLeague: selectByPosition(candidates, 5),
    allStars: selectByPosition(candidates, 12),
    finalsMvp: null,
  };
  s.awardLeaders = Object.fromEntries(
    teams.map((team) => [team, recipient(candidates.find((p) => p.team === team))]),
  );
  s.lastAwardProduction = Object.fromEntries(
    candidates.map((p) => [playerKey(p.team, p), p.production]),
  );
  markAcademyMvp(s, s.seasonAwards.mvp);
  s.awardSamples = {};
  s.userAwardRoles = {};
}
export function finalsAward(s) {
  if (!s.seasonAwards || !s.champion || s.seasonAwards.finalsMvp) return;
  const finals = Object.values(s.finalsBallot ?? {}).filter((p) => p.team === s.champion);
  finals.sort((a, b) => impact(b.stats) - impact(a.stats));
  if (finals.length) {
    const p = finals[0];
    const perGame = Object.fromEntries(
      fields.map((k) => [k, Number((p.stats[k] / p.games).toFixed(2))]),
    );
    s.seasonAwards.finalsMvp = recipient({ ...p, source: 'BOX_SCORE', perGame });
  } else {
    const leader = s.awardLeaders?.[s.champion];
    if (leader)
      s.seasonAwards.finalsMvp = { ...leader, source: 'SERIES_PROJECTION', perGame: null };
  }
}
