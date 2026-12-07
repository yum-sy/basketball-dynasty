import {attributes,overall} from './data.js';
import {naturalAttributeCeiling,trainingPotential} from './training-caps.js';
import {rules} from './rules.js';

const limit=100;

// Truncate the underlying development points too: subsequent aging and
// inheritance must start at the cap, even when a star multiplier is active.
export function normalizeLegendPlayer(p){
  const skills=p.attributes??{};
  const base=p.baseAttributes;
  const factor=1+(rules.stars[p.stars]??0);
  const rawLimit=limit/factor;
  const oldGrowth=p.growth??0;
  const oldBaseOvr=p.baseOvr??p.ovr;
  const baseOvr=Math.min(oldBaseOvr,limit);
  const overallLimit=Math.min(limit,Math.round(Math.max(baseOvr,trainingPotential(p))*factor));
  const growth=Math.min(oldGrowth,Math.max(0,overallLimit/factor-baseOvr));
  if(p.growth!==undefined)p.growth=growth;
  if(p.baseOvr!==undefined)p.baseOvr=baseOvr;
  if(p.potential>limit)p.potential=limit;
  let recalculate=false;
  for(const [key,value] of Object.entries(skills)){
    const ceiling=base && key!=='potential'?naturalAttributeCeiling(p,key)??limit:limit;
    if(value<=ceiling)continue;
    p.attributes={...p.attributes,[key]:ceiling};
    if(key!=='potential')recalculate=true;
  }
  for(const [key,initial] of Object.entries(base??{})){
    if(initial>limit)p.baseAttributes={...p.baseAttributes,[key]:limit};
    if(key==='potential')continue;
    const trained=p.specialization?.[key]??0;
    const raw=initial+oldGrowth+trained;
    const skillLimit=Math.min(rawLimit,(naturalAttributeCeiling(p,key)??limit)/factor);
    if(raw>skillLimit || growth!==oldGrowth || initial>limit){
      const retained=Math.min(skillLimit,raw)-Math.min(initial,limit)-growth;
      if(Math.abs(retained-trained)>1e-9)p.specialization={...p.specialization,[key]:retained};
    }
  }
  const complete=base && recalculate && attributes.every(key=>Number.isFinite(p.attributes[key]));
  p.ovr=Math.min(overallLimit,complete?overall(p.attributes,p.pos):p.ovr);
  return p;
}
