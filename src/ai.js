import {matchBalance} from '../data/match-balance.js';
import {clamp, positions, random, rules} from './rules.js';

export function coachingAttention(state) {
  if (state.mode === 'legendary') {
    const depth = scoutingDepth(state);
    if (state.phase === 'tower') return .74 + .21 * (state.floor - 1) / 14;
    return .55 + .19 * depth / matchBalance.legendaryScouting.towerEntry;
  }
  const levels=matchBalance.careerCoaching;
  const level=levels[state.difficulty]??levels.Normal;
  const form=((state.wins??0)+2)/((state.games??0)+4);
  return clamp(level.attention+(level.response??0)*(form-.5),0,1);
}
const get = (player, key) => player.attributes?.[key] ?? player.ovr;
const mean = (roster, key) => roster.reduce((total, p) => total + get(p, key), 0) / Math.max(1, roster.length);
const sample = (state, options) => options[Math.floor(random(state) * options.length)];

// Later opponents can scout a repeated action, but only change the plan during breaks.
export function scoutingDepth(state) {
  if (state.mode !== 'legendary') return 0;
  const {openingGames,finalRegularIndex,towerEntry,finalFloor} = matchBalance.legendaryScouting;
  if (state.phase === 'regular') {
    return towerEntry * clamp((state.games - openingGames) / (finalRegularIndex - openingGames), 0, 1);
  }
  if (state.phase === 'tower') {
    return towerEntry + (1 - towerEntry) * clamp((state.floor - 1) / (finalFloor - 1), 0, 1);
  }
  return 0;
}

function scoutingPlan(state, roster, offense, star, match) {
  const offensePlan = state.tactics.offense;
  const shots = (match?.events ?? []).filter(event =>
    event.side === 0 && event.shotType && !['foul','turnover','offFoul','steal','clock'].includes(event.type)
  ).slice(-12);
  const expectedPerimeter = offensePlan === 'Five Out' ? .65 : (state.tactics.outside ?? 0) > .5 ? .55 : .35;
  const perimeter = shots.length >= 8 ? shots.filter(shot => shot.shotType === 'threePoint').length / shots.length : expectedPerimeter;
  const attempts = new Map();
  for (const shot of shots) attempts.set(shot.playerId, (attempts.get(shot.playerId) ?? 0) + 1);
  const hot = [...attempts].sort((a,b) => b[1] - a[1])[0];
  const threat = hot && hot[1] >= 5 ? hot[0] : state.tactics.focusId;
  let defense = {
    'Five Out':'Switch Defense', 'Pick and Roll':'Switch Defense', 'Post Up':'2-3 Zone',
    'Isolation':'Double Team', 'Run and Gun':'Drop Coverage', 'Triangle Offense':'Full Court Press',
    'Motion Offense':'Switch Defense'
  }[offensePlan];
  if (perimeter >= .55) defense = '3-2 Zone';
  else if (perimeter <= .25) defense = '2-3 Zone';
  else if (hot && hot[1] >= 6 && threat === state.tactics.focusId) defense = 'Double Team';

  const opponentDefense = state.tactics.defense;
  const bestShooter = [...roster].sort((a,b) => get(b,'threePoint') - get(a,'threePoint'))[0];
  const big = roster.filter(p => p.pos === 'PF' || p.pos === 'C')
    .sort((a,b) => get(b,'postScoring') - get(a,'postScoring'))[0];
  let focusId = offense === 'Isolation' ? star.id : null;
  let outside = 0;
  if (opponentDefense === '2-3 Zone' || opponentDefense === 'Drop Coverage') {
    offense = 'Five Out';
    outside = .8;
    focusId = bestShooter.id;
  } else if (opponentDefense === '3-2 Zone' && big) {
    offense = get(big,'postScoring') > mean(roster,'passing') + 17 ? 'Post Up' : 'Pick and Roll';
    outside = -.65;
    focusId = big.id;
  } else if (opponentDefense === 'Double Team') {
    offense = 'Motion Offense';
    outside = .35;
    focusId = null;
  }
  return {offense, defense, focusId, outside, primaryThreat:threat, closeOut:defense === '3-2 Zone' && perimeter >= .55, automated:true};
}

// Exchange two live defensive assignments, keeping one defender on each player.
export function scoutedGuard(defenders, attackers, index, threat) {
  const star = attackers.findIndex(p => p.id === threat);
  if (star < 0) return defenders[index];
  const target = attackers[star];
  const defenseSkill = ['PF','C'].includes(target.pos) ? 'interiorDefense' : 'perimeterDefense';
  const score = p => get(p,defenseSkill) - 5 * Math.abs(positions.indexOf(p.pos) - positions.indexOf(target.pos)) - (p.fatigue ?? 0) * .1;
  const best = defenders.reduce((pick,p,i) => score(p) > score(defenders[pick]) ? i : pick, Math.min(star,defenders.length-1));
  if (index === star) return defenders[best];
  return defenders[index === best ? star : index];
}

export function coachPlan(state, roster, match) {
  const players = [...roster].sort((a, b) => b.ovr - a.ovr).slice(0, 8);
  const read = random(state);
  const awareness = coachingAttention(state);
  if (read > awareness) {
    return {offense: sample(state, rules.offense), defense: sample(state, rules.defense), automated: true};
  }
  const star = players[0];
  const attacks = [
    ['Five Out', mean(players, 'threePoint') + (state.tactics.defense === '2-3 Zone' ? 6 : 0)],
    ['Pick and Roll', (mean(players, 'passing') + mean(players, 'insideScoring')) / 2 + 1],
    ['Post Up', Math.max(...players.filter(p => ['C','PF'].includes(p.pos)).map(p => get(p, 'postScoring'))) - 3],
    ['Run and Gun', (mean(players, 'speed') + mean(players, 'stamina')) / 2],
    ['Isolation', get(star, 'ballHandling') + (star.ovr - mean(players, 'insideScoring')) * .35 - 5],
    ['Triangle Offense', (mean(players, 'postScoring') + mean(players, 'passing')) / 2],
    ['Motion Offense', (mean(players, 'offBallMovement') + mean(players, 'passing')) / 2]
  ];
  const offense = attacks.sort((a, b) => b[1] - a[1])[0][0];
  if (read < awareness * scoutingDepth(state)) return scoutingPlan(state,players,offense,star,match);
  const counters = {
    'Five Out':'3-2 Zone', 'Pick and Roll':'Switch Defense', 'Post Up':'2-3 Zone',
    'Isolation':'Double Team', 'Run and Gun':'Man to Man', 'Triangle Offense':'Drop Coverage',
    'Motion Offense':'Full Court Press'
  };
  return {offense, defense:counters[state.tactics.offense], focusId:offense==='Isolation'?star.id:null, automated:true};
}

export function intervalAdjustment(state, match) {
  if (!state.aiTactics.automated || random(state) > coachingAttention(state)) return;
  state.aiTactics = coachPlan(state, match.sides[1],match);
  const deficit = match.score[0] - match.score[1];
  if (match.quarter < 4 || Math.abs(deficit) < 5) return;
  state.aiTactics.tempo = deficit > 0 ? 1 : -1;
  state.aiTactics.outside = deficit > 8 ? .75 : 0;
  if (deficit > 10 && (!state.aiTactics.primaryThreat && !state.aiTactics.closeOut || match.clock<=120)) state.aiTactics.defense = 'Full Court Press';
}
