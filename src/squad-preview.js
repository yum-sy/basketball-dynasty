import {drawCost,positions} from "./data.js";
import {available,intervalDays,recoverySession} from "./health.js";
import {rules} from "./rules.js";

export function openingRecruitment(state) {
  const single=drawCost({machine:"general"});
  const ten=drawCost({machine:"general"},10);
  const roster=state.roster;
  const availablePlayers=roster.filter(available);
  return {
    signed:roster.length,openStarterSpots:Math.max(0,positions.length-availablePlayers.length),
    openRosterSpots:Math.max(0,rules.rosterSize-roster.length),
    missing:positions.filter(pos=>!availablePlayers.some(p=>p.pos===pos)),
    drawNow:state.coins>=ten?10:state.coins>=single?1:0,
  };
}

function teamRecovery(state,apply,starters) {
  const interval=intervalDays(state);
  const results=state.roster.map(p=>{
    const before=p.fatigue,stress=p.stress??20,ready=available(p);
    const oldDays=p.health?.daysRemaining || (p.injury??0)*interval;
    const after=apply?p:{...p,health:p.health && {...p.health}};
    recoverySession(after,state,3*interval,rules.legendRecovery);
    return {name:p.name,before,after:after.fatigue,fatigueDrop:before-after.fatigue,
      daysSaved:Math.max(0,Math.round((oldDays-after.health.daysRemaining)*100)/100),
      stressDrop:stress-after.stress,returns:!ready && available(after)};
  });
  const mostTired=results.filter(p=>p.fatigueDrop>0).sort((a,b)=>b.before-a.before)[0];
  const refreshed=starters && results.filter((row,i)=>starters.some(p=>p.id===state.roster[i].id) &&
    row.before>=45 && row.after<45).length;
  return {...(starters?{refreshed}:{}),mostTired,lessTired:results.filter(p=>p.fatigueDrop>0).length,
    healing:results.filter(p=>p.daysSaved>0).length,returning:results.filter(p=>p.returns).length,
    lessStressed:results.filter(p=>p.stressDrop>0).length,days:Math.max(0,...results.map(p=>p.daysSaved))};
}

export function recoveryPreview(state,starters) {
  return teamRecovery(state,false,starters);
}

export function applyTeamRecovery(state) {
  return teamRecovery(state,true);
}
