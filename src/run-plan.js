import {openingOpponents} from './match.js';
import {freshDuo} from './run-rules.js';
import {identities} from './identity.js';
import {assemble} from './league.js';
import {coachPlan,readCounter} from './ai.js';
import {available} from './health.js';

// One extra option, never an extra activation. The last climb supplies
// the film. A clear must not offer fewer choices than deliberate defeat.
const lessonStyle={
  reb:'towers',bench:'bench',forfeit:'bench',ast:'motion',threeMade:'arc',tov:'motion',fta:'ace'
};
export function towerLesson(s){
  const last=s.seasons?.at(-1);
  if(s.mode!=='legendary'||!['towerLoss','clear'].includes(last?.result))return null;
  const key=last.lastDuel?.contrast?.key;
  return {key,style:lessonStyle[key]};
}

export function draftOptions(s){
  if(s.mode!=='legendary'||s.phase!=='regular'||s.games<5||s.games>=82||s.match||s.pending.length||s.reward)return [];
  const prior=s.identity;
  if(prior && (s.games<41||prior.since===s.games||prior.decided))return [];
  // Independent shuffle. Reloading, trading or changing schemes cannot fish for a new offer.
  let seed=((s.goalSeed??1)^(prior?0xa73b59:0x93017))>>>0;
  const deck=identities.map(x=>x.id).filter(id=>id!==prior?.id);
  for(let i=deck.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  if(prior)return [prior.id,...deck.slice(0,2)];
  const lesson=towerLesson(s);
  const picks=deck.slice(0,3);
  if(lesson){
    // Guarantee a path to address the previous gap, or explore a fourth
    // shuffled style when that path already exists or old film is missing.
    const answer=lesson.style;
    picks.push(deck.slice(3).includes(answer)?answer:deck[3]);
  }
  return picks;
}
export function scouting(s){
  const scratch={...s};
  const roster=assemble(scratch,s.opponent,s.opponentYear,s.aiStrength[s.opponent]+(s.phase==='tower'?s.floor*.55:0));
  const plan=coachPlan(scratch,roster.filter(available));
  const five=openingOpponents(scratch,roster,plan);
  const areas=['threePoint','postScoring','driving','passing','perimeterDefense','interiorDefense'];
  const threats=areas.map(key=>{
    const ordered=[...five].sort((a,b)=>b.attributes[key]-a.attributes[key]);
    return {key,player:ordered[0],rating:Math.round(ordered.reduce((a,p)=>a+p.attributes[key],0)/ordered.length)};
  }).sort((a,b)=>b.rating-a.rating);
  return {plan,attack:readCounter(0,plan.defense),defense:readCounter(1,plan.offense),best:threats[0],weak:threats.at(-1)};
}

// A different vintage of the same franchise counts towards the series,
// but is never advertised as the very same historical lineup.
export function franchiseSeries(s){
  if(s.mode!=='legendary'||s.phase!=='regular'||s.games<20||s.games>=35)return null;
  const games=s.history.filter(g=>g.phase==='regular'&&g.opponent===s.opponent);
  if(!games.length)return null;
  const wins=games.filter(g=>g.won).length;
  return {wins,losses:games.length-wins,last:games.at(-1)};
}
export const scoutCost=s=>freshDuo(s)||franchiseSeries(s)?.last.won===false?1:2;
