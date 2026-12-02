import {command,rules} from "./game.js";

export const watchLabels={FAST:"빠른 진행",SMART:"하이라이트",CLUTCH:"클러치 관전"};
export const watchDescriptions={
  FAST:"빠르게 경기 흐름을 봅니다.",
  SMART:"주요 장면과 직전 플레이를 이어 봅니다.",
  CLUTCH:"1~3쿼터 마지막 30초, 4쿼터·연장 마지막 1분을 봅니다. 1~3쿼터 1분 전, 4쿼터·연장 2분 전에 10점 차 이내면 그때부터 슈퍼 클러치로 봅니다."
};

export function isClutch(event){
  return event.clock<=(event.quarter<=3?30:60);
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
export function isHighlight(event){
  const before=[...event.score];
  before[event.side]-=event.points;
  const margin=score=>Math.sign(score[0]-score[1]);
  return event.type==="block" || event.type==="steal" || event.type==="offReb" ||
    event.points>=3 || event.shotType==="dunk" && event.points>0 ||
    isClutch(event) && event.points>0 && margin(before)!==margin(event.score) ||
    event.clock===0;
}
// Prefer a linked basketball action to an isolated basket in the same preview.
export function highlightIndex(events){
  const linked=events.findIndex((play,i)=>{
    const next=events[i+1];
    if(isClutch(play) && isHighlight(play)) return true;
    if(!next || next.quarter!==play.quarter) return false;
    const finishesAttack=!!next.shotType || next.type==="free";
    if(play.type==="offReb") return next.side===play.side && finishesAttack;
    if(play.type==="steal" || play.type==="block") return finishesAttack &&
      (next.side!==play.side || play.type==="block" && next.side===play.reboundSide);
    return false;
  });
  return linked>=0?linked:events.findIndex(isHighlight);
}
function matchAfter(state){return state.match??state.lastMatch;}

// Look ahead without writing or consuming the real game's random state. Only the
// displayed boundary is committed, allowing a coach to change the next play.
export function planClip(before,mode,through=0,manual=false,reviewSides=[]){
  const match=before.match;
  const prior=match.events.length;
  const continuous=manual || mode==="SMART" && prior<through ||
    mode==="CLUTCH" && (isClutch(match) || superClutch(match,match.events));
  const lookahead=continuous || reviewSides.length?1:mode==="FAST"?5:12;
  let next=command(before,"step",{count:lookahead});
  const events=matchAfter(next).events.slice(prior);
  // Never elide a quarter-ending or game-ending play.
  const horn=events.findIndex(e=>e.clock===0);
  const span=horn<0?events:events.slice(0,horn+1);
  let count=span.length, detailed=continuous || reviewSides.includes(span[0].side);
  if(!continuous && mode==="SMART"){
    const featured=highlightIndex(span);
    if(featured>=0){
      count=Math.max(1,featured);
      through=prior+(horn<0?featured+2:Math.min(span.length,featured+2));
      detailed=true;
    }
  }else if(!continuous && mode==="CLUTCH"){
    const index=span.findIndex(e=>isClutch(e) || superClutch(e,matchAfter(next).events));
    if(index>=0){count=index+1;detailed=true;}
  }
  if(count!==events.length)next=command(before,"step",{count});
  const end=matchAfter(next), event=end.events.at(-1);
  const previous=end.events.at(-2);
  const startClock=previous?.quarter===event.quarter?previous.clock:
    match.quarter===event.quarter?match.clock:event.quarter>4?rules.overtime:rules.quarter;
  const score=[...event.score];score[event.side]-=event.points;
  const elapsed=Math.max(0,startClock-event.clock);
  const clockStop=event.type==="free"?(event.court?.andOne?0.54:0.68):1;
  const clockStart=afterMadeBasket(event,previous) ? .19*(event.court?.andOne ? .60 : 1):0;
  const timeline=playTimeline(event,previous,elapsed,detailed);
  const duration=timeline.at(-1).ms;
  return {before,next,mode,through,clockStart,clockStop,index:prior+count,count,event,superClutch:mode==="CLUTCH" && superClutch(event,end.events),startClock,score,duration,detailed,timeline};
}

function afterMadeBasket(event,previous){
  return previous?.quarter===event.quarter && previous.side!==event.side &&
    (previous.type==="make" || previous.type==="free" && previous.court?.freeThrows?.at(-1)===true);
}
// Each knot is an existing courtFrame pose. Allocate wall time to the movement
// between those poses; a 21-second set must not produce a 4.6-second shot arc.
export function playTimeline(event,previous,gameSeconds,detailed){
  const knots=[{phase:0,ms:0}];
  const inbound=afterMadeBasket(event,previous);
  const crossing=previous?.quarter!==event.quarter || previous?.side!==event.side;
  const pace=Math.max(0,Math.min(1,gameSeconds/24));
  const fastBreak=event.court?.offense==="Run and Gun" || previous?.type==="steal";
  const approachScale=detailed?1:.30, actionScale=detailed?1:.64;
  const andOne=!!event.court?.andOne;
  const free=event.type==="free";
  const fieldEnd=andOne ? .60 : 1;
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
    add(.68*fieldEnd,fastBreak?290:400+250*pace);
    const flight=event.type==="block"?340:event.shotType==="threePoint"?760:
      event.shotType==="midrange"?580:event.shotType==="dunk"?275:event.shotType?380:280;
    add(.90*fieldEnd,flight,actionScale);
    add(fieldEnd,event.rebounderId||event.type==="steal"?270:125,actionScale);
  }
  if(free){
    const start=andOne ? .60 : 0;
    const mark=p=>start+(1-start)*p;
    // For a shooting foul the live play ends before the recorded free throws.
    // An and-one already showed the drive and basket, so cut the lineup wait.
    add(mark(.36),andOne?160:650+250*pace);
    add(mark(.68),andOne?240:440+180*pace);
    const attempts=event.court?.freeThrows?.length||1;
    for(let i=1;i<=attempts;i++)add(mark(.68+.22*i/attempts),610,actionScale);
    add(1,event.rebounderId?245:115,actionScale);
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
    const setup=event.court.andOne?0.60:0;
    const fieldPoints=event.points-throws.filter(Boolean).length;
    if(t>=setup*.90)score[event.side]+=fieldPoints;
    throws.forEach((made,i)=>{
      const arrival=setup+(1-setup)*(.68+.22*(i+1)/throws.length);
      if(made && t+1e-9>=arrival)score[event.side]++;
    });
  }else if(t>=.90)score[event.side]+=event.points;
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
