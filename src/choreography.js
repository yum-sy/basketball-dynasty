// Coordinates use full-court units. Design plays facing right and mirror them for the visitors.
const hoop = [.953, .5];
const sets = {
  'Pick and Roll': [[.66,.44],[.83,.12],[.91,.85],[.75,.60],[.72,.52]],
  'Triangle Offense': [[.68,.62],[.81,.22],[.93,.12],[.80,.82],[.87,.37]],
  'Five Out': [[.67,.50],[.72,.23],[.72,.77],[.93,.10],[.93,.90]],
  'Run and Gun': [[.69,.49],[.80,.17],[.83,.83],[.74,.68],[.88,.44]],
  'Isolation': [[.67,.48],[.86,.13],[.92,.86],[.75,.81],[.93,.24]],
  'Post Up': [[.67,.48],[.76,.21],[.88,.87],[.76,.75],[.89,.33]],
  'Motion Offense': [[.68,.5],[.75,.23],[.77,.81],[.89,.17],[.85,.63]],
};
const zones = {
  '2-3 Zone': [[.75,.34],[.75,.67],[.87,.22],[.87,.79],[.90,.5]],
  '3-2 Zone': [[.72,.50],[.77,.24],[.77,.76],[.89,.33],[.89,.67]],
};
const clamp = n => Math.max(0, Math.min(1, n));
const blend = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const ease = t => { t=clamp(t); return t*t*(3-2*t); };
const interval = (t,a,b) => ease((t-a)/(b-a));
const near = (p,dx,dy) => [clamp(p[0]+dx),clamp(p[1]+dy)];
function five(event, side) {
  const ids = event.court?.active?.[side];
  if (ids?.length === 5) return ids;
  const named = side === (event.side ?? 0) ? [event.playerId,event.assistId] : [event.defenderId];
  if (event.reboundSide === side) named.push(event.rebounderId);
  const line = [...new Set(named.filter(Boolean))];
  while (line.length < 5) line.push('floor-'+side+'-'+line.length);
  return line;
}
function offensePoint(play,i,shooter,shot,free,t) {
  const set = sets[play] ?? sets['Motion Offense'];
  const base = set[i], wing = base[1] < .5 ? -1 : 1;
  const start = [.27 + i*.045, .16 + i*.16];
  let cut = base;
  if (play === 'Motion Offense') cut = set[(i+2)%5];
  if (play === 'Triangle Offense') cut = near(base,.035,-wing*.11);
  if (play === 'Pick and Roll' && i === 4) cut = [.87,.50];
  if (play === 'Run and Gun') cut = near(base,.055,-wing*.10);
  if (play === 'Post Up' && i === 4) cut = [.91,.42];
  if (i === shooter) {
    if (free) cut = [.812,.5];
    else if (shot === 'threePoint') cut = base[0] > .77 ? [.93,wing < 0 ? .08 : .92] : [.68,.5+wing*.15];
    else if (shot === 'midrange') cut = [.80,.5+wing*.18];
    else if (shot) cut = [.916,.5+wing*.055];
  }
  if(free && i !== shooter) {
    const slot = i < shooter ? i : i-1;
    cut = [[.86,.39],[.86,.61],[.63,.24],[.63,.76]][slot];
  }
  const advance = blend(start,base,interval(t,0,play === 'Run and Gun' ? .27 : .42));
  return blend(advance,cut,interval(t,.32,.68));
}
function defensePoint(play,i,guard,shooter,attack,t,free) {
  const mark = attack[i], ball = attack[shooter];
  let spot = near(mark,.034,0);
  if(zones[play]) spot = blend(zones[play][i],ball,.12);
  if(play === 'Full Court Press') spot = near(mark,.009,.018);
  if(play === 'Double Team' && i === (guard+1)%5) spot = near(ball,.018,-.042);
  if(play === 'Switch Defense') spot = blend(spot,near(attack[(i+1)%5],.03,0),interval(t,.28,.52));
  if(play === 'Drop Coverage' && i === 4) spot = [.90,.50];
  if(i === guard) spot = blend(spot,near(ball,.023,.015),interval(t,.50,.73));
  if(free) spot = blend(spot,[[.90,.39],[.90,.61],[.84,.39],[.84,.61],[.64,.52]][i],interval(t,.30,.55));
  const start = [play === 'Full Court Press' ? .34+i*.04 : .58+i*.04,.15+i*.17];
  return blend(start,spot,interval(t,0,.40));
}
function flight(from,to,t,arc,endZ) {
  const [x,y] = blend(from,to,t);
  return {x,y,z:.09+(endZ-.09)*t+Math.sin(Math.PI*t)*arc};
}
export function courtFrame(event = {}, progress = 0) {
  event ??= {};
  const t = clamp(Number(progress)||0), side = event.side === 1 ? 1 : 0;
  const home = five(event,side), away = five(event,1-side);
  const shooter = Math.max(0,home.indexOf(event.playerId));
  const guard = Math.max(0,away.indexOf(event.defenderId));
  const passer = home.indexOf(event.assistId);
  const free = event.type === 'free';
  const shot = free ? 'free' : event.shotType ?? (['make','miss','block','offReb','teamBoard'].includes(event.type) ? 'midrange' : null);
  const play = event.court?.offense;
  const attack = home.map((_,i)=>offensePoint(play,i,shooter,shot,free,t));
  const defense = away.map((_,i)=>defensePoint(event.court?.defense,i,guard,shooter,attack,t,free));
  const target = event.reboundSide === side ? attack : defense;
  const boardIndex = (event.reboundSide === side ? home : away).indexOf(event.rebounderId);
  const loose = event.type === 'block' ? near(defense[guard],-.02,.04) : near(hoop,-.055,.068);
  if(boardIndex >= 0) target[boardIndex] = blend(target[boardIndex],loose,interval(t,.80,1));
  let phase = t < .36 ? 'advance' : 'set';
  const handler = passer >= 0 && t < .36 ? passer : shooter;
  let ball = {x:attack[handler][0],y:attack[handler][1],z:.05+.025*Math.cos(t*42)};
  if(passer >= 0 && t >= .36 && t < .54) {
    phase = 'pass';
    ball = flight(attack[passer],attack[shooter],interval(t,.36,.54),.035,.09);
  }
  if(shot && t >= .68) {
    const throws = event.court?.freeThrows;
    const n = free && throws?.length ? throws.length : 1;
    const sequence = clamp((t-.68)/.22)*n;
    const attempt = Math.min(n-1,Math.floor(sequence));
    const fraction = Math.min(1,sequence-attempt);
    const miss = free ? throws ? !throws[attempt] : !!event.rebounderId : event.type !== 'make';
    const end = event.type === 'block' ? defense[guard] : miss ? near(hoop,-.008,.014) : hoop;
    phase = free ? 'freeThrow' : 'shot';
    ball = flight(attack[shooter],end,fraction,event.type === 'block' ? .10 : .19,.16);
    if(t >= .90) {
      phase = miss ? 'rebound' : 'finish';
      const finish = miss ? boardIndex >= 0 ? target[boardIndex] : loose : hoop;
      const [x,y] = blend(end,finish,interval(t,.90,1));
      ball = {x,y,z:.16+((miss ? .09 : .01)-.16)*interval(t,.90,1)};
    }
  } else if(!shot && t >= .66) {
    phase = ['steal','turnover'].includes(event.type) ? 'turnover' : 'whistle';
    if(event.type === 'steal') ball = flight(attack[shooter],defense[guard],interval(t,.66,.85),.02,.09);
  }
  const orient = ([x,y]) => side ? [1-x,y] : [x,y];
  const players = [home,away].flatMap((ids,group)=>ids.map((id,i)=>{
    const playerSide = group ? 1-side : side;
    const [x,y] = orient((group ? defense : attack)[i]);
    const role = !group && i===shooter ? 'shooter' : !group && i===passer ? 'passer' : group && i===guard ? 'defender' : playerSide===event.reboundSide && id===event.rebounderId ? 'rebounder' : 'teammate';
    return {id,side:playerSide,x,y,role};
  }));
  if(side) ball.x = 1-ball.x;
  return {players,ball,phase};
}
