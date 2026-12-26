// Presentation only. No RNG, save or possession changes.
export function venueFloor(s,replay=false){
  if(s?.mode!=='legendary')return 0;
  if(replay){
    if(s.history.at(-1)?.phase!=='tower')return 0;
    return s.reward?.floor??(s.phase==='ended'?s.floor:s.floor-1);
  }
  return s.phase==='tower'?s.floor:0;
}
export function signature(player,shot){
  if(!player?.attributes)return '';
  const a=player.attributes;
  const spec={
    threePoint:['threePoint','snap'],midrange:['midrange','fade'],
    post:['postScoring','hook'],dunk:['vertical','hammer'],layup:['driving','scoop']
  }[shot];
  if(!spec)return '';
  const score=a[spec[0]];
  return score>=Math.max(78,player.ovr-2)?spec[1]:'';
}

export function hallProgress(s){
  return s.roster.filter(p=>p.provenance==='GENERATED'&&s.records[p.identityId]).map(p=>{
    const r=s.records[p.identityId];
    const best=[['pts',4200],['ast',1500],['reb',1900]].map(([key,limit])=>({key,limit,count:r[key]??0}))
      .sort((a,b)=>b.count/b.limit-a.count/a.limit)[0];
    return {...best,games:r.games,p,ratio:Math.min(1,r.games/160,best.count/best.limit)};
  }).sort((a,b)=>b.ratio-a.ratio).slice(0,3);
}

// Position is a small prior. A passing center or a shooting big can play
// differently from a rim runner without an exception keyed to their name.
const styles=[
  ['creator','ballHandling','passing','PG'],
  ['shooter','threePoint','offBallMovement','SG'],
  ['slasher','driving','speed','SF'],
  ['power','strength','vertical','PF'],
  ['pivot','postScoring','insideScoring','C']
];
export function playerStyle(p){
  if(!p?.attributes)return '';
  let best=-Infinity,style='';
  for(const [key,a,b,pos] of styles){
    const score=(p.attributes[a]??65)*.6+(p.attributes[b]??65)*.4+(p.pos===pos?7:0);
    if(score>best){best=score;style=key;}
  }
  return style;
}
export function finishingMove(p,shot,style=playerStyle(p)){
  if(!style)return '';
  const special=signature(p,shot);
  if(shot==='dunk')return style==='power'||style==='pivot'?'hammer':'wind';
  if(shot==='post')return style==='pivot'?'hook':style==='power'?'hammerUp':special||'fade';
  if(shot==='layup'||shot==='inside')return style==='pivot'||style==='power'?'hammerUp':style==='creator'?'floater':special||'scoop';
  if(shot==='threePoint')return style==='shooter'?'snap':style==='creator'?'pull':special||'set';
  if(shot==='midrange')return style==='creator'?'pull':style==='pivot'?'hook':special||'set';
  return '';
}
