// Positions here are already oriented to the game court. Joint offsets,
// however, are local to a player's facing direction (including after halftime).
const unit=x=>Math.min(1,Math.max(0,x));
const ease=(t,a,b)=>{const p=unit((t-a)/(b-a));return p*p*(3-2*p);};
const mix=(a,b,t)=>a+(b-a)*t;
const facing=p=>p.side?-1:1;
const distance=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*.51);
const profile=(sides,p)=>sides?.[p.side]?.find(x=>x.id===p.id);
const ability=(p,k)=>unit(((p?.attributes?.[k]??p?.ovr??66)-45)/52);
const selections=new WeakMap();

// Pick the challenger at release, not on each frame. Otherwise the contest
// switches bodies in midair as the rebounder moves through the paint.
function contestSpot(event,sides,winner,spot,atRelease,free){
  const saved=selections.get(event);
  if(saved && saved.sides===sides && saved.id===winner.id && saved.side===winner.side)return saved;
  const lineup=atRelease();
  const from=lineup.find(p=>p.id===winner.id && p.side===winner.side);
  // Long misses kick out towards guards. A shooter cannot cross the key
  // during landing, so move the carom instead of sliding the shooter.
  const range=distance(from,spot);
  const travel=free?.047:from.role==='shooter'?.006:.107;
  const move=Math.min(.8,travel/Math.max(.001,range));
  spot.x=mix(from.x,spot.x,move)+facing(from)*.012;
  spot.y=mix(from.y,spot.y,move);
  spot.x=Math.min(.965,Math.max(.035,spot.x));
  spot.y=Math.min(.92,Math.max(.08,spot.y));
  const budget=free ? .139/(event.court?.freeThrows?.length||1) : .129;
  let rival,lowest=Infinity;
  for(const p of lineup){
    if(p.side===winner.side || p.role==='shooter')continue;
    const player=profile(sides,p);
    const anticipation=ability(player,p.side===event.side?'offensiveRebound':'defensiveRebound');
    // An uncontested board is preferable to teleporting a distant rival.
    if(Math.abs(p.x-spot.x+facing(p)*.014)>budget || distance(p,spot)>.25)continue;
    const cost=distance(p,spot)-.038*anticipation+.046*Number((spot.x-p.x)*facing(p)<0);
    if(cost<lowest){rival=p.id;lowest=cost;}
  }
  // Keep each bystander on the same side across the entire clearance.
  const lanes=lineup.map(p=>p.y<spot.y?-1:1);
  const choice={sides,id:winner.id,side:winner.side,rival,spot,lanes};
  selections.set(event,choice);
  return choice;
}

function defend(players,t,sides,side,holder){
  const live=ease(t,.16,.29)*(1-ease(t,.63,.735));
  if(!live)return;
  const offense=players.filter(p=>p.side===side);
  for(const p of offense)if(p.pose==='screen')p.brace=.75;
  const carrier=offense.find(p=>p.id===holder?.id);
  const focus=carrier??offense.find(p=>p.role==='shooter');
  for(const p of players){
    if(p.side===side || p.pose==='screen')continue;
    const player=profile(sides,p);
    const timing=ability(player,'perimeterDefense');
    let target=focus,nearest=Infinity;
    for(const q of offense){
      const d=distance(p,q);
      if(d<nearest){target=q;nearest=d;}
    }
    if(!target)continue;
    const primary=p.role==='defender';
    const contact=(1-ease(nearest,.019,.064))*live;
    const brace=target.pose==='post'||target.pose==='screen';
    const resistance=ability(player,'strength');
    p.brace=contact*(brace?1:.55);
    // A close-out plants, absorbs a retreating dribbler, and loads for
    // the contest. A strong defender gives less ground on a screen.
    const react=t-(1-timing)*.048;
    const close=ease(react,.22,.32)-ease(react,.34,.45);
    const recover=ease(react,.36,.45)-ease(react,.51,.59);
    const plant=ease(react,.51,.62);
    const step=close*.55-recover*.58+plant*.92;
    const toward=Math.tanh((target.x-p.x)*facing(p)*28);
    const pull=carrier===target?(target.hand??0)*.12:0;
    p.shift=live*(step*(primary?1:.55)+.18*toward+pull)-contact*(1-resistance*.6);
    p.shift=Math.max(-1,Math.min(1,p.shift));
    if(brace && target.pose==='post' && p.brace>0)target.brace=Math.max(target.brace??0,p.brace);
  }
}

export function applyContest({players,ball,event,t,sides,side,shot,free,swat,holder,atRelease}){
  if(!free)defend(players,t,sides,side,holder);
  if(!shot||swat||!event.rebounderId||t<=.70||event.type==='make')return;
  if(free&&event.court?.freeThrows?.at(-1))return;
  const winner=players.find(p=>p.id===event.rebounderId&&p.side===event.reboundSide);
  if(!winner)return;
  const long=shot==='threePoint'||shot==='midrange';
  const aim={x:side?(long?.117:.078):(long?.883:.922),y:long?.59:.555};
  const {rival,spot,lanes}=contestSpot(event,sides,winner,aim,atRelease,free);
  const other=rival==null?null:players.find(p=>p.side!==winner.side&&p.id===rival);
  const board=ease(t,.90,.949);
  // Open a narrow landing lane for the pair. Other players keep their
  // assignments but clear the jumping shoulders in broadcast projection.
  for(const [i,p] of players.entries()){
    if(p===winner||p===other)continue;
    const dx=(p.x-spot.x)*800+(p.y-spot.y)*(spot.x-.5)*124;
    const clear=1-ease(Math.abs(dx),25,39);
    const dy=p.y-spot.y;
    if(!clear||Math.abs(dy)>.212)continue;
    const push=ease(t,p.role==='shooter'?.85:.739,.917)*clear;
    p.y=unit(mix(p.y,spot.y+.212*lanes[i],push));
  }
  for(const p of [winner,other]){
    if(!p)continue;
    const won=p===winner;
    const player=profile(sides,p);
    const jump=ability(player,'vertical');
    const read=ability(player,p.side===side?'offensiveRebound':'defensiveRebound');
    const start=free?Math.max(.71,.9-.22/(event.court?.freeThrows?.length||1)*.78):
      p.role==='shooter'?.86:.725-.024*read;
    const approach=ease(t,start,.906);
    const contact=ease(t,start,.898)*(1-ease(t,.90,.943))*(other?1:.45);
    const sign=facing(p);
    const dest=spot.x-sign*(won?.012:.014);
    p.x=mix(p.x,dest,approach);
    p.y=mix(p.y,spot.y+(won?.018:-.018),approach);
    p.brace=Math.max(p.brace??0,contact);
    p.shift=contact*(won&&other?-.68:.84);
    if(t<.90){
      if(other&&contact>.35&&!p.shooting&&p.pose!=='contest')p.pose='boxOut';
      continue;
    }
    const peak=won?.95:.957;
    const rise=ease(t,won?.90:.91,peak);
    const descend=ease(t,peak,1);
    p.pose='rebound';
    p.boardSide=1;
    p.reach=rise*(1-descend);
    p.lift=(won?7+3*jump:4+2*jump)*rise*(1-descend);
    p.land=.8*ease(t,.971,.994);
    if(won){
      p.boardWinner=true;
      p.boardWeight=board;
      p.secure=ease(t,.951,.994);
    }
  }
  if(t>=.90){
    ball.x=board===1?winner.x:mix(ball.x,winner.x,board);
    ball.y=board===1?winner.y:mix(ball.y,winner.y,board);
  }
}
