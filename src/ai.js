import {baseCoverage,respondToRun} from './opponent-defense.js';
import {towerStyle,historicalPlan} from './tower-style.js';
import {available} from './health.js';
import {matchBalance} from '../data/match-balance.js';
import {clamp, positions, random, rules} from './rules.js';

// A scheme is an option, not a guarantee. Personnel still decide the shot.
const reads = [
  {'Man to Man':'Pick and Roll','2-3 Zone':'Five Out','3-2 Zone':'Pick and Roll',
    'Switch Defense':'Isolation','Full Court Press':'Pick and Roll',
    'Double Team':'Motion Offense','Drop Coverage':'Five Out'},
  {'Pick and Roll':'Switch Defense','Triangle Offense':'Full Court Press',
    'Five Out':'3-2 Zone','Run and Gun':'Drop Coverage','Isolation':'2-3 Zone',
    'Post Up':'2-3 Zone','Motion Offense':'Switch Defense'},
];
export const readCounter = (side, scheme) => reads[side]?.[scheme];

// At a break, scout the last few possessions instead of reading fresh inputs
// before they are ever run. A one-off play will not displace a repeated set.
export function observedTactics(state, match) {
  const plan = {...state.tactics};
  for(const [side,key] of ['offense','defense'].entries()){
    const recent = match.events.slice(-16).filter(e=>e.side===side && e.court?.[key]).slice(-5);
    if(!recent.length)continue;
    const seen=recent.map(e=>e.court[key]);
    const repeated=seen.find(value=>seen.filter(v=>v===value).length>=3);
    plan[key]=repeated??seen.at(-1);
  }
  return plan;
}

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
  // Freeze the identity at tipoff, but re-evaluate the available initiator.
  // Old matches without a recorded identity continue under the original AI.
  const rival=(!match || match.rivalStyle) && towerStyle(state,roster,match?.rivalStyle);
  if(rival){
    const {id,offense,defense,focusId,outside,tempo}=rival;
    const plan={rivalStyle:id,offense,defense,focusId,outside,tempo,automated:true};
    if(match && read<awareness*scoutingDepth(state)){
      const response=scoutingPlan(state,players,offense,players[0],match);
      plan.primaryThreat=response.primaryThreat;
      // Keep the team system, changing the outlet against observed coverage.
      plan.outside=clamp(outside+response.outside*.4,-1,1);
      // After halftime, a repeatedly shown set earns a counter even in a
      // close game. A single bench call cannot give away the next tactic.
      const recent=match.events.slice(-16).filter(e=>e.side===0).slice(-5);
      const repeated=match.quarter>=3 && recent.filter(e=>e.court?.offense===state.tactics.offense).length>=4;
      if(repeated || response.closeOut || response.primaryThreat || match.score[0]-match.score[1]>=6){
        plan.defense=response.defense;
        plan.closeOut=response.closeOut;
      }
    }
    return plan;
  }
  const vintage=state.mode==='legendary'&&state.phase==='regular'&&state.opponent&&Number.isInteger(state.opponentYear)?
    historicalPlan(state.opponent,state.opponentYear,players):null;
  const signature=vintage?.curated?vintage:null;
  const base=signature?.defense??baseCoverage(players,state.mode==='career'?state.season:state.opponentYear,!!vintage);
  const system=state.mode==='career'?state.aiAccounts?.[state.opponent]?.system:null;
  if (read > awareness) {
    if(state.phase==='regular'||state.mode==='career'){
      // Preserve two draws used by less prepared coaches. Prefer familiar
      // offense and coverage, and occasionally test an alternative.
      const attack=sample(state,rules.offense),cover=sample(state,rules.defense);
      const fallback=cover==='Double Team'||cover==='Man to Man'||(vintage&&cover==='Switch Defense')?cover:vintage?.defense??base;
      return {offense:signature?.offense??(match?.quarter>=2?state.aiTactics?.offense:null)??system??attack,
        defense:signature?.defense??fallback,automated:true,
        ...(signature?{tempo:signature.tempo,outside:signature.outside,focusId:signature.focusId}:{})};
    }
    return {offense: sample(state, rules.offense), defense: sample(state, rules.defense), automated: true};
  }
  const star = players[0];
  const starWeight=vintage?.id==='drive'?2:1;
  const attacks = [
    ['Five Out', mean(players, 'threePoint') + (state.tactics.defense === '2-3 Zone' ? 6 : 0)],
    ['Pick and Roll', (mean(players, 'passing') + mean(players, 'insideScoring')) / 2 + 1],
    ['Post Up', (Math.max(...players.filter(p => ['C','PF'].includes(p.pos)).map(p => get(p, 'postScoring'))) + mean(players,'passing')) / 2 - 5],
    ['Run and Gun', (mean(players, 'speed') + mean(players, 'stamina')) / 2],
    ['Isolation', (starWeight*(get(star,'ballHandling')+get(star,'driving'))+mean(players,'offBallMovement'))/(starWeight*2+1) - 5],
    ['Triangle Offense', (mean(players, 'postScoring') + mean(players, 'passing')) / 2],
    ['Motion Offense', (mean(players, 'offBallMovement') + mean(players, 'passing')) / 2]
  ];
  // Strong coaches exploit single coverage when a creator can beat it.
  let creator=star;
  const threshold=matchBalance.careerCoaching[state.difficulty]?.isolationRead;
  if(state.mode==='career' && threshold && state.tactics.defense==='Man to Man'){
    const creation=p=>get(p,'ballHandling')+get(p,'driving');
    const best=players.reduce((a,b)=>creation(a)>creation(b)?a:b);
    if(get(best,'ballHandling')>=threshold){
      creator=best;
      attacks.push(['Isolation',get(best,'ballHandling')+4]);
    }
  }
  if(system||vintage){
    const preferred=attacks.find(([key])=>key===(system??vintage.offense));
    if(preferred)preferred[1]+=match?2:6;
  }
  const offense = signature?.offense??attacks.sort((a, b) => b[1] - a[1])[0][0];
  if (read < awareness * scoutingDepth(state)){
    const report=scoutingPlan(state,players,offense,star,match);
    if(state.phase==='regular' && report.defense==='Switch Defense' && !match)report.defense=base;
    return report;
  }
  if(state.phase==='regular'||state.mode==='career'){
    const defense=respondToRun(base,match);
    return {offense,defense,focusId:signature?.focusId??(offense==='Isolation'?creator.id:null),
      ...(signature?{tempo:signature.tempo,outside:signature.outside}:{}),automated:true};
  }
  const counters = {
    'Five Out':'3-2 Zone', 'Pick and Roll':'Switch Defense', 'Post Up':'2-3 Zone',
    'Isolation':'Double Team', 'Run and Gun':'Man to Man', 'Triangle Offense':'Drop Coverage',
    'Motion Offense':'Full Court Press'
  };
  return {offense, defense:counters[state.tactics.offense], focusId:offense==='Isolation'?creator.id:null, automated:true};
}

export function intervalAdjustment(state, match) {
  if (!state.aiTactics.automated || random(state) > coachingAttention(state)) return;
  const scout = {...state,tactics:observedTactics(state, match)};
  const healthy = match.sides[1].filter(p=>available(p) && (match.box[1][p.id]?.pf??0)<6);
  state.aiTactics = coachPlan(scout, healthy.length?healthy:match.sides[1],match);
  state.rng = scout.rng;
  const deficit = match.score[0] - match.score[1];
  if (match.quarter < 4 || Math.abs(deficit) < 5) return;
  state.aiTactics.tempo = deficit > 0 ? 1 : -1;
  if(!state.aiTactics.rivalStyle || deficit>8)state.aiTactics.outside = deficit > 8 ? .75 : 0;
  if (deficit > 10 && (!state.aiTactics.primaryThreat && !state.aiTactics.closeOut || match.clock<=120)) state.aiTactics.defense = 'Full Court Press';
}
