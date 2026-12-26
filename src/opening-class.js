import {command} from './game.js';
import {autoAssignments} from './roster-plan.js';

// Replay regular signing commands on a copy. Nothing is saved until confirmation.
export function openingClass(state){
  if(state.mode!=='career'||state.phase!=='regular'||state.games||state.match||state.season!==2020||!state.pending.length)return null;
  let next=state;
  const decisions=[];
  const classById=new Map();
  for(const p of state.pending){
    const best=classById.get(p.identityId);
    if(!best||best.ovr<p.ovr)classById.set(p.identityId,p);
  }
  // Protect position coverage, then upgrade the weakest remaining rotation spots.
  const incumbents=state.roster.map(p=>{
    const pick=classById.get(p.identityId);
    if(!pick || pick.id===p.id || pick.ovr<=p.ovr)return p;
    const version=command(state,'sign',{index:state.pending.indexOf(pick),action:'replace'}).roster.find(v=>v.identityId===p.identityId);
    return version.ovr>p.ovr?{...version,id:p.id}:p;
  });
  const pool=[...incumbents,...[...classById.values()].filter(p=>!state.roster.some(q=>q.identityId===p.identityId))];
  pool.sort((a,b)=>b.ovr-a.ovr);
  const plan=autoAssignments({...state,roster:pool},'balanced');
  const keep=new Set(Object.values(plan));
  const retained=new Set(pool.filter(p=>keep.has(p.id)).map(p=>p.identityId));
  const exits=state.roster.filter(p=>!keep.has(p.id));
  const picks=[...state.pending].sort((a,b)=>b.ovr-a.ovr);
  for(const pick of picks){
    const index=next.pending.findIndex(p=>p.id===pick.id);
    const owned=next.roster.find(p=>p.identityId===pick.identityId);
    let action=!retained.has(pick.identityId)?'pass':!owned?'sign':owned.stars<5?'star':'pass';
    if(owned && retained.has(pick.identityId) && pick.ovr>owned.ovr && pick.id!==owned.id){
      const score=action=>command(next,'sign',{index,action}).roster.find(p=>p.identityId===pick.identityId).ovr;
      if(score('replace')>score(action))action='replace';
    }
    const release=action==='sign'&&next.roster.length>=12?exits.shift():null;
    next=command(next,'sign',{index,action,releaseId:release?.id});
    decisions.push({pick,action,release});
  }
  return {decisions,next:next.openingAutoFit?next:command(next,'autoLineup',{mode:'balanced'})};
}

// The sign commands pair a cut with an arrival to enforce the roster limit.
// They are not one-for-one basketball recommendations.
export function openingImpact(state){
  const starters=state.roster.slice(0,5);
  const mean=starters.length===5?Math.round(starters.reduce((n,p)=>n+p.ovr,0)/5):null;
  const gaps=['PG','SG','SF','PF','C'].filter(pos=>!state.roster.some(p=>p.pos===pos || p.secondaryPositions?.includes(pos)));
  return {mean,gaps};
}
