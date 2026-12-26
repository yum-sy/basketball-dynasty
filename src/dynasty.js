// The opponent owns its own possessions. A rebound or a non-shooting foul
// cannot consume a trial, create another drought, or trigger a new set.
export function secondPlan(style,team,year){
  if(team==='GSW' && year===2015)return 'roll';
  if(team==='BOS' && year===1985)return 'highLow';
  if(team==='CHI' && year===1991)return 'cut';
  if(team==='SAS' && year===2013)return 'kick';
  if(team==='SAS' && year===2015)return 'swing';
  if(team==='OKC' && year===2011)return 'iso';
  if(team==='CHI' && year===1996)return 'post';
  if(team==='LAL' && year===1971)return 'highLow';
  if(team==='LAL' && year>=1999 && year<=2003)return 'kick';
  return ({triangle:'iso',split:'cut',showtime:'roll',post:year<1979?'swing':'kick',
    swing:'run',drive:'kick',press:'iso',spread:'roll'})[style];
}

const sets={
  iso:['Isolation',-.65,0,'2-3 Zone'],
  post:['Post Up',-.82,-.3,'Double Team'],
  highLow:['Post Up',-1,-.3,'2-3 Zone'],
  cut:['Motion Offense',-.88,.3,'Switch Defense'],
  kick:['Five Out',.75,0,'3-2 Zone'],
  roll:['Pick and Roll',-.4,0,'Switch Defense'],
  swing:['Motion Offense',.25,0,'Switch Defense'],
  run:['Run and Gun',-.45,.55,'Drop Coverage']
};
export const answerTo=plan=>sets[plan]?.[3];
const best=(players,key)=>players.reduce((a,b)=>key(a)>=key(b)?a:b);
export function dynastyCall(m,base,unit){
  const state=m.dynasty;
  if(!state?.left)return base;
  const [offense,outside,tempo]=sets[state.plan];
  const bigs=unit.filter(p=>['C','PF'].includes(p.pos));
  const key=state.plan==='highLow'?'postScoring':state.plan==='kick'?'threePoint':
    state.plan==='cut'?'offBallMovement':state.plan==='post'?'postScoring':'driving';
  const wings=unit.filter(p=>['SG','SF'].includes(p.pos));
  const pool=state.plan==='highLow' && bigs.length?bigs:state.plan==='post' && wings.length?wings:unit;
  const star=['iso','post','roll'].includes(state.plan) && unit.find(p=>p.id===base.focusId);
  const lead=star||best(pool,p=>p.ovr+(p.attributes?.[key]??p.ovr));
  // Golden State and Houston's ball screens still threaten a pull-up three.
  const pop=state.plan==='roll' && ['early','stepback'].includes(m.rivalVariant);
  return {...base,offense,outside:pop?.35:outside,tempo,focusId:lead.id};
}

export function settleDynasty(m,closed){
  const e=m.last;
  if(!m.bossTier)return;
  const final=m.bossTier===15;
  const state=m.dynasty??={plan:secondPlan(m.rivalStyle,m.opponent,m.rivalYear),left:0,recent:[],cooldown:0};
  if(e.side===1)state.points=(state.points??0)+e.points;
  if(!closed)return;
  if(e.side===0){
    if(final){
      state.read=e.court.offense===state.observed?state.read+1:1;
      state.observed=e.court.offense;
    }
    return;
  }
  const scored=state.points;
  state.points=0;
  if(state.left){
    state.left--;
    if(!state.left)state.cooldown=final?5:7;
    return;
  }
  if(state.cooldown){state.cooldown--;return;}
  const limit=final?4:5;
  state.recent.push(scored);
  if(state.recent.length>limit)state.recent.shift();
  const points=state.recent.reduce((a,b)=>a+b,0);
  if(state.recent.length===limit && points<=limit-2){
    state.left=state.duration=final?9:6;
    state.stalled=points;state.shown=false;
    state.recent=[];
  }
}

const names={
  iso:['에이스 1대1','Ace isolation'],post:['윙 포스트업','Wing post-up'],
  highLow:['하이로우','High-low'],cut:['백도어 컷','Backdoor cut'],
  kick:['킥아웃','Kick-out'],roll:['픽앤롤','Pick and roll'],
  swing:['반대편 전개','Ball reversal'],run:['속공','Fast break']
};
export const planName=(id,t)=>t(...names[id]);
