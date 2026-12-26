// The bench can only scout completed actions from the current period.
export function readBenchSignal(match) {
  const recent = match.events.slice(-8).filter(event => event.quarter === match.quarter);
  const margin = match.score[0] - match.score[1];
  if (match.quarter >= 4 && match.clock <= 60 && Math.abs(margin) <= 3) {
    const gap = Math.abs(margin);
    const ko = margin === 0 ? "동점" : margin > 0 ? `${gap}점 리드` : `${gap}점 열세`;
    const en = margin === 0 ? "Tied" : margin > 0 ? `Up ${gap}` : `Down ${gap}`;
    return {ko:`${ko} · 남은 시간 ${match.clock}초`, en:`${en} · ${match.clock}s left`};
  }
  const run=match.events.at(-1)?.quarter===match.quarter?unanswered(match.events,match.events.length-1,1):0;
  if (run >= 6) return {ko:`상대가 최근 ${run}점 연속 득점`, en:`Opponent on a ${run}–0 run`};
  const turnovers = recent.filter(event => event.side === 0 &&
    ["steal", "offFoul", "clock", "turnover"].includes(event.type)).length;
  if (turnovers >= 2) return {ko:`최근 우리 팀 턴오버 ${turnovers}회`, en:`${turnovers} recent turnovers by our team`};
  const boards = recent.filter(event => event.side === 1 &&
    (event.type === "offReb" || event.reboundSide === 1)).length;
  if (boards >= 2) return {ko:`최근 상대 공격 리바운드 ${boards}개`, en:`${boards} recent offensive boards by the opponent`};
  return null;
}

// A scoring run can span more than the eight possessions used for scouting.
export function unanswered(events,index,side){
  const quarter=events[index]?.quarter;
  let points=0;
  for(let i=index;i>=0;i--){
    const event=events[i];
    if(event.quarter!==quarter || (event.side!==side && event.points>0))break;
    if(event.side===side)points+=event.points;
  }
  return points;
}
export function responseRun(points,scored){
  return points>=8 && Math.floor(points/4)>Math.floor((points-scored)/4);
}

// Work backwards only to the last reply. Don't infer why a shot went in.
export function runReport(events,index){
  const quarter=events[index]?.quarter;
  let points=0, turnovers=0, boards=0, threes=0, paint=0, free=0;
  for(let i=index;i>=0;i--){
    const e=events[i];
    if(e.quarter!==quarter || (e.side===0 && e.points>0))break;
    if(e.side===0){
      if(['steal','offFoul','turnover','clock'].includes(e.type))turnovers++;
      continue;
    }
    points+=e.points;
    if(e.reboundSide===1 && e.rebounderId)boards++;
    if(e.type==='free')free+=e.court?.freeThrows?.filter(Boolean).length??0;
    if(e.type==='make'||e.court?.andOne){
      if(e.shotType==='threePoint')threes++;
      else if(['post','inside','layup','dunk'].includes(e.shotType))paint++;
    }
  }
  return {points,turnovers,boards,threes,paint,free};
}
