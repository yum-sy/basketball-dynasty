import {rivalMemory} from './run-advice.js';
// Keep a compact snapshot independent of later signings and the next run's roster.
function contrast(match,clear){
  if(match.forfeitSide!=null)return {key:'forfeit',side:match.forfeitSide};
  if(!match.box?.[0] || !match.box?.[1])return null;
  // A gap is a coaching lead, not a causal attribution. Compare like-sized
  // basketball swings (e.g. a four-make gap from deep versus ten bench points).
  const metrics=[['tov',4],['threeMade',4],['reb',8],['bench',10],['ast',6],['fta',8]];
  let best=0,result=null;
  for(const [key,scale] of metrics){
    if(key==='bench' && !match.starters?.[1])continue;
    const values=[0,1].map(side=>Object.values(match.box[side]).reduce((n,r)=>{
      if(key==='bench')return n+(match.starters[side].includes(r.id)?0:r.pts);
      return n+(r[key]??0);
    },0));
    const gap=(values[0]-values[1])*(key==='tov'?-1:1)*(clear?1:-1)/scale;
    if(gap>best){best=gap;result={key,values};}
  }
  return result;
}

export function legacyMemory(s){
  if(s.mode!=='legendary'||s.phase!=='ended'||!s.lastMatch?.score)return {};
  const m=s.lastMatch;
  const lastDuel={
    ...rivalMemory(m),team:m.opponent,year:s.history.at(-1)?.opponentYear??s.opponentYear,
    score:[...m.score],contrast:contrast(m,s.reason==='clear')
  };
  if(s.identity)lastDuel.identity={id:s.identity.id,level:s.identity.level,...(s.identity.branch?{branch:s.identity.branch}:{})};
  return {lastDuel};
}

// Use the same preview as the actual inheritance roll, without drawing RNG.
// Always surface a final-reward recipient, even when their current OVR is low.
export function heirChoices(s,preview){
  const rated=s.roster.map(player=>({player,next:preview(s,player.id)}));
  const picks=[];
  function add(kind,candidate){
    if(candidate && !picks.some(row=>row.player.id===candidate.player.id))picks.push({...candidate,kind});
  }
  const best=score=>rated.filter(row=>!picks.some(p=>row.player.id===p.player.id))
    .sort((a,b)=>score(b.next)-score(a.next))[0];
  add('reward',rated.find(({player})=>player.id===s.finalTraining?.id || player.joinedAtGame===s.history.length));
  add('ready',best(p=>p.ovr));
  add('safe',best(p=>p.ovr*(1-p.retirementRisk)));
  if(picks.length<3)add('future',best(p=>p.ovr+(p.player.potential??p.ovr)-p.age));
  return picks;
}

export function runLeaders(s){
  const top=rows=>rows.filter(row=>row.pts>0).sort((a,b)=>b.pts-a.pts)[0];
  let streak=0,longest=0;
  for(const game of s.history){
    streak=game.won?streak+1:0;
    longest=Math.max(streak,longest);
  }
  return {
    longest,
    scorer:top(Object.values(s.seasonRecords??{})),
    last:top(Object.values(s.lastMatch?.box?.[0]??{}))
  };
}
