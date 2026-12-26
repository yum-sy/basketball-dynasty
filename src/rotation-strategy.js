import {available} from './health.js';
import {rosterAssignments,rotationSlots} from './roster-plan.js';

// Relative shares for five starters, the sixth player and the remaining bench.
const profiles={
  balanced:[31,31,31,31,31,25,11,11,11,11,11,5],
  starters:[38,38,38,38,38,22,10,9,9,0,0,0],
  deep:[26,26,26,26,26,20,16,16,16,16,16,10],
  stagger:[34,34,31,31,31,27,10,10,10,10,9,3],
};
export const rotationStrategies=Object.keys(profiles);

export function projectedMinutes(s,strategy=s.rotationStrategy){
  const profile=s.mode==='career' && strategy==='deep'
    ? [28,28,28,28,28,20,14,14,14,14,14,10]
    : profiles[strategy]??profiles.balanced;
  const plan=rosterAssignments(s);
  const live=s.match;
  const players=rotationSlots.map(slot=>s.roster.find(p=>p.id===plan[slot])).filter(p=>{
    if(!p)return false;
    const current=live?.sides[0].find(v=>v.id===p.id)??p;
    return available(current) && (live?.box[0][p.id]?.pf??0)<6;
  });
  if(strategy==='stagger'){
    const starters=players.slice(0,5).sort((a,b)=>b.ovr-a.ovr);
    players.splice(0,starters.length,...starters);
  }
  const targets=Object.fromEntries(s.roster.map(p=>[p.id,0]));
  let remaining=Math.min(240,players.length*48);
  const automatic=[];
  for(const [i,p] of players.entries()){
    if(strategy===s.rotationStrategy && p.minutes!=null){
      targets[p.id]=p.minutes;
      remaining-=p.minutes;
    }else automatic.push({id:p.id,weight:profile[i]});
  }
  // Reallocate the unused shares of absent players without exceeding 48 minutes.
  while(remaining>0 && automatic.length){
    const total=automatic.reduce((sum,p)=>sum+p.weight,0);
    const budget=remaining;
    for(const p of automatic){
      const share=total?p.weight/total:1/automatic.length;
      const amount=Math.min(48-targets[p.id],Math.floor(budget*share));
      targets[p.id]+=amount;
      remaining-=amount;
    }
    for(const p of automatic){
      if(remaining && targets[p.id]<48 && (p.weight || !total)){
        targets[p.id]++;
        remaining--;
      }
    }
    for(let i=automatic.length-1;i>=0;i--)if(targets[automatic[i].id]===48)automatic.splice(i,1);
  }
  return targets;
}

export function applyRotationStrategy(s,side){
  if(!s.rotationStrategy)return;
  const minutes=projectedMinutes(s);
  for(const p of side)if(!p.temporary)p.minutes=minutes[p.id];
}

export function staggerStarters(m,selected,pool){
  const anchors=pool.filter(p=>m.starters[0].includes(p.id)).sort((a,b)=>b.ovr-a.ovr).slice(0,2);
  if(!anchors.length || anchors.some(p=>selected.includes(p)))return;
  const rows=m.box[0];
  const workload=p=>rows[p.id].seconds/Math.max(1,p.minutes);
  const anchor=anchors.sort((a,b)=>workload(a)-workload(b))[0];
  const resting=selected.reduce((a,b)=>workload(a)>workload(b)?a:b);
  selected[selected.indexOf(resting)]=anchor;
}
