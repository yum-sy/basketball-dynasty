// A fit needs different players on the floor. Select one partner per job so
// five copies of a single strength cannot stack a possession's bonus.
export const fitNames={
  crowded:{ko:"볼 소유 경쟁",en:"Too many handlers"},
  roll:{ko:"스크린과 롤",en:"Screen & roll"},
  outlet:{ko:"속공 연결",en:"Outlet pass"},
  kickout:{ko:"골밑에서 외곽으로",en:"Post kick-out"},
  motion:{ko:"오프볼 찬스",en:"Off-ball cut"},
  space:{ko:"외곽 공간 확보",en:"Floor spacing"},
  drive:{ko:"돌파 공간 확보",en:"Clear driving lane"},
  cover:{ko:"외곽 압박과 골밑 지원",en:"Pressure & rim help"}
};
const rating=(p,key)=>p.attributes?.[key]??0;
function partner(players,key,min,exclude){
  let best;
  for(const player of players){
    if(player===exclude || rating(player,key)<min)continue;
    if(!best || rating(player,key)>rating(best,key))best=player;
  }
  return best;
}
function offensiveFit(players,scheme){
  const passer=partner(players,'passing',79);
  switch(scheme){
    case 'Pick and Roll':{
      const screener=partner(players,'strength',78,passer);
      if(passer && screener && rating(screener,'insideScoring')>=75)return ['roll',passer,screener];
      break;
    }
    case 'Run and Gun':{
      const runner=partner(players,'speed',80,passer);
      if(passer && runner && rating(runner,'driving')>=73)return ['outlet',passer,runner];
      break;
    }
    case 'Post Up':{
      const post=partner(players,'postScoring',80);
      const shooter=partner(players,'threePoint',78,post);
      if(post && shooter)return ['kickout',post,shooter];
      break;
    }
    case 'Triangle Offense':
    case 'Motion Offense':{
      const cutter=partner(players,'offBallMovement',78,passer);
      if(passer && cutter)return ['motion',passer,cutter];
      break;
    }
    case 'Five Out':
    case 'Isolation':{
      const driver=partner(players,'driving',79);
      const shooters=players.filter(p=>p!==driver && rating(p,'threePoint')>=76);
      if(driver && shooters.length>=2)return [scheme==='Five Out'?'space':'drive',driver,...shooters];
    }
  }
}
function defensiveFit(players,scheme){
  if(!['Man to Man','Switch Defense','Drop Coverage','Full Court Press'].includes(scheme))return;
  const stopper=partner(players,'perimeterDefense',81);
  const big=partner(players,'interiorDefense',82,stopper);
  if(stopper && big && rating(big,'block')>=78)return ['cover',stopper,big];
}
function handlers(players){
  return players.filter(p=>p.role!=='support' && (p.role==='core' ||
    p.tendencies?.usage>=.75 || p.traits?.includes('highUsage') ||
    (rating(p,'ballHandling')>=85 && rating(p,'driving')>=83 && rating(p,'offBallMovement')<80)));
}
export function lineupFit(players,tactics){
  const fits=[];
  function add(pair){
    if(!pair)return;
    const [key,...members]=pair;
    fits.push({key,ids:members.map(p=>p.id),...fitNames[key],warning:key==='crowded'});
  }
  const dominant=handlers(players);
  if(dominant.length>=3)add(['crowded',...dominant]);
  add(offensiveFit(players,tactics.offense));
  add(defensiveFit(players,tactics.defense));
  return fits;
}

export function shotFit(atk,def,offense,defense,shooter,guard,three,rim){
  const dominant=handlers(atk);
  if(dominant.length>=3 && dominant.includes(shooter))return {key:'crowded',delta:-.025};
  const offensePair=offensiveFit(atk,offense);
  let boost=0;
  if(offensePair){
    const [key,creator,finisher]=offensePair;
    const open=key==='kickout' ? three && finisher===shooter :
      key==='space' ? three && offensePair.includes(shooter) :
      key==='drive' ? rim && creator===shooter :
      key==='roll' ? rim && (creator===shooter || finisher===shooter) :
      !three && finisher===shooter;
    if(open)boost=.042;
  }
  const help=rim && defensiveFit(def,defense);
  if(help && help.includes(guard))boost-=.024;
  if(boost)return {key:boost<0?'cover':offensePair[0],delta:boost};
}
