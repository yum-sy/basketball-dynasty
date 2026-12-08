import {drawCost,positions} from "./data.js";
import {available,intervalDays,recoverySession} from "./health.js";
import {rules} from "./rules.js";

export function openingRecruitment(state) {
  const single=drawCost({machine:"general"});
  const ten=drawCost({machine:"general"},10);
  const roster=state.roster;
  const availablePlayers=roster.filter(available);
  return {
    signed:roster.length,missing:positions.filter(pos=>!availablePlayers.some(p=>p.pos===pos)),
    tenPulls:Math.floor(state.coins/ten),singlePulls:Math.floor(state.coins/single),
  };
}

export function recoveryPreview(state) {
  const results=state.roster.map(p=>{
    const after={...p,health:p.health && {...p.health}};
    recoverySession(after,state,3*intervalDays(state),rules.legendRecovery);
    const oldDays=p.health?.daysRemaining || (p.injury??0)*intervalDays(state);
    return {name:p.name,before:p.fatigue,after:after.fatigue,
      fatigueDrop:p.fatigue-after.fatigue,daysSaved:Math.min(oldDays,3*intervalDays(state)),
      returns:!available(p) && available(after)};
  });
  const mostTired=results.filter(p=>p.fatigueDrop>0).sort((a,b)=>b.before-a.before)[0];
  return {mostTired,lessTired:results.filter(p=>p.fatigueDrop>0).length,
    healing:results.filter(p=>p.daysSaved>0).length,returning:results.filter(p=>p.returns).length,
    days:Math.max(0,...results.map(p=>p.daysSaved))};
}
