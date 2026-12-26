import {playerStyle,finishingMove} from './showcase.js';
// Coordinates use full-court units. Design plays facing right and mirror them for the visitors.
const hoop = [.953, .5];
export const sets = {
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
// Interpret recorded attempts, never re-roll a play for the broadcast. The
// current match rosters also cover archived games that only stored actor IDs.
const grade=(p,key)=>p?.attributes?.[key]??p?.ovr??65;
const touch=(p,key)=>clamp((grade(p,key)-55)/40);
const inside=shot=>['layup','inside','dunk'].includes(shot);
export function movementRead(event,sides){
  if(!event || !sides || (event.type==='free'&&!event.court?.andOne))return '';
  const {shotType:shot,assistId}=event;
  const play=event.court?.offense;
  const scorer=sides[event.side]?.find(p=>p.id===event.playerId);
  if(!scorer || !shot)return '';
  if(play==='Pick and Roll'){
    if(assistId)return shot==='threePoint'?'pop':'roll';
    return shot==='threePoint'||shot==='midrange'?'pullUp':'screenDrive';
  }
  if(play==='Run and Gun')return shot==='threePoint'?'breakWing':inside(shot)?'breakRim':'pullUp';
  if(play==='Post Up'&&assistId){
    if(shot==='threePoint')return 'postKick';
    if(inside(shot))return 'postCut';
  }
  if(shot==='post')return 'postSeal';
  if(shot==='threePoint'){
    if(assistId)return 'flare';
    if(grade(scorer,'ballHandling')>=78 || play==='Isolation')return 'stepBack';
    return 'pullUp';
  }
  if(shot==='midrange')return 'pullUp';
  if(inside(shot))return assistId?'backdoor':'drive';
  return '';
}

// Each route has a visible preparation, a direction change and a plant before
// the animation's fixed .68 release. A perimeter attempt always stays outside.
function routePoint(move,point,t,wing,player,passer){
  const speed=touch(player,'speed'), handle=touch(player,'ballHandling');
  const elbow=[.796,.5+wing*.21], rim=[.909,.5+wing*.081];
  const arc=[.695,.5+wing*.26],corner=[.914,wing===1?.924:.076];
  const wingStart=[.747,.5+wing*.31];
  const through=(a,b,c,turn,stop=.656)=>{
    const early=blend(a,b,interval(t,.34,turn));
    const run=blend(early,c,interval(t,turn,stop));
    return blend(point,run,interval(t,.22,.34));
  };
  if(passer){
    if(move==='postKick'||move==='postCut'){
      // The hub seals a defender on the opposite block before feeding a cut.
      return through([.809,.5-wing*.28],[.862,.5-wing*.19],[.839,.5-wing*.27],.415);
    }
    // Keep the passer outside the receiving lane. Strong creators draw the
    // help defender another step inside, then recover behind the play.
    if(move==='flare'||move==='backdoor'){
      const penetration=.075*touch(player,'passing');
      return through([.666,.5-wing*.19],[.716+penetration,.5-wing*.09],[.718,.5-wing*.27],.421);
    }
    return point;
  }
  switch(move){
    case 'stepBack':return through([.693,.5+wing*.07],[.737+.046*handle,.5+wing*.14],arc,.499+.047*handle);
    case 'flare':
    case 'postKick': {
      const quick=touch(player,'offBallMovement');
      return through(elbow,wingStart,quick>.48?corner:arc,.408,.59-.046*quick);
    }
    case 'backdoor':
    case 'postCut':
      return through(wingStart,[.714,.5+wing*.273],[.91,.5+wing*.065],.41,.672-.04*speed);
    case 'postSeal':return through([.808,.5+wing*.225],[.862,.5+wing*.161],[.874+.024*touch(player,'strength'),.5+wing*.101],.54);
    case 'drive':
      return through([.674,.5+wing*.175],[.721,.5-wing*(.03+.105*handle)],rim,.41+.051*speed,.677);
    case 'breakRim':return blend(point,rim,interval(t,.31,.643-.062*speed));
    case 'breakWing':return blend(point,corner,interval(t,.31,.545-.049*speed));
    default:return point;
  }
}

// Push help away from key actors in perspective space. A stationary screen
// and the defender it catches must remain in contact.
function vacate(point,focus,i,t){
  // Feet are projected with a much shorter vertical than horizontal scale.
  // Ease to the free shoulder; allow momentary crossing without snapping.
  const dx=point[0]-focus[0]+(focus[0]-.5)*(point[1]-focus[1])*.16;
  const pressure=(1-interval(Math.abs(dx),.009,.042))*(1-interval(Math.abs(point[1]-focus[1]),.122,.27));
  const shoulder=Math.tanh((dx+(i%2===0?-.002:.002))/.008);
  return near(point,.031*shoulder*pressure*interval(t,.18,.30),0);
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
function endFrame(event,sides) {
  const prior=endings.get(event);
  if(prior && prior.sides===sides)return prior.frame;
  const frame=courtFrame(event,1,null,sides);
  endings.set(event,{sides,frame});
  return frame;
}
export function courtFrame(event = {}, progress = 0, previousEvent = null, sides = null) {
  event ??= {};
  const t = clamp(Number(progress)||0), side = event.side === 1 ? 1 : 0;
  if (event.court?.andOne) {
    const fieldGoal = {...event,type:'make',rebounderId:null,reboundSide:null,court:{...event.court,andOne:false}};
    if (t <= .60) return courtFrame(fieldGoal,t/.60,previousEvent,sides);
    return courtFrame({...event,assistId:null,court:{...event.court,andOne:false}},(t-.60)/.40,fieldGoal,sides);
  }
  const home = five(event,side), away = five(event,1-side);
  const shooter = Math.max(0,home.indexOf(event.playerId));
  const guard = Math.max(0,away.indexOf(event.defenderId));
  const passer = home.indexOf(event.assistId);
  const free = event.type === 'free';
  const shot = free ? 'free' : event.shotType ?? (['make','miss','block','offReb','teamBoard'].includes(event.type) ? 'midrange' : null);
  const play = event.court?.offense;
  const handlerIndex = passer >= 0 ? passer : shooter;
  const action=movementRead(event,sides);
  const offense=i=>sides?.[side]?.find(p=>p.id===home[i]);
  const wing=(sets[play]??sets['Motion Offense'])[shooter][1]<.5?-1:1;
  let screener = passer >= 0 ? shooter : handlerIndex === home.length-1 ? home.length-2 : home.length-1;
  const flareScreen=action==='flare' && grade(offense(shooter),'offBallMovement')>=75;
  const screenSpot=[.751,.50+wing*.092];
  if(flareScreen){
    const available=home.map((_,i)=>i).filter(i=>i!==shooter&&i!==passer);
    screener=available.reduce((a,b)=>grade(offense(a),'strength')>=grade(offense(b),'strength')?a:b);
  }else if(sides && play==='Pick and Roll' && passer<0){
    const strength=i=>grade(offense(i),'strength');
    screener=home.reduce((best,_,i)=>i!==handlerIndex&&strength(i)>strength(best)?i:best,screener);
  }
  const attack = home.map((_,i)=>offensePoint(play,i,shooter,shot,free,t,handlerIndex,screener));
  if(action){
    attack[shooter]=routePoint(action,attack[shooter],t,wing,offense(shooter),false);
    if(passer>=0)attack[passer]=routePoint(action,attack[passer],t,wing,offense(passer),true);
    if(play==='Pick and Roll'){
      const screen=[.715,.465];
      const around=interval(t,.28,.391)*(1-interval(t,.515,.63));
      attack[handlerIndex]=near(attack[handlerIndex],0,-.109*around);
      if(action==='pop' && t>.51)attack[shooter]=blend(screen,[.688,.726],interval(t,.51,.638));
      if(action==='screenDrive' && t>.51){
        attack[screener]=blend(screen,[.807,.732],interval(t,.51,.669));
      }
    }else if(flareScreen){
      // A third teammate sets the pin-down away from the ball. The actual
      // passer keeps possession and the scorer curls toward the open corner.
      const hold=interval(t,.14,.315)*(1-interval(t,.443,.66));
      attack[screener]=blend(attack[screener],screenSpot,hold);
    }else if(action==='pullUp'){
      const stop=shot==='threePoint'?[.68,.5+wing*.16]:[.805,.5+wing*.163];
      attack[shooter]=blend(attack[shooter],stop,interval(t,.315,.542));
    }
    for(let i=0;i<home.length;i++){
      if(i===shooter||i===passer||(play==='Pick and Roll'||flareScreen)&&i===screener)continue;
      if(passer>=0)attack[i]=vacate(attack[i],attack[passer],i,t);
      attack[i]=vacate(attack[i],attack[shooter],i,t);
    }
  }
  const defense = away.map((_,i)=>defensePoint(event.court?.defense,i,guard,shooter,attack,t,free));
  if (!free && event.court?.closeOut && event.court.defense === '3-2 Zone') {
    // The three perimeter defenders fan out to their own lanes as the set forms.
    // Keep the two back-line players at the rim until the shot is contested.
    for (let i=0;i<3;i++) {
      const lane = zones['3-2 Zone'][i][1];
      // Blend nearby targets continuously as two shooters cross a zone lane.
      let weight=0;
      const wing=[0,0];
      for(const target of attack){
        const influence=1/(.003+(target[1]-lane)**2);
        weight+=influence;
        wing[0]+=target[0]*influence;
        wing[1]+=target[1]*influence;
      }
      wing[0]/=weight;
      wing[1]/=weight;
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
  const bigStop=action&&inside(shot);
  const contest=action && event.type!=='block' && event.type!=='steal';
  if(action){
    const scheme=event.court?.defense;
    if(flareScreen){
      const held=interval(t,.228,.319)*(1-interval(t,.417,.564));
      defense[guard]=blend(defense[guard],near(screenSpot,.031,-wing*.014),held);
    }
    const onBall=defense[guard];
    const defender=sides[1-side].find(p=>p.id===away[guard]);
    const timing=touch(defender,bigStop?'interiorDefense':'perimeterDefense');
    const help=(guard+1)%away.length;
    if(action==='postKick'||action==='postCut'){
      const double=scheme==='Double Team'||scheme==='2-3 Zone';
      const show=double?1:.56;
      const window=interval(t,.21,.358)*(1-interval(t,.394,.61));
      defense[help]=blend(defense[help],near(attack[passer],.038,wing*.09),show*window);
      defense[guard]=blend(onBall,near(attack[passer],-.038,wing*.115),show*window);
    }
    // Drop protects the basket, switching sends the big to the outside.
    if(play==='Pick and Roll'&&scheme==='Drop Coverage'){
      const drop=passer<0?help:guard;
      defense[drop]=blend(defense[drop],[.891,.565],interval(t,.23,.355)*(1-interval(t,.52,.652)));
    }
    const close=bigStop?[.953,.5-wing*.034]:near(attack[shooter],.038,-wing*.071);
    const start=bigStop?.481:.454;
    defense[guard]=blend(defense[guard],close,interval(t,start,.744-.093*timing));
    for(let i=0;i<away.length;i++){
      const screen=play==='Pick and Roll'&&i===(passer>=0?help:guard);
      const clear=screen ? interval(t,.51,.574) : 1;
      if(passer>=0)defense[i]=vacate(defense[i],attack[passer],i,t);
      defense[i]=blend(defense[i],vacate(defense[i],attack[shooter],i,t),clear);
    }
  }
  const previous = previousEvent && previousEvent.quarter === event.quarter && t < .28 ? endFrame(previousEvent,sides) : null;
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
    const destination = courtFrame(event,.28,null,sides);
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
  const strip = event.type === 'steal';
  const slam = shot === 'dunk' && event.type === 'make';
  const swat = event.type === 'block';
  if(strip){
    const reach = near(attack[shooter],.025,-.05);
    defense[guard] = blend(defense[guard],reach,interval(t,.54,.69));
    defense[guard] = blend(defense[guard],near(reach,-.145,-.095),interval(t,.73,1));
  }
  if(slam)attack[shooter] = blend(attack[shooter],near(hoop,-.017,.025),interval(t,.68,.87));
  const target = event.reboundSide === side ? attack : defense;
  const boardIndex = (event.reboundSide === side ? home : away).indexOf(event.rebounderId);
  if(action && boardIndex>=0){
    const destination=[.903,.571];
    const sideList=event.reboundSide===side?home:away;
    const actor=sides[event.reboundSide].find(p=>p.id===sideList[boardIndex]);
    const anticipation=touch(actor,event.reboundSide===side?'offensiveRebound':'defensiveRebound');
    if(!swat && !(target===attack&&boardIndex===shooter)){
      const step=interval(t,.724-.066*anticipation,.893);
      target[boardIndex]=blend(target[boardIndex],destination,step*.89);
    }
  }
  const contact = defense[guard];
  const loose = swat ? near(contact,-.105,.085) : near(hoop,-.055,.068);
  if(boardIndex >= 0) target[boardIndex] = blend(target[boardIndex],loose,interval(t,.81,.98));
  let phase = t < .36 ? 'advance' : 'set';
  const passStart = play === 'Pick and Roll' ? .51 : play === 'Run and Gun' ? afterBasket ? .245 : .19 : .36;
  const passEnd = play === 'Pick and Roll' ? .65 : play === 'Run and Gun' ? .36 : .54;
  const style=playerStyle(offense(shooter));
  const move=finishingMove(offense(shooter),shot,style);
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
    const end = swat ? contact : miss ? near(hoop,-.008,.014) : hoop;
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
      if(swat){
        const hit = interval(t,.68,.81);
        ball = flight(attack[shooter],contact,hit,.025,.19);
        if(t>.81){
          const deflect = interval(t,.81,.96);
          const [x,y] = blend(contact,loose,deflect);
          ball = {x,y,z:.19-.1*deflect};
        }
      }else if(slam){
        const [x,y]=blend(attack[shooter],hoop,interval(t,.72,.88));
        ball={x,y,z:.09+.125*interval(t,.68,.82)-.055*interval(t,.85,.90)};
      }else{
        const arc={floater:.137,hook:.122,hammerUp:.065,scoop:.082,snap:.207,pull:.173,fade:.163}[move]??.19;
        ball = flight(attack[shooter],end,fraction,arc,.16);
      }
    }
    if(swat && t>=.81)phase='rebound';
    if(t >= .90 && !swat) {
      phase = miss ? 'rebound' : 'finish';
      const finish = miss ? boardIndex >= 0 ? target[boardIndex] : loose : hoop;
      const [x,y] = blend(end,finish,interval(t,.90,1));
      const fall=interval(t,.90,1);
      ball = {x,y,z:.16+((miss ? .09 : .01)-.16)*fall+(miss ? .044*Math.sin(Math.PI*fall) : 0)};
    }
  } else if(!shot && t >= .66) {
    phase = ['steal','turnover'].includes(event.type) ? 'turnover' : 'whistle';
    if(strip){
      const poke=interval(t,.66,.85);
      const [x,y]=blend(attack[shooter],defense[guard],poke);
      ball={x,y,z:.065-.046*Math.sin(Math.PI*poke)};
    }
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
  // Only change the carrying hand between existing bounce beats, never
  // move a pass, a catch or a steal. Keep the broadcast sound on the bounce.
  const dribbler=holder?.side===side && !free && ['advance','set'].includes(phase);
  const handleStyle=dribbler?playerStyle(offense(handler)):'';
  if(handleStyle==='creator'||handleStyle==='slasher'){
    const change=interval(t,.25,.37)*(1-interval(t,.44,.56));
    const grip=handler===passer?1-interval(t,passStart-.09,passStart):interval(t,passEnd,passEnd+.06);
    const cross=change*(passer<0?1:grip);
    hand*=1-(handleStyle==='creator'?2:1.35)*cross;
    ball.z*=1-.27*cross;
  }
  const orient = ([x,y]) => side ? [1-x,y] : [x,y];
  const players = [home,away].flatMap((ids,group)=>ids.map((id,i)=>{
    const playerSide = group ? 1-side : side;
    const [x,y] = orient((group ? defense : attack)[i]);
    const role = !group && i===shooter ? 'shooter' : !group && i===passer ? 'passer' : group && i===guard ? 'defender' : playerSide===event.reboundSide && id===event.rebounderId ? 'rebounder' : 'teammate';
    const planted = !group && !free && i===screener &&
      (play==='Pick and Roll' && t>=.33 && t<=.51 || flareScreen && t>=.315 && t<=.443);
    const running = !group && !free && play === 'Run and Gun' && t < .42 && (i !== handlerIndex || t >= .10);
    let pose=planted?'screen':running?'sprint':undefined;
    let lift=0;
    if(action && !group && t>=.315 && t<.674){
      if((i===shooter && action==='postSeal') || (i===passer && ['postKick','postCut'].includes(action) && t<.36))pose='post';
      else if(i===shooter && !planted && ['backdoor','drive','postCut','breakRim','flare','postKick','roll'].includes(action))pose='sprint';
    }
    if(group && i===guard && contest && t>=.652 && t<.87){
      pose='contest';
      lift=(bigStop?6:3)*Math.sin(Math.PI*(t-.652)/.218);
    }
    if(action && playerSide===event.reboundSide && id===event.rebounderId && t>=.748 && t<.9 && !swat)pose='boxOut';
    if(group && i===guard && swat && t>=.69 && t<.91){
      pose='block';
      lift=9*Math.sin(Math.PI*(t-.69)/.22);
    }else if(group && i===guard && strip && t>=.58)pose=t<.81?'steal':'sprint';
    else if(!group && i===shooter && slam && t>=.68){
      pose='dunk';
      lift=10*Math.sin(Math.PI*(t-.68)/.32);
    }else if(playerSide===event.reboundSide && id===event.rebounderId && t>=.9){
      pose='rebound';
      lift=6*Math.sin(Math.PI*(t-.9)/.1);
    }
    const profile=group?sides?.[playerSide]?.find(p=>p.id===id):offense(i);
    const gait=playerStyle(profile);
    const finish=!group&&i===shooter&&move&&!free&&t>=.56&&t<.91&&!(swat&&t>=.81);
    const release=finish?interval(t,.625,.712)*(1-interval(t,.81,.91)):0;
    const gather=finish?interval(t,.56,.625)*(1-interval(t,.625,.68)):0;
    if(finish&&!slam){
      const jump={pull:9,snap:5,fade:8,scoop:8,hook:6,hammerUp:7,floater:9,set:3}[move];
      lift=jump*interval(t,.625,.728)*(1-interval(t,.728,swat?.81:.89));
    }
    if(!group && i===handler && dribbler && !gather && (!pose || pose==='sprint'&&handleStyle==='creator'))pose='handle';
    if(!pose && group && !free && t>.22&&t<.69){
      if(i===guard && grade(profile,'perimeterDefense')>=78)pose='press';
      else if(['PF','C'].includes(profile?.pos)&&grade(profile,'block')>=75)pose='anchor';
    }
    return {id,side:playerSide,x,y,role,pose,lift,gait,move:finish?move:'',release,gather,
      hand:pose==='handle'?hand:0};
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
  const impact = swat && t>=.81 && t<.92 ? 'block' : strip && t>=.68 && t<.81 ? 'steal' :
    slam && t>=.87 && t<.96 ? 'dunk' : phase==='rebound' && boardIndex>=0 && t>=.95 && t<1 ? 'board' : null;
  return {players,ball,phase,holder,impact,action,handOffset:(side ? -1 : 1)*hand};
}
