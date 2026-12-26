import {signature} from './showcase.js';
import {benchRisk} from './call-report.js';
import {unanswered,responseRun} from './bench-signal.js';
import {command,rules} from "./game.js";
import {shotArrivalPhase} from "./choreography.js";

export const watchLabels={FAST:"빠른 진행",SMART:"하이라이트",CLUTCH:"클러치 관전"};
export const watchDescriptions={
  FAST:"첫 공격·주요 장면·작전 지시와 접전의 마지막 1분을 자세히 봅니다.",
  SMART:"덩크·블록·역전과 선수 기록 달성 순간을 앞뒤 플레이와 함께 봅니다.",
  CLUTCH:"1~3쿼터 마지막 30초, 4쿼터·연장 마지막 1분은 전 포제션 중계. 10점 차 이내 접전은 각각 1분·2분부터 봅니다."
};

export function isClutch(event){
  return event.clock<=(event.quarter<=3?30:60);
}
export function clutchBenchWindow(event){
  return event.quarter>=4 && event.clock>0 && event.clock<=60 &&
    Math.abs(event.score[0]-event.score[1])<=3;
}
// Recover the score at the boundary from the first play that reaches it.
// A basket exactly on the boundary counts; one finishing later does not.
export function superClutch(event,history){
  const threshold=event.quarter<=3?60:120;
  if(event.clock>threshold)return false;
  const crossing=history.find(e=>e.quarter===event.quarter && e.clock<=threshold);
  if(!crossing)return false;
  const score=[...crossing.score];
  if(crossing.clock<threshold)score[crossing.side]-=crossing.points;
  return Math.abs(score[0]-score[1])<=10;
}
const highlightNames={
  prepSecurity:["경기 준비 · 볼 운반 교대","Game plan · Ball handler"],prepSpacing:["경기 준비 · 슈터 투입","Game plan · Floor spacer"],
  prepInside:["경기 준비 · 골밑 공략","Game plan · Attack the paint"],
  prepSpark:["경기 준비 · 주전 휴식","Game plan · Starter rests"],
  prepBoards:["경기 준비 · 빅맨 투입","Game plan · Big checks in"],prepMatchup:["경기 준비 · 전담 수비","Game plan · Defensive matchup"],
  trialShot:["역할 실험 · 첫 슛","Role trial · First shot"],trialThree:["역할 실험 · 첫 3점 시도","Role trial · First three attempt"],
  tripleDouble:["트리플더블","Triple-double"],doubleDouble:["더블더블","Double-double"],
  dunk:["덩크","Dunk"],three:["3점슛","Three-pointer"],block:["블록","Block"],
  steal:["결정적 스틸","Key steal"],goAhead:["역전","Lead change"],tie:["동점","Game tied"],
  secondChance:["세컨드 찬스","Second chance"]
};
const careerStats={pts:["득점","points"],reb:["리바운드","rebounds"],ast:["어시스트","assists"],
  blk:["블록","blocks"],stl:["스틸","steals"]};
export function highlightLabel(highlight,language){
  const en=language==="en",index=en?1:0;
  if(highlight.kind==="careerMilestone"){
    const stat=careerStats[highlight.stat]?.[index]??"";
    const total=Number(highlight.value).toLocaleString(en?"en-US":"ko-KR");
    return en?`${total} career ${stat}`:`통산 ${total}${stat}`;
  }
  return highlightNames[highlight.kind]?.[index]??"";
}
// Scores describe the end of the possession. Free-throw points alone cannot turn
// a missed three or dunk into a made field goal.
const isTrialAttempt=item=>item.kind==="trialShot" || item.kind==="trialThree";
const recordRanks={careerMilestone:100,tripleDouble:98,doubleDouble:92};
// Blocked attempts and missed final free throws keep their original event
// type even when the offense recovers the live ball.
export function retainedBoard(event){
  return event?.type==='offReb' || (!!event?.rebounderId && event.reboundSide===event.side);
}
export function highlightDetails(event,next){
  const choices=(event.highlights??[]).filter(item=>Object.hasOwn(recordRanks,item.kind) || isTrialAttempt(item))
    .map(item=>({...item,priority:recordRanks[item.kind]??45}));
  const k=event.side,margin=event.score[k]-event.score[1-k],before=margin-event.points;
  const late=event.quarter>=4 && event.clock<=120 && Math.abs(margin)<=5;
  const linked=next?.quarter===event.quarter;
  const madeField=event.type==="make" || event.type==="free" && event.court?.andOne;
  const add=(kind,priority,defense=false)=>{
    choices.push({kind,priority,side:defense?1-k:k,playerId:defense?event.defenderId:event.playerId,
      name:defense?event.defenderName:event.name});
  };
  if(event.points>0 && before<0){
    if(margin>0)add("goAhead",late?90:68);
    if(margin===0)add("tie",late?88:66);
  }
  if(event.type==="block")add("block",late?83:65,true);
  if(event.type==="steal" && (late || linked && next.side!==k && next.points>0))
    add("steal",late?84:70,true);
  if(madeField && event.shotType==="dunk")add("dunk",late?81:72);
  if(madeField && event.shotType==="threePoint")add("three",late?79:54);
  if(retainedBoard(event) && linked && next.side===k && next.points>0){
    choices.push({kind:"secondChance",priority:50,side:k,playerId:event.rebounderId});
  }
  return choices.sort((a,b)=>b.priority-a.priority);
}
export function isHighlight(event,next){return highlightDetails(event,next).length>0;}
export function highlightIndex(events){
  let best=-1,priority=0;
  for(let index=0;index<events.length;index++){
    const candidate=highlightDetails(events[index],events[index+1])[0];
    // Preserve consecutive record milestones in chronological order.
    if(candidate && Object.hasOwn(recordRanks,candidate.kind))return index;
    if(candidate && candidate.priority>priority){best=index;priority=candidate.priority;}
  }
  return best;
}
function matchAfter(state){return state.match??state.lastMatch;}

// Select an actual expression of the team's style, including misses. No
// extra draws or saved counters: resuming mid-half picks the same sequence.
function styleSequence(e){
  const c=e.court;
  if(!c?.styleActive || e.quarter>4 || (e.type==='free'&&!c.andOne))return false;
  if(c.styleId==='press')return e.side===1;
  if(!e.shotType)return false;
  switch(c.styleId){
    case 'break':return true;
    case 'bench':return c.styleCrew?.includes(e.playerId);
    case 'ace':return c.styleAce===e.playerId || c.styleAce===e.assistId;
    case 'arc':return e.shotType==='threePoint';
    case 'motion':return !!e.assistId;
    case 'towers':return e.shotType!=='threePoint';
    default:return false;
  }
}

function rivalSequence(e){
  const id=e.court?.rivalStyle;
  if(!id || e.quarter>4 || (e.type==='free'&&!e.court.andOne))return false;
  if(id==='press')return e.side===0 && e.court.defense==='Full Court Press';
  if(e.side!==1||!e.shotType)return false;
  if(id==='spread')return e.shotType==='threePoint';
  if(id==='split')return e.shotType==='threePoint' && !!e.assistId;
  if(id==='swing'||id==='triangle')return !!e.assistId;
  if(id==='drive'||id==='showtime')return ['layup','inside','dunk'].includes(e.shotType);
  return true;
}

// Select from the play log, never a second random stream or a hidden counter.
// The first two possessions may belong to the same team after an offensive board.
function fastFeature(match,span,focusId){
  if(!match.events.some(e=>e.side!==match.events[0].side))return 0;
  const showcase=e=>e.side===0 && (e.type==="make" || e.court?.andOne) &&
    (e.playerId===focusId || signature(match.sides[0].find(p=>p.id===e.playerId),e.shotType));
  // Feature a mid-period sequence from each quarter after the opening two minutes.
  const sequence=e=>{
    if(e.quarter!==match.quarter || e.clock>rules.quarter-120 || e.quarter>4)return false;
    return e.type==="steal" || e.type==="block" || e.shotType==="dunk" && (e.type==="make" || e.court?.andOne);
  };
  const closeFinish=e=>e.quarter>=4 && e.clock<=60 &&
    (Math.abs(e.score[e.side]-e.score[1-e.side]-e.points)<=6 || Math.abs(e.score[0]-e.score[1])<=6);
  const closing=match.events.some(e=>e.quarter===match.quarter && closeFinish(e));
  const seenStar=match.events.some(showcase);
  const seenSequence=match.events.some(sequence);
  const firstQuarter=span[0].quarter<=2?1:3;
  const needRival=match.rivalStyle && !match.events.some(e=>e.quarter>=firstQuarter && rivalSequence(e));
  const needStyle=match.playedIdentity && !match.events.some(e=>e.quarter>=firstQuarter && styleSequence(e));
  return span.findIndex(e=>closing || closeFinish(e) ||
    needRival && rivalSequence(e) || needStyle && styleSequence(e) || !seenStar && showcase(e) || !seenSequence && sequence(e) ||
    e.highlights?.some(item=>Object.hasOwn(recordRanks,item.kind)));
}

// Look ahead without writing or consuming the real game's random state. Only the
// displayed boundary is committed, allowing a coach to change the next play.
export function planClip(before,mode,through=0,manual=false,reviewSides=[],stopAtClutchBench=false,stopAtRisk=false){
  const match=before.match;
  const prior=match.events.length;
  const continuous=manual || mode!=="CLUTCH" && prior<through ||
    mode==="CLUTCH" && (isClutch(match) || superClutch(match,match.events));
  const pendingSides=[0,1].filter(side=>reviewSides.includes(side) || match.playCalls?.[side] ||
    match.reviewPlans?.[side] || match.instructions?.[side]);
  const periodStart=mode==="CLUTCH" && match.last?.quarter!==match.quarter && match.clock>120;
  const lookahead=continuous || pendingSides.length || periodStart ? (mode==="SMART"?2:1)
    : mode==="FAST"?6:mode==="SMART"?22:12;
  let next=command(before,"step",{count:lookahead});
  const events=matchAfter(next).events.slice(prior);
  // A resumed game can be decided at the dead ball before another play occurs.
  if(!events.length && matchAfter(next).forfeitSide!=null)return {before,next,event:null,count:0};
  // Never elide a quarter-ending or game-ending play.
  const scoringRun=(e,i)=>mode!=="SMART" && (e.side===1 || mode==="FAST") && e.points>0 &&
    responseRun(unanswered(matchAfter(next).events,prior+i,e.side),e.points);
  const boundary=events.findIndex((e,i)=>stopAtRisk && benchRisk(matchAfter(next).events,prior+i) || scoringRun(e,i) || e.clock===0 || e.exits?.length || e.injuries?.length || stopAtClutchBench && clutchBenchWindow(e) || e.court?.previousCover || e.court?.rivalSwitch || e.court?.prepMoment || e.highlights?.some(isTrialAttempt));
  const span=boundary<0?events:events.slice(0,boundary+1);
  let count=continuous || pendingSides.length?1:span.length, detailed=continuous || periodStart || pendingSides.includes(span[0].side);
  let beat="";
  if(mode==="CLUTCH" && continuous)beat="클러치 포제션";
  if(mode==="SMART" && prior<through)beat=prior+1===through?"후속 플레이":"승부처";
  if(!continuous && mode==="FAST"){
    const pick=fastFeature(match,span,before.tactics.focusId);
    if(pick>=0){
      count=pick+1;
      detailed=true;
    }
  }else if(!continuous && mode==="SMART"){
    const featured=pendingSides.length?(isHighlight(span[0],span[1])?0:-1):highlightIndex(span);
    if(featured>=0){
      count=Math.max(1,featured);
      beat=featured===0?"승부처":"직전 플레이";
      through=prior+featured+2;
      detailed=true;
    }
  }else if(!continuous && mode==="CLUTCH"){
    const index=span.findIndex(e=>isClutch(e) || superClutch(e,matchAfter(next).events));
    if(index>=0){count=index+1;detailed=true;beat="클러치 포제션";}
  }
  const trialAttempt=span[count-1].highlights?.find(isTrialAttempt);
  const prep=span[count-1].court?.prepMoment;
  const benchFeature=trialAttempt??(prep && match.prep ? {
    kind:{boards:"prepBoards",matchup:"prepMatchup",security:"prepSecurity",spacing:"prepSpacing",inside:"prepInside",spark:"prepSpark"}[prep],side:0,playerId:match.prep.playerId,name:match.prep.playerName
  }:null);
  if(benchFeature || span[count-1].court?.previousCover || span[count-1].court?.rivalSwitch)detailed=true;
  const feature=mode!=="CLUTCH" && detailed && beat!=="직전 플레이"
    ? highlightDetails(span[count-1],mode==="SMART"?span[count]:null)[0] : null;
  const highlight=feature && Object.hasOwn(recordRanks,feature.kind) ? feature : (benchFeature??feature??null);
  const previousHighlight=mode==="SMART" && beat==="후속 플레이" && match.last?.quarter===span[0].quarter
    ? highlightDetails(match.last,span[0])[0]??null : null;
  if(count!==events.length)next=command(before,"step",{count});
  const end=matchAfter(next), event=end.events.at(-1);
  const previous=end.events.at(-2);
  const startClock=previous?.quarter===event.quarter?previous.clock:
    match.quarter===event.quarter?match.clock:event.quarter>4?rules.overtime:rules.quarter;
  const score=[...event.score];score[event.side]-=event.points;
  const elapsed=Math.max(0,startClock-event.clock);
  const clockStop=event.type==="free"?(event.court?.andOne?0.54:0.68):1;
  const clockStart=afterMadeBasket(event,previous) ? .19*(event.court?.andOne ? .60 : 1):0;
  // Keep the finish legible. Shorten the setup and response around a highlight
  // without speeding up the flight, manual possessions, calls or records.
  const context=mode==="SMART" && !manual && !pendingSides.length && !benchFeature &&
    (beat==="직전 플레이" || beat==="후속 플레이" && !highlight);
  const timeline=playTimeline(event,previous,elapsed,detailed,context);
  const duration=timeline.at(-1).ms;
  // Show the actual counterattack, even if the coach intervenes or it misses.
  if(mode==="FAST" && detailed && (event.type==="steal" || retainedBoard(event)))through=prior+count+1;
  if(mode==="SMART" && highlight && Object.hasOwn(recordRanks,highlight.kind))through=Math.max(through,prior+count+1);
  if(event.clock===0 || stopAtClutchBench && clutchBenchWindow(event))through=Math.min(through,prior+count);
  if(event.clock===0)beat="쿼터 종료 공격";
  if(count>1 && !beat && !detailed)beat="압축 중계";
  return {before,next,mode,through,beat,highlight,previousHighlight,clockStart,clockStop,index:prior+count,count,event,superClutch:mode==="CLUTCH" && superClutch(event,end.events),startClock,score,duration,detailed,timeline};
}

function afterMadeBasket(event,previous){
  return previous?.quarter===event.quarter && previous.side!==event.side &&
    (previous.type==="make" || previous.type==="free" && previous.court?.freeThrows?.at(-1)===true);
}
// Each knot is an existing courtFrame pose. Allocate wall time to the movement
// between those poses; a 21-second set must not produce a 4.6-second shot arc.
export function playTimeline(event,previous,gameSeconds,detailed,context=false){
  const knots=[{phase:0,ms:0}];
  const inbound=afterMadeBasket(event,previous);
  const crossing=previous?.quarter!==event.quarter || previous?.side!==event.side;
  const pace=Math.max(0,Math.min(1,gameSeconds/24));
  const fastBreak=event.court?.offense==="Run and Gun" || (event.court?.styleId==="break" && !event.court.playCall) ||
    (previous?.type==="steal" && previous.quarter===event.quarter && previous.side!==event.side);
  const approachScale=context ? .40 : detailed?1:.30, actionScale=detailed?1:.64;
  const andOne=!!event.court?.andOne;
  const free=event.type==="free";
  const fieldEnd=andOne ? .60 : 1;
  // Only a live rebound needs the second jump and pull-down. Leave the
  // release, rim and free-throw clocks intact, including a made and-one.
  const board=event.rebounderId && event.type!=="block";
  const boardMs=detailed ? 500 : 320;
  const add=(phase,milliseconds,scale=approachScale)=>{
    knots.push({phase,ms:knots.at(-1).ms+milliseconds*scale});
  };
  if(inbound){
    add(.065*fieldEnd,330);add(.12*fieldEnd,225);add(.19*fieldEnd,440);
  }
  if(!free || andOne){
    if(!inbound)add(.19*fieldEnd,crossing?550:320);
    // Full-court entries get time for dribbling from the backcourt; second
    // chances start in the existing half-court shape.
    add(.36*fieldEnd,crossing?(fastBreak?1020:1180+280*pace):360+230*pace);
    add(.54*fieldEnd,fastBreak?400:540+330*pace);
    // Give the late catch time to reach the set point. Keep release,
    // basket arrival and the overall clip duration on the original clock.
    const pickup=fastBreak?290:400+250*pace;
    if(event.assistId && event.court?.offense==="Pick and Roll" &&
        ["threePoint","midrange"].includes(event.shotType)){
      add(.65*fieldEnd,pickup*.59);
      add(.68*fieldEnd,pickup*.41);
    }else add(.68*fieldEnd,pickup);
    const flight=event.type==="block"?340:event.shotType==="threePoint"?760:
      event.shotType==="midrange"?580:event.shotType==="dunk"?275:event.shotType?380:280;
    add(.90*fieldEnd,flight,actionScale);
    add(fieldEnd,board && !free ? boardMs : event.rebounderId||event.type==="steal"?270:125,actionScale);
  }
  if(free){
    const start=andOne ? .60 : 0;
    const mark=p=>start+(1-start)*p;
    // For a shooting foul the live play ends before the recorded free throws.
    // An and-one already showed the drive and basket, so cut the lineup wait.
    add(mark(.36),andOne?160:650+250*pace);
    add(mark(.68),andOne?240:440+180*pace);
    const attempts=event.court?.freeThrows?.length||1;
    for(let i=1;i<=attempts;i++)add(shotArrivalPhase(event,i),610,actionScale);
    add(1,board?boardMs:115,actionScale);
  }
  return knots;
}
function interpolate(knots,from,to,value){
  if(value<=0)return 0;
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1],b=knots[i];
    if(value<=b[from]){
      const fraction=(value-a[from])/(b[from]-a[from]);
      return a[to]+(b[to]-a[to])*fraction;
    }
  }
  return knots.at(-1)[to];
}
export const progressAt=(clip,ms)=>interpolate(clip.timeline,"ms","phase",ms);
export const timeAt=(clip,phase)=>interpolate(clip.timeline,"phase","ms",phase);
export function moment(clip,progress){
  const t=Math.min(1,Math.max(0,progress));
  const event=clip.event;
  const score=[...clip.score];
  const throws=event.court?.freeThrows;
  if(event.type==="free" && Array.isArray(throws) && throws.length){
    const fieldPoints=event.points-throws.filter(Boolean).length;
    if(!event.court.andOne || t>=shotArrivalPhase(event))score[event.side]+=fieldPoints;
    throws.forEach((made,i)=>{
      const arrival=shotArrivalPhase(event,i+1);
      if(made && t+1e-9>=arrival)score[event.side]++;
    });
  }else if(t>=shotArrivalPhase(event))score[event.side]+=event.points;
  const clockStart=clip.clockStart??0;
  const clockStop=clip.clockStop??1;
  const at=phase=>clip.timeline?timeAt(clip,phase):phase;
  const live=Math.max(0,Math.min(1,(at(t)-at(clockStart))/(at(clockStop)-at(clockStart))));
  return {quarter:event.quarter,clock:Math.max(event.clock,
    Math.ceil(clip.startClock+(event.clock-clip.startClock)*live)),score:t===1?event.score:score};
}
export function matchKey(state){
  const m=state?.match;
  return m?[state.mode,state.team,state.season,state.games,state.rng,m.opponent,m.events.length,m.quarter,m.clock,...m.score].join("|"):"";
}
