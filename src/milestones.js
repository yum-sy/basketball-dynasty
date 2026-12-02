import { rules } from './rules.js';
import { teams } from './data.js';
import { franchiseChallenges } from '../data/franchise-milestones.js';

const descriptors = new Map(franchiseChallenges.map((row) => [row.id, row]));
export const franchiseMilestones = teams.flatMap((team) =>
  franchiseChallenges.map((d) => ({
    id: team + '/' + d.id,
    team,
    name: team + ' · ' + d.label,
    description: d.description,
    coins: d.coins,
  })),
);

function journal(s) {
  return (s.franchiseProgress ??= {
    eras: {},
    rookies: {},
    developed: {},
    pureClub: null,
    pureGames: 0,
    streak: {},
  });
}
function unlock(s, team, id) {
  if (!teams.includes(team)) return;
  const definition = descriptors.get(id),
    name = team + ' · ' + definition.label;
  if (s.achievements.includes(name)) return;
  s.achievements.push(name);
  s.coins += definition.coins;
}
export function onSigning(s, p) {
  if (s.mode !== 'career' || p.emergency || !teams.includes(p.team)) return;
  const j = journal(s);
  const era = Math.floor(p.year / 10) * 10;
  const eras = (j.eras[p.team] ??= []);
  if (Number.isFinite(era) && !eras.includes(era)) eras.push(era);
  if (eras.length >= 3) unlock(s, p.team, 'eras');
  if (p.awards?.includes('mvp') || s.simulatedMvps?.[p.identityId]) unlock(s, p.team, 'mvpSigning');
  // Re-signing or swapping cards cannot add earlier experience to an academy stint.
  if (p.version === 'ROOKIE')
    j.rookies[p.identityId] = { team: p.team, games: 0, growth: p.growth, trainedAt: p.trainedAt };
  else delete j.rookies[p.identityId];
}
export function recordMilestones(s, m) {
  if (s.mode !== 'career') return;
  const j = journal(s);
  const players = m.sides[0];
  const played = players.filter((p) => m.box[0][p.id].seconds > 0);
  const starters = m.starters?.[0] ?? players.slice(0, 5).map((p) => p.id);
  const startersOnFloor = starters.map((id) => players.find((p) => p.id === id));
  if (
    startersOnFloor.length === 5 &&
    startersOnFloor.every((p) => p && !p.emergency && p.team === startersOnFloor[0].team)
  ) {
    unlock(s, startersOnFloor[0].team, 'five');
  }
  const pure =
    played.length >= 5 && played.every((p) => !p.emergency && p.team === played[0].team)
      ? played[0].team
      : null;
  j.pureClub = j.pureGames === 0 ? pure : j.pureClub === pure ? pure : null;
  j.pureGames++;
  for (const p of played) {
    const r = j.rookies[p.identityId];
    if (!r || p.emergency) continue;
    r.games++;
    if (r.games >= 10 && p.growth - r.growth >= 3) {
      const alumni = (j.developed[r.team] ??= []);
      if (!alumni.includes(p.identityId)) alumni.push(p.identityId);
      if (alumni.length >= 2) unlock(s, r.team, 'prospects');
    }
  }
}
export function markAcademyMvp(s, winner) {
  if (!winner) return;
  s.simulatedMvps ??= {};
  s.simulatedMvps[winner.identityId] = true;
  if (winner.team !== s.team) return;
  const r = journal(s).rookies[winner.identityId];
  const p = s.roster.find((p) => p.identityId === winner.identityId);
  if (r && p && r.games >= 10 && p.growth - r.growth >= 3) unlock(s, s.team, 'academyMvp');
}
export function finishFranchiseSeason(s, m) {
  const j = journal(s);
  if (s.phase !== 'offseason' || j.processed === s.season) return;
  j.processed = s.season;
  if (s.champion === s.team) {
    const time = {};
    for (const p of m.sides[0])
      if (!p.emergency) time[p.team] = (time[p.team] ?? 0) + m.box[0][p.id].seconds;
    const total = Object.values(m.box[0]).reduce((n, r) => n + r.seconds, 0);
    for (const [team, seconds] of Object.entries(time))
      if (total > 0 && seconds >= total / 2) unlock(s, team, 'coreTitle');
  }
  for (const team of teams) {
    // A legacy mid-season save lacks prior lineup evidence, so require a full regular season.
    j.streak[team] =
      s.champion === s.team && j.pureClub === team && j.pureGames >= 29
        ? (j.streak[team] ?? 0) + 1
        : 0;
    if (j.streak[team] >= 3) unlock(s, team, 'dynasty');
  }
  j.pureGames = 0;
  j.pureClub = null;
}

// These club-wide milestones depend on management choices that can span multiple seasons.
export function reviewClubMilestones(before, s) {
  if (s.mode !== 'career' || s.match) return;
  const award = (name, coins) => {
    if (!s.achievements.includes(name)) {
      s.achievements.push(name);
      s.coins += coins;
    }
  };
  if (before.crisisDay != null && s.crisisDay === null && s.money >= 0) award('90일 재정 회복', 8);
  if (s.fans >= 90 && s.buildings.stadium >= 8) award('도시의 홈 코트', 5);
  if (Object.values(s.buildings).every((level) => level >= 8)) award('시설 종합 투자', 5);
  if (
    Object.values(s.coaches).every((level) => level >= 5) &&
    new Set(Object.values(s.coachProfiles ?? {})).size === 3
  )
    award('전문 코치진', 4);
  if (
    s.phase === 'offseason' &&
    s.champion === s.team &&
    s.roster.reduce((n, p) => n + p.salary, 0) <= rules.cap
  )
    award('샐러리캡 안에서 우승', 6);
  if ((s.hallOfFame?.length ?? 0) > 0) award('구단이 배출한 명예의 전당', 8);
}
