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
  // Archived possessions without a skill profile still have a recorded shot.
  if(!style)return ({threePoint:'set',midrange:'set',post:'hook',layup:'scoop',inside:'scoop',dunk:'hammer'})[shot]??'';
  const special=signature(p,shot);
  if(shot==='dunk')return style==='power'||style==='pivot'?'hammer':'wind';
  if(shot==='post')return style==='pivot'?'hook':style==='power'?'hammerUp':special||'fade';
  if(shot==='layup'||shot==='inside')return style==='pivot'||style==='power'?'hammerUp':style==='creator'?'floater':special||'scoop';
  if(shot==='threePoint')return style==='shooter'?'snap':style==='creator'?'pull':special||'set';
  if(shot==='midrange')return style==='creator'?'pull':special||'set';
  return '';
}

// Stable form from the actual card. The release and rim clock stay fixed;
// longer and quicker strokes distribute the same time differently.
export function shotRhythm(player,move,style=playerStyle(player)){
  if(!player?.attributes || !['set','snap','pull','fade'].includes(move))return 0;
  const a=player.attributes;
  const quick=(a.speed??70)*.32+(a.ballHandling??70)*.22+
    (a.offBallMovement??70)*.19+(a.threePoint??70)*.27;
  const bias={creator:.04,shooter:.27,slasher:-.07,power:-.19,pivot:-.28}[style]??0;
  const build=Math.max(-1,Math.min(1,((player.height??198)-198)/17));
  const form={snap:.22,pull:-.09,fade:-.44,set:0}[move];
  return Math.tanh((quick-72)/28+bias+form-build*.21);
}
