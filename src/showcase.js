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
