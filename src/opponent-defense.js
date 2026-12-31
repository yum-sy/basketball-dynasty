// Compare the guards and interior defenders actually available to this coach.
// A weak side can be sheltered in a zone. A mobile frontcourt can switch.
export function baseCoverage(players,year,historical=false){
  const skill=(p,key)=>p.attributes?.[key]??p.ovr;
  const big=p=>['C','PF'].includes(p.pos);
  const front=players.filter(big).slice(0,2), outside=players.filter(p=>!big(p)).slice(0,3);
  if(!front.length||!outside.length)return 'Man to Man';
  const avg=(ps,key)=>ps.reduce((n,p)=>n+skill(p,key),0)/ps.length;
  const rim=avg(front,'interiorDefense'),wing=avg(outside,'perimeterDefense');
  const speed=avg(front,'speed'), mobility=avg(front,'perimeterDefense');
  const pressure=avg(outside,'steal')*.55+avg(outside,'speed')*.45;
  const tired=players.reduce((n,p)=>n+(p.fatigue??0),0)/players.length;
  if(pressure>=Math.max(72,wing+3,rim+2) && tired<32)return 'Full Court Press';
  if(rim-wing>7 && year>=2001)return '2-3 Zone';
  if(wing-rim>5 && year>=2001)return '3-2 Zone';
  const switchable=historical && year>=2010?mobility>=rim-10 && speed>=avg(outside,'speed')-8:year>=2000 && mobility>=rim-3 && speed>=avg(outside,'speed')-2;
  if(switchable)return 'Switch Defense';
  if(historical && year<2001 && rim<wing+4)return 'Man to Man';
  if(rim>=wing-3 && (speed<avg(outside,'speed')-6 || rim-mobility>6))return 'Drop Coverage';
  return 'Man to Man';
}

// Only adjust after enough completed possessions. Never react to selections
// on the user's tactics screen before the team has tried them on court.
export function respondToRun(base,match){
  const plays=match?.events.filter(e=>e.side===0&&e.court&&e.type!=='free').slice(-10)??[];
  if(plays.length<8)return base;
  const scores=plays.filter(e=>e.type==='make');
  if(scores.length<5)return base;
  if(scores.filter(e=>e.shotType==='threePoint').length>=3)return '3-2 Zone';
  if(scores.some(e=>e.playerId&&scores.filter(x=>x.playerId===e.playerId).length>=4))return 'Double Team';
  if(scores.filter(e=>e.court.offense==='Pick and Roll').length>=4)return 'Switch Defense';
  if(scores.filter(e=>['inside','post','layup','dunk'].includes(e.shotType)).length>=4)
    return base==='Drop Coverage'?'2-3 Zone':'Drop Coverage';
  return base;
}
