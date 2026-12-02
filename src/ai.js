import {clamp, random, rules} from './rules.js';

function attention(state) {
  if (state.mode === 'legendary') return state.phase === 'tower' ? .70 + state.floor * .017 : .55;
  if (state.difficulty === 'Dynamic') return clamp(.35 + (state.wins + 2) / (state.games + 4) * .55, .35, .90);
  return {Easy: .18, Normal: .52, Hard: .82, Legendary: .96}[state.difficulty] ?? .52;
}
const get = (player, key) => player.attributes?.[key] ?? player.ovr;
const mean = (roster, key) => roster.reduce((total, p) => total + get(p, key), 0) / Math.max(1, roster.length);
const sample = (state, options) => options[Math.floor(random(state) * options.length)];

export function coachPlan(state, roster) {
  const players = [...roster].sort((a, b) => b.ovr - a.ovr).slice(0, 8);
  if (random(state) > attention(state)) {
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
  const counters = {
    'Five Out':'3-2 Zone', 'Pick and Roll':'Switch Defense', 'Post Up':'2-3 Zone',
    'Isolation':'Double Team', 'Run and Gun':'Man to Man', 'Triangle Offense':'Drop Coverage',
    'Motion Offense':'Full Court Press'
  };
  return {offense, defense:counters[state.tactics.offense], focusId:offense==='Isolation'?star.id:null, automated:true};
}

export function intervalAdjustment(state, match) {
  if (!state.aiTactics.automated || random(state) > attention(state)) return;
  state.aiTactics = coachPlan(state, match.sides[1]);
  const deficit = match.score[0] - match.score[1];
  if (match.quarter < 4 || Math.abs(deficit) < 5) return;
  state.aiTactics.tempo = deficit > 0 ? 1 : -1;
  state.aiTactics.outside = deficit > 8 ? .75 : 0;
  if (deficit > 10) state.aiTactics.defense = 'Full Court Press';
}
