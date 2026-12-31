import {dynastyCall,settleDynasty,answerTo} from './dynasty.js';
import {vintageVariant} from './tower-style.js';
import {identityPlay} from './identity-play.js';
import {shotFit} from './lineup-fit.js';
import {seasonMinutes} from './opponent-load.js';
import {applyRotationStrategy,staggerStarters} from './rotation-strategy.js';
import {applyPrepShift,markPrepMoment,preparedGuard,preparedOffense,preparedOutside} from './match-prep.js';
import {applyTrialShift,recordTrialShot,trialShotPreference} from './role-trial.js';
import {playerHighlights} from "./player-highlights.js";
import {autoAssignments,rosterAssignments,roleMinutes} from './roster-plan.js';
import { available, fitness, liveInjury } from './health.js';
import { matchBalance } from '../data/match-balance.js';
import {coachingAttention, scoutingDepth, intervalAdjustment, scoutedGuard} from './ai.js';
import { clamp, positions, random, rules } from './rules.js';
const {
  rotation: rotationWeights,
  usage,
  pace,
  stamina,
  turnovers,
  selection,
  fouls,
  defense: defenseAdjustments,
  traits,
  accuracy,
  assists,
  boards,
} = matchBalance;
function schemeUsed(match,side,scheme) {
  const period=match.instructionSchemes;
  return period?.quarter===match.quarter && period.used[side].includes(scheme);
}
function markSchemeUsed(match,side,scheme) {
  if(match.instructionSchemes?.quarter!==match.quarter)
    match.instructionSchemes={quarter:match.quarter,used:[[],[]]};
  match.instructionSchemes.used[side].push(scheme);
  match.continuedBoost??=[null,null];
  match.continuedBoost[side]=scheme;
}

// Use the complete pre-edit plan so reversing edits before the shot cannot
// create preparation. Old saves can still spend their already-pending bonus.
function planKey(tactics,side){
  return JSON.stringify(side===0 ?
    [tactics.offense,tactics.focusId??null,tactics.tempo??0,tactics.outside??0] :
    [tactics.defense,Object.entries(tactics.matchups??{}).sort(([a],[b])=>a.localeCompare(b))]);
}
export function updateInstruction(match,side,previous,next){
  if(!match)return;
  const before=planKey(previous,side),after=planKey(next,side);
  if(before===after)return;
  // Film the first possession after an edit even when a repeat earns no
  // bonus. Undoing edits before play resumes cancels this marker.
  match.reviewPlans??=[null,null];
  const review=match.reviewPlans[side]??before;
  match.reviewPlans[side]=review===after?null:review;
  if(match.instructions?.[side]===2)return;
  if(match.instructions?.[side]===1 && !match.instructionOrigins?.[side])return;
  match.instructionOrigins??=[null,null];
  const origin=match.instructionOrigins[side]??before;
  const changed=origin!==after;
  match.instructionOrigins[side]=changed?origin:null;
  const scheme=side===0?next.offense:next.defense;
  match.instructions??=[0,0];
  match.instructions[side]=Number(changed && !schemeUsed(match,side,scheme));
}
export function prepareInstruction(match,side,timeout=false){
  if(!match)return;
  match.instructions??=[0,0];
  match.instructions[side]=Math.max(match.instructions[side],timeout?2:1);
}
export function instructedAccuracy(chance,side,strength){
  const boost=(strength??0)*matchBalance.liveInstruction;
  return clamp(chance+(side===0?chance:-(1-chance))*boost,accuracy.min,accuracy.max);
}
const blankStats = () => ({
  seconds: 0,
  pts: 0,
  reb: 0,
  oreb: 0,
  ast: 0,
  stl: 0,
  blk: 0,
  tov: 0,
  pf: 0,
  fgm: 0,
  fga: 0,
  threeMade: 0,
  threeAtt: 0,
  ftm: 0,
  fta: 0,
  plusMinus: 0,
});
const messages = {
  make: '야투 성공',
  miss: '수비 리바운드',
  teamBoard: '아웃 오브 바운즈 · 팀 리바운드',
  offReb: '공격 리바운드',
  steal: '스틸',
  turnover: '공격권 상실',
  offFoul: '공격자 파울',
  foul: '수비 파울',
  free: '자유투',
  block: '블록',
  clock: '공격 제한 시간 위반',
};
function applyHomeSlots(s,side){
  applyRotationStrategy(s,side);
  if(s.rotationPlan){
    const plan=rosterAssignments(s);
    for(const [slot,id] of Object.entries(plan)){
      const player=side.find(p=>p.id===id);
      if(player)player.rotationSlot=slot;
    }
  }
}

// A pregame snapshot uses the same selection as tip-off. Each absence is
// independent, with fresh box scores and no changes to the saved rotation.
export function benchCoverage(s){
  if(s.roster.filter(available).length<5)return {bench:[],cover:[]};
  const side=s.roster.map(p=>({...p}));
  applyHomeSlots(s,side);
  function fiveWithout(absentId){
    const players=[...side];
    const rows=Object.fromEntries(players.map(p=>[p.id,{seconds:0,pf:p.id===absentId?6:0}]));
    const ids=rotation({team:s.team,sides:[players],box:[rows]},0);
    return ids.map(id=>players.find(p=>p.id===id));
  }
  const five=fiveWithout(null);
  const bench=side.filter(p=>available(p) && !five.some(starter=>starter.id===p.id));
  const cover=five.map((starter,i)=>{
    const next=bench.length?fiveWithout(starter.id):[];
    return {position:positions[i],starter,backup:next.find(p=>bench.some(b=>b.id===p.id))};
  });
  return {bench,cover};
}

export function openMatch(s, opponents) {
  const sides = [s.roster, opponents].map((roster) =>
    roster.map((p) => ({
      ...p,
      ...(p.health ? { health: { ...p.health, history: [...p.health.history] } } : {}),
      matchFitness: fitness(p),
    })),
  );
  applyHomeSlots(s,sides[0]);
  const depth = scoutingDepth(s);
  // Read the seed without consuming a roll. A small change in preparation
  // changes the fraction of prepared opponents instead of rerolling every game.
  const preparation = (Math.imul(s.rng, 2654435761) >>> 0) / 4294967296;
  const career=s.mode==='career';
  const awareness=career?coachingAttention(s):depth;
  if (preparation < awareness || sides[1].some(p=>!available(p))) {
    const plan=autoAssignments({roster:sides[1],tactics:s.aiTactics},'tactical');
    for(const [slot,id] of Object.entries(plan)){
      const player=sides[1].find(p=>p.id===id);
      player.rotationSlot=slot;
      if(!career && slot.startsWith('starter-'))player.minutes=36;
    }
  }
  if(career){
    const targets=seasonMinutes(s,sides[1]);
    for(const player of sides[1])player.minutes=Math.round(targets.get(player.id)??0);
  }
  const box = sides.map((side) =>
    Object.fromEntries(side.map((p) => [p.id, { id: p.id, name: p.name, ...blankStats() }])),
  );
  const jump = random(s) < 0.5 ? 0 : 1;
  return {
    ...(depth > 0 ? {preparation} : {}),
    ...(s.rotationStrategy?{rotationStrategy:s.rotationStrategy}:{}),
    tacticalSpacing:true,
    ...(s.phase==='tower' && s.mode==='legendary' && (s.floor>=10 || s.towerDraw?.kind==='ambush') && s.aiTactics.rivalStyle?
      {bossTier:s.floor,rivalYear:s.opponentYear}:{}),
    ...(s.phase==='tower' && s.aiTactics.rivalStyle?{rivalStyle:s.aiTactics.rivalStyle,rivalVariant:vintageVariant(s.opponent,s.opponentYear)??null}:{}),
    ...(s.mode==='legendary' && s.identity?{playedIdentity:{...s.identity}}:{}),
    possessions: [0, 0],
    quarter: 1,
    clock: rules.quarter,
    shotClock: 24,
    score: [0, 0],
    sides,
    box,
    active: [[], []],
    periods: [[0, 0]],
    fouls: [0, 0],
    lateFouls: [0, 0],
    jump,
    ball: jump,
    dead: true,
    last: null,
    events: [],
    timeouts: [7, 7],
    done: false,
    team: s.team,
    opponent: s.opponent,
    phase: s.phase,
  };
}
// Run the exact same preparation and assignment used at tipoff on a copy.
// A prepared opponent may promote reserves after scouting our scheme.
export function openingOpponents(s,roster,plan){
  const match=openMatch({...s,aiTactics:plan},roster);
  return rotation(match,1).map(id=>match.sides[1].find(p=>p.id===id));
}
// A short bench spell is a match decision, never a permanent minutes edit.
export function canRest(m,id){
  return m.active[0].includes(id) && m.box[0][id]?.pf===5 &&
    m.sides[0].some(p=>!m.active[0].includes(p.id) && !m.foulRest?.some(r=>r.id===p.id) && !p.temporary && available(p) && m.box[0][p.id].pf<6);
}
export function openingFive(m,k){return rotation({...m},k);}
function rotation(m, k) {
  const rows = m.box[k],
    side = m.sides[k];
  const eligible = side.filter((p) => !p.temporary && available(p) && rows[p.id].pf < 6);
  if(k===0 && m.foulRest){
    // When the bench is exhausted an available player must return.
    m.foulRest=m.foulRest.filter(rest=>{
      const i=eligible.findIndex(p=>p.id===rest.id);
      if(i<0 || eligible.length<=5)return false;
      eligible.splice(i,1);
      return true;
    });
  }
  const pool = eligible.filter(p => p.minutes !== 0);
  if (pool.length < 5) pool.push(...eligible.filter(p => p.minutes === 0).slice(0,5-pool.length));
  // Every eligible player stays on court when there is no bench.
  if(pool.length<5)return pool.map(p=>p.id);
  const elapsed = Object.values(rows).reduce((n, row) => n + row.seconds, 0) / 5;
  const selected = [];
  for (const pos of positions) {
    const assigned=pool.find(p=>p.rotationSlot==='starter-'+pos);
    if(elapsed===0 && assigned){
      selected.push(assigned);
      continue;
    }
    const score = (p) => {
      const slot = p.rotationSlot;
      const starter = slot ? slot.startsWith('starter-') : side.indexOf(p) < 5;
      const target = p.minutes ?? (slot ? roleMinutes(slot) :
        starter ? rotationWeights.starterMinutes : rotationWeights.benchMinutes);
      const targetPosition = slot?.split('-')[1] ?? p.pos;
      return target / 48 * (elapsed + rotationWeights.lookahead) - rows[p.id].seconds +
        (targetPosition === pos ? rotationWeights.positionWeight : 0) +
        (starter ? rotationWeights.startingWeight : 0) - p.fatigue * rotationWeights.fatigueWeight;
    };
    // At tipoff every eligible assigned starter is reserved for their slot.
    const candidates = pool
      .filter(p => !selected.includes(p) && !(elapsed===0 && p.rotationSlot?.startsWith('starter-')))
      .sort((a, b) => score(b) - score(a));
    selected.push(candidates[0]);
  }
  if(k===0){
    applyPrepShift(m,selected,pool,elapsed);
    applyTrialShift(m,selected,pool,elapsed);
    if(m.rotationStrategy==='stagger' && m.starters)staggerStarters(m,selected,pool);
  }
  return selected.map((p) => p.id);
}
// Only allocate an already earned assist. Keep one draw and the original score.
function pickPasser(s,players){
  const weights=players.map(p=>clamp(skill(p,'passing')-35,12,65));
  let roll=random(s)*weights.reduce((a,b)=>a+b,0);
  return players.find((_,i)=>(roll-=weights[i])<0)??players.at(-1);
}
const choose = (s, list) => list[Math.floor(random(s) * list.length)];
function skill(p, key) {
  const value = Number(p.attributes?.[key] ?? p.ovr);
  return (
    (Math.min(100, value) + Math.log1p(Math.max(0, value - 100)) * stamina.overCap) *
      (p.matchFitness ?? 1) -
    (p.fatigue ?? 0) * stamina.penalty
  );
}
const tendency = (player, key, neutral = 0.5) => (player.tendencies?.[key] ?? neutral) - neutral;
// Vintage teams keep their shot diet on a modern floor. Temper today's generic
// spacing prior without removing player tendencies or responses to coverage.
function rivalArc(year,id,outside){
  if(year<1979)return 0;
  if(year<1994)return outside*(year<1985?.12:.22);
  if(year<2004)return outside*(year>=1994 && year<=1996?.57:.50);
  if(year<2015)return outside*.67;
  return id==='spread'?outside*.69:id==='split'?outside*.74:outside;
}
function scorer(s, list, tactic, focus, style) {
  const weights = list.map(
    (p) =>
      Math.max(1, skill(p, 'insideScoring') - usage.baseline) *
      (1 + tendency(p, 'usage')) *
      (p.traits?.includes('highUsage') ? usage.high : 1) *
      (p.id === focus ? usage.focus : 1) *
      (style?.crew?.includes(p) ? 1+style.usage : 1) *
      (p.role === 'core' ? usage.core : p.role === 'support' ? usage.support : 1) *
      (tactic === 'Post Up' && ['PF', 'C'].includes(p.pos) ? usage.postBig : 1),
  );
  let point = random(s) * weights.reduce((a, b) => a + b, 0);
  return list.find((_, i) => (point -= weights[i]) < 0) ?? list.at(-1);
}
// A post entry can finish on the block, or create a shot for a teammate.
// Use the current five, not depth chart or OVR, on both sides of the ball.
function postEntry(atk,p,guard,defense,prev,k,quarter){
  const bigs=atk.filter(x=>x.pos==='PF'||x.pos==='C');
  if(!bigs.length)return null;
  const hub=bigs.reduce((a,b)=>skill(a,'postScoring')>=skill(b,'postScoring')?a:b);
  const putback=prev?.quarter===quarter && prev.reboundSide===k && prev.side===k && prev.rebounderId===p.id;
  if(putback)return {putback:true,outside:-1,rim:1,contact:0};
  const help=defense==='2-3 Zone'||defense==='Double Team';
  if(bigs.includes(p)){
    // A deep seal leads to a finish rather than a contested hook.
    const edge=skill(p,'postScoring')-skill(guard,'interiorDefense');
    return {outside:-selection.post,rim:clamp(.27+edge*.003,.14,.36),
      contact:clamp(.34-edge*.006+(help ? .08 : 0),.16,.58)};
  }
  const vision=clamp((skill(hub,'passing')-60)/30,0,1);
  const cut=clamp((skill(p,'offBallMovement')-60)/30,0,1);
  return {passer:hub,outside:help ? .12 : .03,rim:.1+.14*cut,contact:0,
    setup:.12+.18*vision};
}

// Scout only what has been shown on court. Respect the AI's decision to
// call an adjustment, the early learning period, and late comeback presses.
function readAtBreak(s,m){
  const previous=s.aiTactics;
  intervalAdjustment(s,m);
  if(s.mode!=='legendary'||s.games<5||s.aiTactics===previous||
      s.aiTactics.defense==='Full Court Press' && m.quarter>=4)return;
  const shots=m.events.slice(-36).filter(e=>e.side===0&&e.shotType).slice(-12);
  if(shots.length<10)return;
  const highVolume=shots.filter(e=>e.shotType==='threePoint').length>=8;
  const postTouches=shots.filter(e=>e.court?.offense==='Post Up'&&e.shotType!=='threePoint').length;
  // The extra defender leaves room for a cutter or a weak-side kick-out.
  if(highVolume){
    s.aiTactics.defense='3-2 Zone';
    s.aiTactics.closeOut=true;
  }else if(postTouches>=8){
    s.aiTactics.defense='2-3 Zone';
    delete s.aiTactics.closeOut;
  }
}

function finishPeriod(s, m) {
  if (m.clock > 0) return;
  if (m.quarter >= 4 && m.score[0] !== m.score[1]) {
    m.done = true;
    return;
  }
  m.quarter++;
  m.clock = m.quarter > 4 ? rules.overtime : rules.quarter;
  m.ball =
    m.quarter > 4 ? (random(s) < 0.5 ? 0 : 1) : [2, 3].includes(m.quarter) ? 1 - m.jump : m.jump;
  m.fouls = [0, 0];
  m.lateFouls = [0, 0];
  m.shotClock = 24;
  m.dead = true;
  m.periods.push([0, 0]);
  if (m.quarter > 4) m.timeouts = [2, 2];
  readAtBreak(s,m);
}
function updateLineups(m){
  m.active=[rotation(m,0),rotation(m,1)];
  const short=m.active.findIndex(line=>line.length<3);
  if(short!==-1){
    m.forfeitSide=short;
    m.done=true;
  }
}
export function wonMatch(m){
  return m.forfeitSide==null?m.score[0]>m.score[1]:m.forfeitSide===1;
}
export function possession(s, m) {
  if (m.done) return;
  if (m.dead || m.active.some((ids,k)=>ids.some(id=>{
    const p=m.sides[k].find(p=>p.id===id);
    return p.temporary || !available(p) || m.box[k][id].pf>=6;
  }))) {
    if (m.quarter <= 4 && m.clock <= rules.quarter/2 && m.scoutedQuarter !== m.quarter && scoutingDepth(s)>0) {
      m.scoutedQuarter=m.quarter;
      const readiness=((m.preparation ?? 0) + m.quarter * .61803398875) % 1;
      if (readiness < scoutingDepth(s)) readAtBreak(s,m);
    }
    updateLineups(m);
    if(m.done)return;
    m.starters ??= m.active.map((ids) => [...ids]);
  }
  const k = m.ball,
    d = 1 - k;
  const active = m.active.map((ids, i) => ids.map((id) => m.sides[i].find((p) => p.id === id)));
  const atk = active[k],
    def = active[d];
  const call = m.playCalls?.[k];
  const plan=k===1 && m.bossTier && m.dynasty?.left ? m.dynasty.plan : null;
  const baseTactics = k === 0 ? s.tactics : plan?dynastyCall(m,s.aiTactics,atk):s.aiTactics;
  const rivalLead=k?baseTactics.focusId:s.aiTactics.focusId;
  const benchOffense=k===0 && !call && s.benchOffense &&
    atk.filter(player=>!m.starters[0].includes(player.id)).length>=2 ? s.benchOffense : null;
  const offenseOverride=k===0 && (call || benchOffense);
  const calledTactics = offenseOverride ? {...baseTactics, offense:offenseOverride} : baseTactics;
  const tactics = preparedOffense(m,k,calledTactics,call);
  const baseDefense = (d === 0 ? s.tactics : s.aiTactics).defense;
  const defense = call && d === 0 ? call : baseDefense;
  const scheme=k===0?tactics.offense:defense;
  if(m.continuedBoost && m.continuedBoost[k]!==scheme)m.continuedBoost[k]=null;
  const changedSet=call && call!==(k===0?baseTactics.offense:baseDefense) && call!==m.continuedBoost?.[k];
  if(call)m.playCalls[k]=null;
  const schemeChange=m.reviewPlans?.[k] && !call && !benchOffense;
  if(m.reviewPlans)m.reviewPlans[k]=null;
  let instruction = 0;
  const rival=k===1 && m.rivalStyle;
  const signature=rival && !plan && m.rivalVariant;
  const final=m.bossTier===15;
  const scouted=final && k===0 && m.dynasty?.read>=3 && m.dynasty.observed===tactics.offense;
  const style=s.identity?identityPlay(s,m,active[0],k,scheme):null;
  const selected = scorer(s, atk, plan==='post'?'Isolation':tactics.offense, tactics.focusId,plan && ['iso','post','highLow'].includes(plan)?
    {crew:atk.filter(x=>x.id===tactics.focusId),usage:plan==='post'?1.4:.92}:style);
  // Open with a real touch by the designated closer unless help forces a pass.
  const opening=plan && !m.dynasty.shown && ['iso','post','highLow','cut'].includes(plan);
  const p = opening && defense!=='Double Team' ? atk.find(x=>x.id===tactics.focusId)??selected : selected;
  const styleShot=style && (!style.crew || style.crew.includes(p)) ? style.accuracy??0 : 0;
  const guard =
    (d===1 && s.aiTactics.primaryThreat?scoutedGuard(def,atk,atk.indexOf(p),s.aiTactics.primaryThreat):
      def.find((other) => d === 0 && other.id === s.tactics.matchups?.[p.id])) ?? (d===0?preparedGuard(m,atk,def,p,s.tactics.matchups):null) ?? def[atk.indexOf(p)%def.length];
  const outsidePlan=preparedOutside(m,k,calledTactics,call,p.id);
  const b = m.box[k][p.id],
    g = m.box[d][guard.id];
  const elapsed = Math.min(
    m.clock,
    m.shotClock,
    Math.max(
      pace.min,
      Math.round(
        (tactics.offense === 'Run and Gun' ? pace.fast : pace.normal) +
          (signature==='early'?-1.1:!plan && rival==='showtime'?1.8:0) + (style?.time??0) + random(s) * pace.spread -
          (tactics.tempo ?? 0) * pace.tempo -
          tendency(p, 'transition') * pace.transition,
      ),
    ),
  );
  m.clock -= elapsed;
  if(m.foulRest){
    for(const rest of m.foulRest)rest.seconds-=elapsed;
    m.foulRest=m.foulRest.filter(r=>r.seconds>0);
    if(!m.foulRest.length)delete m.foulRest;
  }
  // Keep the previous possession model for matches already in progress.
  const spacingRules=m.tacticalSpacing;
  const rush=tactics.offense==='Run and Gun';
  const press=defense==='Full Court Press';
  const trap=defense==='Double Team';
  const motion=tactics.offense==='Motion Offense';
  const zone=defense==='2-3 Zone' ? .07 : defense==='3-2 Zone' ? -.06 : 0;
  for (let i = 0; i < 2; i++) for (const id of m.active[i]) m.box[i][id].seconds += elapsed;
  for (let i = 0; i < 2; i++)
    for (const player of m.sides[i]) {
      const on = m.active[i].includes(player.id),
        rate = on
          ? stamina.drain - (skill(player, 'stamina') - 65) * stamina.rating
          : -stamina.rest;
      const extra=on && i===0 && style?.drain && (!style.crew || style.crew.includes(player)) ? style.drain : 0;
      const load=on && spacingRules ? (i===k && rush ? .13 : i===d && press ? .22 : 0) : 0;
      player.fatigue = clamp(player.fatigue + rate * (1+extra+load) * elapsed, 0, 100);
    }
  let fit;
  let shotType = null,
    assistId = null,
    teamBoardSide = null,
    rebounderId = null,
    reboundSide = null,
    freeThrows = null,
    andOne = false;
  let change = true,
    dead = false,
    remainingClock = 24,
    point = 0,
    event = 'miss';
  const roll = random(s);
  if (elapsed === m.shotClock && random(s) < turnovers.clock) {
    b.tov++;
    event = 'clock';
    dead = true;
  } else if (
    roll <
    turnovers.base + (style?.turnover??0) +
      (press ? turnovers.press : 0) +
      (spacingRules ? (rush ? .009 : 0)+(trap?clamp(.014-(skill(p,'passing')-65)*.0006,0,.03):0) : 0) -
      (skill(p, 'ballHandling') - 65) * turnovers.handling
  ) {
    b.tov++;
    if (random(s) < turnovers.steal) {
      event = 'steal';
      g.stl++;
    } else if (random(s) < turnovers.offensiveFoul) {
      event = 'offFoul';
      b.pf++;
      dead = true;
    } else {
      event = 'turnover';
      dead = true;
    }
  } else {
    const spacing = atk.reduce((sum, x) => sum + skill(x, 'threePoint'), 0) / 5;
    const lowTriangle=!plan && rival==='triangle' && m.rivalVariant==='low' && p.id===tactics.focusId;
    const postPlay=(tactics.offense==='Post Up' && plan!=='post')||lowTriangle;
    // Preserve the career shot table and RNG order for in-progress season saves.
    const post=postPlay && s.mode==='legendary'?postEntry(atk,p,guard,defense,m.last,k,m.quarter):null;
    const classicPost=postPlay && s.mode!=='legendary';
    const hardCloseout=d===1 && s.aiTactics.closeOut && defense==='3-2 Zone';
    // An aggressive close-out opens a lane, especially for off-ball cutters.
    const backCut=hardCloseout ? clamp((skill(p,'offBallMovement')-55)*.006,0,.24) : 0;
    const insidePrep=tactics!==calledTactics && m.prep?.plan==='inside' && m.prep.playerId===p.id;
    const outside = clamp(
      selection.three + (style?.outside??0) + (spacingRules?zone:0) +
        tendency(p, 'threePoint', selection.shooterNeutral) * selection.preference +
        (tactics.offense === 'Five Out' ? selection.fiveOut : signature==='stepback' ? .19 : 0) +
        (classicPost ? -selection.post : post?.outside??0) +
        (spacing - selection.spacingNeutral) * selection.spacing +
        outsidePlan * selection.outside + trialShotPreference(m,k,p.id) -
        (hardCloseout?selection.scoutedCloseout:0),
      selection.threeMin,
      selection.threeMax,
    );
    // Style alters the shots attempted, never the outcome of the shot.
    const rimBias=signature==='snake'?-.36:signature==='stepback'?.31:signature==='tandem'?.15:0;
    const arc=rival ? rivalArc(m.rivalYear??s.opponentYear,rival,outside) : outside;
    const three = !post?.putback && random(s) < (plan==='post' && p.id===tactics.focusId ? 0 : plan==='iso' ? arc*.4 : arc);
    const rim =
      !three &&
      random(s) <
        (tactics.offense === 'Pick and Roll' ? selection.roll : selection.rim) +
          tendency(p, 'driving') * selection.drive + (style?.rimChance??0) + (post?.rim??0) +
          (plan==='cut'?.29:plan==='iso'?.17:plan==='highLow'?.17:plan?0:rival==='drive'||rival==='showtime'?.09:rival==='triangle' && !lowTriangle?-.13:0) +
          backCut + rimBias + (insidePrep ? .22 : 0) +
          (spacingRules ? (motion && skill(p,'offBallMovement') >= 75 ? .09 : 0) + (rush ? .05 : 0) - zone : 0);
    shotType = plan==='post' && !three && p.id===tactics.focusId ? 'post' : three
      ? 'threePoint'
      : !rim
        ? 'midrange'
        : classicPost || (post?.contact && random(s)<post.contact)
          ? 'post'
          : random(s) <
              clamp(
                selection.dunk + (skill(p, 'vertical') - 65) * selection.vertical,
                selection.dunkMin,
                selection.dunkMax,
              )
            ? 'dunk'
            : random(s) < selection.inside
              ? 'inside'
              : 'layup';
    const fouled =
      random(s) <
      (three ? fouls.outside : fouls.inside) +
        (post && rim && !post.passer ? .045 : spacingRules && classicPost && rim ? .035 : 0) +
        (press ? fouls.press : 0) +
        tendency(guard, 'defensiveAggression') * fouls.aggression;
    const shooting = fouled && random(s) < fouls.shooting;
    if (fouled) {
      g.pf++;
      m.fouls[d]++;
      if (m.clock <= 120) m.lateFouls[d]++;
      dead = true;
    }
    const penalty = m.fouls[d] > (m.quarter > 4 ? 3 : 4) || m.lateFouls[d] >= 2;
    if (fouled && !shooting && !penalty) {
      change = false;
      remainingClock = Math.max(14, m.shotClock - elapsed);
      event = 'foul';
    } else {
      const offSkill = skill(
        p,
        three
          ? 'threePoint'
          : shotType === 'post'
            ? 'postScoring'
            : rim
              ? 'insideScoring'
              : 'midrange',
      );
      const stop = skill(guard, rim ? 'interiorDefense' : 'perimeterDefense');
      const coverage=hardCloseout?(three?
        -clamp(skill(guard,'perimeterDefense')/100,0,1)*defenseAdjustments.scoutedArc:
        rim?defenseAdjustments.scoutedDrive:0):0;
      const interaction = coverage +
        (defense === 'Drop Coverage' ? three ? defenseAdjustments.drop : rim && s.mode==='legendary' ? -.032 : 0 : 0) +
        (defense === '2-3 Zone'
          ? three
            ? defenseAdjustments.zone23Arc
            : defenseAdjustments.zone23Inside
          : 0) +
        (defense === '3-2 Zone'
          ? three
            ? defenseAdjustments.zone32Arc
            : defenseAdjustments.zone32Inside
          : 0) +
        (defense === 'Double Team'
          ? p.id === (style?.aceId??tactics.focusId)
            ? defenseAdjustments.doubleTarget
            : defenseAdjustments.doublePass
          : 0) +
        (defense === 'Switch Defense' && tactics.offense === 'Pick and Roll'
          ? defenseAdjustments.switchPick
          : 0);
      const passing = atk.reduce((sum, x) => sum + skill(x, 'passing'), 0) / 5;
      const movement = ['Triangle Offense', 'Motion Offense', 'Pick and Roll'].includes(
        tactics.offense,
      );
      const isolation =
        tactics.offense === 'Isolation' ? (skill(p, 'ballHandling') - 65) * accuracy.isolation : 0;
      const legend = p.legendary ? p.passive : null;
      const clutch = m.quarter >= 4 && m.clock < 120 && Math.abs(m.score[0] - m.score[1]) <= 8;
      const starScale =
        1 + (p.stars >= 3 ? traits.thirdStar : 0) + (p.stars >= 5 ? traits.fifthStar : 0);
      const passive =
        (legend === 'Last Shot' || legend === 'Mamba'
          ? clutch
            ? traits.lastShot
            : 0
          : ['Diesel', 'Dream Shake', 'Answer'].includes(legend)
            ? rim
              ? traits.post
              : 0
            : legend === 'Showtime'
              ? tactics.offense === 'Run and Gun'
                ? traits.showtime
                : 0
              : legend === 'Fundamental'
                ? traits.fundamental
                : legend && legend !== 'Worm'
                  ? traits.general
                  : 0) * starScale;
      const assistBonus = atk.some((x) => x.legendary && x.passive === 'Gravity' && x !== p)
        ? traits.gravity
        : 0;
      const coaching =
        k === 0
          ? ((s.coaches?.offense ?? 1) - 1) * accuracy.coach + (m.temporaryCoachBonus ?? 0)
          : -((s.coaches?.defense ?? 1) - 1) * accuracy.coach;
      const familiarity = (k === 0 ? (s.familiarity ?? 0) : 0) * accuracy.familiarity;
      if(!fouled || shooting)fit=shotFit(atk,def,tactics.offense,defense,p,guard,three,rim);
      // Five-out shooters relocate against a hard closeout. A stationary
      // shooter or a lineup with no other credible threat gets no benefit.
      const relocation=s.mode==='legendary' && three && tactics.offense==='Five Out' &&
        atk.filter(x=>x!==p && skill(x,'threePoint')>=75).length>=2 ?
        clamp((skill(p,'offBallMovement')+offSkill-135)/40,0,1)*
        (hardCloseout ? .05 : .022):0;
      const mismatch=plan==='post' && p.id===tactics.focusId && !three ? .044 :
        plan==='highLow' && rim ? .052 : 0;
      // A switch takes away the backdoor lane but still leaves perimeter shots live.
      const laneDenied=final && plan==='cut' && defense===answerTo(plan) && !three;
      const planEdge=plan && defense!==answerTo(plan) ? (final ? .064+mismatch : .031) : 0;
      const chance = clamp(
        (scouted?-.032:0) + planEdge - (laneDenied ? .06 : 0) +
        relocation + rules.shots[shotType] -
          (three ? accuracy.contestThree : rim ? accuracy.contestRim : accuracy.contestMid) +
          (offSkill - 65) * accuracy.shooter -
          (stop - 65) * accuracy.defender +
          (fit?.delta??0) + interaction + (matchBalance.matchups[tactics.offense]?.[defense] ?? 0) +
          isolation +
          (movement ? (passing - 65) * accuracy.movement : 0) +
          passive +
          assistBonus +
          coaching +
          familiarity + styleShot + (three?style?.three??0:rim?style?.rim??0:0) +
          (clutch && p.traits?.includes('clutch') ? traits.clutch : 0),
        accuracy.min,
        accuracy.max,
      );
      const attempt=!fouled || shooting;
      if(attempt){
        const directed=m.instructions?.[k]??0;
        if(directed===2)instruction=2;
        else if((directed===1 || changedSet) && !schemeUsed(m,k,scheme)){
          instruction=1;
          markSchemeUsed(m,k,scheme);
        }
        if(m.instructionOrigins)m.instructionOrigins[k]=null;
      }
      const coached=instructedAccuracy(chance,k,instruction);
      if(attempt && m.instructions)m.instructions[k]=0;
      const made = attempt && random(s) < coached * (shooting ? fouls.andOne : 1);
      if (!fouled || made) {
        b.fga++;
        if (three) b.threeAtt++;
      }
      if (made) {
        point = three ? 3 : 2;
        b.fgm++;
        if (three) b.threeMade++;
        event = 'make';
        if (!post?.putback &&
          random(s) <
          (tactics.offense === 'Isolation' ? assists.isolation : assists.base) +
            (plan==='cut'||plan==='highLow'?.15:plan?0:rival==='split'?.10:rival==='swing'?.025:rival==='drive'?-.04:0) +
            (passing - 65) * assists.skill + (style?.assist??0) +
            tendency(p, 'passing') * assists.preference + (post?.setup??0)
        ) {
          // Use a real, active initiator for the two-man game or high-post feed.
          const creator=signature==='tandem'?atk.find(x=>x.identityId==='h-stockjo01')?.id:
            ['relay','snake'].includes(signature) && atk.some(x=>x.id===rivalLead)?rivalLead:style?.creatorId;
          assistId = creator && creator!==p.id && random(s)<.62 ? creator : post?.passer?.id ?? pickPasser(
            s,
            atk.filter((x) => x !== p),
          ).id;
          m.box[k][assistId].ast++;
        }
      }
      let rebound = !made;
      if (fouled) {
        const n = made ? 1 : shooting && three ? 3 : 2;
        andOne = made;
        event = 'free';
        freeThrows = [];
        for (let i = 0; i < n; i++) {
          b.fta++;
          const hit =
            random(s) <
            clamp(
              rules.shots.freeThrow + (skill(p, 'freeThrow') - 65) * accuracy.ftRating,
              accuracy.ftMin,
              accuracy.ftMax,
            );
          freeThrows.push(hit);
          if (hit) {
            point++;
            b.ftm++;
          }
          rebound = !hit;
        }
      }
      if (rebound) {
        const blocked =
          !fouled &&
          random(s) <
            (rim ? boards.blockRim : boards.blockOutside) *
              clamp(
                1 + (skill(guard, 'block') - 65) * boards.blockSkill,
                boards.blockMin,
                boards.blockMax,
              );
        if (blocked) g.blk++;
        const offensive =
          random(s) <
          clamp(
            boards.offensive + (style?.board??0) +
              (tendency(atk.at(-1), 'reboundingAggression') -
                tendency(def.at(-1), 'reboundingAggression')) *
                boards.aggression +
              (atk.some((x) => x.legendary && x.passive === 'Worm') ? traits.worm : 0) +
              (skill(atk.at(-1), 'offensiveRebound') - skill(def.at(-1), 'defensiveRebound')) *
                boards.skill,
            boards.min,
            boards.max,
          );
        const rebSide = offensive ? k : d,
          bigs = active[rebSide].slice(2);
        const teamBoard = m.clock === 0 || random(s) < boards.teamShare;
        if (teamBoard) {
          teamBoardSide=rebSide;
          m.teamRebounds ??= [0, 0];
          m.teamRebounds[rebSide]++;
          dead = true;
        } else {
          const rebounder = choose(s, random(s) < boards.bigShare ? bigs : active[rebSide]);
          rebounderId = rebounder.id;
          reboundSide = rebSide;
          m.box[rebSide][rebounder.id].reb++;
          if (offensive) m.box[k][rebounder.id].oreb++;
        }
        if (offensive) {
          change = false;
          remainingClock = 14;
        }
        if (!fouled)
          event = blocked ? 'block' : teamBoard ? 'teamBoard' : offensive ? 'offReb' : 'miss';
      } else {
        dead = dead || m.clock <= 120;
      }
    }
  }
  b.pts += point;
  m.score[k] += point;
  m.periods.at(-1)[k] += point;
  for (let i = 0; i < 2; i++)
    for (const id of m.active[i]) m.box[i][id].plusMinus += i === k ? point : -point;
  // Freeze roles now. A replay must not borrow a later lineup or evolution.
  const identity=m.playedIdentity && style && !(style.accuracy<0) ? m.playedIdentity : null;
  const crew=identity?.id==='bench'?active[0].filter(player=>!m.starters[0].includes(player.id)):
    (identity?.id==='towers'||identity?.branch==='stretch')?active[0].filter(player=>player.pos==='PF'||player.pos==='C'):null;
  const previousCover=k===0?m.events.findLast(e=>e.side===0)?.court?.defense:null;
  m.last = {
    quarter: m.quarter,
    clock: m.clock,
    court: { active: m.active, offense: tactics.offense, defense, freeThrows, andOne, elapsed, shotClock: m.shotClock,
      ...(teamBoardSide!==null?{teamBoardSide}:{}),
      ...(previousCover && previousCover!==defense?{previousCover}:{}),
      ...(k===0 && event==='offFoul' && b.pf===5 ? {fifthFoul:p.name} :
        d===0 && (event==='foul'||event==='free') && g.pf===5 ? {fifthFoul:guard.name} : {}),
      ...(fit ? {fit:fit.key} : {}),
      ...(m.instructions?.[k]?{pendingBoost:m.instructions[k]}:{}),
      ...(call ? {playCall:call} : {}),
      ...(m.rivalStyle ? {rivalStyle:m.rivalStyle}:{}),
      ...(scouted?{rivalRead:true}:{}),
      ...(plan?{rivalPlan:plan,...(m.dynasty.left===m.dynasty.duration && !m.dynasty.shown?
        {rivalSwitch:true,stalled:m.dynasty.stalled}:{})}:{}),
      ...(m.rivalVariant ? {rivalVariant:m.rivalVariant}:{}),
      ...(m.rivalStyle && m.active[1].includes(rivalLead)?{rivalLead}:{}),
      ...(identity ? {styleActive:true,styleId:identity.id}:{}),
      ...(identity?.level===2 && identity.branch ? {styleBranch:identity.branch}:{}),
      ...(crew ? {styleCrew:crew.map(player=>player.id)}:{}),
      ...(identity?.branch==='spark' && style.crew?.length ? {styleSpark:style.crew[0].id}:{}),
      ...(style?.aceId ? {styleAce:style.aceId}:{}),
      ...(schemeChange ? {schemeChange:true} : {}),
      ...(benchOffense ? {benchOffense} : {}), ...(instruction ? {instruction} : {}),
      ...(tactics!==calledTactics ? {prepFocus:tactics.focusId} : {}),
      ...(d===1 && s.aiTactics.closeOut && defense==='3-2 Zone'?{closeOut:true}:{}) },
    side: k,
    playerId: p.id,
    name: p.name,
    type: event,
    defenderId: guard.id,
    shotType: event === 'foul' ? null : shotType,
    assistId,
    rebounderId,
    reboundSide,
    points: point,
    score: [...m.score],
    text: p.name + ' · ' + messages[event] + (point ? ' +' + point : ''),
  };
  if (event === "steal" || event === "block") m.last.defenderName = guard.name;
  const highlights = playerHighlights(s,m,m.last);
  if (highlights.length) m.last.highlights = highlights;
  markPrepMoment(m,m.last,atk,def,s.tactics.matchups);
  recordTrialShot(m,m.last);
  m.events.push(m.last);
  if(m.last.court.rivalSwitch)m.dynasty.shown=true;
  settleDynasty(m,change || m.clock===0);
  if (change || m.clock === 0) m.possessions[k]++;
  m.ball = change ? d : k;
  m.dead = dead;
  m.shotClock = remainingClock;
  function recordExit(side,player,reason){
    const exit={side,id:player.id,name:player.name,reason,remaining:m.active[side].length};
    (m.last.exits??=[]).push(exit);
    if(m.forfeitSide===side)m.forfeitExit=exit;
  }
  if(b.pf>=6 || g.pf>=6){
    updateLineups(m);
    if(b.pf>=6)recordExit(k,p,"fouls");
    if(g.pf>=6)recordExit(d,guard,"fouls");
    if(m.done)return;
  }
  // Keep medical rolls independent of the play-by-play RNG and save their cursor.
  const medical={rng:m.medicalRng??((s.rng^0x9e3779b9)>>>0),mode:s.mode,phase:s.phase,medicalDay:s.medicalDay};
  for(const [side,players] of active.entries()){
    for(const player of players){
      if(m.box[side][player.id].pf<6 && liveInjury(player,medical,elapsed,side===0?s.buildings?.medical??1:1)){
        (m.last.injuries??=[]).push({side,id:player.id,name:player.name});
        m.dead=true;
        updateLineups(m);
        recordExit(side,player,"injury");
        if(m.done){
          m.medicalRng=medical.rng;
          return;
        }
      }
    }
  }
  m.medicalRng=medical.rng;
  finishPeriod(s, m);
}
