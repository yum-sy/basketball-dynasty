import {clamp,rules} from './rules.js';

// Potential limits ordinary career development. A duplicate-card star upgrade
// can still raise an already-developed player above their natural potential.
export const trainingPotential=p=>clamp(Math.round(p.potential??p.attributes?.potential??80),1,100);
const starFactor=p=>1+(rules.stars[p.stars]??0);
const skillKeys=p=>Object.keys(p.baseAttributes??p.attributes??{}).filter(key=>key!=='potential');

export function attributeCeiling(p,key){
  if(key==='potential')return trainingPotential(p);
  const base=p.baseAttributes?.[key]??p.attributes?.[key];
  if(!Number.isFinite(base))return null;
  const initialOverall=p.baseOvr??p.ovr;
  const headroom=Math.max(0,trainingPotential(p)-initialOverall);
  const profile=clamp(1+(base-initialOverall)/80,.75,1.25);
  const naturalCeiling=Math.round((base+headroom*profile)*starFactor(p));
  // Grandfather existing skills, including ratings earned before caps existed.
  return Math.max(p.attributes?.[key]??base,Math.min(100,naturalCeiling));
}
export function trainingRoom(p,keys=[]){
  const overallRoom=Math.max(0,trainingPotential(p)-p.ovr);
  if(!overallRoom)return 0;
  const targets=keys.length?keys:skillKeys(p);
  // Also support legacy players with only a scalar overall rating.
  if(!targets.length)return overallRoom;
  const skillRoom=targets.reduce((max,key)=>{
    const cap=attributeCeiling(p,key);
    return Number.isFinite(cap)?Math.max(max,cap-p.attributes[key]):max;
  },0);
  return Math.min(overallRoom,skillRoom);
}

export function applyTrainingGrowth(p,keys,amount,refresh,mode){
  const gain=Math.min(Math.max(0,amount),trainingRoom(p,keys)/starFactor(p));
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
