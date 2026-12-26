import {command} from './game.js';
import {identities,identityFit} from './identity.js';
import {benchCoverage} from './match.js';
import {rosterAssignments,rotationSlots} from './roster-plan.js';
import {rules} from './rules.js';
import {projectedMinutes} from './rotation-strategy.js';

// Keep the incumbent lineup unless ONE natural-position swap measurably
// improves fit. Never trade away minutes promised by a hand-edited rotation.
export function identityPlan(s,id){
  const style=identities.find(x=>x.id===id);
  if(!style||s.mode!=='legendary'||s.match||s.reward||s.pending.length||s.phase==='ended')return null;
  const before=identityFit(s,id),mins=projectedMinutes(s);
  const starters=benchCoverage(s).cover.map(row=>row.starter.id);
  if(starters.length<5)return null;
  const rate=p=>style.keys.reduce((n,k)=>n+(p.attributes?.[k]??p.ovr),0)/style.keys.length;
  const players=s.roster.filter(p=>mins[p.id]>0).sort((a,b)=>rate(b)-rate(a));
  const core=players.filter(p=>id==='towers'?['C','PF'].includes(p.pos):id==='bench'?!starters.includes(p.id):starters.includes(p.id));
  const lead=core[0];
  const manual=s.roster.some(p=>p.minutes!=null)||s.roleTrial||s.roleRotation;
  const matched=style.plans.some(p=>[s.tactics.offense,s.tactics.defense,s.rotationStrategy].includes(p));
  let next=s,scheme,focus,swap,after=before;
  if(!matched && id==='bench'&&!manual){
    const candidate=command(s,'rotationStrategy',{strategy:'deep'});
    if(identityFit(candidate,id)>before){scheme='deep';next=candidate;}
  }else if(id!=='bench'){
    const changes={};
    if(!matched){
      scheme=style.plans[0];
      changes[rules.offense.includes(scheme)?'offense':'defense']=scheme;
    }
    if(Object.keys(changes).length)next=command(s,'tactics',changes);
    if(id==='ace' && lead && lead.id!==s.tactics.focusId){
      const candidate=command(next,'tactics',{focusId:lead.id});
      if(identityFit(candidate,id)>identityFit(next,id)){next=candidate;focus=lead;}
    }
    if(identityFit(next,id)<=before){next=s;scheme=focus=undefined;}
  }
  after=identityFit(next,id);
  if(!manual && id!=='ace'){
    const plan=rosterAssignments(next),source=next;
    for(const slot of rotationSlots.slice(0,5)){
      const out=players.find(p=>p.id===plan[slot]);
      if(!out||!starters.includes(out.id)||out.id===s.tactics.focusId)continue;
      for(const p of players){
        if(p.pos!==out.pos||starters.includes(p.id)||p.ovr<out.ovr-5)continue;
        const candidate=command(source,'assignRole',{id:p.id,slot});
        const fit=identityFit(candidate,id);
        if(fit>after){next=candidate;swap={out,in:p};after=fit;}
      }
    }
  }
  return {before,after,next,scheme,swap,focus,lead,manual,matched};
}

// Aggregate once, using only the *actual* on-court effect. Negative-only
// mismatches (no ace, five starters, isolation) are not successful activations.
export function identityUsage(m){
  if(!m?.playedIdentity)return null;
  const {id}=m.playedIdentity;
  const eligible=m.events.filter(e=>id==='towers'||e.side===Number(id==='press'));
  const active=eligible.filter(e=>e.court?.styleActive);
  const own=active.filter(e=>e.side===0);
  const points=rows=>rows.reduce((n,e)=>n+e.points,0);
  const reserves=own.filter(e=>!m.starters[0].includes(e.playerId));
  const metric={
    break:()=>points(own),
    bench:()=>points(reserves),
    towers:()=>active.filter(e=>e.reboundSide===0&&e.rebounderId).length,
    ace:()=>points(own.filter(e=>e.playerId===e.court.styleAce)),
    arc:()=>own.filter(e=>e.shotType==='threePoint'&&(e.type==='make'||e.court.andOne)).length,
    motion:()=>own.filter(e=>e.assistId).length,
    press:()=>active.filter(e=>['clock','offFoul','turnover','steal'].includes(e.type)).length
  };
  return {id,active:active.length,total:eligible.length,value:metric[id]?.()??0};
}
