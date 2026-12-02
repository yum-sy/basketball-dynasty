import {intervalAdjustment} from './ai.js';
import {clamp,positions,random,rules} from './rules.js';
const blankStats = () => ({seconds:0,pts:0,reb:0,oreb:0,ast:0,stl:0,blk:0,tov:0,pf:0,fgm:0,fga:0,threeMade:0,threeAtt:0,ftm:0,fta:0,plusMinus:0});
const messages={make:'야투 성공',miss:'수비 리바운드',offReb:'공격 리바운드',steal:'스틸',turnover:'공격권 상실',offFoul:'공격자 파울',foul:'수비 파울',free:'자유투',block:'블록',clock:'공격 제한 시간 위반'};
export function openMatch(s,opponents) {
  const sides=[s.roster.map(p=>({...p})),opponents.map(p=>({...p}))];
  const box=sides.map(side=>Object.fromEntries(side.map(p=>[p.id,{id:p.id,name:p.name,...blankStats()}])));
  const jump=random(s)<.5?0:1;
  return {possessions:[0,0],quarter:1,clock:rules.quarter,shotClock:24,score:[0,0],sides,box,active:[[],[]],periods:[[0,0]],fouls:[0,0],lateFouls:[0,0],jump,ball:jump,dead:true,last:null,events:[],timeouts:[7,7],done:false,opponent:s.opponent,phase:s.phase};
}
function rotation(m,k) {
  const rows=m.box[k], side=m.sides[k];
  const eligible=side.filter(p=>!p.injury && rows[p.id].pf<6);
  const pool=[...eligible,...side.filter(p=>!eligible.includes(p)).sort((a,b)=>Number(!!a.injury)-Number(!!b.injury))].slice(0,Math.max(5,eligible.length));
  const elapsed=rows[side[0].id] ? Object.values(rows).reduce((n,row)=>n+row.seconds,0)/5 : 0;
  const selected=[];
  for(const pos of positions){
    const score=p=>(p.minutes??(side.indexOf(p)<5?32:12))/48*(elapsed+120)-rows[p.id].seconds+(p.pos===pos?85:0)+(side.indexOf(p)<5?40:0)-p.fatigue*.6;
    const candidates=pool.filter(p=>!selected.includes(p)).sort((a,b)=>score(b)-score(a));
    selected.push(candidates[0]);
  }
  return selected.map(p=>p.id);
}
const choose=(s,list)=>list[Math.floor(random(s)*list.length)];
function skill(p,key){
  const value=Number(p.attributes?.[key]??p.ovr);
  return Math.min(100,value)+Math.log1p(Math.max(0,value-100))*2-(p.fatigue??0)*.12;
}
const tendency = (player, key, neutral = .5) => (player.tendencies?.[key] ?? neutral) - neutral;
function scorer(s,list,tactic,focus) {
  const weights=list.map(p=>Math.max(1,skill(p,'insideScoring')-30)*(1+tendency(p,'usage'))*(p.traits?.includes('highUsage')?1.08:1)*(p.id===focus?2:1)*(p.role==='core'?1.4:p.role==='support'?.7:1)*(tactic==='Post Up' && ['PF','C'].includes(p.pos)?1.7:1));
  let point=random(s)*weights.reduce((a,b)=>a+b,0);
  return list.find((_,i)=>(point-=weights[i])<0)??list.at(-1);
}
function finishPeriod(s,m){
  if(m.clock>0)return;
  if(m.quarter>=4 && m.score[0]!==m.score[1]){m.done=true;return;}
  m.quarter++;m.clock=m.quarter>4?rules.overtime:rules.quarter;
  m.ball=m.quarter>4?(random(s)<.5?0:1):([2,3].includes(m.quarter)?1-m.jump:m.jump);
  m.fouls=[0,0];m.lateFouls=[0,0];m.shotClock=24;m.dead=true;m.periods.push([0,0]);
  if(m.quarter>4)m.timeouts=[2,2];
  intervalAdjustment(s,m);
}
export function possession(s,m){
  if(m.done)return;
  if(m.dead){m.active=[rotation(m,0),rotation(m,1)];}
  const k=m.ball,d=1-k;
  const active=m.active.map((ids,i)=>ids.map(id=>m.sides[i].find(p=>p.id===id)));
  const atk=active[k],def=active[d];
  const tactics=k===0?s.tactics:s.aiTactics;
  const defense=(d===0?s.tactics:s.aiTactics).defense;
  const p=scorer(s,atk,tactics.offense,tactics.focusId);
  const guard=def.find(other=>d===0&&other.id===s.tactics.matchups?.[p.id])??def[atk.indexOf(p)];
  const b=m.box[k][p.id], g=m.box[d][guard.id];
  const elapsed=Math.min(m.clock,m.shotClock, Math.max(2,Math.round((tactics.offense==='Run and Gun'?4:7)+random(s)*12-(tactics.tempo??0)*2-tendency(p,'transition')*2)));
  m.clock-=elapsed;
  for(let i=0;i<2;i++)for(const id of m.active[i])m.box[i][id].seconds+=elapsed;
  for(let i=0;i<2;i++)for(const player of m.sides[i]){
    const on=m.active[i].includes(player.id), rate=on?(.010-(skill(player,'stamina')-65)*.00007):-.019;
    player.fatigue=clamp(player.fatigue+rate*elapsed,0,100);
  }
  let change=true,dead=false,remainingClock=24,point=0,event='miss';
  const roll=random(s), press=defense==='Full Court Press';
  if(elapsed===m.shotClock && random(s)<.085){b.tov++;event='clock';dead=true;}
  else if(roll<.115+(press?.025:0)-(skill(p,'ballHandling')-65)*.0008){
    b.tov++;
    if(random(s)<.61){event='steal';g.stl++;}
    else if(random(s)<.42){event='offFoul';b.pf++;dead=true;}
    else {event='turnover';dead=true;}
  }else{
    const spacing=atk.reduce((sum,x)=>sum+skill(x,'threePoint'),0)/5;
    const outside=clamp(.31+tendency(p,'threePoint',.34)*.48+(tactics.offense==='Five Out'?.22:0)+(tactics.offense==='Post Up'?-.19:0)+(spacing-68)*.003+(tactics.outside??0)*.12,.07,.76);
    const three=random(s)<outside;
    const rim=!three && random(s)<((tactics.offense==='Pick and Roll'?.71:.60)+tendency(p,'driving')*.20);
    const shotType=three?'threePoint':!rim?'midrange':tactics.offense==='Post Up'?'post':
      (random(s)<clamp(.13+(skill(p,'vertical')-65)*.006,.05,.3)?'dunk':random(s)<.35?'inside':'layup');
    const fouled=random(s)<(three?.068:.194)+(press?.018:0)+tendency(guard,'defensiveAggression')*.036;
    const shooting=fouled && random(s)<.69;
    if(fouled){g.pf++;m.fouls[d]++;if(m.clock<=120)m.lateFouls[d]++;dead=true;}
    const penalty=m.fouls[d]>(m.quarter>4?3:4)||m.lateFouls[d]>=2;
    if(fouled && !shooting && !penalty){change=false;remainingClock=Math.max(14,m.shotClock-elapsed);event='foul';}
    else {
      const offSkill=skill(p,three?'threePoint':shotType==='post'?'postScoring':rim?'insideScoring':'midrange');
      const stop=skill(guard,rim?'interiorDefense':'perimeterDefense');
      const interaction=(defense==='Drop Coverage' && three?.032:0)+(defense==='2-3 Zone'?(three?.033:-.023):0)+(defense==='3-2 Zone'?(three?-.025:.023):0)+(defense==='Double Team'?(p.id===tactics.focusId?-.04:.018):0)+(defense==='Switch Defense' && tactics.offense==='Pick and Roll'?-.025:0);
      const passing=atk.reduce((sum,x)=>sum+skill(x,'passing'),0)/5;
      const movement=['Triangle Offense','Motion Offense','Pick and Roll'].includes(tactics.offense);
      const isolation=tactics.offense==='Isolation'?(skill(p,'ballHandling')-65)*.001:0;
      const legend=p.legendary?p.passive:null;
      const clutch=m.quarter>=4 && m.clock<120 && Math.abs(m.score[0]-m.score[1])<=8;
      const starScale=1+(p.stars>=3?.3:0)+(p.stars>=5?.4:0);
      const passive=(legend==='Last Shot'||legend==='Mamba'?(clutch?.065:0):
        ['Diesel','Dream Shake','Answer'].includes(legend)?(rim?.051:0):
        legend==='Showtime'?(tactics.offense==='Run and Gun'?.035:0):
        legend==='Fundamental'?.025:legend && legend!=='Worm'?.012:0)*starScale;
      const assistBonus=atk.some(x=>x.legendary&&x.passive==='Gravity'&&x!==p)?.018:0;
      const coaching=k===0?((s.coaches?.offense??1)-1)*.0015+(m.temporaryCoachBonus??0):-((s.coaches?.defense??1)-1)*.0015;
      const familiarity=(k===0?s.familiarity??0:0)*.00015;
      const chance=clamp(rules.shots[shotType]-(three?.008:rim?.052:.018)+(offSkill-65)*.003-(stop-65)*.0018+interaction+isolation+(movement?(passing-65)*.001:0)+passive+assistBonus+coaching+familiarity+(clutch&&p.traits?.includes('clutch')?.022:0),.1,.94);
      const made=(!fouled||shooting) && random(s)<chance*(shooting?.47:1);
      if(!fouled||made){b.fga++;if(three)b.threeAtt++;}
      if(made){point=three?3:2;b.fgm++;if(three)b.threeMade++;event='make';
        if(random(s)<(tactics.offense==='Isolation'?.3:.60)+(passing-65)*.002+tendency(p,'passing')*.10)m.box[k][choose(s,atk.filter(x=>x!==p)).id].ast++;
      }
      let rebound=!made;
      if(fouled){
        const n=made?1:shooting&&three?3:2;event='free';
        for(let i=0;i<n;i++){b.fta++;const hit=random(s)<clamp(rules.shots.freeThrow+(skill(p,'freeThrow')-65)*.005,.35,.96);if(hit){point++;b.ftm++;}rebound=!hit;}
      }
      if(rebound){
        const blocked=!fouled && random(s)<(rim?.19:.060)*clamp(1+(skill(guard,'block')-65)*.018,.35,1.8);
        if(blocked)g.blk++;
        const offensive=random(s)<clamp(.245+(tendency(atk[4],'reboundingAggression')-tendency(def[4],'reboundingAggression'))*.04+(atk.some(x=>x.legendary&&x.passive==='Worm')?.045:0)+(skill(atk[4],'offensiveRebound')-skill(def[4],'defensiveRebound'))*.003,.09,.45);
        const rebSide=offensive?k:d, bigs=active[rebSide].slice(2);
        const rebounder=choose(s,random(s)<.71?bigs:active[rebSide]);
        m.box[rebSide][rebounder.id].reb++;
        if(offensive){m.box[k][rebounder.id].oreb++;change=false;remainingClock=14;}
        if(!fouled)event=blocked?'block':offensive?'offReb':'miss';
      }else{dead=dead||m.clock<=120;}
    }
  }
  b.pts+=point;m.score[k]+=point;m.periods.at(-1)[k]+=point;
  for(let i=0;i<2;i++)for(const id of m.active[i])m.box[i][id].plusMinus+=i===k?point:-point;
  m.last={quarter:m.quarter,clock:m.clock,side:k,playerId:p.id,name:p.name,type:event,points:point,score:[...m.score],text:p.name+' · '+messages[event]+(point?' +'+point:'')};
  m.events.push(m.last);
  if(change||m.clock===0)m.possessions[k]++;
  m.ball=change?d:k;m.dead=dead;m.shotClock=remainingClock;
  finishPeriod(s,m);
}
