import {towerStyle} from './tower-style.js';
import {available,fitness} from './health.js';
import {matchBalance} from '../data/match-balance.js';
import {legendarySeasons} from './legend-rosters.js';
import {assemble} from './league.js';
import {positions, rules} from './rules.js';
import {projectedMinutes} from './rotation-strategy.js';
import {roleMinutes,rosterAssignments} from './roster-plan.js';

const rating=(p,key)=>p.attributes?.[key]??p.ovr;
const ranked=(list,score)=>list.reduce((best,p)=>!best || score(p)>score(best)?p:best,null);
const fixtureKey=s=>[s.mode,s.team,s.season,s.history.length,s.phase,s.floor,s.opponent,s.opponentYear].join('/');
const isBig=p=>p.pos==='PF'||p.pos==='C';

// Opponent offensive boards / (their offensive boards + our defensive boards).
// Uncredited team boards stay out of both counts. Older partial boxes can use
// the possession feed; missing evidence never implies a 100% rebound rate.
function boardEvidence(last){
  const ours=Object.values(last?.box?.[0]??{});
  const theirs=Object.values(last?.box?.[1]??{});
  if(ours.length && theirs.length && ours.every(p=>Number.isFinite(p.reb)&&Number.isFinite(p.oreb)) &&
    theirs.every(p=>Number.isFinite(p.oreb))){
    const priorBoards=theirs.reduce((sum,p)=>sum+p.oreb,0);
    const defensive=ours.reduce((sum,p)=>sum+Math.max(0,p.reb-p.oreb),0);
    return {priorBoards,boardChances:priorBoards+defensive};
  }
  const recovered=last?.events?.filter(e=>e.side===1 && e.rebounderId && (e.reboundSide===0 || e.reboundSide===1))??[];
  return {priorBoards:recovered.filter(e=>e.reboundSide===1).length,boardChances:recovered.length};
}

function effective(p,raw){
  return raw*fitness(p)-(p.fatigue??0)*matchBalance.stamina.penalty;
}

// The primary skill names the observable threat. Supporting skills break close
// calls between a spot-up shooter, a penetrating guard and a low-post scorer.
function shotThreat(p){
  const options=[
    {stat:'threePoint',skill:rating(p,'threePoint')*.85+rating(p,'offBallMovement')*.15},
    {stat:'midrange',skill:rating(p,'midrange')*.85+rating(p,'ballHandling')*.15},
    {stat:'driving',skill:rating(p,'driving')*.65+rating(p,'insideScoring')*.35},
    {stat:'insideScoring',skill:rating(p,'insideScoring')*.8+rating(p,'strength')*.2},
  ];
  if(isBig(p))options.push({stat:'postScoring',skill:rating(p,'postScoring')*.8+rating(p,'strength')*.2});
  const shot=ranked(options,x=>x.skill);
  return {p,stat:shot.stat,score:effective(p,shot.skill*.7+p.ovr*.3)};
}

function defenseFit(p,target,stat){
  let grade;
  if(stat==='threePoint' || stat==='midrange')
    grade=.8*rating(p,'perimeterDefense')+.2*rating(p,'speed');
  else if(stat==='driving')
    grade=.5*rating(p,'interiorDefense')+.35*rating(p,'perimeterDefense')+.15*rating(p,'speed');
  else grade=.8*rating(p,'interiorDefense')+.2*rating(p,'strength');
  return effective(p,grade)-4*Math.abs(positions.indexOf(p.pos)-positions.indexOf(target.pos));
}

function offensiveEvidence(last){
  const ours=Object.values(last?.box?.[0]??{});
  const total=stat=>ours.length && ours.every(p=>Number.isFinite(p[stat]))
    ? ours.reduce((n,p)=>n+p[stat],0):null;
  return {priorTov:total('tov'),priorPossessions:last?.possessions?.[0]??null,
    priorThreeAtt:total('threeAtt'),priorThreeMade:total('threeMade'),priorFga:total('fga')};
}

function wear(p){
  return Math.max((p.fatigue??0)/42,(100-(p.condition??100))/22);
}

const relief=8;
function restPair(candidates,starters,minutes){
  const tired=candidates.filter(p=>starters.has(p.id) && minutes[p.id]>=20 && wear(p)>=1).sort((a,b)=>wear(b)-wear(a));
  for(const starter of tired){
    const backups=candidates.filter(p=>!starters.has(p.id) && minutes[p.id]+relief<=48 && wear(p)<1 && wear(p)<=wear(starter)-.28 &&
      (p.pos===starter.pos || p.secondaryPositions?.includes(starter.pos)));
    const reserve=ranked(backups,p=>effective(p,p.ovr));
    if(reserve)return {starter,reserve};
  }
  return null;
}

function briefFor(s,opponents){
  const opponentsReady=opponents.filter(p=>available(p) && p.minutes!==0);
  if(!opponentsReady.length)return null;
  const {priorBoards,boardChances}=boardEvidence(s.lastMatch);
  const top=opponentsReady.slice().sort((a,b)=>b.ovr-a.ovr).slice(0,8);
  const rebounder=ranked(top,p=>effective(p,rating(p,'offensiveRebound')));
  const shot=ranked(top.map(shotThreat),threat=>threat.score);
  const slots=Object.entries(rosterAssignments(s));
  const starters=new Set(slots.filter(([slot])=>slot.startsWith('starter-')).map(([,id])=>id));
  const rotation=matchBalance.rotation;
  const minutes=s.rotationStrategy?projectedMinutes(s):Object.fromEntries(slots.map(([slot,id])=>{
    const target=starters.has(id)?rotation.starterMinutes:rotation.benchMinutes;
    return [id,s.roster.find(p=>p.id===id).minutes??(s.rotationPlan?roleMinutes(slot):target)];
  }));
  const candidates=s.roster.filter(p=>available(p) && minutes[p.id]>0);
  const big=ranked(candidates.filter(p=>isBig(p)&&!starters.has(p.id)),
    p=>effective(p,.85*rating(p,'defensiveRebound')+.15*rating(p,'strength')));
  const offense=offensiveEvidence(s.lastMatch);
  const {priorTov,priorPossessions,priorThreeAtt,priorFga}=offense;
  const defender=ranked(candidates,p=>defenseFit(p,shot.p,shot.stat));
  // Rank only evidenced needs. A ratio of 1 means exactly at that need's
  // activation threshold; more extreme misses outrank milder simultaneous ones.
  const options=[{plan:'matchup',player:defender,target:shot.p,stat:shot.stat,urgency:0}];
  const boardRate=priorBoards/boardChances;
  if(big && boardChances>=12 && boardRate>=.30 && effective(rebounder,rating(rebounder,'offensiveRebound'))>=70)
    options.push({plan:'boards',player:big,target:rebounder,stat:'offensiveRebound',urgency:boardRate/.30});
  const tovRate=priorTov/priorPossessions;
  if(!s.tactics.focusId && priorPossessions>=35 && tovRate>=.175){
    const handler=ranked(candidates.filter(p=>p.pos==='PG'||p.pos==='SG'),p=>
      effective(p,.7*rating(p,'ballHandling')+.3*rating(p,'passing')));
    const pressure=ranked(top,p=>effective(p,rating(p,'steal')));
    if(handler)options.push({plan:'security',player:handler,target:pressure,stat:'steal',urgency:tovRate/.175});
  }
  const threeShare=priorThreeAtt/priorFga;
  if(!s.tactics.focusId && priorThreeAtt!=null && priorFga>=30 && threeShare<=.325){
    const shooter=ranked(candidates,p=>effective(p,.9*rating(p,'threePoint')+.1*rating(p,'offBallMovement')));
    const rimGuard=ranked(top,p=>effective(p,rating(p,'interiorDefense')));
    if(shooter && rating(shooter,'threePoint')>=65)
      options.push({plan:'spacing',player:shooter,target:rimGuard,stat:'interiorDefense',urgency:1+(.325-threeShare)/.325});
  }
  // When the perimeter has actually gone cold, offer the opposite adjustment.
  // A volume shooter on a hot streak should not be penalized for taking threes.
  if(!s.tactics.focusId && priorThreeAtt>=20 && priorFga>=priorThreeAtt && threeShare>=.40 &&
    offense.priorThreeMade!=null && offense.priorThreeMade/priorThreeAtt<.36){
    const finisher=ranked(candidates,p=>effective(p,.65*rating(p,'insideScoring')+.35*rating(p,'driving')));
    const rimGuard=ranked(top,p=>effective(p,rating(p,'interiorDefense')));
    if(finisher && rating(finisher,'insideScoring')>=68)
      options.push({plan:'inside',player:finisher,target:rimGuard,stat:'interiorDefense',
        urgency:1+(.36-offense.priorThreeMade/priorThreeAtt)*4});
  }
  const rest=s.lastMatch?restPair(candidates,starters,minutes):null;
  if(rest)options.push({plan:'spark',player:rest.reserve,target:shot.p,stat:shot.stat,urgency:wear(rest.starter)});
  // Cool down proposals, including declined ones. When nothing fresh needs a
  // decision, keep the opponent report but omit the action for this fixture.
  const recent=s.mode==='legendary' && s.phase==='regular'?s.lastMatch?.prepOffers??[]:[];
  const eligible=options.filter(o=>!recent.slice(0,o.plan==='spark'?3:2).includes(o.plan));
  const {plan,player,target,stat}=ranked(eligible,option=>option.urgency)??
    {...options[0],plan:'report',player:null};
  const restPlayer=plan==='spark'?{id:rest.starter.id,name:rest.starter.name,
    minutesDown:relief,starterTarget:minutes[rest.starter.id],reserveTarget:minutes[rest.reserve.id],
    fatigue:rest.starter.fatigue??0,condition:rest.starter.condition??100}:null;
  const threat={id:target.id,identityId:target.identityId,pos:target.pos,name:target.name,value:rating(target,stat),stat};
  const choice=s.matchPrep;
  const selected=Boolean(player && choice?.key===fixtureKey(s) && choice.playerId===player.id &&
    choice.targetId===target.id && choice.plan===plan && (choice.restId??null)===(restPlayer?.id??null));
  const year=s.mode==='legendary'?target.year:s.season;
  const record=s.mode==='legendary'?legendarySeasons.find(row=>row.team===s.opponent&&row.year===year):null;
  return {team:s.opponent,year,record,threat,plan,
    player:player?{id:player.id,name:player.name}:null,priorBoards,boardChances,...offense,restPlayer,selected};
}

export function matchBrief(s){
  if(!s.opponent || s.match || s.reward || s.pending.length || !['regular','playoffs','tower'].includes(s.phase))return null;
  // A scratch RNG and serial produce the same lineup as tipoff, without advancing
  // the real save. An empty career office first recruits its starting five.
  if(s.mode==='career' && s.roster.length<5)return null;
  const target=s.aiStrength[s.opponent]+(s.phase==='tower'?s.floor*.55:0);
  const opponents=s.mode==='career' && s.aiRosters?.[s.opponent] ||
    assemble({...s},s.opponent,s.mode==='legendary'?s.opponentYear:s.season,target);
  const brief=briefFor(s,opponents);
  if(brief && s.phase==='tower'){
    const profile=towerStyle(s,opponents);
    if(profile)brief.rivalStyle=profile.id;
  }
  return brief;
}

export function selectMatchPrep(s,selected){
  if(selected===false){delete s.matchPrep;return;}
  const brief=matchBrief(s);
  if(selected!==true || !brief?.player)throw Error('선수를 선택하세요.');
  s.matchPrep={key:fixtureKey(s),plan:brief.plan,targetId:brief.threat.id,playerId:brief.player.id,restId:brief.restPlayer?.id??null};
}

export function startMatchPrep(s,m){
  const track=s.mode==='legendary' && s.phase==='regular';
  if(!s.matchPrep && !track)return;
  const brief=briefFor(s,m.sides[1]);
  if(track)m.prepOffers=[brief?.plan??'report',...(s.lastMatch?.prepOffers??[]).slice(0,2)];
  if(brief?.selected)m.prep={plan:brief.plan,targetId:brief.threat.id,playerId:brief.player.id,
    playerName:brief.player.name,threatName:brief.threat.name,restId:brief.restPlayer?.id,restName:brief.restPlayer?.name};
  // Apply to the disposable match copies only. An early Q1 substitution
  // alone is otherwise undone by the minute-balancing rotation later on.
  if(m.prep?.plan==='spark'){
    const rest=brief.restPlayer;
    m.sides[0].find(p=>p.id===rest.id).minutes=rest.starterTarget-relief;
    m.sides[0].find(p=>p.id===brief.player.id).minutes=rest.reserveTarget+relief;
    m.prep.minutesDown=relief;
  }
  delete s.matchPrep;
}

export function applyPrepShift(m,selected,pool){
  const prep=m.prep;
  if(!prep || prep.plan==='matchup' || !earlyShift(m.quarter,m.clock))return;
  const player=pool.find(p=>p.id===prep.playerId);
  if(!player)return;
  if(prep.plan==='spark'){
    const resting=selected.findIndex(p=>p.id===prep.restId);
    if(resting>=0){
      if(!selected.includes(player)){selected[resting]=player;return;}
      const cover=ranked(pool.filter(p=>!selected.includes(p)),p=>
        effective(p,p.ovr)-12*Math.abs(positions.indexOf(p.pos)-resting));
      if(cover)selected[resting]=cover;
      return;
    }
  }
  if(selected.includes(player))return;
  const slot=prep.plan==='boards'?4:positions.indexOf(player.pos);
  if(slot>=0)selected[slot]=player;
}

function earlyShift(quarter,clock){
  return quarter===1 && clock<=rules.quarter-90 && clock>rules.quarter-240;
}
function offensivePrep(m,side,tactics,call){
  return side===0 && !call && !tactics.focusId && earlyShift(m.quarter,m.clock) &&
    m.active[0].includes(m.prep?.playerId);
}
export function preparedOffense(m,side,tactics,call){
  if(['security','spacing','inside'].includes(m.prep?.plan) && offensivePrep(m,side,tactics,call))
    return {...tactics,focusId:m.prep.playerId};
  return tactics;
}
export function preparedOutside(m,side,tactics,call,id){
  const base=tactics.outside??0;
  if(m.prep?.playerId!==id || !offensivePrep(m,side,tactics,call))return base;
  if(m.prep.plan==='inside')return -1;
  return m.prep.plan==='spacing'?Math.max(base,.6):base;
}

// Swap the two guards rather than assigning one defender twice. A subsequent
// manual matchup for either attacker takes precedence over the prepared one.
export function preparedGuard(m,attackers,defenders,scorer,manual){
  const prep=m.prep;
  if(prep?.plan!=='matchup')return null;
  const their=attackers.findIndex(p=>p.id===prep.targetId);
  const ours=defenders.findIndex(p=>p.id===prep.playerId);
  if(their<0 || ours<0 || manual?.[prep.targetId] || manual?.[attackers[ours]?.id] ||
    Object.values(manual??{}).includes(prep.playerId))return null;
  if(scorer.id===prep.targetId)return defenders[ours];
  if(scorer===attackers[ours])return defenders[their];
  return null;
}

export function markPrepMoment(m,event,attackers,defenders,manual){
  const prep=m.prep;
  if(!prep || prep.shown || !m.active[0].includes(prep.playerId))return;
  let deployed;
  if(['security','spacing','inside'].includes(prep.plan)){
    // Mark the first possession running this assignment, even if a teammate finishes.
    deployed=event.side===0 && event.court.prepFocus===prep.playerId;
  }else if(prep.plan!=='matchup'){
    deployed=earlyShift(event.quarter,event.clock+event.court.elapsed) &&
      (prep.plan!=='spark' || !m.active[0].includes(prep.restId));
  }else if(event.side===1){
    const target=attackers.find(p=>p.id===prep.targetId);
    deployed=target && (manual?.[target.id]===prep.playerId ||
      preparedGuard(m,attackers,defenders,target,manual)?.id===prep.playerId);
  }
  if(deployed){
    event.court.prepMoment=prep.plan;
    prep.shown=true;
  }
}

export function finishMatchPrep(m){
  if(!m.prep)return;
  const result={...m.prep,seconds:0,forBoards:0,againstBoards:0,fgm:0,fga:0,teamTov:0,offensivePlays:0,threeMade:0,threeAtt:0,twoMade:0,twoAtt:0,points:0,restSeconds:0};
  for(const e of m.events){
    if(!e.court.active[0].includes(result.playerId))continue;
    if(result.plan==='matchup' && !e.court.active[1].includes(result.targetId))continue;
    if(['security','spacing','inside','spark'].includes(result.plan)){
      if(!earlyShift(e.quarter,e.clock+e.court.elapsed))continue;
      result.seconds+=e.court.elapsed;
      if(result.plan==='spark' && !e.court.active[0].includes(result.restId))result.restSeconds+=e.court.elapsed;
      if(e.side!==0)continue;
      result.offensivePlays++;
      if(['steal','turnover','clock','offFoul'].includes(e.type))result.teamTov++;
      if(e.playerId===result.playerId){
        result.points+=e.points;
        if(e.shotType==='threePoint' && (e.type!=='free' || e.court.andOne)){
          result.threeAtt++;if(e.type==='make' || e.court.andOne)result.threeMade++;
        }else if(e.court.andOne || ['make','miss','block','teamBoard','offReb'].includes(e.type)){
          result.twoAtt++;if(e.type==='make' || e.court.andOne)result.twoMade++;
        }
      }
      continue;
    }
    result.seconds+=e.court.elapsed;
    if(e.rebounderId && e.side===e.reboundSide)result[e.side===0?'forBoards':'againstBoards']++;
    if(e.side!==1 || e.playerId!==result.targetId || e.defenderId!==result.playerId)continue;
    if(e.type==='make' || e.court.andOne)result.fgm++;
    if(e.court.andOne || ['make','miss','block','teamBoard','offReb'].includes(e.type))result.fga++;
  }
  m.prepResult=result;
}
