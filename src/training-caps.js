import {clamp,rules} from './rules.js';
import {overall} from './data.js';

// Potential limits ordinary career development. A duplicate-card star upgrade
// can still raise an already-developed player above their natural potential.
export const trainingPotential=p=>clamp(Math.round(p.potential??p.attributes?.potential??80),1,100);
const starFactor=p=>1+(rules.stars[p.stars]??0);
const skillKeys=p=>Object.keys(p.baseAttributes??p.attributes??{}).filter(key=>key!=='potential');

export function naturalAttributeCeiling(p,key){
  if(key==='potential')return trainingPotential(p);
  const base=p.baseAttributes?.[key]??p.attributes?.[key];
  if(!Number.isFinite(base))return null;
  const initialOverall=p.baseOvr??p.ovr;
  const headroom=Math.max(0,trainingPotential(p)-initialOverall);
  const profile=clamp(1+(base-initialOverall)/80,.75,1.25);
  const naturalCeiling=Math.round((base+headroom*profile)*starFactor(p));
  return clamp(naturalCeiling,1,100);
}
export function attributeCeiling(p,key){
  const naturalCeiling=naturalAttributeCeiling(p,key);
  if(naturalCeiling===null || key==='potential')return naturalCeiling;
  // Grandfather existing skills, including ratings earned before caps existed.
  const legacy=p.trainingCapFloor?.version===(p.sourceSeasonId??p.id)?p.trainingCapFloor?.skills[key]:0;
  return Math.max(p.attributes?.[key]??0,legacy??0,naturalCeiling);
}
export function trainingRoom(p,keys=[]){
  const overallRoom=Math.max(0,trainingPotential(p)-p.ovr);
  if(!overallRoom)return 0;
  const targets=keys.length?keys:skillKeys(p);
  // Also support legacy players with only a scalar overall rating.
  if(!targets.length)return overallRoom;
  const skillRoom=targets.reduce((max,key)=>{
    const cap=attributeCeiling(p,key);
    return Number.isFinite(cap) && Number.isFinite(p.attributes?.[key])?Math.max(max,cap-p.attributes[key]):max;
  },0);
  return Math.min(overallRoom,skillRoom);
}

export function applyTrainingGrowth(p,keys,amount,refresh,mode){
  const limit=trainingRoom(p,keys)/starFactor(p);
  const gain=Math.min(Math.max(0,amount),limit);
  if(!gain)return 0;
  const previousOverall=p.ovr;
  p.baseOvr??=previousOverall;
  p.growth??=0;
  const base=p.baseAttributes??p.attributes??{};
  const general=keys.length===0;
  const growth=p.growth??0;
  const factor=starFactor(p);
  for(const key of general?skillKeys(p):keys){
    const cap=attributeCeiling(p,key);
    if(cap===null)continue;
    const trained=p.specialization?.[key]??0;
    const raw=base[key]+growth+trained;
    const room=Math.max(0,cap/factor-raw);
    const increment=Math.min(gain,room);
    // General growth is stored once. Offset its excess on capped skills so
    // later refreshes (including a star upgrade) cannot unmask hidden gains.
    const adjustment=general?increment-gain:increment;
    if(adjustment){
      p.specialization??={};
      p.specialization[key]=trained+adjustment;
    }
  }
  if(general)p.growth=growth+gain;
  refresh(p,mode);
  // Some generated and older saves start with a rounded OVR that differs
  // from a recalculation of their base skills. Training never penalizes them.
  p.ovr=clamp(p.ovr,previousOverall,trainingPotential(p));
  return gain;
}

// Preserve an existing rating offset in imported/generated rosters. A normal
// general session should not suddenly jump to the weighted skill average.
export function applyGeneralPoints(p,budget,refresh,mode){
  const before=p.ovr,potential=trainingPotential(p);
  if(before>=potential)return;
  const baseline=p.attributes?overall(p.attributes,p.pos):NaN;
  applyTrainingGrowth(p,[],budget/starFactor(p),refresh,mode);
  const updated=p.attributes?overall(p.attributes,p.pos):NaN;
  const earned=Number.isFinite(baseline) && Number.isFinite(updated)?updated-baseline:p.ovr-before;
  p.ovr=clamp(before+earned,before,Math.min(potential,before+Math.ceil(budget)));
}

// Specialist training spends a visible-point budget. Preserve the fractional
// part already earned even when stars multiply the underlying skill ledger.
export function applySkillPoints(p,budgets){
  const oldAttributes=p.attributes;
  const nextAttributes={...oldAttributes};
  const factor=starFactor(p);
  const overallRoom=Math.max(0,trainingPotential(p)-p.ovr);
  p.baseOvr??=p.ovr;
  p.baseAttributes??={...oldAttributes};
  p.growth??=0;
  for(const [key,budget] of Object.entries(budgets)){
    const current=oldAttributes?.[key],cap=attributeCeiling(p,key);
    if(!Number.isFinite(current) || !overallRoom || current>=cap)continue;
    const baseline=p.baseAttributes[key]+p.growth;
    const trained=p.specialization?.[key]??0;
    const raw=Math.round((baseline+trained)*factor*1e9)/1e9;
    const from=Math.round(raw)===current?raw:current;
    const to=Math.min(cap,from+Math.min(budget,overallRoom));
    p.specialization??={};
    p.specialization[key]=to/factor-baseline;
    nextAttributes[key]=Math.round(to);
  }
  p.attributes=nextAttributes;
  const oldScore=overall(oldAttributes,p.pos),newScore=overall(nextAttributes,p.pos);
  if(Number.isFinite(newScore) && Number.isFinite(oldScore) && overallRoom)
    p.ovr=clamp(p.ovr+newScore-oldScore,p.ovr,trainingPotential(p));
}

// Preserve the fractional development ledger as well as the visible rating.
// Recomputing every skill here would also change unrelated ratings in old saves.
export function applyTrainingLoss(p,key,points){
  const previous=p.attributes[key];
  const cap=attributeCeiling(p,key);
  const factor=starFactor(p);
  p.baseOvr??=p.ovr;
  p.baseAttributes??={...p.attributes};
  p.growth??=0;
  p.specialization??={};
  const base=p.baseAttributes[key]+p.growth;
  const raw=(base+(p.specialization[key]??0))*factor;
  const loss=Math.min(points,previous-1);
  const adjusted=(Math.round(raw)===previous?raw:previous)-loss;
  const priorRating=overall(p.attributes,p.pos);
  p.specialization[key]=adjusted/factor-base;
  p.attributes={...p.attributes,[key]:previous-loss};
  const rating=overall(p.attributes,p.pos);
  if(Number.isFinite(rating))p.ovr=clamp(p.ovr+rating-priorRating,1,100);
  if(attributeCeiling(p,key)<cap){
    const version=p.sourceSeasonId??p.id;
    if(p.trainingCapFloor?.version!==version || !p.trainingCapFloor)p.trainingCapFloor={version,skills:{}};
    p.trainingCapFloor.skills[key]=cap;
  }
  return loss;
}
