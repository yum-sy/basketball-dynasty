// Cue phases belong to the one possession on screen. Compressed possessions
// before it have already changed the scoreboard and must stay silent.
import {courtFrame,dribbleTroughs} from "./choreography.js";
import {highlightDetails,moment} from "./watch-playback.js";

function recordPhase(clip,feature,makes){
  const {event}=clip;
  const end=clip.next?.match??clip.next?.lastMatch;
  const id=feature.playerId;
  const box=end?.box?.[feature.side]?.[id];
  if(feature.stat==="reb" || !feature.stat && id===event.rebounderId)return 1;
  if(feature.stat==="stl" || !feature.stat && event.type==="steal")return .85;
  if(feature.stat==="blk" || !feature.stat && event.type==="block")return .90;
  if(!makes.length)return 1;
  if(id===event.assistId)return makes[0].phase;
  if(id!==event.playerId || !box)return makes.at(-1).phase;
  let threshold=10;
  if(feature.kind==="careerMilestone"){
    const player=end.sides[feature.side].find(p=>p.id===id);
    const career=clip.before?.records?.[player?.identityId]?.pts??0;
    threshold=feature.value-career;
  }
  const priorPoints=box.pts-event.points;
  return (makes.find(make=>priorPoints+make.points>=threshold)??makes.at(-1)).phase;
}

function cheerPhase(clip,feature,makes){
  const {event,score}=clip;
  switch(feature.kind){
    case "careerMilestone":case "tripleDouble":case "doubleDouble":
      return recordPhase(clip,feature,makes);
    case "goAhead":case "tie":{
      const deficit=score[1-event.side]-score[event.side];
      const needed=feature.kind==="tie"?deficit:deficit+1;
      return makes.find(make=>make.points>=needed)?.phase;
    }
    case "steal":return .85;
    case "secondChance":return 1;
    case "block":return .90;
    case "three":case "dunk":return makes[0]?.phase;
  }
}

export function broadcastSoundCues(clip,previousEvent){
  const {event}=clip, cues=[];
  const add=(phase,name)=>cues.push({phase,name});
  const field=event.court?.andOne ? .60 : 1;
  const live=event.type!=="free" || field!==1;
  const samePeriod=previousEvent && previousEvent.quarter===event.quarter;
  const afterSteal=samePeriod && previousEvent.type==="steal" && previousEvent.side!==event.side;
  const transition=event.court?.offense==="Run and Gun" || afterSteal || (event.court?.styleId==="break" && !event.court.playCall);
  const drive=["inside","layup","dunk"].includes(event.shotType);

  if(live){
    if(transition || drive){
      // Even at a bounce trough the ball can be gathered for a pass or shot.
      for(const t of dribbleTroughs){
        if(!transition && t<.36)continue;
        const phase=t*field;
        const pose=courtFrame(event,phase,previousEvent);
        if(pose.holder?.side===event.side && pose.ball.z<=.03 && ["advance","set"].includes(pose.phase)){
          const texture=transition && (!drive || pose.phase==="advance") ? "transition" : "drive";
          cues.push({phase,name:"dribble",texture});
        }
      }
    }
    if(clip.index%4===1)add(.52*field,"sneaker");
  }

  const makes=[];
  let points=0;
  for(const {phase} of clip.timeline){
    const shown=moment(clip,phase).score[event.side]-clip.score[event.side];
    if(shown>points){
      makes.push({phase,points:shown});
      add(phase,"net");
      points=shown;
    }
  }
  // A board assignment or a trial miss can warrant a camera cut but no roar.
  // SMART also knows about linked steals/rebounds from its lookahead.
  const candidates=highlightDetails(event);
  if(clip.highlight)candidates.push(clip.highlight);
  const reactions=candidates.map(feature=>cheerPhase(clip,feature,makes)).filter(Number.isFinite);
  if(makes.length){
    // A late basket from a tied score takes the lead, including a winning FT.
    const breaksLateTie=event.quarter>=4 && event.clock<=120 && clip.score[0]===clip.score[1];
    const afterOffensiveBoard=samePeriod && previousEvent.type==="offReb" && previousEvent.side===event.side;
    const conversion=clip.mode!=="SMART" && (afterSteal || afterOffensiveBoard);
    if(breaksLateTie || conversion)reactions.push(makes[0].phase);
  }
  if(reactions.length)add(Math.min(...reactions),"crowd");
  if(event.clock===0)add(clip.clockStop??1,"buzzer");
  return cues.sort((a,b)=>a.phase-b.phase);
}
