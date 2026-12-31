import {trainingRestriction} from './training.js';
import {attributeCeiling} from './training-caps.js';
import {benchCoverage} from './match.js';
import {rosterAssignments,rotationSlots} from './roster-plan.js';
import {fitness} from './health.js';

const skills={reb:'defensiveRebound',ast:'passing',tov:'ballHandling'};

// A bench alternative is optional. Compare attributes, not predicted box scores.
// Rebounding uses the last player in the on-court unit in the match engine.
function formSwap(state,metric){
  const key=skills[metric];
  if(state.roleTrial||!state.rotationPlan)return null;
  const plan=rosterAssignments(state);
  const {cover,bench}=benchCoverage(state);
  let best=null;
  for(const {starter,position} of cover){
    const slot='starter-'+position;
    if(metric==='reb' && position!=='C')continue;
    if(plan[slot]!==starter.id || starter.minutes===0 || state.tactics?.focusId===starter.id ||
       state.relationships?.decision?.response==='trust' && state.relationships.decision.identityId===starter.identityId)continue;
    for(const player of bench){
      const old=rotationSlots.find(role=>plan[role]===player.id);
      if(!old || old.startsWith('starter-') || player.minutes===0 || player.injury>0 ||
         player.health?.daysRemaining>0 || player.fatigue>=45 || player.ovr<starter.ovr-6)continue;
      const fits=(p,pos)=>p.pos===pos || p.secondaryPositions?.includes(pos);
      if(!fits(player,position) || old.startsWith('backup-') && !fits(starter,old.slice(7)))continue;
      const before=starter.attributes?.[key],after=player.attributes?.[key];
      if(!(after-before>=5))continue;
      const advantage=after*fitness(player)-before*fitness(starter);
      if(!(advantage>=4))continue;
      const score=advantage+player.ovr-starter.ovr;
      if(score>0 && (!best||score>best.score))best={player,starter,slot,key,before,after,score};
    }
  }
  return best;
}

const drills={reb:'rebounding',tov:'handling',ast:'playmaking'};
export function formDecision(state,metric,gap){
  const key=skills[metric],category=drills[metric];
  if(!category || !(gap<0) || state.mode!=='career' || state.match || state.pending?.length ||
     state.phase==='ended'||state.reward)return null;
  const swap=formSwap(state,metric);
  if(swap)return swap;
  // No credible replacement. Prefer an available starter who can still
  // develop the target skill. Training is only opened, never spent here.
  const players=benchCoverage(state).cover.filter(({position})=>metric!=='reb'||position==='C')
    .map(({starter})=>starter).filter(p=>!trainingRestriction(p,state,category) &&
      attributeCeiling(p,key)>p.attributes?.[key]);
  const player=players.sort((a,b)=>a.attributes[key]-b.attributes[key])[0];
  return player?{player,category,key}:null;
}
