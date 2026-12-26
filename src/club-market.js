import {initialContractYears,positions,salaryFor} from './rules.js';

// Front offices choose a system from their own franchise's talent pool.
// No human record, difficulty or hidden changes to player attributes.
const systems=[
  ['Five Out','threePoint','offBallMovement'],
  ['Post Up','postScoring','offensiveRebound'],
  ['Run and Gun','speed','stamina'],
  ['Motion Offense','passing','offBallMovement'],
  ['Pick and Roll','ballHandling','insideScoring']
];
const score=(card,[,a,b])=>((card.attributes?.[a]??card.ovr)+(card.attributes?.[b]??card.ovr))/2;
function franchiseSystem(pool){
  const quality=sys=>{
    const best=new Map();
    for(const p of pool)best.set(p.identityId,Math.max(best.get(p.identityId)??0,score(p,sys)));
    return [...best.values()].sort((a,b)=>b-a).slice(0,5).reduce((n,v)=>n+v,0);
  };
  return [...systems].sort((a,b)=>quality(b)-quality(a))[0];
}
export function buildRotation(account,roster,pool,sign){
  const system=franchiseSystem(pool);
  const {strategy,budget}=account;
  account.system=system[0];
  account.arrivals=[];
  const youth=['youth','rebuilding'].includes(strategy);
  const slots={recovery:1,youth:3,rebuilding:3,competitive:3,contender:4}[strategy];
  const fit=p=>p.ovr*.75+score(p,system)*.25+(youth?Math.max(0,(p.potential??p.ovr)-p.ovr)*.24:0);
  let total=roster.reduce((sum,p)=>sum+p.salary,0);
  // Make expensive cuts first. Preserve a positional replacement, not a vacant slot.
  const incoming=new Set();
  for(let pass=0;pass<roster.length;pass++){
    const cutting=total>budget;
    if(!cutting && account.arrivals.length>=slots)break;
    let best;
    for(const card of pool){
      if(incoming.has(card.identityId))continue;
      const owned=roster.find(p=>p.identityId===card.identityId);
      const cost=salaryFor(card.ovr);
      if(!cutting && youth && card.age>26 && pass>0)continue;
      if(!cutting && strategy==='recovery' && card.age>25)continue;
      for(const p of roster){
        if(p.pos!==card.pos || (owned && p!==owned) || incoming.has(p.identityId))continue;
        const extra=cost-p.salary;
        const upgrade=fit(card)-fit(p);
        if(cutting?extra>=0:total+extra>budget || upgrade<3 || card.ovr<p.ovr)continue;
        const value=cutting?-extra*3+upgrade:upgrade-extra*(youth ? .34 : .10);
        if(!best || value>best.value)best={card,p,value,extra};
      }
    }
    if(!best)break;
    const {p,card,extra}=best;
    roster[roster.indexOf(p)]=sign(card,initialContractYears(card.version));
    incoming.add(card.identityId);
    account.arrivals.push(card.id);
    total+=extra;
  }
  // The actual starter order matters for fatigue, opening lineups and substitutions.
  const ranked=[...roster].sort((a,b)=>b.ovr-a.ovr);
  const starters=positions.map(pos=>ranked.find(p=>p.pos===pos)).filter(Boolean);
  roster.splice(0,roster.length,...starters,...ranked.filter(p=>!starters.includes(p)));
  account.committed=total;
}
