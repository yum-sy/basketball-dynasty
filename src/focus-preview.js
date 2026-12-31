import {matchBalance} from '../data/match-balance.js';
import {available} from './health.js';
import {rosterAssignments,roleMinutes} from './roster-plan.js';
import {projectedMinutes} from './rotation-strategy.js';
import {bestLink} from './team-story.js';

// Preview only. A play call can override the scheme; only the focal player
// is written to the tactics, and only players on court get a usage weight.
export function focusPreview(s,five,scheme,focus){
  const m=s.match?.active[0].length?s.match:null;
  const side=m?.sides[0]??s.roster;
  const status=p=>!available(p)?'out':m?.box[0][p.id]?.pf>=6?'fouled':
    m?.foulRest?.some(r=>r.id===p.id)?'rest':null;
  const unit=five.filter(p=>!status(p));
  if(!m&&unit.length<5)return {reason:"incomplete"};
  if(!focus)return {pair:bestLink(unit,scheme)};
  const q=side.find(p=>p.id===focus);
  if(!q)return {reason:'missing'};
  const reason=status(q);
  if(reason)return {reason};
  const roles=rosterAssignments(s);
  const slot=Object.keys(roles).find(k=>roles[k]===focus);
  const starters=m?.starters?.[0]??five.map(p=>p.id);
  const onFloor=unit.some(p=>p.id===focus);
  const starter=starters.includes(q.id);
  const benchCount=unit.filter(p=>!starters.includes(p.id)).length;
  const targets=!m&&s.rotationStrategy?projectedMinutes(s):{};
  const defaults=matchBalance.rotation;
  const minutes=targets[focus]??q.minutes??(s.rotationPlan?roleMinutes(slot):
    side.indexOf(q)<5?defaults.starterMinutes:defaults.benchMinutes);
  if(!onFloor&&!minutes)return {reason:'idle'};
  const reserves=side.filter(p=>!status(p)&&!starters.includes(p.id)&&(targets[p.id]??p.minutes)!==0);
  const bench=reserves.length>=2&&s.benchOffense&&s.benchOffense!==scheme?s.benchOffense:null;
  const activeBench=onFloor&&benchCount>=2&&bench;
  // For a future substitution use an eligible partner, not a prediction
  // of the exact five, sub minute, or which player will make the pass.
  const pool=onFloor?unit:side.filter(p=>!status(p)&&(targets[p.id]??p.minutes)!==0);
  const pair=bestLink(pool,activeBench||scheme,focus);
  return {slot,minutes,starter,onFloor,bench,activeBench,pair};
}
