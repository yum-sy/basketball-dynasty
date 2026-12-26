import {branchLeads,specializations,specialty} from './identity-branches.js';
import {projectedMinutes} from './rotation-strategy.js';
import {benchCoverage} from './match.js';
import {projectedFit} from './identity-play.js';
export {identities,identityPlay} from './identity-play.js';

// Explicit starters, zero-minute exclusions, injuries and emergency lineups
// must mean the same thing on the scouting card and at the opening tip.
export function identityFit(s,id){
  if(s.mode!=='legendary')return 0;
  const starters=s.match?.starters?.[0]??benchCoverage(s).cover.map(row=>row.starter.id);
  return projectedFit(s,id,starters);
}

// Recommend a path using the current rotation, not an all-time team record.
// Actual production is a tiebreaker only, so a newly signed player still counts.
export function pathPreview(s,id){
  const starters=s.match?.starters?.[0]??benchCoverage(s).cover.map(r=>r.starter.id);
  const mins=projectedMinutes(s);
  let pool=s.roster.filter(p=>mins[p.id]>0);
  if(id==='bench')pool=pool.filter(p=>!starters.includes(p.id));
  if(id==='towers')pool=pool.filter(p=>['C','PF'].includes(p.pos));
  if(id==='ace'){
    const leader=s.tactics.focusId?pool.find(p=>p.id===s.tactics.focusId):pool.filter(p=>starters.includes(p.id)).sort((a,b)=>b.ovr-a.ovr)[0];
    pool=leader?[leader]:[];
  }
  if((id==='bench'||id==='towers')&&pool.length<2)pool=[];
  return specializations[id].map(b=>{
    const lead=branchLeads(b,pool)[0];
    const line=s.seasonRecords?.[lead?.identityId];
    const avg=line?.games&&Number.isFinite(line[b.metric])?line[b.metric]/line.games:null;
    const baseline={pts:20,threeMade:3,fgm:8,reb:10,ast:6,stl:2}[b.metric];
    const rating=lead?specialty(b,lead):0;
    return {b,lead,avg,rating,rank:rating+Math.min(6,6*(avg??0)/baseline)};
  }).sort((a,b)=>b.rank-a.rank);
}
