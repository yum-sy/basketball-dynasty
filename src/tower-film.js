import {answerTo} from './dynasty.js';

// Keep offensive rebounds and non-shooting fouls inside the same possession.
// Group by the defense at its start, even when a later instruction changes it.
export function towerFilm(s){
  const m=s.lastMatch;
  if(s.mode!=='legendary'||!m?.events?.length||m.forfeitSide!=null)return null;
  const first=m.events.find(e=>e.side===1 && e.court?.rivalSwitch);
  const plan=first?.court.rivalPlan;
  const answer=answerTo(plan);
  if(typeof answer!=='string')return null;
  const covered={total:0,stops:0},other={total:0,stops:0},plays=[];
  let active=false,responded=false;
  for(let i=0;i<m.events.length;i++){
    const start=i,e=m.events[i];
    if(e.side!==1 || e.court?.rivalPlan!==plan)continue;
    const defense=e.court.defense;
    let points=e.points;
    while(m.events[i+1]?.side===1 && m.events[i+1].quarter===e.quarter){
      points+=m.events[++i].points;
    }
    const group=defense===answer?covered:other;
    if(!group.total)group.scheme=defense;
    else if(group.scheme!==defense)group.scheme=null;
    group.total++;
    if(!points)group.stops++;
    if(e.court.rivalSwitch){
      active=true;
      responded=defense===answer;
    }
    // Include the actual opening play of each switch and the first time
    // the recommended defense appears, with misses and fouls intact.
    const response=active&&!responded&&defense===answer;
    if(e.court.rivalSwitch||response){
      if(response)responded=true;
      plays.push({start,index:i,defense,response,points});
    }
  }
  if(!plays.length)return null;
  return {plan,answer,covered,other,plays,total:covered.total+other.total,stops:covered.stops+other.stops};
}
