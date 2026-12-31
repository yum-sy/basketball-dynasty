import {openingFive} from './match.js';
import {matchBalance} from '../data/match-balance.js';
import {courtFrame} from './choreography.js';
import {available} from './health.js';

// Compare the best relevant skills on the current floor. These are not
// assigned matchups, simulated success odds or a prediction of substitutions.
const checks={
  'Pick and Roll':['passing','perimeterDefense','패스','Passing'],
  'Motion Offense':['offBallMovement','perimeterDefense','컷인','Cuts'],
  'Triangle Offense':['passing','steal','패스','Passing'],
  'Five Out':['threePoint','perimeterDefense','외곽','Shooting'],
  Isolation:['driving','perimeterDefense','돌파','Driving'],
  'Post Up':['postScoring','interiorDefense','포스트','Post'],
  'Run and Gun':['speed','speed','속도','Speed'],
  'Man to Man':['perimeterDefense','driving','대인 수비','On-ball'],
  '2-3 Zone':['interiorDefense','insideScoring','골밑 수비','Paint D'],
  '3-2 Zone':['perimeterDefense','threePoint','외곽 수비','Arc D'],
  'Full Court Press':['steal','ballHandling','압박','Pressure'],
  'Double Team':['steal','passing','협공','Trap'],
  'Switch Defense':['perimeterDefense','offBallMovement','교대 수비','Switch'],
  'Drop Coverage':['interiorDefense','driving','돌파 수비','Rim D']
};
export function callFit(m,tactic,t){
  const keys=checks[tactic];
  if(!keys)return null;
  const [us,them]=m.sides.map((side,k)=>{
    const ids=m.active?.[k]?.length?m.active[k]:m.starters?.[k]??(!m.events?.length?openingFive(m,k):[]);
    return side.filter(p=>ids?.includes(p.id)&&available(p)&&!(m.box[k][p.id]?.pf>=6))
      .map(p=>({name:p.name,key:keys[k],value:(p.currentAttributes??p.attributes)?.[keys[k]]}))
      .filter(p=>Number.isFinite(p.value)).sort((a,b)=>b.value-a.value)[0];
  });
  if(!us||!them)return null;
  const delta=us.value-them.value;
  return {us,them,skill:t(keys[2],keys[3]),edge:delta>=6?1:delta<=-6?-1:0};
}

// Compare the closest defender at the approach and gather. Use the same
// court geometry as the broadcast; never infer space from a make or miss.
export function spaceRead(e,sides,t){
  if(!e?.shotType||!e.court?.active?.[e.side]?.includes(e.playerId)||
     !e.court.active[1-e.side]?.length||!sides||
     !(['make','miss','block','offReb','teamBoard'].includes(e.type)||e.court.andOne))return '';
  const gap=phase=>{
    const players=courtFrame(e,phase*(e.court.andOne ? .60 : 1),null,sides).players;
    const shooter=players.find(p=>p.id===e.playerId&&p.side===e.side);
    if(!shooter)return NaN;
    return Math.min(...players.filter(p=>p.side!==e.side)
      .map(p=>Math.hypot(p.x-shooter.x,(p.y-shooter.y)*.54)));
  };
  const before=gap(.46),after=gap(.57);
  if(!Number.isFinite(before+after))return '';
  if(before-after>.035)return t('간격 좁힘','Closed down');
  if(after-before>.022)return t('공간 확보','Separation');
  if(after<.05)return t('밀착 수비','Guarded');
  return '';
}

// A favorable play on paper still needs the people to execute it. Never
// displace an explicit boss answer or a defensive response to a scoring run.
export function callAdvice(m,side,scheme,primary,motion,t){
  const rank=tactic=>{
    const fit=callFit(m,tactic,t);
    const clash=motion&&tactic==='Isolation';
    const grade=!fit?0:fit.edge<0&&fit.us.value+12<=fit.them.value?-2:fit.edge;
    return {tactic,fit,grade:clash?Math.min(-1,grade):grade};
  };
  let pick=rank(primary);
  if(side===0&&primary){
    for(const [id,matchups] of Object.entries(matchBalance.matchups)){
      if(!(matchups[scheme]>0))continue;
      const candidate=rank(id);
      if(candidate.grade>pick.grade)pick=candidate;
    }
  }
  const level=pick.grade===-2?'risk':pick.grade===-1?'stretch':'fit';
  const [symbol,label]=level==='risk'?['!',t('주의','Risk')]:level==='stretch'?['△',t('도전','Stretch')]:['★',t('추천','Pick')];
  return {...pick,level,symbol,label};
}

// A substitute is an option for later shifts, never part of the live grade.
export function reserveOption(m,fit){
  if(!fit||fit.edge>=0||!m.active?.[0]?.length)return null;
  const {key,value}=fit.us;
  const pool=m.sides[0].filter(p=>!m.active[0].includes(p.id)&&available(p)&&
    p.minutes!==0 && (m.box[0][p.id]?.pf??0)<6 && !m.foulRest?.some(r=>r.id===p.id));
  return pool.map(p=>({name:p.name,key,value:(p.currentAttributes??p.attributes)?.[key]}))
    .filter(r=>r.value>=value+6).sort((a,b)=>b.value-a.value)[0];
}
