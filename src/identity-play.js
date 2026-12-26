import {branchOf,specialize} from './identity-branches.js';
export {specializations} from './identity-branches.js';
import {clamp} from './rules.js';
import {projectedMinutes} from './rotation-strategy.js';

// Nothing here consumes RNG or mutates a player. A timeout, a substitution
// or a foul-out changes the next possession without rewriting the depth chart.
export const identities=[
  {
    id:'break',ko:'쇼타임',en:'Showtime',
    fitKo:'속도 · 돌파 / 런앤건',fitEn:'Speed + driving / Run and Gun',
    benefitKo:'스틸·수비 리바운드 직후 빠른 골밑 마무리',benefitEn:'Quicker finishes at the rim off steals and defensive boards',
    costKo:'속공 때 체력 소모·실책 증가',costEn:'Breaks cost stamina and risk turnovers',
    keys:['speed','driving'],plans:['Run and Gun']
  },
  {
    id:'motion',ko:'무빙 파이브',en:'Moving Five',
    fitKo:'패스 · 오프볼 / 모션·삼각 공격',fitEn:'Passing + off-ball / Motion or Triangle',
    benefitKo:'패스 연결과 팀 슛 정확도 상승',benefitEn:'More assisted baskets and cleaner shots',
    costKo:'공격 시간 증가 · 고립 공격 약화',costEn:'Longer sets and weaker isolations',
    keys:['passing','offBallMovement'],plans:['Motion Offense','Triangle Offense']
  },
  {
    id:'arc',ko:'레인 메이커',en:'Rainmakers',
    fitKo:'3점 · 오프볼 / 파이브 아웃',fitEn:'Threes + off-ball / Five Out',
    benefitKo:'외곽 시도와 3점 성공률 상승',benefitEn:'More looks and better accuracy from deep',
    costKo:'공격 리바운드 감소',costEn:'Fewer offensive rebounds',
    keys:['threePoint','offBallMovement'],plans:['Five Out']
  },
  {
    id:'towers',ko:'트윈 타워',en:'Twin Towers',
    fitKo:'리바운드 · 골밑 수비 / 포스트업·드롭',fitEn:'Boards + interior defense / Post Up or Drop',
    benefitKo:'빅맨 둘이 뛰면 리바운드·림 보호 강화',benefitEn:'Two bigs together secure boards and protect the rim',
    costKo:'빅맨 둘이 뛰면 외곽 수비 약화',costEn:'Two bigs leave the arc exposed',
    keys:['offensiveRebound','defensiveRebound','interiorDefense'],plans:['Post Up','Drop Coverage']
  },
  {
    id:'press',ko:'덫 수비',en:'The Trap',
    fitKo:'스틸 · 지구력 / 전면 압박·더블팀',fitEn:'Steals + stamina / Full Court Press or Double Team',
    benefitKo:'상대 실책 유도',benefitEn:'Force more turnovers',
    costKo:'수비 체력 소모 증가 · 골밑 노출',costEn:'More fatigue and gaps at the rim',
    keys:['steal','stamina'],plans:['Full Court Press','Double Team']
  },
  {
    id:'bench',ko:'세컨드 웨이브',en:'Second Wave',
    fitKo:'벤치 슈팅 · 돌파 / 깊은 로테이션',fitEn:'Bench threes + driving / Deep rotation',
    benefitKo:'벤치 둘 이상 출전 시 후보의 슛 기회·정확도 상승',benefitEn:'With 2+ reserves, bench players shoot more and better',
    costKo:'선발 5인 동시 출전 시 공격력 감소',costEn:'All-starter units shoot worse',
    keys:['threePoint','driving'],plans:['deep']
  },
  {
    id:'ace',ko:'히어로 볼',en:'Hero Ball',
    fitKo:'볼 핸들링 · 돌파 / 아이솔레이션',fitEn:'Handling + driving / Isolation',
    benefitKo:'공격 중심의 슛 기회·정확도 상승 · 미지정 시 선발 최고 OVR',benefitEn:'More and better shots for your focus or top-rated starter',
    costKo:'에이스 체력 소모 증가 · 부재 시 공격력 감소',costEn:'Your ace tires faster and the team struggles without them',
    keys:['ballHandling','driving'],plans:['Isolation']
  }
];

const styles=new Map(identities.map(style=>[style.id,style]));
const big=p=>p.pos==='PF'||p.pos==='C';
const ace=(pool,focus)=>pool.find(p=>p.id===focus)??pool.reduce((best,p)=>best.ovr>=p.ovr?best:p);
const rating=(p,style)=>style.keys.reduce((total,key)=>total+(p.attributes?.[key]??p.ovr),0)/style.keys.length;
const matchPlan=(style,offense,defense,rotation)=>style.plans.some(plan=>plan===offense||plan===defense||plan===rotation);
const fit=(value,matched)=>clamp(Math.round((value-55)*2+(matched?26:0)),0,100);

// A projected fit, not a win probability. Include rotation minutes and the
// actual players expected to execute each job, not inactive roster prospects.
export function projectedFit(s,id,starters){
  const style=styles.get(id);
  if(!style||s.mode!=='legendary')return 0;
  const mins=projectedMinutes(s);
  const pool=s.roster.filter(p=>mins[p.id]>0);
  if(!pool.length)return 0;
  const {offense,defense,focusId}=s.tactics;
  const core=pool.filter(p=>starters.includes(p.id)||p.id===focusId);
  if(id==='ace' && (!core.length || (focusId && !core.some(p=>p.id===focusId))))return 0;
  const unit=id==='towers'?pool.filter(big):id==='ace'?[ace(core,focusId)]:
    id==='bench'?pool.filter(p=>!starters.includes(p.id)):pool;
  const total=unit.reduce((sum,p)=>sum+mins[p.id],0);
  if(!total || (['bench','towers'].includes(id)&&unit.length<2))return 0;
  const score=unit.reduce((sum,p)=>sum+rating(p,style)*mins[p.id],0)/total;
  const coverage=id==='towers'||id==='bench'?Math.min(1,total/96):id==='ace'?Math.min(1,total/32):1;
  return Math.round(coverage*fit(score,matchPlan(style,offense,defense,s.rotationStrategy)));
}

export function identityPlay(s,m,unit,side,scheme){
  const style=s.mode==='legendary' && styles.get(s.identity?.id);
  if(!style)return null;
  const {id}=style;
  const offense=side===0;
  if(id==='press'&&offense || id!=='press'&&id!=='towers'&&!offense)return null;
  const starters=m.starters[0];
  const lead=id==='ace'?ace(m.sides[0].filter(p=>starters.includes(p.id)||p.id===s.tactics.focusId),s.tactics.focusId):null;
  const crew=id==='bench'?unit.filter(p=>!starters.includes(p.id)):
    id==='ace'?unit.filter(p=>p===lead):id==='towers'?unit.filter(big):unit;
  if(id==='towers'&&crew.length<2)return null;
  if(id==='bench'&&crew.length<2)return crew.length?null:{accuracy:-.013};
  if(id==='ace'&&!crew.length)return {accuracy:-.016};
  const skill=crew.reduce((sum,p)=>sum+rating(p,style),0)/crew.length;
  const matched=matchPlan(style,offense?scheme:s.tactics.offense,offense?s.tactics.defense:scheme,s.rotationStrategy);
  const strength=(.22+.01*fit(skill,matched))*(s.identity.level===2?1.25:1);
  const base=baseEffect(id,scheme,m,crew,lead,strength,offense);
  if(id==='towers'&&!offense || id==='motion'&&scheme==='Isolation')return base;
  return specialize(branchOf(s.identity),crew,base,strength);
}
function baseEffect(id,scheme,m,crew,lead,strength,offense){

  switch(id){
    case 'break':{
      const prev=m.last;
      if(!prev || prev.quarter!==m.quarter || prev.side!==1 ||
        (prev.type!=='steal' && !(prev.reboundSide===0 && prev.type!=='free')))return null;
      return {time:-2.4*strength,rimChance:.25*strength,rim:.055*strength,turnover:.012,drain:.55};
    }
    case 'motion':
      return scheme==='Isolation'?{accuracy:-.023}:{assist:.17*strength,accuracy:.016*strength,time:1.3};
    case 'arc':return {outside:.08*strength,three:.032*strength,board:-.027};
    case 'towers':return offense?{board:.035*strength}:{board:-.035*strength,rim:-.031*strength,three:.034};
    case 'press':return {turnover:.032*strength,drain:.3,rim:.023};
    case 'bench':return {crew,usage:.55*strength,accuracy:.043*strength};
    case 'ace':return {crew,usage:.85*strength,accuracy:.057*strength,drain:.75,aceId:lead.id};
  }
}
