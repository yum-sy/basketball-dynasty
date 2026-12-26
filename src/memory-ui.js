import {getLanguage,localize} from './i18n.js';
import {signatureGame,nextChallenge} from './game-memories.js';
import './memory-ui.css';

const text=(ko,en)=>getLanguage()==='ko'?ko:en;
function stat(key){
  const labels={pts:['득점','PTS'],reb:['리바운드','REB'],ast:['도움','AST'],stl:['스틸','STL'],blk:['블록','BLK']};
  return text(...labels[key]);
}
function caption(m){
  switch(m.kind){
    case 'winner':{
      const clock=m.clock===0?text('버저와 함께','At the buzzer'):text('종료 '+m.clock+'초 전',m.clock+'s left');
      const shot=m.bench?text('벤치 결승 득점','Bench winner'):text('결승 득점','Game winner');
      return clock+' · '+shot;
    }
    case 'return':return text('부상 복귀전 '+m.value+'득점',m.value+' PTS on return from injury');
    case 'reunion':return text('친정팀 상대 '+m.value+'득점',m.value+' PTS against former team');
    case 'career':return text('구단 통산 ','Club career · ')+m.value+' '+stat(m.stat);
    case 'triple':return text('트리플더블','Triple-double')+' · '+m.line.map(([key,value])=>value+' '+stat(key)).join(' / ');
    case 'high':return text('개인 최다 '+m.value+'득점',m.value+' PTS · Career high');
    case 'bench':return text('벤치에서 '+m.value+'득점',m.value+' points off the bench');
  }
  return '';
}
function entry(game,{h,teamLabel,seasonLabel},run){
  const m=game.memory;
  const date=run?text('도전 '+run,'Run '+run):seasonLabel(game.season);
  const team=(run && game.opponentYear?seasonLabel(game.opponentYear)+' ':'')+localize(teamLabel(game.opponent));
  return '<li><small>'+h(date+' · '+team+' '+game.score.join('–'))+'</small><b>'+h(localize(m.name))+'</b> '+h(caption(m))+'</li>';
}
function stamps(s){
  const run=s.mode==='legendary'?s.seasons.length+1:null;
  const current=s.history.filter(g=>g.memory).map(game=>({game,run}));
  const past=s.mode==='legendary'?s.seasons.flatMap((r,i)=>r.moment?[{game:r.moment,run:i+1}]:[]):[];
  return [...past,...current].reverse();
}
export function gameMemory(s,{h}){
  const m=s.history.at(-1)?.memory;
  return m?'<div class="memoryPlay">'+h(localize(m.name)+' · '+caption(m))+'</div>':'';
}
export function playerMemories(s,ui,player){
  const list=stamps(s).filter(row=>row.game.memory.identityId===player.identityId).slice(0,3);
  return list.length?'<ol class="memoryStrip">'+list.map(row=>entry(row.game,ui,row.run)).join('')+'</ol>':'';
}
export function memoryBook(s,ui){
  const list=stamps(s);
  if(!list.length)return '';
  const items=rows=>rows.map(row=>entry(row.game,ui,row.run)).join('');
  return '<section class="panel memoryBook"><h2>'+text('기억에 남은 순간','Club highlights')+'</h2><ol class="memoryStrip">'+items(list.slice(0,3))+'</ol>'+
    (list.length>3?'<details><summary>'+text('지난 기록','Earlier moments')+' · '+(list.length-3)+'</summary><ol class="memoryStrip">'+items(list.slice(3))+'</ol></details>':'')+'</section>';
}
export function seasonBanner(s,{h}){
  const goal=nextChallenge(s);
  const target={
    repeat:text('타워 '+goal.value+'회 정복','Clear the tower '+goal.value+' times'),
    floor:text('타워 '+goal.value+'층 도달','Reach floor '+goal.value),
    clear:text('15층 승리','Win on floor 15'),
    budget:text('흑자로 시즌 마감','Finish the season in the black'),
    defend:text('리그 연속 우승','Defend the title'),
    playoffs:text('플레이오프 진출','Make the playoffs'),
    title:text('리그 우승','Win the title')
  }[goal.kind];
  const game=signatureGame(s.history.filter(g=>g.season===s.season));
  const leader=Object.values(s.seasonRecords??{}).sort((a,b)=>b.pts-a.pts)[0];
  const mvp=s.seasonAwards?.finalsMvp;
  const statLine=mvp?.team===s.team?localize(mvp.name)+' · '+text('파이널 MVP','Finals MVP'):game?localize(game.memory.name)+' · '+caption(game.memory):
    leader?localize(leader.name)+' · '+leader.pts+' '+stat('pts'):'';
  const title=s.mode==='career'?s.champion===s.team:s.reason==='clear';
  const prior=s.seasons.filter(year=>s.mode==='career'?year.champion===s.team:year.result==='clear').length;
  const flag=title?'<span class="honorFlag">★ '+text(s.mode==='career'?'리그 우승':'타워 정복',s.mode==='career'?'CHAMPIONS':'TOWER CLEAR')+' × '+(prior+1)+'</span>':'';
  const face=game && mvp?.team!==s.team?'<canvas data-person="'+h(game.memory.identityId)+'" aria-hidden="true"></canvas>':'';
  return '<div class="memoryGoal">'+flag+face+(statLine?'<small>'+h(statLine)+'</small>':'')+
    '<b>'+text('다음 목표','Next goal')+' · '+h(target)+'</b></div>';
}

// The club retains a player's snapshot even if another version returns later.
export function farewellBook(s,{h,seasonLabel}){
  if(s.mode!=='career'||!s.retired?.length)return '';
  const entries=s.retired.slice().reverse().map(p=>{
    const line=p.careerLine;
    const last=p.lastMemory;
    const totals=line?text(line.games+'경기 · '+line.pts+'득점 · 한 경기 최고 '+line.high+'점',
      line.games+' GP · '+line.pts+' PTS · Best '+line.high):'';
    const note=last?h(seasonLabel(last.season)+' · '+caption(last.memory)):'';
    return '<li><canvas data-person="'+h(p.id)+'" aria-hidden="true"></canvas><div><b>'+h(localize(p.name))+'</b> · '+
      h(p.year)+text('년 은퇴',' · Retired')+(totals?'<small>'+h(totals)+'</small>':'')+
      (note?'<small>'+note+'</small>':'')+'</div></li>';
  });
  return '<details class="panel sendoff"><summary>'+text('은퇴한 선수들','Retired players')+' · '+entries.length+'</summary><ol class="memoryStrip">'+entries.join('')+'</ol></details>';
}
