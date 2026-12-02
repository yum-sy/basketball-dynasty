import {command,rules} from "./game.js";

export const watchLabels={FAST:"빠른 진행",SMART:"하이라이트",CLUTCH:"클러치 관전"};
export const watchDescriptions={
  FAST:"빠르게 경기 흐름을 봅니다.",
  SMART:"주요 장면과 직전 플레이를 이어 봅니다.",
  CLUTCH:"4쿼터와 연장전의 마지막 2분을 빠짐없이 봅니다."
};

export function isClutch(event){
  return event.quarter>=4 && event.clock<=120;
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
    mode==="CLUTCH" && match.quarter>=4 && match.clock<=120;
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
    const index=span.findIndex(isClutch);
    if(index>=0){count=index+1;detailed=true;}
  }
  if(count!==events.length)next=command(before,"step",{count});
  const end=matchAfter(next), event=end.events.at(-1);
  const previous=end.events.at(-2);
  const startClock=previous?.quarter===event.quarter?previous.clock:
    match.quarter===event.quarter?match.clock:event.quarter>4?rules.overtime:rules.quarter;
  const score=[...event.score];score[event.side]-=event.points;
  const elapsed=Math.max(0,startClock-event.clock);
  // The public game clock is stopped while free throws are taken. Extend a
  // clutch clip by that dead-ball interval instead of speeding up live time.
  const clockStop=event.type==="free"?(event.court?.andOne?0.54:0.68):1;
  const duration=detailed && mode==="CLUTCH" && isClutch(event) && !manual?Math.max(350,elapsed*1000/clockStop):
    detailed?Math.max(1250,Math.min(3200,elapsed*170)):mode==="FAST"?500:650;
  return {before,next,mode,through,clockStop,index:prior+count,count,event,startClock,score,duration,detailed};
}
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
  const live=Math.min(1,t/(clip.clockStop??1));
  return {quarter:event.quarter,clock:Math.max(event.clock,
    Math.ceil(clip.startClock+(event.clock-clip.startClock)*live)),score:t===1?event.score:score};
}
export function matchKey(state){
  const m=state?.match;
  return m?[state.mode,state.team,state.season,state.games,state.rng,m.opponent,m.events.length,m.quarter,m.clock,...m.score].join("|"):"";
}
