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
export function callReport(e,sides,t){
  const def=e.side===1;
  const route=movementRead(e,sides);
  const label=pair=>pair?t(...pair):'';
  const shot=label(shots[e.shotType]);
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
  if(second)result+=t(' · 공격 리바운드',' · OREB');
  return {tone,path:lost||e.type==='foul'?'':path,result};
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
