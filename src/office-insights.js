import {trainingRoom,attributeCeiling} from './training-caps.js';
import {identities} from './identity-play.js';
import {rules} from './rules.js';
import {positions} from './data.js';
import {available} from './health.js';

// Highlight development room, not a promised OVR gain. Check the same skill
// ceilings as the actual training grant, including capped veteran cards.
export function growthLeader(campers){
  return campers.reduce((best,p)=>!best || trainingRoom(p)>trainingRoom(best)?p:best,null);
}

export function rewardFit(state,choice,targets){
  const style=identities.find(row=>row.id===state.identity?.id);
  if(!style || choice!=='growth')return null;
  const keys=rules.training[state.reward.category]??[];
  if(!keys.length)return null;
  const overlap=style.keys.filter(k=>keys.includes(k));
  return overlap.find(k=>targets.some(p=>Number.isFinite(p.attributes?.[k]) &&
    attributeCeiling(p,k)>p.attributes[k]))??null;
}

// Score the starter and backup at each natural position. A zero-percent slot
// is useful information when the opposing season cannot cover the weakness.
export function weakestRole(players){
  const pool=players.filter(available).sort((a,b)=>b.ovr-a.ovr);
  const count=pos=>{
    const [first,second]=pool.filter(p=>p.pos===pos);
    return 3*(first?.ovr??0)+(second?.ovr??0);
  };
  return [...positions].sort((a,b)=>count(a)-count(b))[0];
}
