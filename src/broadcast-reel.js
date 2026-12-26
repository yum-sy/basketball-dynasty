import {reviewedPlay} from './call-report.js';
import {unanswered,responseRun} from './bench-signal.js';
import {highlightDetails,playTimeline,retainedBoard} from './watch-playback.js';
import {rules} from './rules.js';

// Use only the possessions already shown. The final box score contains future points.
export function storyBeat(events,index){
  const e=events[index];
  if(!e || e.exits?.length || e.injuries?.length)return null;
  const k=e.side,margin=e.score[k]-e.score[1-k],before=margin-e.points;
  const stopped=['steal','block'].includes(e.type);
  const side=stopped?1-k:k;
  const coached=reviewedPlay(e);
  const record=e.highlights?.find(v=>['careerMilestone','tripleDouble','doubleDouble'].includes(v.kind));
  if(record)return {kind:'record',side:record.side,id:record.playerId,record};
  const run=unanswered(events,index,k);
  let total=0;
  if(e.points){
    for(let i=index;i>=0;i--){
      const p=events[i];
      if(p.side===k && p.playerId===e.playerId)total+=p.points;
    }
  }
  const prior=events[index-1];
  const linked=prior?.quarter===e.quarter;
  let kind;
  if(e.points && e.type==='make' && !e.clock && before<=0 && margin>=0)kind='horn';
  else if(e.points && before<=0 && margin>0 && e.quarter>=4 && e.clock<=120)kind='lead';
  else if(e.points && margin===0 && e.quarter>=4 && e.clock<=120)kind='tie';
  else if(coached && (k===0?e.points:!e.points && (e.reboundSide??e.court?.teamBoardSide)!==k && (stopped || e.type==='miss')))kind=k?'stop':'plan';
  else if(e.points && linked && prior.type==='steal' && prior.side!==k)kind='break';
  else if(e.points && linked && retainedBoard(prior) && prior.side===k){
    kind=prior.rebounderId===e.playerId && !e.assistId &&
      (e.type==='make'||e.court?.andOne) &&
      ['dunk','layup','inside'].includes(e.shotType)?'putback':'second';
  }
  else if(responseRun(run,e.points))kind='run';
  else if(total>=20 && Math.floor(total/10)>Math.floor((total-e.points)/10))kind='hot';
  else if(stopped)kind=e.type;
  else if(e.points && e.shotType==='dunk' && (e.type==='make'||e.court?.andOne))kind='dunk';
  else if(e.points && before<0 && margin>0)kind='lead';
  if(!kind)return null;
  return {kind,side:kind==='stop'?0:side,id:stopped || kind==='stop'?e.defenderId:e.playerId,run,total};
}

function linkedFinish(previous,shot){
  return shot?.points>0 && shot.court?.active && previous?.court?.active && previous.quarter===shot.quarter &&
    ((previous.type==='steal' && previous.side!==shot.side) || (retainedBoard(previous) && previous.side===shot.side));
}

// Keep a varied reel, always keeping late changes of lead ahead of routine makes.
export function buildReel(events,forfeit=false){
  const entries=[];
  // Only a completed game can certify that a lead was never lost.
  const final=events.at(-1)?.score??[0,0];
  const winner=Number(final[1]>final[0]);
  const clincher=final[0]===final[1]?-1:events.findLastIndex(e=>e.score[winner]<=e.score[1-winner])+1;
  for(const [index,event] of events.entries()){
    if(!event.court?.active)continue;
    const details=highlightDetails(event,events[index+1]);
    const beat=storyBeat(events,index);
    const decisive=!forfeit && index===clincher && event.side===winner && event.points>0 && event.quarter>=4 && event.clock<=24;
    const category=decisive?'winner':beat?.kind??details[0]?.kind;
    if(!category)continue;
    // Merge the recovery and finish, but keep standalone records. An exit
    // on the next possession can suppress its story, so do not discard the
    // setup until there is a real clip that includes it.

    const combo=linkedFinish(events[index-1],event);
    const late=event.quarter>=4 && event.clock<=60 && Math.abs(event.score[0]-event.score[1])<=3;
    const priority=(details[0]?.priority??(combo?76:52))+(late?32:0)+(category==='horn'?50:0)+(decisive?100:0);
    const start=combo?index-1:index;
    entries.push({index,category,beat,details,priority,start});
  }
  const grouped=new Set(entries.filter(play=>play.start<play.index).map(play=>play.start));
  const ranked=entries.filter(play=>!grouped.has(play.index) ||
    !['steal','secondChance','block','stop'].includes(play.category)).sort((a,b)=>b.priority-a.priority||b.index-a.index);
  const diverse=ranked.filter((play,i)=>ranked.findIndex(other=>other.category===play.category)===i);
  return [...new Set([...diverse,...ranked])].slice(0,12).sort((a,b)=>a.index-b.index);
}

// Preserve every instructed possession, misses included. A highlight-only
// cut would make a call look more effective than it actually was.
export function calledPlays(events){
  return events.flatMap((event,index)=>{
    const c=event.court;
    if(!c?.active || !reviewedPlay(event))return [];
    const tactic=c.playCall??(event.side===0?c.offense:c.defense);
    return tactic?[{index,start:index,tactic}]:[];
  });
}

export function replayClip(events,index){
  const event=events[index],previous=events[index-1];
  const startClock=previous?.quarter===event.quarter?previous.clock:event.quarter>4?rules.overtime:rules.quarter;
  const score=[...event.score];
  score[event.side]-=event.points;
  const timeline=playTimeline(event,previous,startClock-event.clock,true);
  const inbound=previous?.quarter===event.quarter && previous.side!==event.side &&
    (previous.type==='make'||previous.court?.freeThrows?.at(-1));
  return {event,index:index+1,startClock,score,timeline,duration:timeline.at(-1).ms,mode:'REPLAY',
    clockStart:inbound ? .19*(event.court?.andOne ? .6 : 1) : 0,
    clockStop:event.type==='free'?(event.court?.andOne ? .54 : .68):1};
}
