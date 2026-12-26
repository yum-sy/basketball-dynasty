import {movementRead} from './choreography.js';
import {unanswered} from './bench-signal.js';

// Only describe the filmed action and the recorded outcome. No claim that
// the bonus caused a basket, or that every miss is a defensive stop.
const shots={
 threePoint:['3점','Three'],midrange:['중거리','Midrange'],post:['포스트','Post'],
 dunk:['덩크','Dunk'],layup:['레이업','Layup'],inside:['골밑','Inside']
};
const reads={
 roll:['스크린 → 롤인','Screen → Roll'],pop:['스크린 → 외곽','Screen → Pop'],
 screenDrive:['스크린 → 돌파','Screen → Drive'],postKick:['포스트 → 외곽','Post → Kickout'],
 postCut:['포스트 → 컷인','Post → Cut'],backdoor:['백도어 컷','Backdoor'],
 flare:['외곽 이동','Flare'],pullUp:['풀업','Pull-up'],stepBack:['스텝백','Step-back'],
 breakWing:['속공 → 외곽','Break → Wing'],breakRim:['속공 → 골밑','Break → Rim']
};
// The coach calls a single possession. Preparation is spent separately on
// the next shot, possibly under the base or bench scheme.
export function reviewedPlay(e){
  return !!(e.court?.playCall||e.court?.schemeChange||e.court?.instruction);
}
export function callSource(e,t){
  if(e.court?.playCall)return t('직접 지시','Your call');
  if(e.court?.benchOffense)return t('벤치','Bench');
  if(e.court?.schemeChange)return t('전술 변경','New scheme');
  return t('팀 기본','Team');
}
export function boostLabel(e,t){
  const c=e.court;
  if(c?.pendingBoost===2)return t('작전타임 효과 → 다음 슛','Timeout boost → next shot');
  if(c?.pendingBoost===1)return t('작전 효과 대기','Boost pending');
  if(c?.instruction===2)return t('작전타임 효과 적용','Timeout boost used');
  if(c?.instruction===1)return t('작전 효과 적용','Call boost used');
  return t('추가 효과 없음','No extra boost');
}
export function recentInstruction(events,quarter){
  const recent=events.slice(-4).reverse().filter(e=>e.quarter===quarter);
  return recent.find(e=>e.court?.playCall||e.court?.schemeChange)??recent.slice(0,2).find(e=>e.court?.instruction);
}
export function shotLabel(e,t){
  const pair=shots[e.shotType];
  return pair && !['steal','turnover','clock','offFoul','foul'].includes(e.type) &&
    (e.type!=='free'||e.court?.andOne||e.court?.instruction)?t(...pair):'';
}
export function callReport(e,sides,t){
  const def=e.side===1;
  const route=movementRead(e,sides);
  const label=pair=>pair?t(...pair):'';
  const shot=shotLabel(e,t);
  const path=def?shot:label(reads[route])||shot;
  const score=e.points>0;
  const second=e.reboundSide===e.side&&!!e.rebounderId;
  const lost=['clock','turnover','offFoul','steal'].includes(e.type);
  const kind=score?'score':lost?'lost':e.type==='foul'||second?'live':'miss';
  const tone=kind==='live'?'open':score!==def?'good':'bad';
  let result=score?(def?t(e.points+'실점',e.points+' allowed'):t('+'+e.points+'점','+'+e.points+' PTS')):t('실패','Miss');
  if(e.type==='block')result=def?t('블록','Block'):t('블록당함','Blocked');
  if(e.type==='foul')result=def?t('수비 반칙','Foul'):t('반칙 유도','Drew foul');
  if(e.type==='free')result=(e.court?.andOne?t('앤드원','And-one'):t('자유투','FT'))+' '+result;
  if(lost)result=e.type==='clock'?t('공격 시간 초과','Shot clock'):e.type==='steal'?(def?t('스틸','Steal'):t('공 뺏김','Stripped')):e.type==='offFoul'?t('공격 반칙','Off. foul'):t('턴오버','Turnover');
  if(e.rebounderId && (e.reboundSide===0||e.reboundSide===1))
    result+=e.reboundSide===0?t(' · 우리 리바운드',' · Our board'):t(' · 상대 리바운드',' · Rival board');
  return {tone,path:lost||e.type==='foul'||(e.type==='free'&&!shot)?'':path,result};
}
export function benchRisk(events,index){
  const e=events[index];
  if(!e)return '';
  if(e.exits?.some(x=>x.side===0)||e.injuries?.some(x=>x.side===0))return 'exit';
  if(e.court?.fifthFoul)return 'fouls';
  if(e.side===1&&e.points>0){
    const n=unanswered(events,index,1);
    if(n>=8&&n-e.points<8)return 'run';
  }
  return '';
}
