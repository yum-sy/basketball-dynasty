import {rivalRoutes,rivalTrap} from './tower-routes.js';
import {supportRoutes,coverRoutes} from './style-routes.js';
import {applyContest} from './contest.js';
import {playerStyle,finishingMove,shotRhythm} from './showcase.js';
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
    if(assistId)return shot==='threePoint'||shot==='midrange'?'pop':'roll';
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
    case 'stepBack':return through([.693,.5+wing*.07],[.737+.046*handle,.5+wing*.14],arc,.48+.035*handle,.615);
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
    cut = [[.889,.35],[.889,.65],[.63,.24],[.63,.76]][slot];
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
  if(free)return blend(start,cut,interval(t,.04,.49));
  const sprint = play === 'Run and Gun';
  const trailing = i === handler;
  const advance = blend(start,base,interval(t,sprint && trailing ? .10 : 0,sprint ? trailing ? .51 : .27 : .42));
  return blend(advance,cut,interval(t,.32,.68));
}
// The recorded defender must still be the one contesting the shot. Assign
// the two defenders backwards from that outcome, then let them exchange
// marks at contact. Keep other defenders on their own matchups.
function coverage({scheme,attack,defense,handler,screener,guard,shooter,t,cover,pick,closeOut,action}){
  const helper=(guard+1)%defense.length;
  const ball=attack[handler],target=attack[shooter];
  const handoff=interval(t,pick?.51:.36,pick?.65:.54);
  const tracking=blend(ball,target,handoff);
  const window=interval(t,.16,.32)*(1-interval(t,.515,.666));
  const double=scheme==='Double Team';
  const press=scheme==='Full Court Press';
  const drop=scheme==='Drop Coverage';
  const exchange=scheme==='Switch Defense';
  const on=handler===shooter?guard:helper;
  const big=on===guard?helper:guard;
  const point=(i,spot,strength)=>{defense[i]=blend(defense[i],spot,strength);};
  if(zones[scheme]){
    // Two high guards and three low anchors, or a three-man fan in front
    // of two rim protectors. Shift as a unit before the receiver catches.
    const front=scheme==='3-2 Zone'?3:2;
    const shift=(tracking[1]-.5)*.42;
    // The front line sinks with penetration. Keep the far wing a beat
    // behind a kick-out so the weak-side opening survives the pass.
    const sink=interval(ball[0],.72,.89)*(1-interval(t,.42,.62));
    for(let i=0;i<defense.length;i++){
      if(closeOut&&i<front)continue;
      const zone=zones[scheme][i];
      const upper=i<front;
      const strong=zone[1]<.5 ? -1 : 1;
      const slide=upper?shift:shift*.6;
      const lane=zone[1]===.5?0:strong*sink;
      point(i,near(zone,upper?-.033+.079*sink:-.014*sink,slide-lane*(upper?.085:.13)),window);
      if(t>=.28 && t<.535)cover[i]=upper?'press':'anchor';
    }
    return guard;
  }
  if(!pick){
    if(exchange){
      // A solo drive has no pass to follow. The low defender steps up
      // to pick up the ball while the beaten guard peels back to the elbow.
      const receiving=handler!==shooter;
      const lane=ball[1]<.5?1:-1;
      const partner=receiving?target:near(ball,.128,lane*.23);
      const cross=interval(t,.292,.484);
      const step=blend(near(partner,.044,lane*.052),near(ball,.041,-lane*.045),cross);
      const peel=blend(near(ball,.036,lane*.053),near(partner,.024,-lane*.033),cross);
      // Bow around opposite shoulders instead of sliding through each other.
      const arc=4*cross*(1-cross);
      point(on,near(step,.039*arc,0),window);
      point(big,near(peel,-.036*arc,0),window);
      if(window>.43){cover[on]=cross>.5?'press':'anchor';cover[big]=cross>.5?'anchor':'press';}
      return on;
    }
    if(press||double){
      const lock=press?interval(t,.04,.19)*(1-interval(t,.335,.53)):window;
      point(on,near(ball,.037,-.055),lock);
      if(double)point(big,near(ball,-.036,.084),lock);
      if(lock>.52){
        cover[on]='press';
        if(double)cover[big]='press';
      }
      return double?big:on;
    }
    if(drop){
      point(big,blend([.803,.57],[.907,.49],interval(t,.255,.471)),window);
      if(window>.51)cover[big]='anchor';
    }
    return drop?big:-1;
  }
  const turn=interval(t,.345,.506);
  const picked=[.739,.451];
  const trail=near(ball,.043,-.047);
  const roll=action==='roll'?interval(t,.499,.618):0;
  const recover=near(attack[screener],.041-.091*roll,.123+.104*roll);
  const follow=interval(t,.16,.32)*(1-interval(t,.56,.672));
  if(double){
    // Show the second defender leaving the elbow to trap, then releasing
    // to the receiver. Keep the inside shoulder clear of the screener.
    const blitz=interval(t,.25,.405);
    point(on,near(ball,.046,-.055),window);
    point(big,blend([.825,.544],near(ball,-.049,.044),blitz),window);
    if(window>.51)cover[on]=cover[big]='press';
  }else if(exchange){
    // Track the original ball defender into contact, then trail the roll.
    // The high big takes a longer path above the pick to seal the drive.
    const approach=blend(near(ball,.04,-.05),picked,interval(t,.32,.406));
    const show=blend([.804,.576],trail,turn);
    point(big,blend(approach,recover,turn),action==='roll'?interval(t,.16,.32)*(1-interval(t,.629,.718)):follow);
    point(on,near(show,.04*4*turn*(1-turn),0),follow);
    if(follow>.45){cover[on]=turn>.4?'press':'anchor';cover[big]=turn>.4?'anchor':'press';}
  }else{
    const chase=blend(picked,near(ball,-.031,.071),drop?interval(t,.36,.5):interval(t,.49,.605));
    point(on,chase,window);
    // A retreat leaves daylight above the foul line, especially on a pop.
    const retreat=blend([.799,.585],[.909,.52],interval(t,.267,.489));
    point(big,drop?retreat:press?[.811,.168]:[.809,.605],drop&&action==='pop'?follow:window);
    if(window>.51 && drop)cover[big]='anchor';
  }
  return exchange?on:big;
}

function defensePoint(play,i,guard,shooter,attack,t,free,matchup) {
  const mark = attack[matchup ?? i % attack.length], ball = attack[shooter];
  // On the baseline, stay between the corner and the rim, not behind
  // the receiver outside the camera. Pinch into the lane on a deep cut.
  const corner=interval(mark[0],.865,.914)*interval(Math.abs(mark[1]-.5),.2,.32);
  const pinch=interval(ball[0],.75,.896)*interval(t,.46,.66);
  const help=near(mark,-.034-.012*pinch,(mark[1]<.5?1:-1)*(.09+.097*pinch));
  let spot = blend(near(mark,.043,-.028),help,corner);
  if(zones[play]) spot = blend(zones[play][i],ball,.12);
  if(play === 'Full Court Press') spot = near(mark,.028,-.045);
  if(i === guard) spot = blend(spot,near(ball,.042,-.042),interval(t,.50,.73));
  if(free) spot = blend(spot,[[.924,.35],[.924,.65],[.853,.35],[.853,.65],[.64,.52]][i],interval(t,.30,.55));
  const start = [play === 'Full Court Press' ? .34+i*.04 : .58+i*.04,.15+i*.17];
  return blend(start,spot,interval(t,0,.40));
}
// Keep release and arrival clock knots fixed; gravity acts throughout the arc.
function flight(from,to,t,arc,endZ,startZ=.09) {
  const [x,y] = blend(from,to,t);
  return {x,y,z:startZ+(endZ-startZ)*t+4*t*(1-t)*arc};
}
// Low points of the carried ball's cos(t*42) motion, after the opening gather.
export const dribbleTroughs=[3,5,7].map(n=>n*Math.PI/42);
// Cross the body at floor contact, never at the top of a bounce. A handler
// needs two complete beats to switch hands and return to the shooting side.
function carry(t,p,style,action,from,until){
  const [early,turn,gather]=dribbleTroughs;
  const advance=until<.55 || action==='breakRim' || action==='breakWing';
  const first=advance?early:turn,last=advance?turn:gather;
  const skill=touch(p,'ballHandling');
  const width=.059-.017*skill;
  const start=Math.min(width,first-from);
  const end=Math.min(width,until-last);
  if(start<.032 || end<.032 || ['postSeal','postCut','postKick'].includes(action))return 0;
  const reach=style==='creator'||style==='slasher'||skill>.68 ? 1 : .11*skill;
  return reach*interval(t,first-start,first+start)*(1-interval(t,last-end,last+end));
}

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
// Snapshot the passer at the throw and the receiver at the catch. Tracking
// moving bodies during flight made the ball reverse course on hard rolls.
const passes=new WeakMap();
function passFlight(event,sides,prior,t,start,end,from,to,arc){
  let cache=passes.get(event);
  if(!cache || cache.prior!==prior || cache.sides!==sides){
    cache={prior,sides,points:new Map()};
    passes.set(event,cache);
  }
  const at=(phase,player)=>{
    if(!cache.points.has(phase))cache.points.set(phase,courtFrame(event,phase,prior,sides,true));
    return cache.points.get(phase)[player];
  };
  return flight(at(start,from),at(end,to),clamp((t-start)/(end-start)),arc,.09);
}
export function courtFrame(event = {}, progress = 0, previousEvent = null, sides = null, positionsOnly=false) {
  event ??= {};
  const t = clamp(Number(progress)||0), side = event.side === 1 ? 1 : 0;
  if (event.court?.andOne) {
    const fieldGoal = {...event,type:'make',rebounderId:null,reboundSide:null,court:{...event.court,andOne:false}};
    const frame=t<=.60?courtFrame(fieldGoal,t/.60,previousEvent,sides):
      courtFrame({...event,assistId:null,court:{...event.court,andOne:false}},(t-.60)/.40,fieldGoal,sides);
    if(frame.grip)frame.grip.at=t<=.60 ? frame.grip.at*.60 : .60+frame.grip.at*.40;
    return frame;
  }
  const home = five(event,side), away = five(event,1-side);
  const shooter = Math.max(0,home.indexOf(event.playerId));
  const guard = Math.max(0,away.indexOf(event.defenderId));
  const passer = home.indexOf(event.assistId);
  const free = event.type === 'free';
  const shot = free ? 'free' : event.shotType ?? (['make','miss','block','offReb','teamBoard'].includes(event.type) ? 'midrange' : null);
  const play = event.court?.offense;
  const handlerIndex = passer >= 0 ? passer : shooter;
  const styled=!free && event.court?.styleActive && event.court.styleId;
  const rival=!free && event.court?.rivalStyle;
  const shaped=side?rival:styled;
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
  // A give-and-go starts with the eventual finisher; on a swing a third
  // teammate relays to the recorded passer. Never add a final assist or
  // interrupt a called screen, transition pass, or free throw.
  const second=side && rival && event.court.rivalPlan;
  const exchange=second?['cut','swing','kick'].includes(second):
    side?['split','triangle','swing'].includes(rival):styled==='motion';
  const relay=exchange && passer>=0 && shot &&
    ['Motion Offense','Triangle Offense','Five Out'].includes(play);
  const third=second?second!=='cut':side?rival!=='split':event.court?.styleBranch==='swing';
  const spare=home.findIndex((_,i)=>i!==passer&&i!==shooter&&(!side||!flareScreen||i!==screener));
  const outletIndex=relay?(third && spare>=0?spare:shooter):handlerIndex;
  const support=[],cover=[];
  const attack = home.map((_,i)=>offensePoint(play,i,shooter,shot,free,t,handlerIndex,screener));
  if(action){
    attack[shooter]=routePoint(action,attack[shooter],t,wing,offense(shooter),false);
    if(passer>=0)attack[passer]=routePoint(action,attack[passer],t,wing,offense(passer),true);
    if(play==='Pick and Roll'){
      const screen=[.715,.465];
      const around=interval(t,.28,.391)*(1-interval(t,.515,.63));
      attack[handlerIndex]=near(attack[handlerIndex],0,-.109*around);
      // Clear the pick, then brake before takeoff. Going all the way to
      // the position's original corner would slide a jumper through the air.
      if(action==='pullUp' && t>.51){
        const target=shot==='threePoint'?[.68,.325]:[.801,.325];
        attack[shooter]=blend(attack[shooter],target,interval(t,.51,.615));
      }
      // The screener must have planted by the .65 catch. A short pop
      // stops at the elbow rather than sending a two-point shot to the arc.
      if(action==='pop' && t>.51){
        const target=shot==='threePoint'?[.688,.726]:[.801,.722];
        attack[shooter]=blend(screen,target,interval(t,.51,.638));
      }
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
  }
  if(shaped){
    if(play==='Pick and Roll' && !action){
      const turn=interval(t,.28,.391)*(1-interval(t,.556,.695));
      attack[handlerIndex]=near(attack[handlerIndex],0,-.136*turn);
    }
    const fixed=play==='Pick and Roll'||flareScreen?screener:-1;
    const routes=side?rivalRoutes:supportRoutes;
    routes({court:event.court,home,attack,shooter,passer,screener:fixed,wing,t,poses:support});
  }
  if(action || shaped){
    for(let i=0;i<home.length;i++){
      if(i===shooter||i===passer||(play==='Pick and Roll'||flareScreen)&&i===screener)continue;
      if(passer>=0)attack[i]=vacate(attack[i],attack[passer],i,t);
      attack[i]=vacate(attack[i],attack[shooter],i,t);
    }
  }
  const pick=play==='Pick and Roll' && !free;
  if(pick){
    // The inside shoulder belongs to the screener. Stop the passer at the
    // opposite elbow rather than leading both attackers down the same lane.
    if(!action&&!shaped)attack[handlerIndex]=near(attack[handlerIndex],0,-.117*interval(t,.275,.39)*(1-interval(t,.515,.646)));
    if(passer>=0)attack[passer]=blend(attack[passer],[.781,.266],interval(t,.51,.642));
    if(!action)attack[screener]=blend(attack[screener],[.839,.625],interval(t,.51,.66));
    if(!shaped){
      const lanes=[[.863,.109],[.717,.841],[.926,.863]];
      let rank=0;
      for(let i=0;i<home.length;i++){
        if(i===handlerIndex||i===screener)continue;
        attack[i]=blend(attack[i],lanes[rank++],interval(t,.14,.338));
      }
    }
  }
  // Keep the exchanged marks after the catch. A return to roster-index
  // pairings would drag the helper across the floor at shot release.
  const marks=[];
  if(!free && (event.court?.defense==='Switch Defense' || pick && ['Drop Coverage','Double Team'].includes(event.court?.defense))){
    marks[guard]=shooter;
    marks[(guard+1)%away.length]=passer>=0?passer:pick?screener:(shooter+1)%home.length;
    const rest=home.map((_,i)=>i).filter(i=>!marks.includes(i));
    let next=0;
    for(let i=0;i<away.length;i++)if(marks[i]==null)marks[i]=rest[next++%rest.length];
  }
  const defense = away.map((_,i)=>defensePoint(event.court?.defense,i,guard,shooter,attack,t,free,marks[i]));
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
  const rivalPress=!side && rival==='press' && ['Full Court Press','Double Team'].includes(event.court.defense);
  if((styled && side)||rivalPress){
    const screened=play==='Pick and Roll'?(passer>=0?(guard+1)%away.length:guard):flareScreen?guard:-1;
    if(rivalPress)rivalTrap({attack,defense,guard,handlerIndex,outletIndex,screened,t,poses:cover});
    else coverRoutes({court:event.court,away,attack,defense,guard,handlerIndex,screened,t,poses:cover,vacate,shooter});
  }
  if(shaped){
    // Clear the carrier's silhouette in the projected view. Never move the
    // screener or the defender caught by a pick; their contact is meaningful.
    const fixed=play==='Pick and Roll'||flareScreen?screener:-1;
    const held=play==='Pick and Roll'?(passer>=0?(guard+1)%away.length:guard):flareScreen?guard:-1;
    if(side && fixed<0){
      // Keep the release point stable while giving the passer room to step
      // away from the receiver. Do not disturb the contact at a ball screen.
      if(passer>=0)attack[passer]=vacate(attack[passer],attack[shooter],passer,t);
      if(relay && outletIndex!==shooter){
        attack[outletIndex]=vacate(attack[outletIndex],attack[passer],outletIndex,t);
        attack[outletIndex]=vacate(attack[outletIndex],attack[shooter],outletIndex,t);
      }
    }
    const anchors=[shooter];
    if(passer>=0)anchors.push(passer);
    if(relay && !anchors.includes(outletIndex))anchors.push(outletIndex);
    if(fixed>=0&&!anchors.includes(fixed))anchors.push(fixed);
    for(let i=0;i<home.length;i++){
      if(anchors.includes(i))continue;
      // A second sweep resolves traffic when two moving targets cross.
      for(let sweep=0;sweep<(side?2:1);sweep++){
        for(const j of anchors)attack[i]=vacate(attack[i],attack[j],i,t);
      }
      anchors.push(i);
    }
    for(let i=0;i<away.length;i++){
      if(i===held)continue;
      if(side && relay)defense[i]=vacate(defense[i],attack[outletIndex],i,t);
      for(let sweep=0;sweep<(side?2:1);sweep++){
        if(passer>=0)defense[i]=vacate(defense[i],attack[passer],i,t);
        defense[i]=vacate(defense[i],attack[shooter],i,t);
      }
    }
  }
  if(!side && rival==='press'){
    // Leave the picked defender in contact and the primary defender on
    // the contest. Stagger the other defenders behind their shoulders.
    const fixed=play==='Pick and Roll'?(passer>=0?(guard+1)%away.length:guard):flareScreen?guard:-1;
    const order=fixed<0?[]:[fixed];
    for(const i of [guard,...away.keys()]){
      if(order.includes(i))continue;
      let point=defense[i];
      for(const j of order)point=vacate(point,defense[j],i,t);
      if(passer>=0)point=vacate(point,attack[passer],i,t);
      if(relay)point=vacate(point,attack[outletIndex],i,t);
      defense[i]=vacate(point,attack[shooter],i,t);
      order.push(i);
    }
  }
  const scheme=event.court?.defense;
  const customDefense=rivalPress || (side && ['press','towers'].includes(styled));
  const response=free||customDefense||!scheme?-1:coverage({
    scheme,attack,defense,handler:handlerIndex,screener,guard,shooter,t,cover,pick,closeOut:event.court?.closeOut,action
  });
  // Recovery should not mask an active hand after a defensive rotation.
  if(action && !customDefense && !pick && response!==-1){
    for(let i=0;i<defense.length;i++){
      if(passer>=0)defense[i]=vacate(defense[i],attack[passer],i,t);
      defense[i]=vacate(defense[i],attack[shooter],i,t);
    }
  }
  if(pick){
    const clearance=interval(t,.21,.34)*(1-interval(t,.54,.65));
    for(let i=0;i<defense.length;i++){
      if(i===guard||i===(guard+1)%defense.length||cover[i]==='press'&&customDefense)continue;
      const point=defense[i];
      const dy=.1*Math.tanh((point[1]-.5)*14);
      const nearScreen=1-interval(Math.abs(point[0]-.72),.036,.092);
      const lane=near(point,.084,dy);
      defense[i]=blend(point,lane,clearance*nearScreen*(1-interval(Math.abs(point[1]-.36),.15,.32)));
    }
  }
  if(pick && !customDefense){
    const lock=interval(t,.215,.335)*(1-interval(t,.56,.643));
    for(let i=0;i<defense.length;i++){
      // The actual mark can touch the screen but must not obscure the ball.
      const point=defense[i],ball=attack[handlerIndex];
      const dx=point[0]-ball[0]+(point[1]-ball[1])*(ball[0]-.5)*.16;
      const push=(1-interval(Math.abs(dx),.008,.038))*(1-interval(Math.abs(point[1]-ball[1]),.12,.25));
      defense[i]=near(point,.032*lock*push*Math.tanh((dx+.002)/.012),0);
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
      if (actor.side !== side || index < 0 || index === outletIndex) continue;
      const distance = Math.hypot((side ? 1-actor.x : actor.x)-gather[0], (actor.y-gather[1])*.53);
      if (distance < nearest) { nearest = distance; inbounder = index; }
    }
    inbounder ??= outletIndex === home.length-1 ? home.length-2 : home.length-1;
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
      if(inbound && offensive && (index === inbounder || index === outletIndex)){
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
  // During the switch of ends, runners can pass behind the carrier along
  // the same projected line. Split lanes gradually, then rejoin the designed
  // route before any screen. Never shift a player involved in a transfer.
  if(!free && t>.03 && t<.28){
    const focus=attack[outletIndex];
    const amount=interval(t,.03,.105)*(1-interval(t,.237,.28));
    for(const line of [attack,defense]){
      for(let i=0;i<line.length;i++){
        if(line===attack && [outletIndex,inbounder,shooter,passer].includes(i))continue;
        const point=line[i];
        line[i]=blend(point,vacate(point,focus,i,1),amount);
      }
    }
  }
  const strip = event.type === 'steal';
  const slam = shot === 'dunk' && event.type === 'make';
  const swat = event.type === 'block';
  if(strip){
    // Touch the exposed dribble, then step around the handler's hip
    // before accelerating. The ball is loose until the recorded pickup.
    const lane=sets[play]?.[shooter]?.[1]<.5?1:-1;
    const reach=near(attack[shooter],.028,.012*lane);
    const step=interval(t,.66,.785);
    const exit=interval(t,.74,1);
    const chase=near(reach,-.155*exit,lane*(.194*step-.052*exit));
    defense[guard]=blend(defense[guard],chase,interval(t,.54,.66));
    attack[shooter]=near(attack[shooter],.014*step,-.043*step*lane);
  }
  if(slam){
    attack[shooter]=blend(attack[shooter],near(hoop,-.014,.018),interval(t,.645,.836));
    // Clear the landing lane as the dunker moves from the block to the rim.
    const takeoff=interval(t,.62,.77);
    for(const line of [attack,defense]){
      for(let i=0;i<line.length;i++){
        if(line===attack && i===shooter)continue;
        const point=line[i];
        const space=line===defense && i===guard?near(hoop,.021,-.033):vacate(point,attack[shooter],i,1);
        line[i]=blend(point,space,takeoff);
      }
    }
  }
  if(positionsOnly)return attack;
  const target = event.reboundSide === side ? attack : defense;
  const boardIndex = (event.reboundSide === side ? home : away).indexOf(event.rebounderId);
  // The leading palm meets the shot. Send the deflection towards the
  // recorded winner instead of dragging a distant player across the paint.
  const contact = near(defense[guard],-.013,0);
  let loose = swat ? near(contact,-.105,.085) : near(hoop,-.055,.068);
  if(swat && boardIndex >= 0){
    const recover=target[boardIndex];
    const distance=Math.hypot(recover[0]-loose[0],(recover[1]-loose[1])*.51);
    loose=blend(recover,loose,Math.min(1,.064/Math.max(.001,distance)));
    const chase=interval(t,target===defense && boardIndex===guard?.90:.82,.99);
    target[boardIndex]=blend(recover,loose,chase);
  }
  let phase = t < .36 ? 'advance' : 'set';
  const passStart = play === 'Pick and Roll' ? .51 : play === 'Run and Gun' ? afterBasket ? .245 : .19 : .36;
  const passEnd = play === 'Pick and Roll' ? .65 : play === 'Run and Gun' ? .36 : .54;
  const style=playerStyle(offense(shooter));
  const move=finishingMove(offense(shooter),shot,style);
  const rhythm=shotRhythm(offense(shooter),free?'set':move,style);
  const relayStart=.205,relayEnd=.322;
  const handler = relay && t<relayStart ? outletIndex : passer >= 0 && t < passStart ? passer : shooter;
  let ball = {x:attack[handler][0],y:attack[handler][1],z:.05+.025*Math.cos(t*42)};
  if(relay && t>=relayStart && t<relayEnd){
    phase='pass';
    ball=passFlight(event,sides,previousEvent,t,relayStart,relayEnd,outletIndex,passer,.035);
  }
  if(passer >= 0 && t >= passStart && t < passEnd) {
    phase = 'pass';
    ball = passFlight(event,sides,previousEvent,t,passStart,passEnd,passer,shooter,.035);
  }
  // A late rolling catch still plants before receiving the ball. On free
  // throws each return to the line has its own dip and extension.
  const launch=free?.17:.19;
  let at=.68, load=.56, extend=passer>=0?Math.max(.615,passEnd):.615;
  let hold=slam?.85:swat?.735:.754, settle=slam?.97:swat?.846:.9;
  let fade=swat?.775:.82;
  const throws=event.court?.freeThrows;
  const n=free && throws?.length?throws.length:1;
  if(free){
    const span=.22/n;
    const current=Math.min(n-1,Math.max(0,Math.floor((t-.68+1e-9)/span)));
    if(current){
      load=.68+current*span;
      extend=load+.24*span;
      at=load+.40*span;
    }
    hold=at+span*.22;
    settle=at+span*.55;
    fade=at+span*.33;
  }
  // One-motion shooters flow through the pocket. A two-motion stroke
  // rises to the brow, pauses there and finishes with a late wrist action.
  const u=clamp((t-extend)/(at-extend));
  const slow=Math.max(0,-rhythm),quick=Math.max(0,rhythm);
  const two=.5*ease(u/.41)+.5*ease((u-.56)/.44);
  const extension=ease(u)*(1-slow-quick)+two*slow+quick*ease(u*(1+.68*(1-u)));
  hold+=free?0:rhythm*.014;
  const stroke=extension*(1-interval(t,hold,settle));
  const sink=clamp((t-load)/(extend-load));
  const dip=ease(sink*(1-rhythm*.52*(1-sink)))*(1-extension);
  if(shot && t >= .68) {
    const sequence = Math.min(n,clamp((t-.68)/.22)*n+1e-10);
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
      const z=.16+(caughtZ-.16)*interval(fraction,0,.24)+(launch-caughtZ)*handoff;
      ball={x,y,z};
      phase=made && fraction<.24 ? 'finish' : 'freeThrow';
    }else{
      if(free && attempt>0)fraction=clamp((fraction-.40)/.60);
      if(swat){
        const hit = interval(t,.68,.81);
        ball = flight(attack[shooter],contact,hit,.023,.207,launch);
        if(t>.81){
          const deflect=clamp((t-.81)/.19);
          const [x,y]=blend(contact,loose,deflect*(1.62-.62*deflect));
          // One floor bounce, then scoop the loose ball at waist height.
          const z=deflect<.65?.207-.185*(deflect/.65)**1.4:
            .022+.058*(1-((1-deflect)/.35)**2);
          ball={x,y,z};
        }
      }else if(slam){
        const [x,y]=blend(attack[shooter],hoop,interval(t,.72,.88));
        ball={x,y,z:launch+.032*interval(t,.68,.80)-.062*interval(t,.83,.90)};
      }else{
        const arc=free?.124:shot==='threePoint'?(move==='snap'?.158:.144):
          ({floater:.101,hook:.086,hammerUp:.036,scoop:.047,fade:.112}[move]??.1);
        ball = flight(attack[shooter],end,fraction,arc*(1-.085*rhythm),.16,launch);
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
  if (phase === 'shot' || phase === 'freeThrow') hand = (free && at>.68?extension:1)*(1-interval(t,at,Math.min(at+.07,fade)));
  if (phase === 'rebound' && boardIndex >= 0) hand = (event.reboundSide === side ? 1 : -1)*interval(t,.9,1);
  if (event.type === 'steal' && t >= .66) hand = 1-2*interval(t,.66,.85);
  if(strip && t<.66)ball.z+=(.065-ball.z)*interval(t,.612,.66);
  const handlingZ = ball.z;
  if(shot && t<.68 && holder?.id===home[shooter]){
    const prepare=interval(t,passer>=0?Math.max(load,passEnd):load,.68);
    ball.z+= (launch-ball.z)*prepare;
  }
  if(holder?.side===side && !free) {
    const gatherForPass = passer >= 0 ? interval(t,passStart-.025,passStart)*(1-interval(t,passEnd,passEnd+.025)) : 0;
    const gatherForRelay=relay?interval(t,relayStart-.024,relayStart)*(1-interval(t,relayEnd,relayEnd+.024)):0;
    const catchInbound = afterBasket && t >= .19 ? 1-interval(t,.19,.22) : 0;
    ball.z += (.09-handlingZ)*Math.max(gatherForPass,catchInbound,gatherForRelay);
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
      ball = passFlight(event,sides,previousEvent,t,.12,.19,inbounder,outletIndex,.045);
      holder = null;
    }
  }
  // Only change the carrying hand between existing bounce beats, never
  // move a pass, a catch or a steal. Keep the broadcast sound on the bounce.
  const dribbler=holder?.side===side && !free && ['advance','set'].includes(phase);
  const handleStyle=dribbler?playerStyle(offense(handler)):'';
  let crossover=0;
  if(dribbler && handleStyle){
    const since=passer>=0 && handler!==passer ? passEnd : relay ? relayEnd : afterBasket ? .19 : .14;
    const until=handler===passer?passStart-.026:.56;
    const cross=carry(t,offense(handler),handleStyle,action,since,until);
    hand*=1-2*cross;
    crossover=4*cross*(1-cross);
    // Keep the dribble sound and the bounce trough locked together.
    ball.z-=(ball.z-.025)*.27*cross;
  }
  const gripWeight=slam?1-interval(t,.837,.893):1-interval(t,at,fade);
  const approach=free && at>.68?extension:interval(t,passer>=0?Math.max(load,passEnd):load,at);
  const grip=shot && t>=load && gripWeight>0 ?
    {side,id:home[shooter],weight:approach*gripWeight,at,airborne:!slam && t>at+1e-9}:null;
  const gesture=start=>interval(t,start-.04,start)*(1-interval(t,start,start+.058));
  const orient = ([x,y]) => side ? [1-x,y] : [x,y];
  const players = [home,away].flatMap((ids,group)=>ids.map((id,i)=>{
    const playerSide = group ? 1-side : side;
    const [x,y] = orient((group ? defense : attack)[i]);
    const passing=relay&&t>=relayStart&&t<relayEnd?outletIndex:passer;
    const role=!group && i===passing ? 'passer' : !group && i===shooter ? 'shooter' :
      group && i===guard ? 'defender' : playerSide===event.reboundSide && id===event.rebounderId ? 'rebounder' : 'teammate';
    const planted = !group && !free && i===screener &&
      (play==='Pick and Roll' && t>=.33 && t<=.51 || flareScreen && t>=.315 && t<=.443);
    const running = !group && !free && play === 'Run and Gun' && t < .42 && (i !== handlerIndex || t >= .10);
    let pose=planted?'screen':(group?cover:support)[i]??(running?'sprint':undefined);
    let lift=0;
    // A wing seal belongs to the counter, even when the finish is a layup.
    const sealing=(second==='post'||second==='highLow') && (pose==='post'||t<.36);
    if(action && !group && !sealing && t>=.315 && t<.674){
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
    }else if(group && i===guard && strip && t>=.58)pose=t<.85?'steal':'sprint';
    else if(swat && playerSide===event.reboundSide && id===event.rebounderId && t>=.91)pose='sprint';
    else if(!group && i===shooter && slam && t>=.68){
      pose='dunk';
    }else if(!swat && playerSide===event.reboundSide && id===event.rebounderId && t>=.9){
      pose='rebound';
      lift=6*Math.sin(Math.PI*(t-.9)/.1);
    }
    const profile=group?sides?.[playerSide]?.find(p=>p.id===id):offense(i);
    const gait=playerStyle(profile);
    const rebounding=pose==='rebound';
    const finish=!group && i===shooter && !!shot && !rebounding && t>=load && t<=(free?settle:slam?1:swat?.911:.95);
    const release=finish?stroke:0;
    const gather=finish?dip:0;
    const landing=slam?.946:swat?.84:inside(shot)?.88:.85;
    const land=finish&&!free ? interval(t,landing,landing+.024)*(1-interval(t,landing+.024,Math.min(1,landing+.088))):0;
    if(finish&&!free){
      // Accelerate off the planted foot, approach the apex at release and
      // fall without hovering. Dunk and scoop retain a longer hang time.
      const jump=slam?11:({pull:8,snap:5,fade:8,scoop:8,hook:6,hammerUp:7,floater:9,set:3}[move]??5);
      const apex=slam?.796:inside(shot)?.736:.696+.016*rhythm;
      const distance=t<apex?(apex-t)/(apex-extend):(t-apex)/(landing-apex);
      lift=Math.max(lift,jump*(1-.18*rhythm)*clamp(1-distance*distance));
    }
    // Keep the guide hand on the side of the ball through the instant of
    // release. Normalize within this attempt for multiple FTs and and-ones.
    const follow=finish ? interval(t,at,Math.min(hold,at+.07)) : 0;
    if(!group && i===inbounder && t>=.115 && t<=.19)pose='inbound';
    const pass=group?0:Math.max(i===inbounder?interval(t,.075,.12)*(1-interval(t,.19,.236)):0,
      i===passer?gesture(passStart):relay && i===outletIndex?gesture(relayStart):0);
    const recovery=swat && playerSide===event.reboundSide && id===event.rebounderId;
    const receive=recovery?interval(t,.935,.998):group?0:Math.max(i===shooter && passer>=0?gesture(passEnd)*(1-extension):0,
      relay && i===passer?gesture(relayEnd):0,afterBasket && i===outletIndex?gesture(.19):0);
    if(!group && i===handler && dribbler && !gather && (!pose || pose==='sprint'&&handleStyle==='creator'))pose='handle';
    if(!pose && group && !free && t>.22&&t<.69){
      if(i===guard && grade(profile,'perimeterDefense')>=78)pose='press';
      else if(['PF','C'].includes(profile?.pos)&&grade(profile,'block')>=75)pose='anchor';
    }
    return {id,side:playerSide,x,y,role,pose,lift,gait,
      screenPartner:!group && i===screener && pick,
      responding:!!group && response!==-1 && t>=.245 && t<=.608 &&
        (i===response || (scheme==='Switch Defense'||scheme==='Double Team') &&
          (i===guard || i===(guard+1)%away.length)),
      move:finish?(free?'set':move):'',release,gather,
      shooting:finish,land,follow,pass,catch:receive,
      poke:group && i===guard && strip?interval(t,.58,.66)*(1-interval(t,.66,.755)):0,
      swat:pose==='block'?interval(t,.736,.81)*(1-interval(t,.81,.905)):0,
      rhythm:finish?rhythm:0,crossover:!group&&i===handler?crossover:0,
      hand:!group && i===handler && dribbler?hand:0};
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
  applyContest({players,ball,event,t,sides,side,shot,free,swat,holder,action,
    atRelease:()=>courtFrame(event,.68,previousEvent,sides).players});
  return {players,ball,phase,holder,impact,action,grip,handOffset:(side ? -1 : 1)*hand};
}
