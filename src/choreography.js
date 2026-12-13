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
  if (ids?.length >= 3 && ids.length <= 5) return ids;
  const named = side === (event.side ?? 0) ? [event.playerId,event.assistId] : [event.defenderId];
  if (event.reboundSide === side) named.push(event.rebounderId);
  const line = [...new Set(named.filter(Boolean))];
  while (line.length < 5) line.push('floor-'+side+'-'+line.length);
  return line;
}
function offensePoint(play,i,shooter,shot,free,t,handler,screener) {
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
  if (!free && play === 'Pick and Roll') {
    if (i === screener) {
      const screen = [.715,.465];
      if (t < .33) return blend(start,screen,interval(t,0,.33));
      if (t <= .51) return screen;
      return blend(screen,i === shooter ? cut : [.905,.52],interval(t,.51,.69));
    }
    if (i === handler) {
      const entry = [.655,.33], turn = [.765,.36];
      if (t < .35) return blend(start,entry,interval(t,0,.31));
      if (t < .51) return blend(entry,turn,interval(t,.35,.51));
      return blend(turn,i === shooter ? cut : [.808,.55],interval(t,.51,.68));
    }
  }
  const sprint = play === 'Run and Gun';
  const trailing = i === handler;
  const advance = blend(start,base,interval(t,sprint && trailing ? .10 : 0,sprint ? trailing ? .51 : .27 : .42));
  return blend(advance,cut,interval(t,.32,.68));
}
function defensePoint(play,i,guard,shooter,attack,t,free) {
  const mark = attack[i % attack.length], ball = attack[shooter];
  let spot = near(mark,.043,-.028);
  if(zones[play]) spot = blend(zones[play][i],ball,.12);
  if(play === 'Full Court Press') spot = near(mark,.028,-.045);
  if(play === 'Double Team' && i === (guard+1)%5) spot = near(ball,.018,-.042);
  if(play === 'Switch Defense') spot = blend(spot,near(attack[(i+1)%attack.length],.03,0),interval(t,.28,.52));
  if(play === 'Drop Coverage' && i === 4) spot = [.90,.50];
  if(i === guard) spot = blend(spot,near(ball,.042,-.042),interval(t,.50,.73));
  if(free) spot = blend(spot,[[.90,.39],[.90,.61],[.84,.39],[.84,.61],[.64,.52]][i],interval(t,.30,.55));
  const start = [play === 'Full Court Press' ? .34+i*.04 : .58+i*.04,.15+i*.17];
  return blend(start,spot,interval(t,0,.40));
}
function flight(from,to,t,arc,endZ) {
  const [x,y] = blend(from,to,t);
  return {x,y,z:.09+(endZ-.09)*t+Math.sin(Math.PI*t)*arc};
}
// Low points of the carried ball's cos(t*42) motion, after the opening gather.
export const dribbleTroughs=[3,5,7].map(n=>n*Math.PI/42);
// Attempt zero is the field goal; free throws are numbered from one.
export function shotArrivalPhase(event,attempt=0){
  const fieldEnd=event.court?.andOne ? .60 : 1;
  if(attempt===0)return fieldEnd*.90;
  const setup=event.court?.andOne ? .60 : 0;
  const count=event.court?.freeThrows?.length || 1;
  return setup+(1-setup)*(.68+.22*attempt/count);
}
export function reducedCourtProgress(event,progress){
  let pose=Math.floor(progress*8)/8;
  if(!event)return pose;
  const pin=arrival=>{
    if(progress+1e-9>=arrival)pose=Math.max(pose,arrival);
  };
  if(event.type!=='free' || event.court?.andOne){
    const fieldEnd=event.court?.andOne ? .60 : 1;
    for(const trough of dribbleTroughs)pin(trough*fieldEnd);
  }
  // A still pose at each landing keeps the ball at the hoop on the scoreboard tick.
  if(event.type!=='free' || event.court?.andOne)pin(shotArrivalPhase(event));
  if(event.type==='free'){
    const count=event.court?.freeThrows?.length || 1;
    for(let attempt=1;attempt<=count;attempt++)pin(shotArrivalPhase(event,attempt));
  }
  return pose;
}
const endings = new WeakMap();
function endFrame(event) {
  if (!endings.has(event)) endings.set(event,courtFrame(event,1));
  return endings.get(event);
}
export function courtFrame(event = {}, progress = 0, previousEvent = null) {
  event ??= {};
  const t = clamp(Number(progress)||0), side = event.side === 1 ? 1 : 0;
  if (event.court?.andOne) {
    const fieldGoal = {...event,type:'make',rebounderId:null,reboundSide:null,court:{...event.court,andOne:false}};
    if (t <= .60) return courtFrame(fieldGoal,t/.60,previousEvent);
    return courtFrame({...event,assistId:null,court:{...event.court,andOne:false}},(t-.60)/.40,fieldGoal);
  }
  const home = five(event,side), away = five(event,1-side);
  const shooter = Math.max(0,home.indexOf(event.playerId));
  const guard = Math.max(0,away.indexOf(event.defenderId));
  const passer = home.indexOf(event.assistId);
  const free = event.type === 'free';
  const shot = free ? 'free' : event.shotType ?? (['make','miss','block','offReb','teamBoard'].includes(event.type) ? 'midrange' : null);
  const play = event.court?.offense;
  const handlerIndex = passer >= 0 ? passer : shooter;
  const screener = passer >= 0 ? shooter : handlerIndex === home.length-1 ? home.length-2 : home.length-1;
  const attack = home.map((_,i)=>offensePoint(play,i,shooter,shot,free,t,handlerIndex,screener));
  const defense = away.map((_,i)=>defensePoint(event.court?.defense,i,guard,shooter,attack,t,free));
  if (!free && event.court?.closeOut && event.court.defense === '3-2 Zone') {
    // The three perimeter defenders fan out to their own lanes as the set forms.
    // Keep the two back-line players at the rim until the shot is contested.
    for (let i=0;i<3;i++) {
      const lane = zones['3-2 Zone'][i][1];
      const wing = attack.reduce((best,p)=>Math.abs(p[1]-lane)<Math.abs(best[1]-lane)?p:best);
      const reach = interval(t,.27,.47)*(1-interval(t,.53,.68));
      defense[i] = blend(defense[i],near(wing,.038,0),reach*.85);
    }
  }
  if (!free && play === 'Pick and Roll') {
    const screened = passer >= 0 && shooter !== handlerIndex ? (guard+1)%away.length : guard;
    const position = [.739,.451];
    const engagement = interval(t,.20,.33)*(1-interval(t,.51,.66));
    defense[screened] = blend(defense[screened],position,engagement);
  }
  const previous = previousEvent && previousEvent.quarter === event.quarter && t < .28 ? endFrame(previousEvent) : null;
  const madeBasket = previousEvent?.type === 'make' ||
    (previousEvent?.type === 'free' && previousEvent.court?.freeThrows?.at(-1));
  const afterBasket = madeBasket && previousEvent.quarter === event.quarter && previousEvent.side !== side;
  const inbound = previous && afterBasket;
  const gather = [.047,.50], baseline = [-.016,.52], outlet = [.19,.67];
  let inbounder;
  if (inbound) {
    let nearest = Infinity;
    for (const actor of previous.players) {
      const index = home.indexOf(actor.id);
      if (actor.side !== side || index < 0 || index === handlerIndex) continue;
      const distance = Math.hypot((side ? 1-actor.x : actor.x)-gather[0], (actor.y-gather[1])*.53);
      if (distance < nearest) { nearest = distance; inbounder = index; }
    }
    inbounder ??= handlerIndex === home.length-1 ? home.length-2 : home.length-1;
  }
  if (previous) {
    const destination = courtFrame(event,.28);
    for (const actor of destination.players) {
      const offensive = actor.side === side;
      const index = (offensive ? home : away).indexOf(actor.id);
      const positions = offensive ? attack : defense;
      const prior = previous.players.find(p=>p.side===actor.side && p.id===actor.id);
      const start = prior ? [side ? 1-prior.x : prior.x,prior.y] : [.48+index*.014,.03];
      const target = [side ? 1-actor.x : actor.x,actor.y];
      if(inbound && offensive && (index === inbounder || index === handlerIndex)){
        if (index === inbounder) {
          if(t < .065) positions[index] = blend(start,gather,interval(t,0,.065));
          else if(t <= .19) positions[index] = blend(gather,baseline,interval(t,.065,.115));
          else positions[index] = blend(baseline,target,interval(t,.19,.28));
        } else {
          positions[index] = t <= .19 ? blend(start,outlet,interval(t,0,.14)) :
            blend(outlet,target,interval(t,.19,.28));
        }
      }else positions[index] = blend(start,target,interval(t,0,.28));
    }
  }
  const target = event.reboundSide === side ? attack : defense;
  const boardIndex = (event.reboundSide === side ? home : away).indexOf(event.rebounderId);
  const loose = event.type === 'block' ? near(defense[guard],-.02,.04) : near(hoop,-.055,.068);
  if(boardIndex >= 0) target[boardIndex] = blend(target[boardIndex],loose,interval(t,.80,1));
  let phase = t < .36 ? 'advance' : 'set';
  const passStart = play === 'Pick and Roll' ? .51 : play === 'Run and Gun' ? afterBasket ? .245 : .19 : .36;
  const passEnd = play === 'Pick and Roll' ? .65 : play === 'Run and Gun' ? .36 : .54;
  const handler = passer >= 0 && t < passStart ? passer : shooter;
  let ball = {x:attack[handler][0],y:attack[handler][1],z:.05+.025*Math.cos(t*42)};
  if(passer >= 0 && t >= passStart && t < passEnd) {
    phase = 'pass';
    ball = flight(attack[passer],attack[shooter],interval(t,passStart,passEnd),.035,.09);
  }
  if(shot && t >= .68) {
    const throws = event.court?.freeThrows;
    const n = free && throws?.length ? throws.length : 1;
    const sequence = clamp((t-.68)/.22)*n;
    const attempt = Math.min(n-1,Math.floor(sequence));
    let fraction = Math.min(1,sequence-attempt);
    const miss = free ? throws ? !throws[attempt] : !!event.rebounderId : event.type !== 'make';
    const end = event.type === 'block' ? defense[guard] : miss ? near(hoop,-.008,.014) : hoop;
    phase = free ? 'freeThrow' : 'shot';
    // Use the beginning of the next attempt for the last result and the return
    // to the line. This preserves the recorded landing time of every attempt.
    if(free && attempt>0 && fraction<.40){
      const made=throws[attempt-1];
      const last=made ? hoop : near(hoop,-.008,.014);
      const caughtZ=made ? .135 : .16;
      const handoff=interval(fraction,.24,.40);
      const [x,y]=blend(last,attack[shooter],handoff);
      const z=.16+(caughtZ-.16)*interval(fraction,0,.24)+(.09-caughtZ)*handoff;
      ball={x,y,z};
      phase=made && fraction<.24 ? 'finish' : 'freeThrow';
    }else{
      if(free && attempt>0)fraction=clamp((fraction-.40)/.60);
      ball = flight(attack[shooter],end,fraction,event.type === 'block' ? .10 : .19,.16);
    }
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
  let holder = ['advance','set','whistle'].includes(phase) ? {id:home[handler],side} : null;
  if(phase === 'rebound' && boardIndex >= 0 && t === 1) holder = {id:event.rebounderId,side:event.reboundSide};
  if(event.type === 'steal' && t >= .85) holder = {id:event.defenderId,side:1-side};
  // Hand displacement in attacking-direction units is interpolated through release and catch.
  let hand = holder ? (holder.side === side ? 1 : -1) : 0;
  if (phase === 'pass') hand = 1;
  if (phase === 'shot' || phase === 'freeThrow') hand = 1-interval(t,.68,.75);
  if (phase === 'rebound' && boardIndex >= 0) hand = (event.reboundSide === side ? 1 : -1)*interval(t,.9,1);
  if (event.type === 'steal' && t >= .66) hand = 1-2*interval(t,.66,.85);
  const handlingZ = ball.z;
  if(holder?.side===side && !free) {
    const gatherForPass = passer >= 0 ? interval(t,passStart-.025,passStart)*(1-interval(t,passEnd,passEnd+.025)) : 0;
    const gatherForShot = shot ? interval(t,.65,.68) : 0;
    const catchInbound = afterBasket && t >= .19 ? 1-interval(t,.19,.22) : 0;
    ball.z += (.09-handlingZ)*Math.max(gatherForPass,gatherForShot,catchInbound);
  }
  if(inbound && t < .19){
    if(t < .065){
      phase = 'retrieve';
      const last = [side ? 1-previous.ball.x : previous.ball.x,previous.ball.y];
      ball = {x:last[0],y:last[1],z:previous.ball.z};
      hand = 0;
      holder = null;
    }else if(t < .12){
      phase = 'inbound';
      hand = interval(t,.065,.09);
      ball = {x:attack[inbounder][0],y:attack[inbounder][1],z:previous.ball.z+(.09-previous.ball.z)*hand};
      holder = {id:home[inbounder],side};
    }else{
      phase = 'inboundPass';
      hand = 1;
      ball = flight(attack[inbounder],attack[handlerIndex],interval(t,.12,.19),.045,.09);
      holder = null;
    }
  }
  const orient = ([x,y]) => side ? [1-x,y] : [x,y];
  const players = [home,away].flatMap((ids,group)=>ids.map((id,i)=>{
    const playerSide = group ? 1-side : side;
    const [x,y] = orient((group ? defense : attack)[i]);
    const role = !group && i===shooter ? 'shooter' : !group && i===passer ? 'passer' : group && i===guard ? 'defender' : playerSide===event.reboundSide && id===event.rebounderId ? 'rebounder' : 'teammate';
    const planted = !group && !free && play === 'Pick and Roll' && i === screener && t >= .33 && t <= .51;
    const running = !group && !free && play === 'Run and Gun' && t < .42 && (i !== handlerIndex || t >= .10);
    return {id,side:playerSide,x,y,role,pose:planted?'screen':running?'sprint':undefined};
  }));
  if(side) ball.x = 1-ball.x;
  if(previous && !inbound && t < .14) {
    const transfer = interval(t,0,.14);
    holder = t === 0 ? previous.holder : null;
    const previousHand = (previous.handOffset ?? 0)*(side ? -1 : 1);
    hand = previousHand+(hand-previousHand)*transfer;
    ball.x = previous.ball.x+(ball.x-previous.ball.x)*transfer;
    ball.y = previous.ball.y+(ball.y-previous.ball.y)*transfer;
    ball.z = previous.ball.z+(ball.z-previous.ball.z)*transfer;
  }
  return {players,ball,phase,holder,handOffset:(side ? -1 : 1)*hand};
}
