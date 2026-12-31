// Years are season starts. Values are tactical preferences, never accuracy
// bonuses. Keep the eight route families in sync with the broadcast renderer.
const families={
  triangle:['Triangle Offense','Man to Man',-.60,-.34],
  split:['Motion Offense','Switch Defense',.85,.38],
  showtime:['Run and Gun','Man to Man',-.68,.74],
  post:['Post Up','Drop Coverage',-.58,-.52],
  swing:['Motion Offense','Man to Man',.05,.16],
  drive:['Pick and Roll','Drop Coverage',-.14,.24],
  spread:['Five Out','Switch Defense',.42,-.12],
  press:['Pick and Roll','Full Court Press',-.08,.49]
};

// A signature is bound to the season, not the franchise or a translated name.
// The lead is an existing card identity; if absent, use a live teammate.
const periods={
  CHI:[[1989,1997,'triangle','jordami01']],
  LAL:[[1948,1953,'post','mikange01'],[1971,1971,'showtime','westje01'],[1979,1989,'showtime','johnsma02'],
    [1999,2003,'triangle','onealsh01'],[2005,2010,'triangle','bryanko01']],
  PHI:[[1966,1967,'post','chambwi01']],
  GSW:[[2014,2023,'split','curryst01']],
  SAS:[[1998,2006,'post','duncati01'],[2012,2013,'swing'],[2015,2015,'post','aldrila01',-.31]],
  BOS:[[1956,1968,'showtime'],[1972,1975,'showtime','havlijo01'],[1979,1987,'swing','birdla01'],[2022,2024,'spread']],
  PHX:[[2004,2007,'showtime','nashst01',.48],[2020,2021,'drive','paulch01',-.24]],
  DEN:[[2022,2022,'post','jokicni01',.25]],
  MIA:[[2005,2005,'drive','wadedw01'],[2011,2012,'press','jamesle01'],[2022,2022,'drive','butleji01']],
  MIL:[[2020,2020,'drive','antetgi01']],
  CLE:[[2008,2009,'drive','jamesle01'],[2015,2017,'spread','jamesle01']],
  UTA:[[1996,1997,'drive','malonka01']],
  OKC:[[2011,2011,'drive','duranke01'],[2024,2024,'press','gilgesh01']],
  DAL:[[2006,2006,'swing','nowitdi01'],[2010,2010,'swing','nowitdi01']],
  HOU:[[1993,1994,'post','olajuha01'],[2017,2017,'spread','hardeja01']]
};
const big=p=>p.pos==='C'||p.pos==='PF';
const get=(p,k)=>p.attributes?.[k]??p.ovr;
const best=(players,score)=>players.reduce((a,b)=>score(a)>=score(b)?a:b);
function inferredStyle(players,year){
  const anchor=players.find(big);
  const avg=k=>players.reduce((n,p)=>n+get(p,k),0)/players.length;
  const three=avg('threePoint');
  const pace=avg('speed');
  const lead=players[0];
  if(year>=2012 && three>=71 && players.filter(p=>get(p,'threePoint')>=75).length>=4)return 'spread';
  if(year>=1973 && avg('steal')>=73 && avg('perimeterDefense')>=73 && pace>=69)return 'press';
  if(pace>=(year<1979?70:72) && avg('passing')>=69 && (year<1992 || avg('driving')>=73))return 'showtime';
  if(year>=1979 && !big(lead) && get(lead,'driving')>=78 && get(lead,'ballHandling')>=78)return 'drive';
  if(anchor && get(anchor,'postScoring')>=82 && anchor.ovr>=lead.ovr-3 &&
    (year<2012 || get(anchor,'postScoring')>three+17))return 'post';
  return 'swing';
}

export function towerStyle(s,roster,fixedId){
  const {opponent,opponentYear:year}=s;
  if(s.mode!=='legendary'||s.phase!=='tower'||!opponent||!Number.isInteger(year)||!roster?.length)return null;
  return historicalPlan(opponent,year,roster,fixedId);
}

export function historicalPlan(opponent,year,roster,fixedId){
  const players=[...roster].sort((a,b)=>b.ovr-a.ovr||Number(a.id>b.id)-Number(a.id<b.id)).slice(0,8);
  const candidate=periods[opponent]?.find(([from,to])=>year>=from && year<=to);
  const id=Object.hasOwn(families,fixedId)?fixedId:candidate?.[2]??inferredStyle(players,year);
  const period=candidate?.[2]===id?candidate:null;
  const [baseOffense,baseDefense,base,speed]=families[id];
  const variant=period && vintageVariant(opponent,year);
  const offense=variant==='stepback'?'Isolation':baseOffense;
  const defense=variant==='zone'?'2-3 Zone':baseDefense;
  const tempo=variant==='early'?.83:variant==='snake'||variant==='tandem'?-.36:speed;
  const featured=period?.[3] && roster.find(p=>p.identityId==='h-'+period[3]);
  const bigs=players.filter(big);
  const option=id==='post' && bigs.length?best(bigs,p=>p.ovr+get(p,'postScoring')):
    id==='split'?best(players,p=>p.ovr+get(p,'threePoint')):
    id==='swing'||id==='spread'?null:players[0];
  // Pre-arc cards have a neutral shooting placeholder. It is not evidence of
  // floor spacing. In later eras, avoid giving every team modern shot volume.
  const eraBase=year<1979?-1:year<1994?Math.min(base,-.75):year<2005?Math.min(base,-.38):base;
  const outside=variant==='early'||variant==='stepback'?1:period?.[4]??eraBase;
  return {id,offense,defense,outside,tempo,focusId:(featured||option)?.id??null,curated:!!period};
}

export function vintageVariant(team,year){
  if(team==='GSW' && year===2015)return 'early';
  if(team==='BOS' && year===1985)return 'relay';
  if(team==='HOU' && year===2017)return 'stepback';
  if(team==='MIA' && year===2022)return 'zone';
  if(team==='UTA' && [1996,1997].includes(year))return 'tandem';
  if(team==='PHX' && [2020,2021].includes(year))return 'snake';
  if(team==='DEN' && year===2022)return 'elbow';
  if(team==='PHX' && year>=2004 && year<=2007)return 'trail';
  if(team==='DAL' && [2006,2010].includes(year))return 'stretch';
  if(team==='LAL' && year>=1999 && year<=2003)return 'low';
}
