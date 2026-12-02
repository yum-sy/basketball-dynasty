// Deterministic results from the independent fictional league. All output has GENERATED provenance.
import {teams} from './balance.js';
const east=new Set('ATL BOS BKN CHA CHI CLE DET IND MIA MIL NYK ORL PHI TOR WAS'.split(' '));
function championship(field,winsGame){
  let bracket=field.slice(0,8);
  while(bracket.length>1){
    const next=[];
    for(let i=0;i<bracket.length/2;i++){
      let a=0,b=0;
      const high=bracket[i],low=bracket[bracket.length-1-i];
      while(Math.max(a,b)<4){ if(winsGame(high,low)) a++;else b++; }
      next.push(a>b?high:low);
    }
    bracket=next;
  }
  return bracket[0];
}
export function generateHistory(seasons) {
  let seed=742198;
  function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const honors=new Map(), archive=[];
  const yearly=new Map();
  for(const p of seasons){
    if(!yearly.has(p.year))yearly.set(p.year,[]);
    yearly.get(p.year).push(p);
  }
  function honor(p,kind){
    if(!honors.has(p.identityId))honors.set(p.identityId,new Map());
    const counts=honors.get(p.identityId);
    counts.set(kind,(counts.get(kind)??0)+1);
  }
  for(const [year,rows] of [...yearly].sort((a,b)=>a[0]-b[0])){
    const table=new Map(teams.map(team=>{
      const roster=rows.filter(p=>p.team===team).sort((a,b)=>b.ovr-a.ovr);
      const rating=roster.reduce((n,p)=>n+p.ovr,0)/(roster.length||1);
      return [team,{team,year,rating,roster,wins:0,losses:0,champion:false,conferenceChampion:false,playoffs:false,provenance:'GENERATED'}];
    }));
    const winsGame=(a,b)=>rng()<1/(1+Math.exp((table.get(b).rating-table.get(a).rating)/10));
    // Rotate all clubs through 82 rounds (29 rounds form one round robin).
    const ring=[...teams];
    for(let round=0;round<82;round++){
      for(let j=0;j<15;j++){
        const a=ring[j],b=ring[29-j],win=winsGame(a,b);
        table.get(a)[win?'wins':'losses']++;
        table.get(b)[win?'losses':'wins']++;
      }
      ring.splice(1,0,ring.pop());
    }
    const standings=[...table.values()].sort((a,b)=>b.wins-a.wins||b.rating-a.rating);
    const finalists=[true,false].map(conference=>{
      const field=standings.filter(row=>east.has(row.team)===conference).slice(0,8);
      field.forEach(row=>{row.playoffs=true;});
      return championship(field.map(row=>row.team),winsGame);
    });
    finalists.forEach(team=>{table.get(team).conferenceChampion=true;});
    const winner=championship(finalists,winsGame), champions=table.get(winner);
    champions.champion=true;honor(champions.roster[0],'finalsMVP');
    const ballot=(category,score,count=1,eligible=rows)=>{
      [...eligible].sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id)).slice(0,count).forEach(s=>honor(s,category));
    };
    const value=p=>p.ovr+.16*table.get(p.team).wins;
    ballot('mvp',value);ballot('allStar',value,12);ballot('allNBA',value,5);
    const defense=p=>p.attributes.perimeterDefense+p.attributes.interiorDefense+p.attributes.steal+p.attributes.block;
    ballot('dpoy',defense);ballot('allDefense',defense,5);
    ballot('rookie',value,1,rows.filter(p=>p.version==='ROOKIE'));
    ballot('improved',p=>p.attributes.workEthic+p.ovr,1,rows.filter(p=>p.version==='STANDARD'));
    ballot('sixth',value,1,rows.filter(p=>table.get(p.team).roster.indexOf(p)>=Math.min(5,table.get(p.team).roster.length-1)));
    for(const [kind,key] of Object.entries({scoringLeader:'insideScoring',reboundLeader:'defensiveRebound',assistLeader:'passing',stealLeader:'steal',blockLeader:'block'}))ballot(kind,p=>p.attributes[key]+p.ovr*.18);
    for(const row of standings){
      const {rating,roster,...record}=row;
      archive.push(record);
    }
  }
  for(const p of seasons){
    const h=honors.get(p.identityId)??new Map();
    p.awards=[...h.keys()];
    // This fictional league inducts decorated retirees after the simulated archive is complete.
    const major=(h.get('mvp')??0)+(h.get('finalsMVP')??0)+(h.get('dpoy')??0);
    p.legendary=major>=2||(major>=1&&(h.get('allStar')??0)>=3);
    if(p.legendary){p.passive=p.name+' · '+({PG:'Floor General',SG:'Closer',SF:'Two Way',PF:'Anchor',C:'Paint Guardian'}[p.pos]);}
    p.baseWeight/= (h.has('mvp')?1.7:1)*(p.legendary?1.15:1);
  }
  return archive;
}
