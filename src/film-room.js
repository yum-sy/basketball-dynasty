// Work only from recorded plays. A run is evidence of a swing, not proof
// that one player or tactical choice caused it.
export function lossStreak(s){
  let n=0;
  for(let i=s.history.length-1;i>=0;i--){
    const g=s.history[i];
    if(g.season!==s.season || g.won!==false)break;
    n++;
  }
  return n;
}
const rim=['inside','layup','dunk','post'];
const lost=['turnover','steal','offFoul','clock'];
const basket=e=>e.type==='make'||e.court?.andOne;
export function readFilm(m){
  if(!m?.events?.length || !m.periods?.length || m.forfeitSide!=null)return null;
  const won=m.score[0]>m.score[1];
  let margin=0,peak=0,low=0,turn=null;
  for(const [i,[a,b]] of m.periods.entries()){
    const delta=a-b;
    if(!turn || (won?delta>=turn.delta:delta<=turn.delta))turn={q:i+1,a,b,delta};
    margin+=delta;
    peak=Math.max(peak,margin);
    low=Math.min(low,margin);
  }
  const q=m.events.filter(e=>e.quarter===turn.q);
  const count=predicate=>q.filter(predicate).length;
  const threes=count(e=>e.side===1 && e.shotType==='threePoint' && basket(e));
  const paint=count(e=>e.side===1 && rim.includes(e.shotType) && basket(e));
  const errors=count(e=>e.side===0 && lost.includes(e.type));
  const attempts=count(e=>e.side===0 && e.shotType==='threePoint' && (e.type!=='free'||e.court?.andOne));
  const makes=count(e=>e.side===0 && e.shotType==='threePoint' && basket(e));
  const inside=count(e=>e.side===0 && rim.includes(e.shotType) && basket(e));
  const steals=count(e=>e.side===1 && e.type==='steal');
  const suggestions=won?[
    [makes>=3?3*makes:0,'shooting',makes,0,'Five Out','Motion Offense'],
    [inside>=4?2*inside:0,'inside',inside,0,'Post Up','Pick and Roll'],
    [steals>=2?3*steals:0,'press',steals,1,'Full Court Press','Double Team'],
    [1,'score',turn.a,0,'Pick and Roll','Motion Offense']
  ]:[
    [threes>=3?3*threes:0,'arc',threes,1,'3-2 Zone','Switch Defense'],
    [errors>=3?2.5*errors:0,'errors',errors,0,'Motion Offense','Pick and Roll'],
    [attempts>=5 && makes*3<attempts?2*(attempts-makes):0,'cold',attempts,0,'Post Up','Pick and Roll'],
    [paint>=4?2*paint:0,'rim',paint,1,'2-3 Zone','Drop Coverage'],
    [1,'score',turn.a,0,'Pick and Roll','Motion Offense']
  ];
  const [,key,value,side,plan,alternative]=suggestions.sort((a,b)=>b[0]-a[0])[0];
  return {...turn,won,peak,low,key,value,makes,side,plan,alternative};
}
export function filmOptions(s){
  const report=readFilm(s.lastMatch);
  if(!report || s.match || s.pending.length || !['regular','playoffs','tower'].includes(s.phase) ||
     s.history.at(-1)?.season!==s.season)return [];
  const base=report.side?s.tactics.defense:s.tactics.offense;
  return [report.plan,report.alternative].filter(t=>t!==base);
}
export function startFilmPlan(s){
  const plan=s.filmPlan;
  delete s.filmPlan;
  if(!plan || plan.game!==s.history.length || !filmOptions(s).includes(plan.tactic))return;
  const {side,key}=readFilm(s.lastMatch);
  const streak=lossStreak(s);
  return {side,key,tactic:plan.tactic,...(streak>=3?{streak}: {})};
}

// Winning basket for either side. The lead must last through the final horn.
export function winner(m){
  const side=Number(m.score[1]>m.score[0]);
  for(let i=m.events.length-1;i>=0;i--){
    const e=m.events[i];
    if(e.quarter<4 || e.clock>24 || !e.score)break;
    const margin=e.score[side]-e.score[1-side];
    if(margin<=0)break;
    if(e.side===side && e.points>=margin)return e;
  }
  return null;
}
