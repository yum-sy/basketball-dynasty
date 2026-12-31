import {focusPreview} from './focus-preview.js';
import {storyPlays} from './team-story.js';
import {formDecision} from './form-swap.js';
import {matchupForm} from './playbook-form.js';
import {atBoundary} from './coach-queue.js';
import {towerFilm} from './tower-film.js';
import {towerStory,towerTwist} from './tower-story.js';
import {planName,secondPlan,answerTo} from './dynasty.js';
import {rivalReport} from './tower-report.js';
import {scouting} from './run-plan.js';
import {viewedMatch,playCaption,courtNames,oppositionRead,executionPath} from './broadcast-read.js';
import {preferencesView} from './preferences-ui.js';
import {choices as optionValues,setPref,migratePrefs,newClubPrefs,resetPrefs,showIntro,markIntroSeen,pulse} from './preferences.js';
import {pref} from './preferences.js';
import {callReport,benchRisk,reviewedPlay,callSource,boostLabel,recentInstruction,shotLabel} from './call-report.js';
import './broadcast.css';
import './call-receipt.css';
import './roster-desk.css';
import {stars,orderedRoster,toggleStar,rosterMetrics,getPresets,savePreset} from './roster-desk.js';
import './coach-board.css';
import './office-focus.css';
import './office-pace.css';
import {requests,rememberOffice,newRequests} from './office-inbox.js';
import {filmLink,filmContent} from './film-room-ui.js';
import {pairPanel} from './season-pair-ui.js';
import {seasonPairs} from './season-pair.js';
import {growthPick} from './reward-scout.js';
import {coachStyle} from './coach-career.js';
import {careerDesk} from './coach-career-ui.js';
import './coach-career.css';
import {routeCall,tacticsBoard,trophyRoom} from './coach-board.js';
import {venueFloor} from './showcase.js';
import {ceremony,clubHall,liftCup} from './showcase-ui.js';
import {identities,identityFit} from './identity.js';
import {identityPlan} from './identity-plan.js';
import {runNotes,routeDesk,towerBook,runStrip,identityDesk,scoutDesk,seasonRace,identityLine,identityEvidence,styleScout} from './run-ui.js';
import {legacyPanel,legacyRewardNote,previousRun} from './legacy-ui.js';
import {challengeLine,liveGoal,rewardGoal,recruitHint} from './goal-ui.js';
import {gameGoal,bonusPick,spotlight,entryBands,entryFloor} from './tower-goals.js';
import './tower-gate.css';
import {openReel,paintBeat} from "./reel-ui.js";
import {storyBeat} from "./broadcast-reel.js";
import {openingClass,openingImpact} from "./opening-class.js";
import {fitNames,lineupFit} from "./lineup-fit.js";
import {farewellBook,memoryBook,seasonBanner,playerMemories,gameMemory} from "./memory-ui.js";
import "./club-board.css";
import {allStarBreakReport,halfSeasonTarget} from "./all-star-break.js";
import {openingRecruitment,recoveryPreview} from "./squad-preview.js";
import {getRematchNote} from "./rematch.js";
import {canRest,benchCoverage,wonMatch} from "./match.js";
import {investmentBoard,investmentEffect} from "./investment-ui.js";
import {readCounter} from "./ai.js";
import {projectedFatigue,available} from "./health.js";
import {projectedMinutes} from "./rotation-strategy.js";
import {trialKeepOptions} from "./role-trial.js";
import {matchBrief} from "./match-prep.js";
import "./career-decisions.css";
import {getRelationship,plannedRoleMinutes} from "./club-relationship.js";
import {getClubIssue} from "./club-issues.js";
import {runReport,readBenchSignal,responseRun} from "./bench-signal.js";
import {gachaBalance} from "../data/balance.js";
import {economy} from '../data/economy.js';
import {legendGrade} from './legend-rosters.js';
import {careerPlayoffResult} from './league.js';
import "./select-picker.js";
import "./match-ui.css";
import "./roster-ui.css";
import {rotationSlots,rosterAssignments,autoAssignments} from "./roster-plan.js";
import {decisionEffect} from "./events.js";
import "./gacha.css";
import "./management-ui.css";
import {ratingMeter,ratingLegend,inspectRating} from "./rating-meter.js";
import {attributeCeiling} from "./training-caps.js";
import {renderTraining,updateTraining,completedTraining} from "./training-ui.js";
import {reserveOption,callAdvice,spaceRead} from './call-context.js';
import {callIcon} from './play-icons.js';
import {highlightDetails,highlightLabel,watchLabels,watchDescriptions,clutchBenchWindow,planClip,moment,progressAt,timeAt,matchKey} from "./watch-playback.js";
import {getLanguage,setLanguage,localize,translateTree} from "./i18n.js";
import { playerNameMatches } from "./game-locale.js";
import { futureCommitments, currentTax, fanMetrics, gamePayroll, gameCostChange, recruitmentBudget } from "./finance.js";
import {
  modeName,
  phaseName,
  versionName,
  screens,
  cities,
  attrNames,
  tacticLabels,
} from "./ko.js";
import {
  createGame, matchupTotals, practiceForecast, individualForecast, rewardTraining, rewardOffers, rewardExchangeTargets, exchangeStrengths, exchangePreview,
  command,
  ranking,
  salaryFor,
  initialContractYears,
  rules,
  recruitmentOptions,
  inheritancePreview,
} from "./game.js";
import * as data from "./data.js";
import { franchiseMilestones } from "./milestones.js";
import { specialOptions } from "./special.js";
import { lastSavedAt, usedBackup, load, save, exportSave, importSave } from "./storage.js";
import {broadcastSoundCues} from "./broadcast-sound.js";
import { resetVolume, playSound, stopCourtSounds, getVolume, setVolume, setMusicScene } from "./audio.js";
import {paintReward} from "./reward-art.js";
import { arena, portrait, badge, capsuleDial, capsuleMachine } from "./art.js";

// These native actions also originate in dialogs and dynamically rendered screens.
for(const type of ["contextmenu","selectstart","copy","cut","paste","dragstart","dragover","drop","gesturestart","gesturechange"]){
  document.addEventListener(type,event=>event.preventDefault(),{capture:true,passive:false});
}
document.addEventListener("wheel",event=>{
  if(event.ctrlKey || event.metaKey)event.preventDefault();
},{capture:true,passive:false});
document.addEventListener("keydown",event=>{
  if((event.ctrlKey || event.metaKey) && ["+","=","-","_","0","a","c","x","v"].includes(event.key.toLowerCase())){
    event.preventDefault();
  }
},true);
document.addEventListener("select",event=>{
  const field=event.target;
  if((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) &&
    field.selectionStart!==null && field.selectionStart!==field.selectionEnd){
    field.setSelectionRange(field.selectionEnd,field.selectionEnd);
  }
},true);

function periodLabel(quarter) {
  const korean = getLanguage() === "ko";
  if (quarter > 4) return (korean ? "연장 " : "OT ") + (quarter - 4);
  return korean ? quarter + "쿼터" : "Q" + quarter;
}

const $ = (id) => document.getElementById(id);
const h = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const num = (value) =>
  value != null && value !== "" && Number.isFinite(Number(value))
    ? Number(value).toLocaleString(getLanguage()==="en"?"en-US":"ko-KR", { maximumFractionDigits: 2 })
    : "—";
const teamLabel = (t) => cities[t] ?? String(t ?? "—");
const select = (values, selected, labels = {}) =>
  values
    .map(
      (v) =>
        `<option value="${h(v)}" ${v === selected ? "selected" : ""}>${h(labels[v] ?? v)}</option>`,
    )
    .join("");
const btn = (act, text, style = "", attrs = "") =>
  `<button type="button" data-act="${h(act)}" class="${style}" ${attrs}>${text}</button>`;
const field = (title, id, options) =>
  `<label class="field">${h(title)}<select id="${id}">${options}</select></label>`;
const panel = (title, body, cls = "") =>
  `<section class="panel ${cls}"><h2>${h(title)}</h2>${body}</section>`;
const metric = (label, value) =>
  `<div class="metric"><small>${h(label)}</small><b>${h(value)}</b></div>`;
const list = (label, value) =>
  `<div class="lineItem"><span>${h(label)}</span><b>${h(value)}</b></div>`;
const link = (page, label) =>
  `<a class="button" href="#${state.mode}/${page}">${h(label)}</a>`;
const pending = () => state?.pending?.length || 0;
let playOnArrival = false, tipoffOnArrival=null;
let state = null,
  saves = {},
  page = "home",
  busy = false,
  toastTimer,
  watch = "FAST",
  filters = [],
  machine = "general",
  machineTeam = "",
  probSearch = "",
  slot = "normal",
  probPage = 0,
  rewardOddsChoice = "draw",
  probView = "identity",
  oddsCache = null;
let watching=false, clip=null, clipTime=0, clipThrough=0, frameId=null, lastFrame=null;
let resumeKey="", checkpointSecond=-1;
let quickSelection=null, pauseGeneration=0, tacticReview=[];
const courts=new Map();
const camera={};
let sidelineCue=null;
function startSidelineCue(kind){
  sidelineCue={kind,start:performance.now()};
  scheduleCourts();
}
function courtCue(canvas,time){
  if(!sidelineCue)return null;
  const timeout=sidelineCue.kind==="timeout";
  if(timeout ? canvas.dataset.arena!=="timeout" : canvas.dataset.arena!=="match")return null;
  const progress=Math.max(0,Math.min(1,(time-sidelineCue.start)/(timeout?1450:1800)));
  return {kind:sidelineCue.kind,progress:reduced && timeout?1:progress};
}
let autoBench=false;
const lastBenchPeriod={};
try {
  for(const mode of ["career","legendary"])lastBenchPeriod[mode]=localStorage.getItem("bd-bench-period-"+mode);
} catch {}
const systemMotion=matchMedia("(prefers-reduced-motion: reduce)");
let reduced=systemMotion.matches, motionOverride=false;
try {
  const preference=localStorage.getItem("bd-reduced");
  motionOverride=preference==="0" || preference==="1";
  if(motionOverride)reduced=preference==="1";
} catch {}
systemMotion.addEventListener("change",({matches})=>{
  if(motionOverride)return;
  reduced=matches;
  document.body.classList.toggle("reduced",reduced);
  if($("reduced"))$("reduced").checked=reduced;
});
document.body.classList.toggle("reduced", reduced);
const isCareer = () => state?.mode === "career";
function toast(message) {
  const target = $("modal").open ? $("dialogStatus") : $("toast");
  target.textContent = localize(String(message));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    target.textContent = "";
  }, 2400);
}
function modal(title, html) {
  stop();
  $("dialogStatus").textContent = "";
  $("dialogtitle").textContent = title;
  $("dialogbody").innerHTML = html;
  const play = document.querySelector('[data-act="play"]');
  if (play) play.textContent = localize("▶ 관전");
  if (!$("modal").open) $("modal").showModal();
  translateTree($("modal"));
  art($("dialogbody"));
}
$("modal").addEventListener("close",()=>{
  if($("modal").open)return;
  if(sidelineCue?.kind==="timeout")sidelineCue=null;
  if($("modal").hasAttribute("data-coach-on-close")){
    $("modal").removeAttribute("data-coach-on-close");
    if(state?.match && page==="match"){
      startSidelineCue("instruction");
      for(const view of courts.values())view.dirty=true;
    }
  }
});
function close() {
  if ($("modal").open) $("modal").close();
}
let nameCache;
function courtOptions(live){
  if(!live||!state)return {};
  const mode=state.mode;
  const sides=(state.match??state.lastMatch)?.sides;
  if(!nameCache || nameCache.sides!==sides || nameCache.lang!==getLanguage())
    nameCache={sides,lang:getLanguage(),label:courtNames(sides,localize)};
  return {lensMode:pref('camera',mode),routes:pref('routes',mode),names:pref('names',mode),
    effects:pref('highlights',mode),playerName:nameCache.label};
}
function rememberPlayback() {
  if(page!=="match" || !state?.match)return;
  const current=clip?.before===state?clip:null;
  if(!current && !tacticReview.length)return;
  try{
    const bookmark=JSON.stringify({
      key:matchKey(state),mode:current?.mode??watch,previousThrough:current?.previousThrough??0,
      pending:current?.pending,position:current?progressAt(current,clipTime):0,index:current?.index??null,reviewSides:tacticReview,stopAtBench:current?.stopAtBench??false,stopAtRisk:current?.stopAtRisk??false
    });
    sessionStorage.setItem("bd-watch-"+state.mode,bookmark);
    localStorage.setItem("bd-resume-"+state.mode,bookmark);
  }catch{}
}
function stop(){
  stopCourtSounds();
  pausePlayback();
}
function pausePlayback(){
  pauseGeneration++;
  quickSelection=null;
  watching=false;
  lastFrame=null;
  rememberPlayback();
}
function clearPlayback(){
  tacticReview=[];
  clip=null;clipTime=0;clipThrough=0;resumeKey="";lastFrame=null;checkpointSecond=-1;
}
// The match checkpoint can precede the visible scoreboard by many possessions.
// Rebuild only the bookmarked frame; previewing it must not start or commit play.
function savedFrame(s){
  const key=matchKey(s);
  for(const [area,prefix] of [["sessionStorage","bd-watch-"],["localStorage","bd-resume-"]]){
    try{
      const stored=JSON.parse(window[area].getItem(prefix+s.mode));
      if(stored?.key!==key||!Object.hasOwn(watchLabels,stored.mode))continue;
      const review=[0,1].filter(side=>Array.isArray(stored.reviewSides)&&stored.reviewSides.includes(side));
      if(stored.index===null)return {review};
      const through=stored.previousThrough??0;
      const saved=planClip(s,stored.mode,through,false,review,stored.stopAtBench===true,stored.stopAtRisk===true);
      if(!saved.event||saved.index!==stored.index)continue;
      saved.stopAtRisk=stored.stopAtRisk===true;
      saved.stopAtBench=stored.stopAtBench===true;
      saved.previousThrough=through;
      let phase=stored.position;
      if(!Number.isFinite(phase)){
        // Older releases stored elapsed milliseconds on a linear clock.
        const seconds=saved.startClock-saved.event.clock;
        const oldDuration=saved.detailed && saved.mode==="CLUTCH" && saved.event.quarter>=4 && saved.event.clock<=120
          ?Math.max(350,seconds*1000/saved.clockStop):saved.detailed?Math.max(1250,Math.min(3200,seconds*170)):saved.mode==="FAST"?500:650;
        phase=Math.max(0,Number(stored.elapsed)||0)/oldDuration;
      }
      const elapsed=timeAt(saved,Math.min(1,Math.max(0,phase)));
      saved.soundProgress=progressAt(saved,elapsed);
      return {review,saved,elapsed,pending:stored.pending};
    }catch{/* A stale tab must not mask a valid local bookmark. */}
  }
  return {review:[]};
}
function restorePlayback(){
  if(!state?.match || page!=="match")return;
  const key=matchKey(state);
  if(clip?.before===state || resumeKey===key)return;
  clearPlayback();resumeKey=key;
  const {review,saved,elapsed,pending}=savedFrame(state);
  tacticReview=review;
  if(!saved)return;
  if(pending && saved.next.match){
    try{atBoundary(saved.next,pending);saved.pending=pending;}
    catch{/* The saved play remains usable after a playbook change. */}
  }
  clip=saved;clipTime=elapsed;clipThrough=watch===clip.mode?clip.through:0;
  prepareCourt();
}
function go(to) {
  close();
  stop();
  if (location.hash === `#${to}`) route();
  else location.hash = to;
}
function read(id, fallback = "") {
  return $(id)?.value ?? fallback;
}
function frameCourts(time){
  frameId=null;
  if(document.hidden){lastFrame=null;return;}
  for(const canvas of courts.keys())if(!canvas.isConnected)courts.delete(canvas);
  if(!courts.size)return;
  if(clip?.before!==state)clip=null;
  const visible=[...courts.values()].some(v=>v.visible);
  if(!visible){lastFrame=null;return;}
  if(watching && clip && page==="match"){
    if(lastFrame!==null)clipTime+=Math.max(0,time-lastFrame)*pref("speed",state.mode);
    lastFrame=time;
    const second=Math.floor(clipTime/1000);
    if(second!==checkpointSecond){checkpointSecond=second;rememberPlayback();}
  }
  if(sidelineCue?.kind==="instruction" && time-sidelineCue.start>=1800){
    sidelineCue=null;
    for(const view of courts.values())view.dirty=true;
  }
  const progress=clip?progressAt(clip,clipTime):1;
  for(const [canvas,view] of courts){
    if(!view.visible)continue;
    const live=canvas.dataset.arena==="match";
    const active=live && clip && clip.before===state;
    const cue=courtCue(canvas,time);
    if(!view.dirty && !(active && progress===1) && time-view.painted<((active && watching || cue) && !reduced?30:160))continue;
    view.painted=time;
    if(active)paintScore(canvas.closest(".live-match"),progress);
    if(!reduced || view.dirty || active && watching){
      const cutaway=active && clip.cutaway && !reduced && clipTime>=clip.duration+550;
      const replayAt=cutaway ? .38+.62*Math.min(1,(clipTime-clip.duration-550)/2100) : 0;
      const badge=live&&canvas.parentElement.querySelector(".instantBadge");
      if(badge)badge.hidden=!cutaway;
      arena(canvas,active?clip.court:live || cue?state?.match:null,cutaway?replayAt:active?progress:1,
        {...courtOptions(live),replay:!!cutaway,time,floor:venueFloor(state),colors:uniforms(),reducedMotion:reduced,camera:live?camera:view.camera,sideline:cue});
      view.dirty=false;
    }
  }
  // Let the scorer or record holder register before cutting to the next play.
  if(watching && clip && clipTime>=clip.duration+(clip.event.exits?.length?1800:clip.responseWindow?2200:clip.hold??0) && !writingGame)void finishClip(true);
  if(!reduced || watching || sidelineCue?.kind==="instruction")scheduleCourts();
}
function scheduleCourts(){if(frameId===null&&!document.hidden)frameId=requestAnimationFrame(frameCourts);}
const courtResize = new ResizeObserver(entries => {
  for (const {target} of entries) {
    const view = courts.get(target);
    if (view) view.dirty = true;
  }
  scheduleCourts();
});
const courtObserver=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    const view=courts.get(target);if(view){view.visible=isIntersecting;view.dirty=true;}
    if(!target.isConnected)courtObserver.unobserve(target);
  }
  scheduleCourts();
});
function emitClipSounds(current,progress,instant=false){
  // A jump to the result has no dribbling or shoe movement. Slow frames
  // crossing several contacts should not stack identical voices at one instant.
  const pending=new Map();
  for(const cue of current.sounds){
    if(cue.phase<=(current.soundProgress??0) || cue.phase>progress)continue;
    if(instant && (cue.name==="dribble" || cue.name==="sneaker"))continue;
    pending.set(cue.name,cue.texture);
  }
  for(const [name,texture] of pending)playSound(name,texture);
  current.soundProgress=progress;
}
function paintScore(root,progress){
  if(!root||!clip)return;
  const v=moment(clip,progress), score=root.querySelector(".score");
  clip.court.clock=v.clock;clip.court.score=v.score;
  if(watching && progress>(clip.soundProgress??0)){
    emitClipSounds(clip,progress);
  }
  root.dataset.watchDetailed=String(clip.detailed);
  root.dataset.watchSide=String(clip.event.side);
  root.dataset.watchEvent=String(clip.index);
  root.dataset.watchProgress=progress.toFixed(3);
  root.dataset.watchQuarter=String(v.quarter);
  root.dataset.watchClock=String(v.clock);
  const write=(node,value)=>{if(node && node.textContent!==value)node.textContent=value;};
  write(root.querySelector(".watch-mode"),localize(clip.superClutch?"슈퍼 클러치":watchLabels[watch]));
  score.classList.toggle("lastShot",v.clock<=24 && v.quarter>=4 && Math.abs(v.score[0]-v.score[1])<=5);
  const points=score.querySelectorAll("b");
  write(points[0],num(v.score[0]));write(points[1],num(v.score[1]));
  write(score.querySelector("small"),periodLabel(v.quarter));
  write(score.querySelector("strong"),clockLabel(v.clock));
  const shotClock=clip.event.court?.shotClock;
  if(Number.isFinite(shotClock)){
    const remaining=Math.max(0,Math.min(v.clock,shotClock-(clip.startClock-v.clock)));
    const atLine=clip.event.type==="free" && progress>=clip.clockStop;
    const scored=v.score[clip.event.side]>clip.score[clip.event.side];
    const expired=scored || progress>=1 || (clip.event.rebounderId && progress>=.9) ||
      (clip.event.type==="steal" && progress>=.85);
    write(root.querySelector("[data-shot-clock]"),atLine?rosterText("자유투","FT"):
      expired?"—":num(remaining)+rosterText("초","s"));
  }
  paintBeat(root,clip,progress,uniforms());
  const settled=progress>=1 || progress>=.9 && clip.event.type!=="free" &&
    ["dunk","three","goAhead","tie"].includes(clip.highlight?.kind);
  const decisive=settled && ["horn","lead","tie"].includes(clip.story?.kind);
  score.classList.toggle("climax",!!decisive && !reduced);
  const feature=settled?clip.highlight:progress<.36 && !reviewedPlay(clip.event)?clip.previousHighlight:null;
  const bench=clip.event.court?.benchOffense;
  const combo=clip.fitLabel;
  const court=clip.event.court;
  const called=court?.playCall??(reviewedPlay(clip.event)?(clip.event.side===0?court.offense:court.defense):null);
  const opposition=called || court.previousCover?oppositionRead(clip.event,rosterText):"";
  const title=opposition || (called?localize(tacticLabels[called]??called):"");
  const beat=feature?highlightLabel(feature,getLanguage()):called&&progress>=.24?title:bench?rosterText("벤치 · ","Bench · ")+localize(tacticLabels[clip.event.court.offense]??clip.event.court.offense):localize(clip.beat??"");
  const player=feature && (feature.name??clip.court.sides?.[feature.side]?.find(p=>p.id===feature.playerId)?.name);
  write(root.querySelector("[data-watch-beat]"),combo && !called && progress<.65?clip.fitLabel:beat);
  let call=player?localize(player):broadcastCall(clip.event,progress,clip.court.events.at(-2));
  if(feature?.kind==="trialShot" || feature?.kind==="trialThree"){
    const attempt=settled?clip.event:clip.court.events.at(-2);
    call+=" · "+(attempt?.type==="make" || attempt?.court?.andOne ? rosterText("성공","Made") : rosterText("실패","Missed"));
  }
  if(progress>=1 && called){
    const report=callReport(clip.event,clip.court.sides,rosterText);
    write(root.querySelector("[data-watch-beat]"),title);
    call=[executionPath(clip.event,report,rosterText),report.result].filter(Boolean).join(" → ");
  }
  if(progress>=1){
    call=exitCall(clip.event) || call;
    if(clip.event.exits?.length){
      const counts=score.querySelector("[data-court-count]");
      const lines=(clip.next.match??clip.next.lastMatch).active;
      write(counts,courtCountLabel(lines));
      counts.hidden=!counts.textContent;
    }
  }
  if(!settled && !feature && (!called || court.rivalSwitch)){
    if(court.rivalSwitch && progress<.68){
      const n=clip.court.bossTier===15?4:5;
      write(root.querySelector("[data-watch-beat]"),rosterText("상대 전환","Rival switch"));
      call=planName(court.rivalPlan,rosterText)+" · "+rosterText("최근 "+n+"회 "+court.stalled+"점",court.stalled+" PTS in "+n);
    }else if(court.rivalPlan){
      write(root.querySelector("[data-watch-beat]"),planName(court.rivalPlan,rosterText));
    }else if(court.rivalRead && !clip.court.events.slice(0,-1).findLast(e=>e.side===0)?.court?.rivalRead){
      write(root.querySelector("[data-watch-beat]"),rosterText("반복 공격 간파","Play read"));
    }
  }
  if(!feature && !called && !bench && !court.rivalPlan && !court.rivalRead && !combo && progress<.48){
    if(clip.dateline){
      write(root.querySelector("[data-watch-beat]"),state.opponentYear+" "+state.opponent);
      call=clip.dateline;
    }else if(clip.rivalTitle && !beat){
      write(root.querySelector("[data-watch-beat]"),clip.rivalTitle);
    }
  }
  if(court.previousCover && !called && progress<.62){
    write(root.querySelector("[data-watch-beat]"),opposition);
  }
  const stage=root.querySelector('[data-stage="live"]');
  if(stage)write(stage,progress>=1?rosterText("지시 결과","Result"):
    clip.event.side?rosterText("이번 수비","Defending"):rosterText("이번 공격","Attacking"));
  write(root.querySelector("[data-watch-call]"),call);
}
function courtCountLabel(lines){
  if(!lines?.every(ids=>ids.length>0) || lines.every(ids=>ids.length===5))return "";
  return rosterText("우리 "+lines[0].length+"명 · 상대 "+lines[1].length+"명","Us "+lines[0].length+" · Them "+lines[1].length);
}
function exitLabel(exit){
  const reason=exit.reason==="fouls"?rosterText("6반칙 퇴장","Fouled out"):rosterText("부상 이탈","Out injured");
  return localize(exit.name)+" · "+reason+" · "+rosterText("코트에 "+exit.remaining+"명",exit.remaining+" on court");
}
function exitCall(event){
  if(event?.exits?.length)return event.exits.map(exitLabel).join(" / ");
  if(event?.injuries?.length)return event.injuries.map(p=>localize(p.name)).join(" · ")+" · "+rosterText("부상 이탈","Out injured");
  return "";
}
function broadcastCall(event,progress,previous){
  if((event.type==="block" && progress>=.81 && progress<1) || (event.type==="steal" && progress>=.85))return playCaption(event,localize,rosterText);
  if(progress>=1 && event.court?.teamBoardSide!=null)
    return (event.type==="block"?rosterText("블록 · ","Block · "):"")+
      (event.court.teamBoardSide===0?rosterText("우리 팀 리바운드","Our team rebound"):rosterText("상대 팀 리바운드","Rival team rebound"));
  if(progress>=.95 && event.rebounderId){
    const rebounder=clip.court.sides[event.reboundSide]?.find(p=>p.id===event.rebounderId);
    if(rebounder)return localize(rebounder.name)+" · "+(event.reboundSide===0?rosterText("우리 리바운드","Our board"):rosterText("상대 리바운드","Rival board"));
  }
  if(progress>=1) return playCaption(event,localize,rosterText);
  const prep=clip?.court.prep;
  if(prep && event.court?.prepMoment && progress<.36){
    const player=localize(prep.playerName);
    if(prep.plan==="matchup")return rosterText(player+" → "+localize(prep.threatName)+" 전담",player+" guarding "+localize(prep.threatName));
    return prepAction(prep);
  }
  const team=teamLabel(event.side===0?state.team:state.opponent);
  const offense=event.court?.offense;
  const andOne=event.court?.andOne;
  const free=event.type==="free" && (!andOne || progress>.60);
  const t=andOne ? free?(progress-.60)/.40:progress/.60 : progress;
  let actor=team, cue="공격 전개";
  const liveShot=event.shotType && !["steal","turnover","offFoul","clock","foul"].includes(event.type);
  if(!free && liveShot && offense==="Post Up" && event.shotType==="threePoint" && !event.assistId && t>=.32 && t<.68)
    return rosterText("포스트 대신 외곽 선택","Stays outside for the three");
  const read=liveShot?routeCall(clip,t,rosterText,localize):"";
  if(read && !free && !(event.court?.closeOut && t<.51))return read;
  if(free){
    actor=event.name;
    cue=t<.66?"자유투 준비":"자유투 시도";
  }else if(t<.19 && previous?.quarter===event.quarter && previous.side!==event.side && (previous.type==="make" || (previous.type==="free" && previous.court?.freeThrows?.at(-1)))){
    cue=t<.12?"베이스라인 인바운드":"인바운드 패스";
  }else if(t>=.90){
    if(event.rebounderId || ["miss","offReb","teamBoard","block"].includes(event.type)) cue="리바운드 경합";
    else return andOne ? localize(event.name)+" · "+localize("야투 성공") : playCaption(event,localize,rosterText);
  }else if(t>=.68 && liveShot){
    actor=event.name;
    cue=event.shotType==="threePoint"?"3점슛 시도":"슛 시도";
  }else if(t<.18 && previous?.quarter===event.quarter && previous.type==="offReb" && previous.side===event.side){
    cue="공격 리바운드 후 재공격";
  }else if(t<.18 && previous?.quarter===event.quarter && previous.type==="steal" && previous.side!==event.side){
    cue="스틸 후 공격 전환";
  }else if(event.court?.closeOut && t>=.32 && t<.53){
    return rosterText("상대 수비가 외곽으로 붙습니다","The defense closes out on the perimeter");
  }else if(offense==="Post Up"&&t>=.28){
    if(event.court.defense==="2-3 Zone"&&t<.43)return rosterText("골밑을 좁히는 2–3 지역 수비","2–3 zone packs the paint");
    if(event.assistId && event.shotType==="threePoint")return rosterText("외곽으로 킥아웃","Kick-out to the perimeter");
    if(event.assistId && ["layup","dunk","inside"].includes(event.shotType))return rosterText("골밑으로 파고드는 동료에게 연결","Feed the cutter");
    if(event.shotType==="post")return rosterText("등을 지고 골밑 공략","Backing down the defender");
    cue=tacticLabels[offense];
  }else if(offense==="Pick and Roll"){
    cue=t<.31?"스크린 접근":"스크린 이용";
  }else if(offense==="Run and Gun"){
    cue=t<.19?"속공 출발":event.assistId && t<.36?"앞선으로 패스":"속공 전개";
  }else if(offense && tacticLabels[offense]){
    cue=tacticLabels[offense];
  }
  return localize(actor)+" · "+localize(cue);
}
function art(root){
  root.querySelectorAll(".victoryShow canvas").forEach(canvas=>liftCup(canvas,state,clubColor(),reduced));
  root.querySelectorAll("canvas[data-reward-art]").forEach(canvas=>paintReward(canvas,canvas.dataset.rewardArt,canvas.dataset.category));
  root.querySelectorAll(".crankArm").forEach(capsuleDial);
  for(const canvas of courts.keys())if(!canvas.isConnected){courtObserver.unobserve(canvas);courtResize.unobserve(canvas);courts.delete(canvas);}
  root.querySelectorAll("canvas[data-arena]").forEach(canvas=>{
    const view={visible:true,dirty:true,painted:-Infinity,camera:{}};
    courts.set(canvas,view);courtObserver.observe(canvas);
    if(canvas.dataset.arena!=="preview")courtResize.observe(canvas);
    const live=canvas.dataset.arena==="match",active=live && clip?.before===state && !!clip;
    const progress=active?progressAt(clip,clipTime):1;
    const time=performance.now(),cue=courtCue(canvas,time);
    arena(canvas,active?clip.court:live || cue?state?.match:null,progress,
      {...courtOptions(live),time,floor:venueFloor(state),colors:uniforms(),reducedMotion:reduced,camera:live?camera:view.camera,sideline:cue});
    if(active)paintScore(canvas.closest(".live-match"),progress);
    scheduleCourts();
  });
  root
    .querySelectorAll("canvas[data-person]")
    .forEach((c) => portrait(c, c.dataset.person, c.dataset.color??(state?clubColor():"#337d67"),Number(c.dataset.year)||undefined));
  root
    .querySelectorAll("canvas[data-badge]")
    .forEach((c) => badge(c, c.dataset.badge));
  root
    .querySelectorAll("canvas[data-machine]")
    .forEach((c) => capsuleMachine(c, !!pending()));
}
function homeTitle() {
  const ko = getLanguage() === "ko";
  return `<section class="hero entrance"><div class="heroCopy entryCopy"><h1>${ko?'바스켓볼<br><em>다이너스티</em>':'Basketball<br><em>Dynasty</em>'}</h1></div>
    <button class="entryArt entryGate" type="button" data-act="enterClub" aria-label="${ko?'레버 돌려 입장':'Turn to enter'}"><span class="machineStage"><img src="${import.meta.env.BASE_URL}capsule-cover.webp" alt=""><span class="entryPile" aria-hidden="true"></span><span class="entryEgg" aria-hidden="true"></span><span class="entryLever"><canvas class="crankArm" aria-hidden="true"></canvas></span></span></button></section><small class="entryCredit">© 2026 Basketball Dynasty</small>`;
}
const openingStory={
  ko:["겨울의 개막전",
    "2020년 3월, 코로나19로 리그가 멈췄다. 그해 겨울, 서른 구단은 마침내 개막일을 잡았다. 원정 선수들이 안전하게 입장할 수 있도록 각 구장 선수 통로에는 멸균 캡슐을 마련했다.",
    "개막 사흘 전, 전력 분석 코치는 오랜만에 보고 싶은 경기가 있다며 1991–92시즌 영상을 틀었다. 곁에서는 경기장 관리인이 버저를 점검하려고 전광판의 경기 시계를 돌렸다. 화면 속 선수의 손끝에서 공이 떠났다. 영상 속 버저와 경기장의 버저가 꼭 한 소리처럼 울렸다. 두 사람은 서로를 보고 웃었다. 웃음이 잦아들자 빈 선수 통로에서 유리 두드리는 소리가 들렸다. 멸균 캡슐 안에서 방금 그 슛을 던진 선수가 어리둥절한 얼굴로 두 사람을 바라보고 있었다.",
    "그날 밤 무슨 일이 일어났는지는 아직 아무도 모른다. 다만 그 뒤로 캡슐 안에서 저마다 다른 시즌의 유니폼을 입은 선수들이 발견됐다. 서로 다른 시대의 선수들이 한 코트에서 맞붙는다는 소식에 개막 중계 요청이 지구 너머에서까지 들어왔다. 서른 구단은 새 선수가 도착할 때마다 어느 구단이 먼저 계약을 제안할지 추첨으로 정하기로 했다.",
    "오늘 밤, 2020–21시즌 개막전. 선수 통로에서 멸균 캡슐의 문이 열린다. 코트 위로 긴 그림자가 뻗는다. 장내 아나운서가 마이크를 든다. “브루클린 태생. 노스캐롤라이나 대학교 출신.” 관중석 여기저기서 같은 이름이 들린다. “드래프트 1라운드 지명에 빛나는 슈퍼스타! 신사 숙녀 여러분, 그의 이름은 바로… 마..."],
  en:["Winter Tip-Off",
    "In March 2020, COVID shut the league down. It took months, but all thirty teams finally agreed on a date. The season would open in December. Even the visitors’ entrance had changed. To get from the team bus to the locker room, each player would pass through a sterile capsule.",
    "Three nights before tip-off, a team analyst dug out a favorite game from the ’91–92 season. Across the booth, the building engineer was testing the game clock. The shot went up on tape just as the clock hit zero. Two horns, right on cue. They looked at each other and burst out laughing. When the laughter died away, the arena fell quiet. Then came a knock on glass. Down in the tunnel, a man in an old road jersey was peering out of a capsule. They’d just watched him take the shot.",
    "Nobody ever worked out how he got there. Then players from other seasons started turning up. Fans who’d spent their lives arguing over who could guard whom were about to get their answer. Broadcasters around the world were calling for the rights to opening night. The teams agreed on one rule. Every time a player came through, all thirty clubs would have the same odds in a fresh draw. The winner got the first chance to sign him.",
    "Opening night, 2020–21. A capsule door swings open. A shadow stretches out of the tunnel and onto the hardwood. The PA announcer lets the crowd settle. “From Brooklyn, New York…” A few people get to their feet. “By way of the University of North Carolina…” Now the whole building’s up. “Please welcome to the floor… M..."]
};
function crawlIcon(shape){
  const paths={
    pause:"M2 2h3v10H2z M8 2h3v10H8z",
    play:"M3 1h2v2h3v2h3v3H8v2H5v2H3z",
    fast:"M0 2h2v2h2v2h2v2H4v2H2v2H0z M7 2h2v2h2v2h2v2h-2v2H9v2H7z"
  };
  return '<svg aria-hidden="true" viewBox="0 0 14 14" fill="currentColor" shape-rendering="crispEdges"><path d="'+paths[shape]+'"/></svg>';
}
function storyScreen(){
  const en=getLanguage()==="en",[title,...lines]=openingStory[en?"en":"ko"];
  return `<section class="leagueStory"><div class="storySky" aria-hidden="true"></div><div class="storyWindow" tabindex="0"><article class="storyFrame" translate="no"><h1>${title}</h1>${lines.map(line=>"<p>"+line+"</p>").join("")}</article></div><footer><div class="storyControls"><button type="button" id="storyPlayback" aria-label="${en?"Pause":"일시정지"}" title="${en?"Pause":"일시정지"}">${crawlIcon("pause")}</button><button type="button" id="storySpeed" aria-pressed="false" aria-label="${en?"Hold for 3× speed":"누르는 동안 3배속"}" title="${en?"Hold for 3× speed":"누르는 동안 3배속"}">${crawlIcon("fast")}</button>${btn("finishStory",en?"SKIP":"건너뛰기")}</div></footer></section>`;
}
function playStory(){
  const frame=document.querySelector(".storyFrame"),toggle=$("storyPlayback");
  const duration=Math.max(36000,(frame.offsetHeight+frame.parentElement.clientHeight*.68)*36);
  frame.style.setProperty("--crawl-time",duration+"ms");
  if(reduced){
    frame.parentElement.classList.add("staticStory");
    toggle.hidden=true;
    $("storySpeed").hidden=true;
    document.querySelector('[data-act="finishStory"]').textContent=rosterText("모드 선택 →","Select mode →");
    return;
  }
  frame.addEventListener("animationend",finishStory,{once:true});
  toggle.onclick=()=>{
    const paused=document.querySelector(".leagueStory").classList.toggle("storyPaused");
    toggle.innerHTML=crawlIcon(paused?"play":"pause");
    toggle.title=paused?rosterText("계속 보기","Resume"):rosterText("일시정지","Pause");
    toggle.setAttribute("aria-label",toggle.title);
  };
  const speed=$("storySpeed");
  let hold=null;
  function release(){
    if(!hold)return;
    clearTimeout(hold.timer);
    hold.listeners.abort();
    hold=null;
    frame.getAnimations()[0]?.updatePlaybackRate(1);
    speed.setAttribute("aria-pressed","false");
  }
  function startHold(source,id,delay){
    if(hold)return;
    hold={id,listeners:new AbortController()};
    const options={signal:hold.listeners.signal};
    window.addEventListener("blur",release,options);
    window.addEventListener("hashchange",release,options);
    document.addEventListener("visibilitychange",release,options);
    source.addEventListener("blur",release,options);
    frame.addEventListener("animationcancel",release,options);
    const accelerate=()=>{
      frame.getAnimations()[0]?.updatePlaybackRate(3);
      speed.setAttribute("aria-pressed","true");
    };
    if(delay)hold.timer=setTimeout(accelerate,delay);
    else accelerate();
  }
  for(const source of [speed,frame.parentElement]){
    source.onpointerdown=event=>{
      if(!event.isPrimary || event.button!==0 || hold)return;
      source.setPointerCapture(event.pointerId);
      startHold(source,event.pointerId,source===speed?0:250);
    };
    source.onpointerup=source.onpointercancel=source.onlostpointercapture=event=>{
      if(hold?.id===event.pointerId)release();
    };
  }
  speed.onkeydown=event=>{
    if(event.key!==" " && event.key!=="Enter")return;
    event.preventDefault();
    if(!event.repeat)startHold(speed,event.key,0);
  };
  speed.onkeyup=event=>{
    if(hold?.id===event.key)release();
  };
}
function finishStory(){
  markIntroSeen();
  location.replace("#modes");
}
const unreadable=new Set();
function resumeBrief(s){
  if(s.pending?.length)return rosterText("영입 결정 "+s.pending.length+"명","Recruit decisions · "+s.pending.length);
  if(s.reward)return rosterText("경기 보상 선택","Choose a reward");
  const last=s.history?.at(-1);
  if(s.match){
    const {saved}=savedFrame(s);
    const view=saved?moment(saved,saved.soundProgress):s.match;
    return localize(teamLabel(s.match.opponent))+" · "+periodLabel(view.quarter)+" "+clockLabel(view.clock)+" · "+view.score.join("–");
  }
  if(s.phase==="ended")return s.mode==="career"?rosterText("커리어 결산","Career summary"):rosterText("도전 결산","Run summary");
  if(s.phase==="offseason")return rosterText("시즌 결산","Season review");
  const result=last?(last.won?rosterText("승 ","W "):rosterText("패 ","L "))+last.score.join("–")+" · ":"";
  return result+rosterText("다음 상대 ","Next ")+localize(teamLabel(s.opponent));
}
function partnership(scheme,focus){
  const t=rosterText;
  const live=state.match?.active[0].length;
  const unit=live?projectedFive():benchCoverage(state).cover.map(r=>r.starter);
  const {reason,pair,slot,minutes,starter,onFloor,bench,activeBench}=focusPreview(state,unit,scheme,focus);
  if(reason)return ({
    incomplete:t("출전 가능 선수 5명 필요","Need five available players"),
    idle:t("목표 0분 · 주전·벤치 운영에서 출전 시간을 확인하세요.","Target 0 min · Check Rotation before tipoff."),
    out:t("부상 결장 · 다른 득점원을 선택하세요.","Injured · Choose another scorer."),
    fouled:t("6반칙 퇴장 · 다른 득점원을 선택하세요.","Fouled out · Choose another scorer."),
    rest:t("반칙 관리 중 · 복귀 후 적용","Resting for fouls · Active on return"),
    missing:t("선수단에서 득점원을 다시 선택하세요.","Select a player on the roster.")
  })[reason];
  if(!pair)return t("출전 가능한 조합 없음","No eligible pairing");
  const {p,q,key,pass,finish}=pair;
  const role=slot?rotationLabel(slot):t("선수","Player");
  const status=live?(onFloor?t("코트 위","On court"):t("벤치 대기","On bench")):
    starter?t("선발","Starter"):t("벤치","Bench");
  const header=focus?'<b>'+h(status+(slot?.startsWith("starter-")&&starter?"":" · "+role))+
    t(" · 목표 "+minutes+"분"," · Target "+minutes+" min")+'</b>':"";
  const benefit=focus?t("코트에서 공격 우선","More touches on court"):
    btn("pairFocus",t("득점원으로 선택","Select scorer"),"compact",'data-id="'+h(q.id)+'"');
  const passer=h(localize(p.name))+' '+pass;
  const scorer=(focus?"":h(localize(q.name))+" · ")+h(localize(attrNames[key]))+" "+finish;
  const note=bench?'<small>'+t("벤치 2명 이상 · ","2+ reserves · ")+h(localize(tacticLabels[bench]))+(activeBench?t(" 적용 중"," active"):"")+'</small>':"";
  return header+'<div>'+scorer+' · '+benefit+'</div><small>'+t("예상 패서 ","Likely passer ")+passer+t(" · 고정 아님"," · not locked")+'</small>'+note;
}
function coachTrail(){
  const trail=state.coachTrail;
  if(!trail?.length)return "";
  const leaders=["top","defense"].map(key=>{
    const count=new Map();
    for(const r of trail)if(r[key])count.set(r[key],(count.get(r[key])??0)+1);
    if(!count.size)return "";
    const n=Math.max(...count.values());
    const names=[...count].filter(([,games])=>games===n).map(([id])=>localize(tacticLabels[id]??id));
    const group=key==="top"?rosterText("공격","Offense"):rosterText("수비","Defense");
    const games=rosterText(n+"경기",n===1?"1 game":n+" games");
    return '<b>'+group+' · '+h(names.join(" / "))+' · '+(names.length>1?rosterText("각 "+games,games+" each"):games)+'</b>';
  }).join("");
  const calls=trail.reduce((a,r)=>a+r.calls,0);
  return '<details class="coachCareer"><summary>'+rosterText("내 경기 운영 · 최근 "+trail.length+"경기","My coaching · Last "+trail.length)+'</summary>'+
    leaders+'<small>'+rosterText("직접 지시 "+calls+"회 · 경기별 최다 사용 전술 기준",calls+" one-play calls · Most used schemes per game")+'</small></details>';
}
function modeSelection() {
  const cards = ["career","legendary"].map(mode => {
    const club = saves[mode];
    const pitch=mode==="career"?rosterText("직접 영입하고 여러 시즌 운영","Build a club over many seasons"):rosterText("완성된 선수단으로 바로 도전","Jump in with a full roster");
    const progress=club && (club.phase==="tower"?rosterText("타워 "+club.floor+"층","Tower F"+club.floor):
      (mode==="career"?club.season+" · ":"")+rosterText(club.games+"경기",club.games+" played"));
    return `<button type="button" class="modeCard" data-act="choose" data-mode="${mode}"><b>${h(modeName[mode])}</b><span>${club?h(teamLabel(club.team))+" · "+progress:pitch}</span><small>${unreadable.has(mode)?rosterText("저장 확인 필요","Check save"):usedBackup(mode)?rosterText("백업으로 복원됨","Restored backup"):club ? rosterText("이어하기","Resume") : rosterText("새 게임","New game")}</small></button>`;
  }).join("");
  return `<section class="panel modeSelection"><h1>${rosterText("모드 선택","Select mode")}</h1><div class="modeGrid">${cards}</div><div class="actions">${btn("title",rosterText("대문으로","Title screen"),"compact")}${btn("allrecords","시즌 기록 보기","compact")}</div></section>`;
}
function choose(m) {
  if(unreadable.has(m)){
    modal(modeName[m],rosterText("저장 기록을 읽지 못해 새 게임으로 덮어쓰지 않았습니다. 새로고침하거나 설정에서 백업을 불러오세요.","Save unavailable. Reload or import a backup in Settings. Your slot was left untouched."));
    return;
  }
  const s = saves[m];
  if (s) {
    modal(
      modeName[m],
      `<p><b>${h(localize(teamLabel(s.team)))}</b> · ${h(resumeBrief(s))}</p><div class="actions space">${btn("continue", "이어하기", "primary", `data-mode="${m}"`)}${btn("newsetup", "새 게임 설정", "", `data-mode="${m}"`)}</div>`,
    );
  } else setup(m);
}
const coachingNotes={
  Easy:["우리 팀 피로가 더 빨리 풀리고, 상대는 벤치를 고루 씁니다.","Your team recovers faster. Opponents spread minutes across the bench."],
  Normal:["우리 팀에 소폭의 회복 지원이 있고, 상대는 선수 강점에 맞춰 운영합니다.","Your team gets a small recovery boost. Opponents play to their strengths."],
  Hard:["내 성적이 좋을수록 상대 감독이 주전과 맞춤 전술을 더 적극적으로 씁니다.","As your record improves, opponents lean harder on starters and counter your tactics."],
  Legendary:["상대도 구단 역대 선수로 보강하고, 내 성적에 따라 전술로 대응합니다.","Opponents can recruit franchise alumni and adapt their tactics to your record."]
};
function difficultyNote(level){return rosterText(...coachingNotes[level]);}
function setup(m) {
  modal(
    modeName[m],
    `${field("프랜차이즈", "startTeam", select(data.teams, data.teams[0], Object.fromEntries(data.teams.map((t) => [t, teamLabel(t)]))))}${m === "career" ? field("난이도", "difficulty", select(Object.keys(coachingNotes), "Normal", { Easy: "쉬움", Normal: "보통", Hard: "어려움", Legendary: "레전더리" })) + '<p class="small" id="difficultyNote" aria-live="polite">'+difficultyNote("Normal")+"</p>" : "<p class=small>"+rosterText("선택한 구단의 역대 로테이션 선수 12명으로 시작합니다.","Start with 12 rotation players from this franchise’s history.")+"</p>"}${saves[m] ? "<p>시작하면 이 모드의 이전 세이브를 교체합니다. 설정에서 먼저 내보낼 수 있습니다.</p>" : ""}<div class="actions space">${btn("start", m==="career"?"감독 커리어 시작 →":"도전 시작 →", "primary", `data-mode="${m}"`)}</div>`,
  );
}
let beforeBreakMachine=null;
function route(event) {
  sidelineCue=null;
  $("modal").removeAttribute("data-coach-on-close");
  close();
  stop();
  const [m, p, subpage] = location.hash.slice(1).split("/");
  state = saves[m] || null;
  page = state && Object.hasOwn(screens, p) ? p : "home";
  if (!isCareer() && ["club", "achievements", "training"].includes(page))
    page = "home";
  if(beforeBreakMachine){
    ({machine,filters}=beforeBreakMachine);
    beforeBreakMachine=null;
  }
  if(page==="gacha" && openingWindow() && subpage?.startsWith("need-")){
    const pos=subpage.slice(5);
    if(data.positions.includes(pos)){
      beforeBreakMachine={machine,filters};
      machine="enhanced";
      filters=[pos];
    }
  }
  if(isCareer() && page==="gacha" && subpage==="all-star"){
    const report=allStarBreakReport(state);
    if(report){
      const target=halfSeasonTarget(report);
      beforeBreakMachine={machine,filters};
      machine=target?"enhanced":"general";
      filters=target?[target]:[];
    }
  }
  if (state && machineTeam === "") machineTeam = state.team;
  if (state && machine === "special" && !specialOptions(state))
    machine = "general";
  syncWatchPrefs();
  restorePlayback();
  if(state){try{localStorage.setItem("bd-last-club-mode",state.mode);}catch{}}
  render();
  if((event && state) || m==="modes")focusContent();
  if (playOnArrival && state?.match && page === "match") {
    playOnArrival = false;
    watching = true;
    startClip();
  } else playOnArrival = false;
  if(tipoffOnArrival && tipoffOnArrival===state?.match && page==="match"){
    playSound("whistle");playSound("crowd");
  }
  tipoffOnArrival=null;
}
function focusContent(){
  ($("gameContent")??$("main")).focus({preventScroll:true});
}
function render() {
  setMusicScene(state?"game":"title",Boolean(state?.match && page==="match"));
  const gameTitle=rosterText("바스켓볼 다이너스티","Basketball Dynasty");
  const screenTitle=state?localize(screens[page])+" · "+localize(teamLabel(state.team)):
    location.hash==="#modes"?rosterText("모드 선택","Select mode"):location.hash==="#story"?rosterText("프롤로그","Prologue"):"";
  const title=screenTitle?screenTitle+" · "+gameTitle:gameTitle;
  if(document.title!==title)document.title=title;
  const settingsControl=$("settings");
  document.querySelector("body>header").append(settingsControl);
  document.body.classList.toggle("in-game", !!state);
  const main = $("main");
  const sameScreen = main.dataset.screen === page && main.dataset.mode === state?.mode;
  const active=document.activeElement;
  const matchAction=sameScreen && active?.matches(".live-match button[data-act]:focus-visible")?active.dataset.act:null;
  const scrollTop = sameScreen ? main.querySelector(".game-page")?.scrollTop ?? 0 : 0;
  main.dataset.screen = state ? page : "title";
  main.dataset.mode = state?.mode ?? "";
  if (!state) {
    $("checkUpdate").textContent = rosterText("↻ 최신 버전 확인","↻ Check for updates");
    $("main").innerHTML = location.hash === "#modes" ? modeSelection() : location.hash === "#story" ? storyScreen() : homeTitle();
    translateTree($("main"));
    art($("main"));
    if(location.hash==="#story")playStory();
    return;
  }
  const links = Object.entries(screens).filter(
    ([k]) => isCareer() || !["club", "achievements", "training"].includes(k),
  );
  const primary = ["home","match","roster","gacha"];
  const navigation = links.map(([key,label]) => {
    const secondary = !primary.includes(key);
    const short = getLanguage() === "en" ? ({home:"Office",match:"Match",roster:"Roster",gacha:"Recruit",tactics:"Tactics",training:"Training",club:"Club",records:"Records",achievements:"Goals"}[key] ?? label) : label;
    return `<a id="nav-${key}" class="${secondary ? "secondary-tab" : "primary-tab"}" href="#${state.mode}/${key}" ${page===key?'aria-current="page"':""}><span class="full-nav">${h(label)}</span><span class="short-nav">${h(short)}</span></a>`;
  }).join("");
  const secondaryIds=links.filter(([key])=>!primary.includes(key)).map(([key])=>"nav-"+key).join(" ");
  const heading = `<div class="club-strip"><div><h1>${h(teamLabel(state.team))}</h1><span>${h(modeName[state.mode])}</span></div><div>${isCareer() ? metric(rosterText("코인","Coins"),num(state.coins)) : state.floor?metric(rosterText("타워","Tower"),(state.reward?.floor??state.floor)+"/15"):metric(rosterText("도전 경기","Games"),state.games+"/82")}${btn("modes",rosterText("모드 선택","Modes"),"compact")}</div></div><nav class="tabs" aria-label="구단 메뉴">${navigation}<button class="more-tab ${primary.includes(page)?"":"current-more"}" type="button" data-act="moreNav" aria-controls="${secondaryIds}" aria-expanded="false"><b aria-hidden="true">•••</b><span>더보기</span></button></nav>`;
  const pages = {
    home: dashboard,
    match: matchScreen,
    roster: rosterScreen,
    gacha: gachaScreen,
    tactics: tacticsScreen,
    training: trainingScreen,
    club: clubScreen,
    records: recordsScreen,
    achievements: achievementsScreen,
  };
  const gate=state.phase==="tower" && state.towerEntry?.seen===false && !pending() && !state.match && !state.reward && ["home","match"].includes(page);
  main.innerHTML = heading + `<div class="game-page" id="gameContent" role="region" aria-label="${h(screens[page])}" tabindex="0">${gate?towerGate():pages[page]()}</div>`;
  main.querySelector(".club-strip>div:last-child").append(settingsControl);
  translateTree(main);
  main.querySelector(".game-page").scrollTop = gate?0:scrollTop;
  if(matchAction)main.querySelector('.live-match button[data-act="'+CSS.escape(matchAction)+'"]:enabled')?.focus({preventScroll:true});
  art($("main"));
}
function formAction(metric,gap){
  const tip=formDecision(state,metric,gap);
  if(!tip)return "";
  const name=localize(tip.player.name),key=localize(attrNames[tip.key]);
  const data='data-id="'+h(tip.player.id)+'"';
  if(tip.category){
    const drill={handling:rosterText("핸들링","Handling"),playmaking:rosterText("플레이메이킹","Playmaking"),rebounding:rosterText("리바운드","Rebounding")}[tip.category];
    return btn("formTraining",h(rosterText(name+" · "+drill+" 훈련 보기",name+" · Preview "+drill+" drill")),"compact",data+' data-drill="'+tip.category+'"');
  }
  const title=rosterText("선발 교체안","Preview swap")+" · "+localize(tip.starter.name)+" → "+name;
  const detail=key+" "+tip.before+"→"+tip.after+" · "+rosterText("종합","OVR")+" "+tip.starter.ovr+"→"+tip.player.ovr;
  return btn("lineup",h(title)+"<small>"+h(detail)+"</small>","compact",data+' data-slot="'+tip.slot+'" data-stat="'+tip.key+'"');
}
function careerForm() {
  let samples=(state.recentTeamStats??[]).filter(g=>g.season===state.season).map(g=>g.totals);
  if(!samples.length && state.lastMatch?.box && state.games>0){
    samples=[matchupTotals(state.lastMatch.box)];
  }
  if(!samples.length)return {};
  const metrics=[["reb","리바운드","Rebounds",1],["tov","턴오버","Turnovers",-1],["ast","어시스트","Assists",1]];
  const gaps=metrics.map(([k,ko,en,sign])=>{
    const diff=samples.reduce((n,[us,them])=>n+us[k]-them[k],0)/samples.length;
    return {k,label:rosterText(ko,en),gap:diff*sign,diff};
  }).sort((a,b)=>a.gap-b.gap);
  const stat=gaps[0];
  const title=rosterText("최근 "+samples.length+"경기 · 경기당 평균","Last "+samples.length+" · per game");
  const summary=stat.gap<0?stat.label+" "+rosterText("상대 대비 ","vs opponent ")+(stat.diff>0?"+":"")+stat.diff.toFixed(1):
    rosterText("리바운드·턴오버·도움에서 열세 없음","No deficit in rebounds, turnovers or assists");
  const action=formAction(stat.k,stat.gap);
  const jump=action?btn("jumpToForm",rosterText("최근 "+samples.length+"경기 · ","Last "+samples.length+" · ")+h(stat.label)+rosterText(" 보강"," ›"),"compact formJump",'aria-controls="teamForm"'):"";
  const panel=`<section id="teamForm" class="office-notes formReport"><h2>${title}</h2><p>${h(summary)}</p>${action}<div class="actions">${link("gacha",rosterText("선수 영입","Recruit"))}${btn("lineup",rosterText("라인업 편성","Edit lineup"))}</div></section>`;
  return {jump,panel};
}
function financialWarning(){
  if(!isCareer() || state.phase==="ended" || state.crisisDay==null)return "";
  const days=Math.max(0,economy.crisisDeadlineDays-(state.day-state.crisisDay));
  const recovery=economy.crisisRecoveryDays;
  return '<section class="office-notes formReport"><h2>'+rosterText("재정 위기 · 파산까지 "+days+"일","Financial crisis · "+days+" days to bankruptcy")+'</h2><p>'+
    rosterText("운영 자금 0 이상 유지 · "+num(state.positiveDays)+" / "+recovery+"일","Keep cash at zero or above · "+num(state.positiveDays)+" / "+recovery+" days")+'</p>'+
    (page==="home"?'<div class="actions">'+link("club",rosterText("구단 재정 보기","View finances"))+'</div>':"")+'</section>';
}
function needsMatchRoster(){
  return !state.match && (state.roster.filter(available).length<5 || (isCareer() && state.roster.length<rules.rosterSize));
}
function tipoffButton(label,style,attributes="",showRecruit=true){
  if(!needsMatchRoster())return btn("openmatch",label,style,attributes);
  if(!isCareer())return btn("waitForFive",rosterText("선수 복귀 기다리기","Wait for players to recover"),"primary");
  if(state.roster.length>=rules.rosterSize)
    return link("roster",rosterText("선수단 확인","Review roster"));
  const canDraw=openingRecruitment(state).drawNow>0;
  const recruit=canDraw
    ? '<a class="button primary recruitBeforeTipoff" href="#career/gacha">'+rosterText("선수 영입","Recruit players")+'</a>'
    : btn("emergencyEdit",rosterText("긴급 선수 영입","Sign a reserve"),"primary recruitBeforeTipoff");
  const count=state.roster.filter(available).length;
  const recruitAction=showRecruit || !canDraw ? recruit : "";
  if(count<5)return recruitAction;
  return recruitAction+btn("openmatch",rosterText(count+"명으로 출전","Play with "+count),"compact",attributes);
}
function rosterProgress(){
  const count=state.roster.length, target=rules.rosterSize;
  return rosterText("선수단 "+count+"/"+target+"명","Roster "+count+"/"+target);
}
function matchRosterNote(){
  if(!needsMatchRoster())return "";
  const ready=state.roster.filter(available).length;
  if(openingWindow() && ready===state.roster.length)return '<small class="matchRosterNote">'+rosterProgress()+rosterText(" · "+(12-ready)+"명 더 영입"," · "+(12-ready)+" spots left")+'</small>';
  if(ready<5)return '<div class="rosterShortage"><strong class="matchRosterNote" role="alert">'+h(rosterText("출전 가능 "+ready+"/5명 · 선수 "+(5-ready)+"명 필요",ready+"/5 available · "+(5-ready)+" more needed"))+'</strong><small>'+rosterProgress()+'</small></div>';
  const missing=rules.rosterSize-state.roster.length;
  return '<small class="matchRosterNote">'+rosterProgress()+rosterText(" · "+missing+"명 더 영입 · 교대·부상 대비"," · "+missing+" spots for rotation and injury cover")+'</small>';
}
function coverageLabel(player){
  return player ? localize(player.name) : rosterText("교체 선수 필요","Reserve needed");
}
function benchPreview(){
  if(!isCareer() || state.match || state.roster.filter(available).length<5)return "";
  const {bench,cover}=benchCoverage(state);
  const count=rosterText("출전 가능 벤치 "+bench.length+"명","Available bench: "+bench.length);
  if(bench.length>=7)return '<div class="benchPreview"><strong>'+h(count)+'</strong>'+btn("benchCoverage",rosterText("교체 명단","Backups"),"compact")+'</div>';
  const names=[...new Set(cover.map(c=>c.backup).filter(Boolean))].map(coverageLabel);
  const replacement=names.length ? names.slice(0,2).join(" · ")+(names.length>2?" +"+(names.length-2):"") : coverageLabel(null);
  return '<div class="benchPreview"><strong>'+h(count)+'</strong>'+
    '<span>'+h(rosterText("부상·6반칙 대체","Injury / foul-out cover"))+' · '+h(replacement)+'</span>'+
    (!bench.length?'<small>'+rosterText("3명까지 경기 진행 · 2명이 되면 몰수패","Play continues with 3 · forfeit with 2")+'</small>':"")+
    btn("benchCoverage",rosterText("포지션별 보기","By position"),"compact")+'</div>';
}
function showBenchCoverage(){
  const {cover}=benchCoverage(state);
  const rows=cover.map(({position,starter,backup})=>{
    const pairing=coverageLabel(starter)+" → "+coverageLabel(backup);
    return "<li><b>"+h(position)+"</b> "+h(pairing)+"</li>";
  }).join("");
  modal(rosterText("부상·6반칙 대체","Injury / foul-out cover"),
    '<p>'+rosterText("경기 시작 편성에서 선발 한 명이 빠질 때 투입할 선수입니다. 경기 중에는 피로와 출전 시간에 따라 달라집니다.","Projected replacement if one starter is unavailable at tip-off. Fatigue and minutes can change the choice during play.")+'</p><ul class="coverageList">'+rows+'</ul>');
}
function prepTitle(brief){
  const t=brief.threat;
  return localize(t.name)+" · "+localize(attrNames[t.stat]??t.stat)+" "+num(t.value);
}
function prepHeadline(brief){
  switch(brief.plan){
    case "security":return rosterText("지난 경기 턴오버 "+brief.priorTov+"개","Last game · "+brief.priorTov+" turnovers");
    case "spacing":return rosterText("지난 경기 야투 "+brief.priorFga+"개 중 3점 "+brief.priorThreeAtt+"개",
      "Last game · "+brief.priorThreeAtt+" threes in "+brief.priorFga+" attempts");
    case "inside":return rosterText("지난 경기 3점 ","Last game · 3PT ")+brief.priorThreeMade+"/"+brief.priorThreeAtt;
    case "spark":return localize(brief.restPlayer.name)+rosterText(" · 피로 "," · fatigue ")+num(brief.restPlayer.fatigue)+rosterText(" / 컨디션 "," / condition ")+num(brief.restPlayer.condition);
    case "boards":return rosterText("지난 경기 공격 리바운드 "+brief.priorBoards+"개 허용",
      "Last game · "+brief.priorBoards+" offensive boards allowed");
    default:return prepTitle(brief);
  }
}
function prepAction(brief){
  const name=localize(brief.player?.name??brief.playerName??"");
  switch(brief.plan){
    case "boards":return rosterText(name+" 리바운드 투입",name+" on the glass");
    case "security":return rosterText(name+" 볼 운반",name+" handles the ball");
    case "spacing":return rosterText(name+" 외곽 배치",name+" on the perimeter");
    case "inside":return rosterText(name+" 골밑 공략",name+" attacks the paint");
    case "spark":return !brief.restPlayer?rosterText(name+" 조기 투입",name+" checks in early"):rosterText(localize(brief.restPlayer.name)+" 목표 −8분",localize(brief.restPlayer.name)+" target −8 min");
    default:return rosterText(name+" 전담 수비",name+" guards the threat");
  }
}
function relationshipTitle(r){
  const name=localize(r.name);
  if(r.kind==="arrival")return rosterText(name+" · 새 팀에서의 역할",name+" · settling in");
  if(r.kind==="minutes")return rosterText(name+" · 줄어든 출전 시간",name+" · minutes cut");
  if(r.kind==="workload")return rosterText(name+" · 누적 피로",name+" · heavy workload");
  if(r.kind==="coldShot")return rosterText(name+" · 슛 감각",name+" · shooting slump");
  if(r.kind==="benchBreak")return rosterText(name+" · 벤치 활약",name+" · bench breakout");
  return rosterText(name+" · 계약 마지막 해",name+" · contract year");
}
function promiseText(promise){
  const target=promise?.target??12;
  if(promise?.stat==="threeAtt")return rosterText("3점 "+target+"회 이상 시도","at least "+target+" three-point attempts");
  if(promise?.direction==="max")return rosterText(target+"분 이하 출전","at most "+target+" minutes");
  return rosterText(target+"분 이상 출전","at least "+target+" minutes");
}
function relationshipResult(){
  const r=state.relationships?.lastResult;
  if(!r || r.game!==state.history.length || (state.history.at(-1)?.season??state.season)!==state.season)return "";
  const name=localize(r.name);
  if(r.outcome==="excused")return rosterText(name+" · 부상으로 출전 약속 면제",name+" · excused through injury");
  const actual=r.promise?.stat==="threeAtt"?rosterText("3점 "+num(r.threeAtt)+"회 시도",num(r.threeAtt)+" 3PA"):
    num(r.minutes)+rosterText("분 출전"," min played");
  return name+" · "+actual+" · "+(r.promise?promiseText(r.promise)+" ":"")+(r.outcome==="kept"?rosterText("약속 이행","promise kept"):rosterText("약속 미이행","promise missed"));
}
function issueText(copy){
  return copy[getLanguage()];
}
function recentClubIssue(){
  const result=state.clubIssues?.lastResult;
  return isCareer() && result && result.game===state.history.length && (result.season??state.season)===state.season?result:null;
}
function clubIssueOutcome(result){
  const detail=issueText(result.detail),label=result.choiceLabel&&issueText(result.choiceLabel);
  const parts=[result.name&&localize(result.name),label&&!detail.startsWith(label)?label:"",detail];
  return parts.filter(Boolean).join(" · ");
}
function issueDeskButton(issue){
  const chosen=issue.choices.find(option=>option.id===issue.response);
  const heading=issueText(issue.title);
  const action=chosen?issueText(chosen.label):rosterText("대응 선택","Choose response");
  return btn("clubIssueDesk",'<span><small>'+rosterText("구단 안건","Club desk")+'</small> <strong>'+h(heading)+'</strong></span>'+
    '<span>'+h(action)+' ›</span>',"club-issue-link",'aria-haspopup="dialog"');
}
const issueReferences={
  secondChances:["2023년 플레이오프 7차전에서 한 선수가 3쿼터에만 공격 리바운드 7개를 따냈습니다.",
    "In a 2023 playoff Game 7, one player grabbed seven offensive rebounds in the third quarter alone.","warriors/news/gameday-recap-20230430"],
  foulFilm:["2024년 파이널 3차전에서 공격을 이끌던 선수가 4쿼터에 6반칙으로 물러났습니다.",
    "A lead ball handler fouled out in the fourth quarter of Game 3 of the 2024 Finals.","game/bos-vs-dal-0042300403/box-score"],
  lockerRoomMeeting:["2018년 한 구단이 56점 차로 패한 다음 날, 선수들은 코칭스태프와 만나기 전 따로 모여 대화했습니다.",
    "After a 56-point loss in 2018, the players met on their own before meeting the coaching staff.","bulls/gameday/players-and-coaches-hold-team-meeting-sunday-advocate-center"],
  pressTurnovers:["2023년 한 경기에서 나온 팀 턴오버 25개 중 5개가 신인 한 명에게 기록됐습니다.",
    "In a 2023 game, a rookie accounted for five of his team’s 25 turnovers.","game/0022300099"],
  milestone:["2016년 한 선수가 3쿼터까지 60점을 넣자 감독은 4쿼터 내내 그를 쉬게 했습니다.",
    "In 2016, a guard scored 60 in three quarters and sat out the fourth.","warriors/news/bay-area-legend-klay-thompsons-best-moments-20240706"],
  overtimeMedia:["2023년 두 차례 연장전을 치른 직후 감독은 기자들의 질문을 받았습니다.",
    "In 2023, a head coach faced the press after a double-overtime game.","warriors/videos/postgame-warriors-talk-steve-kerr-1-2-23"],
  familyTravel:["2016년 한 선수가 아이의 탄생을 가족과 함께하기 위해 한 경기를 쉬었습니다.",
    "In 2016, a player missed a game to be with his family for the birth of his child.","celtics/news/sidebar/misc-022117-parquet-magazine-horford-breaks-the-mold"],
  civicForum:["2020년 한 구단이 선수 및 지역 단체와 함께 시민 참여 캠페인을 운영했습니다.",
    "In 2020, a team joined its players and local organizations in a civic engagement campaign.","bucks/news/milwaukee-bucks-launch-bucks-vote-campaign"],
  arenaAccess:["한 구단이 소음과 인파에 지친 관중을 위해 홈구장에 조용한 휴식 공간과 소음 차단 헤드폰을 마련했습니다.",
    "One arena offered a quiet space and noise-cancelling headphones for fans with sensory needs.","sixers/76ers-celebrate-autism-inclusion-night"],
};
function leagueExample(kind){
  const item=issueReferences[kind];
  if(!item)return "";
  const [ko,en,path]=item;
  return '<details class="club-issue-source"><summary>'+rosterText("실제 리그 사례","From league history")+'</summary><p>'+
    h(rosterText(ko,en))+' <a href="https://www.nba.com/'+h(path)+'" target="_blank" rel="noopener noreferrer">'+
    rosterText("공식 기록 ↗","Official source ↗")+'</a></p></details>';
}
function priorClubDecision(issue){
  const {parentGame,parentKind}=issue.evidence??{};
  if(!Number.isInteger(parentGame))return "";
  const prior=state.clubIssues?.history?.find(r=>r.game===parentGame && r.kind===parentKind);
  const label=rosterText("지난 구단 결정","Earlier club decision");
  if(!prior)return '<small class="club-story-thread">'+rosterText("지난 구단 결정에 이어지는 안건","Follow-up to an earlier club decision")+'</small>';
  return '<details class="club-story-thread"><summary>'+h(label+" · "+issueText(prior.title))+'</summary><p>'+
    h(clubIssueOutcome(prior))+'</p></details>';
}
function showClubIssue(){
  const issue=getClubIssue(state);
  if(!issue)return;
  const chosen=issue.choices.find(option=>option.id===issue.response);
  const person=issue.name?'<strong>'+h(localize(issue.name))+'</strong>':'';
  const context=person+'<p>'+h(issueText(issue.detail))+'</p>';
  const background=priorClubDecision(issue)+(leagueExample(issue.kind)||leagueExample(issue.evidence?.parentKind));
  if(chosen){
    modal(issueText(issue.title),context+list(rosterText("결정","Your call"),issueText(chosen.label))+
      '<p>'+h(issueText(chosen.detail))+'</p>'+background);
    return;
  }
  const choices=issue.choices.map(option=>btn("clubIssue",
    '<strong>'+h(issueText(option.label))+'</strong><small>'+h(issueText(option.detail))+'</small>',
    "club-issue-choice",`data-id="${h(issue.id)}" data-choice="${h(option.id)}"`)).join("");
  modal(issueText(issue.title),context+'<div class="club-issue-choices">'+choices+'</div>'+background);
}
function trialLine(games){
  const sum=key=>games.reduce((n,g)=>n+(g[key]??0),0);
  return num(Math.round(sum("seconds")/60))+rosterText("분 · 3점 "," min · 3PT ")+sum("threeMade")+"/"+sum("threeAtt")+
    rosterText(" · 도움받은 3점 "," · assisted 3PM ")+sum("assistedThrees");
}
function sidelineRecap(m){
  if(!m)return "";
  const notes=[];
  const r=m.prepResult;
  if(r){
    const player=localize(r.playerName),threat=localize(r.threatName);
    const mins=num(Math.round(r.seconds/60));
    if(r.seconds===0)notes.push(rosterText(player+" · 준비한 조합의 동시 출전 없음",player+" · no time in the planned lineup"));
    else if(r.plan==="boards")notes.push(rosterText(player+" 출전 "+mins+"분 · 공격 리바운드 우리 "+r.forBoards+" / 상대 "+r.againstBoards,
      player+" on court "+mins+" min · off. boards "+r.forBoards+" for / "+r.againstBoards+" against"));
    else if(r.plan==="security")notes.push(rosterText(player+" 조기 투입 · 우리 공격 "+r.offensivePlays+"회 · 팀 턴오버 "+r.teamTov+"개",
      player+"’s early shift · "+r.offensivePlays+" attacking plays · "+r.teamTov+" team turnovers"));
    else if(r.plan==="spacing")notes.push(rosterText(player+" 조기 투입 · 3점 "+r.threeMade+"/"+r.threeAtt,
      player+"’s early shift · 3PT "+r.threeMade+"/"+r.threeAtt));
    else if(r.plan==="inside")notes.push(rosterText(player+" 초반 2점 "+r.twoMade+"/"+r.twoAtt,player+" early 2PT "+r.twoMade+"/"+r.twoAtt));
    else if(r.plan==="spark" && r.minutesDown)notes.push(rosterText(localize(r.restName)+" 출전 "+num(Math.round(m.box[0][r.restId].seconds/60))+"분 · 목표 −8분",localize(r.restName)+" played "+num(Math.round(m.box[0][r.restId].seconds/60))+" min · target −8 min"));
    else if(r.plan==="spark")notes.push(rosterText(player+" 교체 투입 · "+r.points+"득점 · "+localize(r.restName)+" 휴식 "+num(Math.round(r.restSeconds/60))+"분",
      player+"’s early shift · "+r.points+" PTS · "+localize(r.restName)+" rested "+num(Math.round(r.restSeconds/60))+" min"));
    else notes.push(rosterText(player+"와 "+threat+" 동시 출전 "+mins+"분 · 전담 수비 때 상대 야투 "+r.fgm+"/"+r.fga,
      player+" vs "+threat+" · "+mins+" min together · matchup FG "+r.fgm+"/"+r.fga));
  }
  const game=m.roleTrialResult;
  if(game){
    notes.push(localize(game.playerName)+" · "+trialLine([game]));
  }
  const relationship=relationshipResult();
  if(relationship)notes.push(relationship);
  const issue=recentClubIssue();
  if(issue)notes.push(issueText(issue.title)+" · "+clubIssueOutcome(issue));
  return notes.length?'<div class="desk-recap">'+notes.map(n=>'<small>'+h(n)+'</small>').join("")+'</div>':"";
}
function trialCandidates(){
  return state.roster.filter(p=>!p.temporary && available(p) && p.minutes!==0)
    .sort((a,b)=>Number(b.joinedAtGame===state.history.length)-Number(a.joinedAtGame===state.history.length) ||
      (b.attributes?.threePoint??b.ovr)-(a.attributes?.threePoint??a.ovr));
}
function betweenGames(jump=""){
  const b=matchBrief(state),t=state.roleTrial,r=isCareer()?getRelationship(state):null;
  const issue=isCareer()?getClubIssue(state):null,lastIssue=recentClubIssue();
  if(!b&&!r&&!issue&&!lastIssue&&isCareer()&&!relationshipResult()&&!state.event)return jump;
  const previous=b && getRematchNote(state);
  let title=state.phase==="tower"?rosterText("타워 매치업","Tower matchup"):!b&&isCareer()?rosterText("라커룸","Locker room"):rosterText("오늘의 매치업","Today’s matchup");
  if(previous && previous.forfeitSide==null && !previous.won && previous.score[1]-previous.score[0]<=5){
    title=rosterText("리턴 매치","Rematch")+" · "+previous.score.join("–");
  }
  if(b?.rivalStyle)title=rivalReport(b.rivalStyle,rosterText,state).title;
  const info=b?prepHeadline(b):"";
  const rival=b?.record?'<small class="rivalRecord">'+h(seasonLabel(b.year)+" · "+rosterText(b.record.wins+"승 "+b.record.losses+"패",b.record.wins+"W "+b.record.losses+"L")+(b.record.champion?rosterText(" · 우승"," · Champions"):""))+'</small>':"";
  const result=relationshipResult();
  const labels=[];
  if(b?.player){
    const action=(b.selected?"✓ ":"")+prepAction(b);
    labels.push(btn("prepareMatch",h(action),"compact prep-toggle",
      `data-choice="${b.selected?"off":"on"}" aria-pressed="${b.selected}"`));
  }
  if(!isCareer()){
    labels.push(btn("rotationPlan",rosterText("선수 운영 · ","Rotation · ")+rotationTitle(),"compact"));
    if(t || state.roleRotation)labels.push(btn("trialDesk",rosterText("이전 조합 관리","Legacy rotation"),"compact"));
  }else if(r){
    const pending=r.response==="trust";
    const text=pending?localize(r.name)+" · "+promiseText(r.promise)+" ›":relationshipTitle(r);
    labels.push(btn(pending?"promiseRotation":"relationshipDesk",h(text),"compact"));
  }
  const meeting=r?labels.pop():"";
  const rows=isCareer()?requests(state,issue,r):[];
  const fresh=newRequests(state,rows).length;
  const pending=(issue&&!issue.response?issueDeskButton(issue):"")+(r&&!r.response?meeting:"")+(isCareer()?eventPanel():"");
  const notice=fresh?rosterText("신규 "+fresh,"New "+fresh):rosterText("보류 "+rows.length,"Held "+rows.length);
  const heading=rosterText("안건함","Inbox");
  const inbox=pending?`<details class="officeInbox"><summary>${heading}<b>${notice}</b></summary>
    <small>${rosterText("면담과 경기 관련 안건은 다음 경기 후 달라질 수 있습니다.","Meetings and game requests may change after tip-off.")}</small>${pending}</details>`:"";
  const confirmed=(r?.response?meeting:"")+(issue?.response?issueDeskButton(issue):"");
  const context=info?btn("matchBrief",h(info)+' <span aria-hidden="true">›</span>',"prep-details",
    `aria-haspopup="dialog" aria-label="${h(rosterText("상대 분석 · ","Opponent report · ")+info)}"`):"";
  const receipt=lastIssue?`<details class="club-issue-receipt"><summary>${rosterText("결과","Outcome")} · ${h(issueText(lastIssue.title))}</summary><small>${h(clubIssueOutcome(lastIssue))}</small></details>`:"";
  const play=b?`<h2>${title}${rival}</h2>${context}${labels.length?`<div class="actions">${labels.join("")}</div>`:""}`:"";
  const report=play+confirmed+(result?`<small>${h(result)}</small>`:"")+receipt;
  return (report?`<section class="office-notes betweenGames">${report}</section>`:"")+
    (inbox||jump?`<div class="officeExtras">${inbox}${jump}</div>`:"")+filmLink(state,rosterText,h,true);
}
function showMatchBrief(){
  const b=matchBrief(state);
  if(!b)return;
  const rest=localize(b.restPlayer?.name??"");
  const description={
    boards:rosterText("1쿼터 초반에 빅맨을 먼저 넣습니다. 기존 교체 순서는 잠시 밀립니다.","Bring the big in early in Q1, ahead of the usual rotation."),
    matchup:rosterText("두 선수가 함께 뛰면 지정 수비수가 상대 핵심을 맡고 원래 막던 선수는 동료에게 넘깁니다.","When both play, your defender switches onto their threat and a teammate picks up the original assignment."),
    security:rosterText("1쿼터 초반에 볼 운반을 맡길 선수를 먼저 투입합니다. 기존 교체 순서가 바뀝니다.","Give your ball handler priority in the early Q1 rotation, ahead of the usual sub."),
    spacing:rosterText("1쿼터 초반에 슈터를 먼저 배치하고 3점 기회를 노립니다. 그만큼 안쪽 시도는 줄어들 수 있습니다.","Use the shooter early in Q1 and look outside. Inside attempts may give way to threes."),
    inside:rosterText("1쿼터 초반에 외곽 시도를 줄이고 골밑을 공략합니다.","Trade threes for inside looks early in Q1."),
    spark:rosterText(rest+"의 목표 출전 시간을 8분 줄이고 1쿼터부터 교체합니다.","Cut "+rest+"’s target by 8 minutes and sub early in Q1.")
  }[b.plan];
  const ratio=(n,d)=>num(n)+" / "+num(d)+(d?" · "+num(Math.round(100*n/d))+"%":"");
  let evidence="";
  if(b.plan==="boards" && b.boardChances)evidence=list(rosterText("지난 경기 허용한 공격 리바운드","Offensive boards allowed / chances"),ratio(b.priorBoards,b.boardChances));
  if(b.plan==="security")evidence=list(rosterText("지난 경기 턴오버 / 공격권","Last game · turnovers / possessions"),ratio(b.priorTov,b.priorPossessions));
  if(b.plan==="spacing")evidence=list(rosterText("지난 경기 3점 시도 / 야투 시도","Last game · three-point / field-goal attempts"),ratio(b.priorThreeAtt,b.priorFga));
  if(b.plan==="inside")evidence=list(rosterText("지난 경기 3점 성공률","Last game · 3PT"),ratio(b.priorThreeMade,b.priorThreeAtt));
  if(b.plan==="spark"&&b.restPlayer)evidence=list(rest,rosterText("피로 ","Fatigue ")+num(b.restPlayer.fatigue)+rosterText(" · 컨디션 "," · condition ")+num(b.restPlayer.condition));
  const previous=getRematchNote(state);
  const rematch=previous?list(rosterText("지난 맞대결","Last meeting"),previous.score.join("–")+" · "+
    (previous.forfeitSide===0?rosterText("몰수패","Forfeit loss"):previous.forfeitSide===1?rosterText("몰수승","Forfeit win"):previous.won?rosterText("승","Win"):rosterText("패","Loss"))+
    (previous.streak>1?rosterText(" · 상대전 "+previous.streak+(previous.won?"연승":"연패")," · "+previous.streak+" straight "+(previous.won?"wins":"losses")):"")):"";
  const style=b.rivalStyle && rivalReport(b.rivalStyle,rosterText,state);
  const fallback=style && (state.floor>=10 || state.towerDraw?.kind==='ambush')?planName(secondPlan(b.rivalStyle,state.opponent,state.opponentYear),rosterText):"";
  const pivot=fallback?'<br>'+rosterText("막히면 → ","If stopped → ")+h(fallback)+(state.floor===15?'<br>'+rosterText("같은 공격을 3번 쓰면 다음부터 읽힙니다.","After three repeats, your next play is easier to read."):""):"";
  const read=style?'<p class="rivalRead"><strong>'+h(style.title)+'</strong> · '+h(style.read)+pivot+'</p>':'';
  const record=b.record;
  const finish=record?.champion?rosterText("우승","Champions"):record?.conferenceChampion?rosterText("파이널 진출","Finalists"):rosterText("플레이오프 진출","Playoffs");
  const club=isCareer()&&state.aiAccounts?.[b.team];
  const clubLine=club?.system?list(rosterText('선호 전술','Preferred scheme'),localize(tacticLabels[club.system]??club.system)):'';
  const teamRecord=record?list(rosterText("시즌 성적","Season record"),rosterText(record.wins+"승 "+record.losses+"패",record.wins+"W "+record.losses+"L")+" · "+finish):"";
  const heading=seasonLabel(b.year)+" · "+localize(teamLabel(b.team));
  const matchup=style?'<div class="towerMatchup">'+list(heading,prepTitle(b))+'</div>':list(heading,prepTitle(b));
  modal(state.phase==="tower"?rosterText("타워 매치업","Tower matchup"):rosterText("오늘의 매치업","Today’s matchup"),matchup+towerDateline(false)+teamRecord+read+clubLine+rematch+
    evidence+
    (b.player?'<p>'+h(description)+'</p>':'')+'<div class="actions">'+(b.player?btn("prepareMatch",h(prepAction(b)),"primary",`data-choice="on" aria-pressed="${b.selected}"`):"")+
    (b.player?btn("prepareMatch",rosterText("기본 계획 유지","Use regular plan"),"",`data-choice="off" aria-pressed="${!b.selected}"`):"")+'</div>');
}
function showRelationship(){
  const r=getRelationship(state);
  if(!r)return;
  const context={
    minutes:()=>list(rosterText("평소 → 지난 경기","Usual → last game"),num(r.usualMinutes)+" → "+num(r.lastMinutes)+rosterText("분"," min")),
    workload:()=>list(rosterText("지난 경기 출전","Last appearance"),num(r.lastMinutes)+rosterText("분"," min")),
    coldShot:()=>list(rosterText("지난 경기 3점슛","3PT last game"),num(r.lastThreeMade)+" / "+num(r.lastThreeAtt)),
    benchBreak:()=>list(rosterText("지난 경기 벤치 출전","Last game off the bench"),num(r.lastMinutes)+rosterText("분 · "," min · ")+num(r.lastPoints)+rosterText("득점"," PTS"))
  }[r.kind]?.()??"";
  const player=state.roster.find(p=>p.id===r.playerId || p.identityId===r.identityId);
  const slot=player && state.rotationPlan?playerSlot(rosterAssignments(state),player.id):null;
  const minutes=player?targetMinutes(player,slot):null;
  const terms=promiseText(r.promise);
  const plan=minutes==null || r.promise?.stat==="threeAtt"?"":list(rosterText("현재 출전 목표","Current rotation target"),num(minutes)+rosterText("분"," min"));
  const promiseLabel=rosterText("다음 경기 "+terms+" 약속","Promise "+terms+" next game");
  const explanation=r.promise?.stat==="threeAtt"?
    rosterText("다음 경기에서 실제 3점 시도 횟수에 따라 약속을 평가합니다.","The promise is judged by actual three-point attempts next game."):
    rosterText("다음 경기에서 실제로 뛴 시간에 따라 약속을 평가합니다.","The promise is judged by actual minutes played next game.");
  modal(relationshipTitle(r),context+plan+(r.response?
    '<p>'+h(r.response==="talk"?rosterText("역할에 대해 대화했습니다.","You discussed the player’s role."):promiseLabel)+'</p>':
    '<p>'+h(explanation)+'</p><p class="promiseTerms">'+rosterText("사기 · 대화 +1 / 이행 +3 / 불이행 −2","Morale · Talk +1 / Kept +3 / Missed −2")+'</p><div class="actions">'+btn("relationship",rosterText("역할에 대해 대화","Discuss role"),"",`data-id="${h(r.playerId)}" data-choice="talk"`)+
    btn("relationship",h(promiseLabel),"",`data-id="${h(r.playerId)}" data-choice="trust"`)+'</div>'));
}
function showTrial(){
  const t=state.roleTrial,rotation=state.roleRotation;
  const eligible=trialCandidates();
  const savedRotation=rotation?
    list(rosterText("저장한 조합","Saved rotation"),localize(rotation.name??state.roster.find(p=>p.id===rotation.id)?.name??""))+
      btn("trialAction",rosterText("기본 로테이션 복원","Restore normal rotation"),"",'data-choice="clearRotation"'):"";
  modal(rosterText("이전 조합 관리","Legacy rotation"),t?trialEditor(t,eligible):savedRotation);
}
function pairEvidence(pair){
  if(!pair)return "";
  const minutes=num(Math.round(pair.pairSeconds/60));
  return rosterText(pair.games+"경기 · 함께 "+minutes+"분 · 패스로 만든 3점 "+pair.pairAstThrees+"개",
    pair.games+" GP · "+minutes+" min together · "+pair.pairAstThrees+" threes off partner passes");
}
function trialEditor(t,eligible){
  const completed=t.games.length>=3;
  const options=eligible.filter(p=>p.id!==t.id);
  const header=list(localize(t.name),t.games.length+" / 3");
  const games=t.games.map(g=>list(localize(teamLabel(g.opponent)),trialLine([g]))+
    (g.partnerName?list(localize(g.partnerName),num(Math.round(g.pairSeconds/60))+rosterText("분 동시 출전 · 연결 3점 "," min together · assisted 3PM ")+num(g.pairAstThrees)):"")).join("");
  const report=t.games.length?'<p>'+h(trialLine(t.games))+'</p><details><summary>'+rosterText("경기별 기록","Game log")+'</summary>'+games+'</details>':"";
  const partner=t.partnerName?localize(t.partnerName):rosterText("기본 로테이션","Normal rotation");
  const ready=eligible.some(p=>p.id===t.id);
  const tested=completed?trialKeepOptions(state):[];
  const savedPartner=completed&&tested.length?field(rosterText("저장할 파트너","Partner to keep"),"trialKeepPartner",select([...tested.map(p=>p.id),""],tested[0].id,
    Object.fromEntries([["",rosterText("슈터만 저장","Shooter only")],...tested.map(p=>[p.id,localize(p.name)])])))+
    '<small id="trialPairEvidence" aria-live="polite">'+h(pairEvidence(tested[0]))+'</small>':"";
  const edit=completed?savedPartner+btn("trialAction",rosterText("로테이션에 저장","Keep rotation"),"primary",'data-choice="keep"'):
    field(rosterText("함께 뛸 선수","Pair with"),"trialPartner",select(["",...options.map(p=>p.id)],t.partnerId??"",
      Object.fromEntries([["",rosterText("기본 로테이션","Normal rotation")],...options.map(p=>[p.id,localize(p.name)])])))+
    btn("trialAction",rosterText("파트너 적용","Set partner"),"", 'data-choice="pair"'+(ready?"":" disabled"));
  const unavailable=!completed && !ready?'<p>'+rosterText("선수가 뛸 수 있어야 실험을 이어갑니다.","The trial continues when the player can play.")+'</p>':"";
  return header+(completed?"":list(rosterText("파트너","Partner"),partner))+unavailable+report+edit+
    btn("trialAction",rosterText("실험 종료","End trial"),"", 'data-choice="end"');
}
function projectedFive(){
  if(state.match)return state.match.sides[0].filter(p=>state.match.active[0].includes(p.id));
  return benchCoverage(state).cover.map(row=>row.starter);
}
function fitText(fit){
  return rosterText(fit.ko,fit.en);
}
function fitReport(players,tactics){
  const fits=lineupFit(players,tactics);
  if(players.length<5)return "";
  const option=rules.offense.find(offense=>offense!==tactics.offense && lineupFit(players,{...tactics,offense}).some(f=>!f.warning && f.key!=="cover"));
  const suggestion=option && !fits.some(f=>!f.warning && f.key!=="cover")?
    btn("previewFit",rosterText("추천 전술 · ","Try · ")+h(localize(tacticLabels[option])),"compact",'data-choice="'+h(option)+'"'):"";
  return '<div class="fitReport">'+fits.map(fit=>{
    const names=fit.ids.map(id=>players.find(p=>p.id===id)).filter(Boolean).map(p=>localize(p.name));
    return '<div class="'+(fit.warning?'conflict':'connection')+'"><b>'+h(fitText(fit))+'</b> '+h(names.join(" + "))+'</div>';
  }).join("")+suggestion+'</div>';
}
function prospectFit(card){
  const five=projectedFive();
  if(five.length!==5)return "";
  const target=five.find(p=>p.identityId===card.identityId)??five.find(p=>p.pos===card.pos);
  if(!target)return "";
  const after=five.map(p=>p===target?card:p);
  const fit=lineupFit(after,state.tactics).find(f=>f.ids.includes(card.id));
  if(!fit)return "";
  const partner=after.find(p=>p!==card && fit.ids.includes(p.id));
  return '<span class="fitTag">'+h(rosterText("선발 시 ","If starting · ")+fitText(fit)+(partner?" · "+localize(partner.name):""))+'</span>';
}
function clubLineup(){
  const five=projectedFive();
  const players=five.length?five:state.roster.filter(available).slice(0,5);
  const recruit=isCareer() && openingRecruitment(state).drawNow>0;
  const emptyPositions=[...data.positions];
  for(const p of players){
    const index=emptyPositions.indexOf(p.pos);
    if(index!==-1)emptyPositions.splice(index,1);
  }
  const seats=Array.from({length:5},(_,i)=>{
    const p=players[i];
    if(!p)return '<a class="openSeat" href="#'+state.mode+(recruit?'/gacha':'/roster')+'" aria-label="'+rosterText("빈자리","Open slot")+'"><span>+</span><small>'+h(localize(emptyPositions[i-players.length]))+'</small></a>';
    const name=localize(p.name);
    const compact=name.split(' ').at(-1);
    const label=players.some(q=>q && q.id!==p.id && localize(q.name).split(' ').at(-1)===compact)?name:compact;
    return btn("player",'<canvas data-person="'+h(p.identityId)+'"></canvas><span>'+h(label)+'</span><b>'+num(p.ovr)+'</b><i '+(p.fatigue>=45?'data-tired ':'')+'style="--energy:'+Math.max(0,100-p.fatigue)+'%"></i>',"seat",
      'data-id="'+h(p.id)+'" aria-label="'+h(localize(p.name)+" · "+rosterText("피로 ","Fatigue ")+num(p.fatigue))+'"');
  }).join("");
  const fit=five.length===5?lineupFit(five,state.tactics)[0]:null;
  const title=five.length?rosterText("선발 · 종합 / 체력","Starters · OVR / Energy"):rosterText("선발 라인업","Starting five");
  const note=fit?fitText(fit):players.length?rosterText("전술 설정","Tactics"):recruit?rosterText("선수 영입","Recruit"):rosterText("선수단","Roster");
  const depth=isCareer() && state.roster.length<12?'<div class="depthTrack"><b>'+rosterText("벤치","Bench")+'</b>'+Array.from({length:7},(_,i)=>'<i class="'+(i<state.roster.length-5?'filled':'')+'"></i>').join("")+'</div>':"";
  const backups=state.roster.filter(p=>!players.some(starter=>starter.id===p.id));
  const bench=backups.length?'<section class="benchSheet"><div><b>'+rosterText("벤치 로테이션","Bench rotation")+'</b>'+
    btn("rotationPlan",rosterText("출전 시간","Minutes"),"compact")+'</div><div class="benchPlayers">'+backups.map(p=>
      btn("player",'<canvas data-person="'+h(p.identityId)+'"></canvas><span>'+h(localize(p.name))+'</span><b>'+
        (available(p)?num(p.ovr):rosterText("결장","OUT"))+'</b>',"benchSeat",'data-id="'+h(p.id)+'"')
    ).join("")+'</div></section>':"";
  const weakest=openingWindow() && state.roster.length===12 && recruit?
    players.filter(p=>state.coins>=data.drawCost({machine:"enhanced",filters:[p.pos]})).sort((a,b)=>a.ovr-b.ovr)[0]:null;
  const draws=weakest?Math.floor(state.coins/data.drawCost({machine:"enhanced",filters:[weakest.pos]})):0;
  const reinforce=weakest?'<a class="openingGap" href="#career/gacha/need-'+h(weakest.pos)+'">'+h(localize(weakest.name))+" · "+weakest.ovr+
    '<b>'+h(localize(weakest.pos))+rosterText(" 보강 · 최대 "+draws+"회 ›"," · up to "+draws+" draws ›")+'</b></a>':"";
  const quick=openingWindow() && state.roster.length>=5 && !state.rotationPlan?
    btn("balancePreview",rosterText("포지션 균형 편성 미리보기","Preview balanced lineup"),"compact balancePreview"):"";
  return '<section class="fiveBoard"><div><b>'+title+'</b><a href="#'+state.mode+(players.length?'/tactics':recruit?'/gacha':'/roster')+'">'+h(note)+' ›</a></div><div class="fiveSeats">'+seats+'</div>'+depth+quick+reinforce+'</section>'+bench;
}
function towerGate(){
  const {rank,floor}=state.towerEntry;
  const bands=entryBands.map(([limit,n],i)=>{
    const range=i?(entryBands[i-1][0]+1)+"–"+limit:"1";
    return '<span class="'+(n===floor?'active':'')+'">'+rosterText(range+'위','#'+range)+'<b>'+n+'F</b></span>';
  }).join("");
  const steps=Array.from({length:15},(_,i)=>'<i style="--step:'+i+'" class="'+(i<floor-1?'towerSkipped':i===floor-1?'start':'')+'">'+(i+1)+'</i>').reverse().join('');
  return `<section class="towerGate"><div aria-hidden="true">${steps}</div><article>
    <small>${rosterText('정규 시즌 종료 · '+state.wins+'승 '+state.losses+'패','Season complete · '+state.wins+' W '+state.losses+' L')}</small>
    <h2>${rosterText("레전더리 타워","Legendary Tower")}</h2>
    <strong>${rosterText(rank+'위 → '+floor+'층 시작','#'+rank+' → Floor '+floor)}</strong>
    <p>${rosterText((floor===1?'건너뛴 층 없음':(floor-1)+'개 층 건너뜀')+' · 정복까지 '+(16-floor)+'승',(floor-1)+' skipped · '+(16-floor)+' wins to clear')}</p>
    <aside>${bands}</aside>
    <p>${rosterText('7일 휴식 완료 · 단판 탈락 시 다음 도전에 1명 계승 가능','7 days off · One loss ends the run. Carry one player into your next run.')}</p>
    <b>${floor}F · ${state.opponentYear} ${h(teamLabel(state.opponent))}</b>
    ${btn("enterTower",rosterText("타워 입장 →","Enter tower →"),"primary")}
  </article></section>`;
}
function runCtx(){
  return {h,rosterText,teamLabel,localize,btn,playerOptions,field,seasonBanner,seasonLabel,link,identities,tacticLabels};
}
function towerBadges(s){
  const first=s.towerEntry?.floor??(s.floor-s.history.filter(g=>g.phase==='tower').length);
  const seals=[3,6,9,12,15].map(n=>'<i class="'+(n<first?'missed':n<s.floor?'cleared':n<s.floor+3?'next':'')+'">'+n+'</i>').join('');
  return '<b class="towerSeals">'+seals+'</b>'+rosterText('정복까지 '+(16-s.floor)+'승 · ◆'+(s.stamps??0),(16-s.floor)+' wins left · ◆'+(s.stamps??0));
}
function runOverview(){
  const tools=runStrip(state,runCtx()), previous=previousRun(state,runCtx());
  if(state.phase!=="regular" || state.games>=5)return tools+previous+roadToTower();
  return tools+challengeLine(state,runCtx())+'<details class="runGuide"><summary>'+
    rosterText("타워 진입 조건","Tower entry")+'</summary>'+previous+roadToTower(false)+'</details>';
}
function roadToTower(showGoal=true){
  const floor=state.phase==="tower"?state.floor:0;
  const beforeRest=3-(floor-1)%3;
  const goal=floor===15?rosterText("결승 · 승리하면 타워 정복","Final · Win to clear"):
    floor>12?rosterText("정복까지 "+(16-floor)+"승",(16-floor)+" wins to clear"):
    rosterText("다음 3일 휴식까지 "+beforeRest+"승",beforeRest+" wins until a 3-day break");
  const rotation=floor?'<footer>'+goal+btn("rotationPlan",rosterText("체력 관리","Minutes"),"compact")+'</footer>':"";
  const rank=ranking(state).indexOf(state.team)+1;
  const predicted=entryFloor(rank);
  const skipped=(state.towerEntry?.floor??Math.max(1,state.floor-state.history.filter(g=>g.phase==="tower").length))-1;
  const route=floor?rosterText('단판 탈락 · '+skipped+'개 층 건너뜀','Sudden death · '+skipped+' skipped'):
    state.games?rosterText('현재 '+rank+'위 → 타워 '+predicted+'층 예상','#'+rank+' → Projected start '+predicted+'F'):rosterText('정규 시즌 1위 → 타워 4층 시작','Finish first → Start on 4F');
  const cells=Array.from({length:15},(_,i)=>'<i class="'+(i+1===floor?'here':i<skipped?'bypass':i<floor?'past':'')+'"></i>').join("");
  const chapter=!floor&&state.alternate?btn("routeDesk",rosterText("대진 선택 · ","Matchup · ")+h(localize(teamLabel(state.opponent)))+" / "+h(localize(teamLabel(state.alternate.team)))+" ›","routeBtn"):floor?'<small class="runChapter">'+towerBadges(state)+'</small>':('<small class="runChapter">'+seasonRace(state,rosterText)+'</small>');
  return '<div class="towerTrack'+(floor?'':' regularTrack')+'">'+chapter+(showGoal?challengeLine(state,runCtx()):"")+'<b>'+rosterText("정규 시즌","Season")+' '+state.games+'/82</b><span><i style="width:'+Math.min(100,state.games/82*100)+'%"></i></span><b>'+rosterText("타워","Tower")+' '+floor+'/15</b><div>'+cells+'</div><strong>'+route+'</strong>'+rotation+'</div>';
}
function openingRecruitNote(){
  const count=state.roster.length;
  if(count>=12)return "";
  const draws=Math.floor(state.coins/data.drawCost({machine:"general"}));
  return '<div class="openingRecruitNote"><b>'+rosterText("선발 5명 + 벤치 7명","5 starters + 7 reserves")+'</b><small>'+
    rosterText("일반 추첨 "+draws+"회 가능",draws+" standard draws available")+'</small></div>';
}
function recoveryReceipt(){
  const r=state.lastTeamRecovery;
  if(isCareer() || !r)return "";
  const label=rosterText("팀 회복","Team recovery");
  if(r.lessTired){
    const p=r.mostTired,name=localize(p.name);
    const count=rosterText("피로 회복 "+r.lessTired+"명","Fatigue ↓ "+r.lessTired+(r.lessTired===1?" player":" players"));
    return '<small class="teamRecoveryReceipt" aria-label="'+h(label)+'">'+h(count)+' · <span class="recoveredPlayer" title="'+h(name)+'">'+h(name)+'</span> '+num(p.before)+'→'+num(p.after)+'</small>';
  }
  const detail=r.returning?rosterText(r.returning+"명 복귀",r.returning+" cleared to play"):
    r.healing?rosterText("부상 기간 최대 "+num(r.days)+"일 단축","Rehab up to −"+num(r.days)+"d"):
    r.lessStressed?rosterText("부담 완화 "+r.lessStressed+"명",r.lessStressed+" less stressed"):
    rosterText("모두 회복 상태","Squad already rested");
  return '<small class="teamRecoveryReceipt" aria-label="'+h(label)+'">'+h(label+" · "+detail)+'</small>';
}
function allStarOffice(report){
  const title=rosterText("올스타 휴식기","All-Star break");
  const number=v=>num(Math.round(v*10)/10);
  let evidence;
  const statistic=report.comparisonKind??report.kind;
  if(["rebounds","turnovers","perimeter"].includes(statistic)){
    const metric={rebounds:rosterText("경기당 리바운드","Rebounds per game"),turnovers:rosterText("경기당 턴오버","Turnovers per game"),
      perimeter:rosterText("3점 성공률","3PT shooting")}[statistic];
    const unit=statistic==="perimeter"?"%":"";
    evidence=metric+" · "+rosterText("우리 ","Us ")+number(report.own)+unit+" / "+rosterText("상대 ","Opp ")+number(report.opponent)+unit;
    if(report.kind==="keep")evidence=rosterText("현재 전력 유지","Keep rotation")+" · "+evidence;
  }else if(report.kind==="depth"){
    const gap=report.position?rosterText(localize(report.position)+" 공석",localize(report.position)+" uncovered"):rosterText("벤치 보강","Bench depth");
    evidence=gap+" · "+rosterText("출전 가능 "+report.available+"명",report.available+" available");
    if(report.injured)evidence+=rosterText(" · 결장 "+report.injured+"명"," · "+report.injured+" unavailable");
  }else if(report.kind==="keep"){
    evidence=rosterText("리바운드·볼 관리·외곽에서 뚜렷한 열세 없음","No clear deficit on the glass, in ball security or outside shooting");
  }else{
    evidence=rosterText("전반기 팀 기록 부족 · 선수단에서 보강 자리 확인","Limited first-half data · review open roster spots");
  }
  const target=halfSeasonTarget(report),cost=data.drawCost({machine:target?"enhanced":"general",filters:target?[target]:[]});
  const sample=report.sampleGames===15?rosterText("전반기 15경기","First 15 games"):rosterText("전반기 기록 "+report.sampleGames+"/15경기","First-half records "+report.sampleGames+"/15");
  const focus={rebounds:rosterText("리바운더","Rebounder"),turnovers:rosterText("플레이메이커","Playmaker"),perimeter:rosterText("외곽 슈터","Perimeter shooter"),depth:report.position?localize(report.position):rosterText("벤치 자원","Bench depth")}[report.kind];
  const recruit=focus?rosterText(focus+" 영입 살펴보기","Scout · "+focus):rosterText("선수 영입 살펴보기","Browse recruits");
  return '<section class="office-notes all-star-office"><h2>'+title+'</h2><div><small>'+h(sample+" · "+rosterText(state.wins+"승 "+state.losses+"패",state.wins+"W "+state.losses+"L")+" · "+rosterText("다음 ","Next ")+localize(teamLabel(state.opponent)))+
    '</small><strong>'+h(evidence)+'</strong><a class="button'+(target || needsMatchRoster()?' primary':'')+'" href="#career/gacha/all-star">'+h(recruit)+'</a><small>'+
    h(rosterText("1회 "+cost+"코인 · 보유 "+num(state.coins)+"코인",cost+" coins per draw · "+num(state.coins)+" available"))+
    '</small>'+tipoffButton(rosterText("16번째 경기 시작","Start game 16"),target?"":"primary",'data-autoplay="true"',false)+matchRosterNote()+benchPreview()+'</div></section>';
}
const clubInk={ATL:"e05347",BOS:"21956a",BKN:"728093",CHA:"168c99",CHI:"c83249",CLE:"982f45",DAL:"2e75ae",DEN:"315c98",DET:"ca4050",GSW:"386bd2",HOU:"cf3548",IND:"2f6090",LAC:"3476bf",LAL:"7951bb",MEM:"507eaf",MIA:"b73b59",MIL:"36785c",MIN:"317796",NOP:"986445",NYK:"3566c4",OKC:"1996c6",ORL:"247cc0",PHI:"3075bd",PHX:"9154a9",POR:"cf4746",SAC:"8753b2",SAS:"788d99",TOR:"cd3650",UTA:"53785b",WAS:"af3947"};
function clubColor(){return "#"+(clubInk[state?.team]??"337d67");}
function uniforms(opponent=state?.opponent){
  const home=clubColor(),away="#"+(clubInk[opponent]??"b44643");
  const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const a=channels(home),b=channels(away);
  return [home,Math.hypot(...a.map((v,i)=>v-b[i]))<120?"#f1e5bd":away];
}
function dashboard() {
  if (!isCareer() && state.reward) return rewardPanel();
  const cap = isCareer() ? 29 : 82;
  const theme = specialOptions(state);
  const themeNote = theme
    ? list("스페셜 머신", theme.label + " · " + theme.remaining + "경기")
    : "";

  const standard = !pending() && !state.reward && !["offseason","ended"].includes(state.phase);
  const half=standard && allStarBreakReport(state);
  const season = isCareer() ? seasonLabel(state.season) : "도전 시즌";
  const opener = isCareer() && state.games===0 && state.phase==="regular";
  const reopening = opener && state.season===2020;
  const ready=standard && !state.match;
  const last=state.lastMatch;
  const film=ready && last?.events?.length ? btn("replayGame",rosterText("▶ 지난 경기","▶ Replay"),"officeReplay",
    'aria-label="'+h(rosterText("지난 경기 다시 보기 · ","Replay last game · ")+localize(teamLabel(last.opponent))+" "+last.score.join("–"))+'"'):"";
  const gameCard = standard ? `<div class="fixture-info"><span class="fixture-round">${h(fixture())}</span><div class="fixture-teams"><small>${(state.phase==="tower"?seasonLabel(state.opponentYear):rosterText("상대","Opponent"))}</small><b>${h(teamLabel(state.match?.opponent ?? state.opponent))}</b></div>${towerDateline()}${opener && !state.match?openingRecruitNote():""}<div class="fixture-actions">${tipoffButton(state.match?"경기 이어보기":"경기 시작 →","primary",'data-autoplay="true"')}${link("tactics","전술 설정")}</div>${matchRosterNote()}${scoutInfo()}</div><canvas class="fixture-art" data-arena="preview" aria-label="다음 경기 코트"></canvas>${film}` : matchPanel();
  const fixtureCard=`<section class="fixture ${standard?"regular-fixture":"panel"}"><h2>${state.phase==="ended"?rosterText("최종 결과","Final result"):state.phase==="offseason"?rosterText("시즌 결산","Season review"):reopening?rosterText("2020–21 재개막전","2020–21 reopening game"):"다음 경기"}</h2>${gameCard}${standard?benchPreview():""}${recoveryReceipt()}</section>`;
  const standings='<div class="office-stats">'+(half?film:"")+metric("전적",state.wins+"승 "+state.losses+"패")+metric("순위",state.games?ranking(state).indexOf(state.team)+1+" / 30":"—")+metric(isCareer()?"진행 경기":"부상 선수",isCareer()?state.games+" / "+cap:state.roster.filter(p=>!available(p)).length+"명")+'</div>';
  const finance=isCareer()?'<section class="office-notes"><h2>구단 현황</h2><div class="office-ledger">'+list("시즌",season)+list("운영 자금",num(state.money)+" M")+list("선수단",state.roster.length+"명")+list("부상 선수",state.roster.filter(p=>!available(p)).length+"명")+themeNote+'</div></section>':"";
  const form=isCareer()&&state.phase!=="ended"?careerForm():{};
  return `<div class="office ${ready&&!opener?"officeReady":""} ${state.phase==="tower"?"towerOffice":""}" style="--jersey:${clubColor()}">${half?allStarOffice(half):fixtureCard}${isCareer()&&!state.match&&!ready?eventPanel():""}${ready?betweenGames(half?"":form.jump):""}${ready && !isCareer()?runOverview():""}${ready?clubLineup():""}${standings}${financialWarning()}${form.panel??""}${finance}</div>`;

}
function seasonLabel(year) {
  return Number.isInteger(year)
    ? `${year}–${String(year + 1).slice(-2)}`
    : String(year ?? "—");
}
function scoutInfo() {
  const report = state.scoutingReport;
  if (!report || report.team !== state.opponent) return "";
  return (
    "<details><summary>상대 분석 · " +
    h(teamLabel(report.team)) +
    "</summary>" +
    report.leaders
      .map((p) => list(p.pos + " · " + p.name, "OVR " + num(p.ovr)))
      .join("") +
    "</details>"
  );
}
function towerDateline(includeRecord=true){
  const line=towerStory(state,rosterText,includeRecord);
  const twist=towerTwist(state,rosterText);
  if((!line && !twist) || state.match)return "";
  return '<div class="towerDateline">'+(twist?'<strong>'+h(twist)+'</strong> ':"")+h(line)+'</div>';
}
function fixture() {
  if (state.phase === "tower") {
    const tier=Math.min(5,state.floor===15?5:Math.floor((state.floor-1)/3));
    return rosterText("타워 "+state.floor+"층 · "+["도전자","우승 후보","엘리트","전설","거인","최종 결전"][tier],"Tower "+state.floor+"F · "+["Challengers","Contenders","Elite","Legends","Titans","Final"][tier]);
  }
  if (state.phase === "playoffs") {
    const series = state.playoffs?.series.find(
      (x) => x.a === state.team || x.b === state.team,
    );
    return (
      "플레이오프 " +
      num(state.playoffs.round) +
      "라운드" +
      (state.home?rosterText(" · 홈"," · Home"):rosterText(" · 원정"," · Away")) +
      (series
        ? " · 시리즈 " +
          (series.a === state.team
            ? [series.aw, series.bw]
            : [series.bw, series.aw]
          ).join(" – ")
        : "")
    );
  }
  return (
    (isCareer()
      ? seasonLabel(state.season)
      : (state.opponentYear ?? "") + " 상대 시즌") +
    " · 정규 시즌 " +
    num(state.games + 1) +
    "차전"
  );
}
function careerSeasonResult(){
  const {round,series,champion}=careerPlayoffResult(state);
  const rounds=[rosterText("플레이오프 미진출","Missed playoffs"),rosterText("1라운드 탈락","First-round exit"),
    rosterText("2라운드 탈락","Second-round exit"),rosterText("컨퍼런스 결승 탈락","Conference finals exit"),rosterText("파이널 준우승","Finals runner-up")];
  const title=champion?rosterText("리그 우승","League champions"):rounds[round];
  const score=series?" · "+series.wins+"–"+series.losses+rosterText(" · 상대 "," vs ")+h(teamLabel(series.opponent)):"";
  return '<b>'+h(title)+score+'</b><small>'+h(seasonLabel(state.season))+
    (champion?"":" · "+rosterText("우승","Champion")+" "+h(teamLabel(state.champion)))+'</small>';
}
function matchPanel() {
  if (pending())
    return `<p>${isCareer()?"대기 중인 선수 "+pending()+"명의 영입 여부를 결정하세요.":rosterText("선수를 영입하거나 카드의 강점을 기존 선수에게 전수하세요.","Sign the player or use the card to pass their skills to a roster player.")}</p><div class="actions space">${link("gacha", "영입 결과 확인")}</div>`;
  if (state.reward) return rewardPanel();
  if (state.phase === "offseason"){
    const expiring=state.roster.filter(p=>p.years===1 && !(p.contractStartSeason>state.season));
    const review=expiring.length ? '<div class="renewDesk">'+field(rosterText("만료 예정 선수","Expiring contracts"),"expiringPlayer",select(expiring.map(p=>p.id),expiring[0].id,Object.fromEntries(expiring.map(p=>[p.id,localize(p.name)+" · "+localize(p.pos)+" · "+p.ovr]))))+
      btn("contractReview",rosterText("재계약 협상","Review contract"))+'</div>' : "";
    return `<div class="offseasonDesk">${ceremony(state,rosterText)}${careerSeasonResult()}${seasonBanner(state,{h,teamLabel,seasonLabel})}${review}${expiring.length?`<small>${rosterText("다음 시즌을 시작하면 미계약 선수 "+expiring.length+"명이 떠납니다.",expiring.length+" unsigned player(s) will leave when the next season starts.")}</small>`:""}${btn("nextSeason","다음 시즌 시작","primary")}</div>`;
  }
  if (state.phase === "ended")
    return isCareer()
      ? seasonBanner(state,{h,teamLabel,seasonLabel})+'<p>'+rosterText("구단 파산으로 커리어가 종료되었습니다.","The club went bankrupt. Your career has ended.")+'</p><div class="actions">'+link("records",rosterText("시즌 기록","Season records"))+btn("newsetup",rosterText("새 커리어 시작","Start a new career"),"primary",'data-mode="career"')+'</div>'
      : legacyPanel(state,runCtx());
  return `<p class="small">${h(fixture())}</p>${!isCareer()&&!state.match?runStrip(state,runCtx())+challengeLine(state,runCtx()):""}${scoutInfo()}<p>${h(teamLabel(state.team))} <b>vs</b> ${h(teamLabel(state.opponent))}</p>${towerDateline()}<div class="actions space">${tipoffButton( state.match ? "경기 이어보기" : "경기 시작 →", "primary")}${link("tactics", "전술 설정")}</div>${matchRosterNote()}${benchPreview()}`;
}
function playerOptions(players=state.roster) {
  return players
    .map(
      (p) =>
        `<option value="${h(p.id)}">${h(p.name)} · ${h(p.pos)} · ${h(p.ovr)}</option>`,
    )
    .join("");
}
function individualReport(id){
  const forecast=individualForecast(state,id);
  if(!forecast)return "";
  const {before,after,gains}=forecast;
  const {player,gain}=growthPick(state,projectedFive());
  if(gain && player.id===id)gains.sort((a,b)=>Number(b.key===gain.key)-Number(a.key===gain.key));
  const lines=gains.slice(0,4).map(row=>localize(attrNames[row.key]??row.key)+" "+row.from+"→"+row.to);
  if(gains.length>4)lines.push(rosterText("외 "+(gains.length-4)+"개","+"+(gains.length-4)+" more"));
  return '<b>OVR '+before+' → '+after+'</b><br>'+h(lines.join(" · ")||rosterText("성장치 누적 · 즉시 변화 없음","Progress only · no immediate gains"));
}
function trainingOffer(reward){
  const labels={general:["전체 능력","All skills"],shooting:["슈팅","Shooting"],scoring:["득점","Scoring"],playmaking:["플레이메이킹","Playmaking"],defense:["수비","Defense"],physical:["신체","Physical"]};
  const {category}=rewardTraining(reward);
  return rosterText(...labels[category])+" · "+rosterText(reward.won?"기본 성장량 2배":"기본 훈련",reward.won?"Double base growth":"Standard training");
}
function recoveryOffer(){
  const r=recoveryPreview(state,projectedFive()),tired=r.mostTired;
  const parts=[];
  if(tired)parts.push(rosterText("피로 완화 "+r.lessTired+"명",r.lessTired+" less fatigued")+" · "+localize(tired.name)+" "+num(tired.before)+"→"+num(tired.after));
  if(r.refreshed)parts.push(rosterText("선발 "+r.refreshed+"명 피로 45 미만","Starters below 45 fatigue · +"+r.refreshed));
  if(r.healing)parts.push(rosterText("부상 "+r.healing+"명 최대 "+num(r.days)+"일 단축","Up to "+num(r.days)+" days off recovery for "+r.healing));
  if(r.returning)parts.push(rosterText(r.returning+"명 출전 가능",r.returning+" back available"));
  return parts.join(" · ") || rosterText("선수단 부담 완화","Ease squad stress");
}
function rewardPanel() {
  const r = state.reward;
  const drawScope = data.opponentOptions(r).year!=null ? r.year+"–"+String(r.year+1).slice(-2)+" · "+teamLabel(r.team) : teamLabel(r.team)+" · "+rosterText("역대 시즌","All seasons");
  const card = (choice, title, detail, disabled=false) => `<button class="rewardCard" data-act="${["growth","heal"].includes(choice)?"rewardSetup":"reward"}" data-choice="${choice}" ${disabled?"disabled":""}><canvas class="rewardIllustration" width="100" height="56" data-reward-art="${choice}" ${choice==="growth"?'data-category="'+h(rewardTraining(r).category)+'"':""} aria-hidden="true"></canvas><span class="rewardCopy">${choice.endsWith("Draw")?'<em>'+rosterText("특별 추첨","Special draw")+'</em>':""}<b>${h(title)}</b><small>${h(detail)}</small></span></button>`;
  const offers=rewardOffers(r);
  const conditions=(r.ticketFilters??[]).map(id=>localize(data.filterCatalog.find(f=>f.id===id).label)).join(" · ");
  const campers=offers.includes("prospectCamp")?practiceForecast(state,"prospectCamp"):[];
  const names=campers.map(row=>localize(row.name)+" "+row.before+"→"+row.after+
    (row.skill?" "+localize(attrNames[row.skill]??row.skill)+"+1":"")).join(" · ");
  const squad=offers.includes("teamPractice")?practiceForecast(state,"teamPractice"):[];
  const improved=squad.filter(row=>row.after>row.before).length;
  const trained=squad.filter(row=>row.gains>0).length;
  const practice=!trained?rosterText("성장치 누적 · 즉시 변화 없음","Progress only · no immediate gains"):rosterText("능력 상승 "+trained+"명 · OVR 상승 "+improved+"명",trained+" gain skills · "+improved+" gain OVR");
  const eighth=[...state.roster].sort((a,b)=>b.ovr-a.ovr)[7];
  const benchmark=eighth?rosterText("우리 팀 8위 ","8th on roster ")+num(eighth.ovr)+" · ":"";
  const depth=state.roster.filter(p=>p.pos===r.needPosition && available(p));
  const depthHint=rosterText("현재 "+depth.length+"명",depth.length+" active");
  const supports={
    filterDraw:["테마 캡슐","Themed capsule",conditions,conditions],
    positionDraw:["포지션 보강","Position scout",localize(r.needPosition??"")+" 1명 · "+depthHint,localize(r.needPosition??"")+" recruit · "+depthHint],
    upgradeDraw:["즉시전력 캡슐","Rotation upgrade","미보유 OVR "+num(r.upgradeMin??0)+" 이상","New player · OVR "+num(r.upgradeMin??0)+"+"],
    prospectCamp:["유망주 캠프","Prospect camp",names,names],
    primeDraw:["전성기 캡슐","Prime capsule","전성기 선수 1명","One prime player"],
    rookieDraw:["루키 캡슐","Rookie capsule","루키 선수 1명","One rookie player"],
    teamPractice:["합동 훈련","Team practice",practice,practice],
    heal:["선수 치료","Treat player","부상 선수 1명 완쾌","Heal one injured player"],
    tactics:["전술 강화","Boost tactics",state.phase==="ended"?"새 도전 첫 경기 팀 야투 정확도 ↑":"다음 경기 팀 야투 정확도 ↑",state.phase==="ended"?"Next run opener · team shooting ↑":"Next game · team shooting ↑"]
  };
  const cards=[card("draw",bonusPick(r)?rosterText("가챠 · 2명 중 1명","Pick 1 of 2"):rosterText("선수 가챠","Recruit draw"),drawScope),...offers.map(choice=>{
    if(choice==="recover")return card(choice,rosterText("팀 회복","Team recovery"),recoveryOffer());
    if(choice==="growth"){
      const {targets,player,gain,aligned}=growthPick(state,projectedFive());
      const name=player?courtNames([state.roster],localize)(player.name):"";
      const suggestion=gain?" · "+rosterText(aligned?"★ 철학 ":"추천 ",aligned?"★ Style ":"Try ")+name+" "+
        localize(attrNames[gain.key]??gain.key)+" "+gain.from+"→"+gain.to:"";
      return card(choice,rosterText("개인 훈련","Player training"),targets.length?
        trainingOffer(r)+suggestion:rosterText("모두 성장 한계 도달","All players at ceiling"),!targets.length);
    }
    const [ko,en,detail,translation]=supports[choice];
    return card(choice,rosterText(ko,en),rosterText(detail,translation),choice==="heal"&&!state.roster.some(p=>p.injury>0));
  })];
  const chances=["draw",...offers].map(key=>{
    const hint=recruitHint(state,key,runCtx());
    if(!hint)return "";
    const label=key==="draw"?rosterText("선수 가챠","Recruit draw"):rosterText(...supports[key]);
    return '<li><b>'+h(label)+'</b>'+h(hint)+'</li>';
  }).join("");
  const odds=chances?'<section class="rewardChances"><b>'+benchmark+rosterText("한 번 뽑을 때","Per pick")+'</b><ul>'+chances+'</ul></section>':"";
  return `<section class="legendResult">${ceremony(state,rosterText)}${legendScore(r.won,r.team)}${filmLink(state,rosterText,h)}<h3 class="rewardHeading">${rewardGoal(state,r,runCtx())}${state.lastMatch?.events?.length?btn("replayGame",rosterText("▶ 다시 보기","▶ Replay"),"compact"):""}</h3>${legacyRewardNote(state,runCtx())}<div class="rewardPrompt" ${state.phase==="ended"?"hidden":""}>${rosterText("보상 하나 선택","Choose one reward")}${r.canRefresh && !r.refreshed && !bonusPick(r) && state.stamps>=3?rosterText(" · 기본 가챠 고정 · 보유 ◆ "," · Recruit stays · ◆ ")+state.stamps:""}</div><div class="rewardGrid" aria-label="${rosterText("보상 하나 선택","Choose one reward")}">${cards.join("")}</div><details class="resultDetails"><summary>${rosterText("확률 · 상세","Odds & details")} ${identityLine(state,rosterText)||""}</summary>${odds}${identityEvidence(state,rosterText)}${sidelineRecap(state.lastMatch)}${gameMemory(state,{h,teamLabel,seasonLabel})}<p class="small">${rosterText("선수의 잠재력과 시즌별 기본 능력이 각 능력치의 성장 한계를 정합니다. 최대는 100입니다.","Each skill has its own ceiling based on the player’s potential and season ratings, up to 100.")}</p><div class="actions">${btn("finalHighlights",storyPlays(state.lastMatch).some(r=>r.from!=null)?rosterText("▶ 하이라이트 · 성장","▶ Highlights · Growth"):"경기 하이라이트")}${btn("finalStats","박스 스코어")}${btn("prob",rosterText("일반 가챠 확률","Recruit odds"))}${offers.filter(key=>key.endsWith("Draw")).map(key=>btn("prob",rosterText(supports[key][0]+" 확률",supports[key][1]+" odds"),"",'data-reward-draw="'+key+'"')).join("")}</div></details></section>`;
}
function legendScore(won, opponent) {
  const match=state.lastMatch, score=match?.score;
  const title=match?.forfeitSide===0 ? rosterText("몰수패","Forfeit loss") : match?.forfeitSide===1 ? rosterText("몰수승","Forfeit win") : won ? rosterText("승리","Victory") : rosterText("패배","Defeat");
  const jerseys=uniforms(opponent);
  const scoreName=courtNames(match?.sides,localize);
  const stars=match?.sides?.map((players,k)=>{
    const top=players.filter(p=>match.box[k][p.id]?.seconds>0).sort((a,b)=>match.box[k][b.id].pts-match.box[k][a.id].pts)[0];
    if(!top)return "";
    return '<div class="scoreStar" aria-label="'+h(localize(top.name))+'"><canvas data-person="'+h(top.identityId)+'" data-color="'+jerseys[k]+'"></canvas><span>'+h(scoreName(top.name))+'</span><b>'+match.box[k][top.id].pts+rosterText("점"," PTS")+'</b></div>';
  }).join("")??"";
  const stage=state.reward?.tower?(state.phase==="ended"?(won?rosterText("타워 정복","Tower cleared"):rosterText("도전 종료","Run over")):rosterText((state.reward.floor??state.floor-1)+"층 통과",(state.reward.floor??state.floor-1)+"F cleared")):
    state.reward?.round===82?rosterText("정규 시즌 종료","Season complete"):"";
  const medal=state.reward?.tower && won && state.reward.floor%3===0;
  const rest=match?.restDays?'<small>'+rosterText("휴식 "+match.restDays+"일 · 피로 최대 −"+match.restDays*5,match.restDays+" days off · Fatigue up to −"+match.restDays*5)+'</small>':"";
  return `<header class="resultBoard ${medal?"wonGate":""} ${won?"won":"lost"}"><h2>${medal?"★ ":""}${stage && state.reward?.tower?stage:title}</h2><strong>${score?h(score.join(" – ")):""}</strong>${forfeitNote(match)}<small>${h(teamLabel(state.team))} · ${h(teamLabel(opponent))}</small>${stage && !state.reward.tower?"<small>"+stage+"</small>":""}${rest}${stars}</header>`;
}
function forfeitNote(m){
  if(m?.forfeitSide!==0 && m?.forfeitSide!==1)return "";
  if(m.forfeitExit)return "<small>"+h(exitLabel(m.forfeitExit))+"</small>";
  const team=teamLabel(m.forfeitSide===0?state.team:m.opponent);
  return "<small>"+h(team)+" · "+rosterText("출전 가능 선수 3명 미만으로 경기 종료","Game ended with fewer than three eligible players")+"</small>";
}
function clockLabel(sec) {
  sec = Math.max(0, Math.round(Number(sec) || 0));
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}
function possessionPanel(m) {
  const team = m.ball === 0 ? state.team : m.opponent;
  return (
    '<div class="metrics">' +
    metric("공격권",getLanguage()==="en"?team:teamLabel(team)) +
    '<div class="metric"><small>'+rosterText("공격 제한","Clock")+'</small><b data-shot-clock>' + num(m.shotClock) + rosterText("초","s")+"</b></div>" +
    metric(rosterText("팀 파울","Fouls"), m.fouls.join("/")) +
    metric(rosterText("타임아웃","TO"), m.timeouts.join("/")) +
    "</div>"
  );
}
function nextSideLabel(side){
  return side===0?rosterText("다음 공격","Next offense"):rosterText("다음 수비","Next defense");
}
function benchPeriodKey(){
  const m=state.match,first=m.events[0];
  return [state.team,state.season,state.history.length,m.opponent,first?.clock,first?.playerId,m.quarter].join("|");
}
function openCallSheet(side,timeout=false,automatic=false,expanded=false){
  const m=readCourt();
  if(clutchBenchWindow(m)){
    const period=benchPeriodKey();
    lastBenchPeriod[state.mode]=period;
    try{localStorage.setItem("bd-bench-period-"+state.mode,period);}catch{}
  }
  const signal=readBenchSignal(m);
  // A live dynasty switch is visible before its shot. Keep the new scheme
  // actionable, but only use completed actions for the comparison log.
  const livePlan=clip?.before===state && clipTime<clip.duration && clip.event.side===1
    ? clip.event.court?.rivalPlan:null;
  const plan=livePlan || (m.dynasty?.shown && m.dynasty.left ? m.dynasty.plan : null);
  const plays=side===0?rules.offense:rules.defense;
  const sideButton=n=>btn("callSide",(n===1 && plan?"★ ":"")+nextSideLabel(n),"",`data-side="${n}" data-timeout="${Number(timeout)}" data-automatic="${Number(automatic)}" aria-pressed="${side===n}"`);
  const base=clip?.pending?.tactics?.[side===0?"offense":"defense"]??state.tactics[side===0?"offense":"defense"];
  const scheme=state.aiTactics[side===0?"defense":"offense"];
  const report=runReport(m.events,m.events.length-1);
  const onRun=m.events.at(-1)?.quarter===m.quarter && report.points>=8;
  const pivot=side===1?plan:null;
  const primary=pivot?answerTo(pivot):side===1 && onRun && report.threes>=2 ? "3-2 Zone" :
    side===1 && onRun && report.paint>=3 ? "2-3 Zone" : readCounter(side,scheme);
  const advice=callAdvice(m,side,scheme,primary,state.identity?.id==="motion",rosterText);
  const {fit,tactic:counter,symbol,label,level}=advice;
  const reserve=reserveOption(m,fit);
  const goal=liveGoal(state,m,runCtx());
  const objective=goal?gameGoal(state,m):null;
  const route=objective&&!objective.hit?({
    two:["컷인","Cut inside"],threeMade:["오픈 3점","Open 3"],bench:["벤치 활용","Use bench"],
    ast:["패스","Pass"],ace:["에이스","Star"],oreb:["풋백","Putback"],
    blk:["골밑 보호","Protect rim"],reb:["박스아웃","Box out"],tov:["볼 압박","Pressure"]
  })[objective.key]:null;
  const note=onRun? [rosterText(report.points+"점 연속 실점",report.points+"–0 run"),runEvidence(report,2)].filter(Boolean).join(" · "):signal?.[getLanguage()];
  // A matchup tip can conflict with the chosen philosophy. Make that cost explicit.
  const conflict=side===0 && state.identity?.id==="motion" && counter==="Isolation";
  const title=automatic?rosterText("클러치 작전판","Clutch play call"):timeout?rosterText("작전타임","Timeout"):rosterText("한 포제션 지시","Call one possession");
  if(automatic && !expanded && counter){
    const {icon,action,risk}=callIcon(counter,rosterText);
    const cost=conflict?rosterText("무빙 파이브 약화","Moving Five penalty"):risk;
    const rival=h(pivot?planName(pivot,rosterText):localize(tacticLabels[scheme]));

    const period=m.quarter>4?"OT"+(m.quarter-4):"Q"+m.quarter;
    const quick=btn("callPlay",icon+`<strong>${symbol} ${label} · ${action}</strong><small>${h(localize(tacticLabels[counter]))} · ${rosterText("1회","One play")}${cost?" · "+h(cost):""}</small>`,
      level==="fit"?"primary":"",`data-side="${side}" data-grade="${level}" data-tactic="${counter}"`);
    const keep=btn("resumeCourt",rosterText("그대로 경기 재개","Resume without a call"),level==="fit"?"":"primary");
    modal(title,`<section class="clutchChoice"><div><b>${period} ${clockLabel(m.clock)}</b><strong>${m.score[0]} – ${m.score[1]}</strong></div>
      <p>${nextSideLabel(side)} · ${rosterText("상대","Rival")} ${rival}</p>
      ${level==="fit"?quick+keep:keep+quick}
      ${btn("callSide",rosterText("전체 작전판","All plays")+" ›","compact",`data-side="${side}" data-automatic="1"`)}
    </section>`);
    return;
  }
  const form=pivot?new Map():matchupForm(m.events,side,scheme,rosterText);
  const latest=form.keys().next().value;
  const compare=latest?btn("compareCalls",`<strong>${rosterText("맞대결 기록","Matchup log")}</strong><small>${h(localize(tacticLabels[latest]))} · ${h(form.get(latest).at(-1))} ›</small>`,
    "compareCalls",'aria-pressed="false"'):"";

  const short=courtNames(m.sides,localize);
  const shortSkills={perimeterDefense:'Perimeter D',interiorDefense:'Inside D',offBallMovement:'Off-ball',ballHandling:'Handle',postScoring:'Post',insideScoring:'Inside'};
  const compareStat=p=>'<span>'+h(short(p.name))+' <b>'+h(getLanguage()==='en'&&shortSkills[p.key]||localize(attrNames[p.key]))+' '+p.value+'</b></span>';
  const seen=m.events.findLast(e=>e.side===side&&e.shotType&&e.court?.defense&&e.type!=="free");
  const lastGap=spaceRead(seen,m.sides,rosterText);
  const recent=lastGap?rosterText("직전 슛 ","Last shot ")+oppositionRead(seen,rosterText)+" · "+lastGap:"";
  const call=tactic=>{
    const {action,icon,risk}=callIcon(tactic,rosterText);
    const cost=conflict && tactic===counter?rosterText("무빙 파이브 약화","Moving Five penalty"):risk;
    return btn("callPlay",`${icon}<strong>${counter===tactic?symbol+" ":""}${action}</strong><small>${h(localize(tacticLabels[tactic]))}${tactic===base?'<span class="scheme-base">'+rosterText("기본","Base")+'</span>':""}${cost?" · "+h(cost):""}</small>${form.has(tactic)?`<small class="formLine" hidden>${h(form.get(tactic).join(" · "))}</small>`:""}`,"",
    `data-tip="${counter===tactic}" data-grade="${counter===tactic?level:""}" data-side="${side}" data-tactic="${h(tactic)}" aria-pressed="${(clip?.pending?.calls?.[side]??m.playCalls?.[side])===tactic}"`);
  };
  const huddle=timeout?`<canvas class="timeout-floor" data-arena="timeout" role="img" aria-label="${rosterText("선수들이 벤치의 감독에게 모입니다","Players gathering around their coach at the bench")}"></canvas>`:"";
  modal(title,`${huddle}<p class="small">${timeout?rosterText("1회 지시 · 공수 첫 슛까지 효과 2배","One call · 2× first shot per side"):rosterText("한 번만 적용 · 반복 지시 보너스 없음","One play only · No bonus for repeats")}</p>
    ${counter?`<div class="filmRead" data-grade="${level}"><span>${rosterText("상대","Rival")} · ${h(pivot?planName(pivot,rosterText):localize(tacticLabels[scheme]))}</span><b>${symbol} ${label} · ${h(localize(tacticLabels[counter]))}</b></div>`:""}
    ${goal?'<div class="callGoal">'+goal+(route?' · '+rosterText(...route):'')+'</div>':""}
    ${fit?`<details class="callFit"><summary>${h(recent||(m.active?.[0]?.length?rosterText("출전 선수 최고치 비교","Compare floor leaders"):rosterText("선발 최고치 비교","Compare starters")))}</summary><div>${compareStat(fit.us)}${compareStat(fit.them)}</div>${reserve?'<small>'+rosterText("벤치 대안 ","Bench option ")+compareStat(reserve)+'</small>':""}</details>`:""}
    ${note?`<p class="bench-signal">${h(note)}</p>`:""}<div class="actions">${sideButton(0)}${sideButton(1)}</div><div class="call-choices">${plays.map(call).join("")}${compare}</div>
    ${timeout || automatic?btn("resumeCourt",rosterText("기존 전술로 재개","Keep tactics & resume")):""}`);
}
function reviewSides(){
  return [...new Set([...tacticReview,...[0,1].filter(side=>state.match?.playCalls?.[side] || state.match?.instructions?.[side] || state.match?.reviewPlans?.[side])])];
}
function instructionReceipt(events){
  const e=recentInstruction(events,state.match.quarter);
  if(!e)return "";
  const t=rosterText;
  const tactic=e.court.playCall??(e.side===0?e.court.offense:e.court.defense);
  const report=callReport(e,state.match.sides,t);
  const {result,tone}=report,path=executionPath(e,report,t);
  const label=localize(tacticLabels[tactic]??tactic);
  const time=(e.quarter>4?periodLabel(e.quarter):t(e.quarter+"Q","Q"+e.quarter))+" "+clockLabel(e.clock);
  const source=e.court.playCall?t("직전 지시","Last call"):callSource(e,t);
  const shot=shotLabel(e,t);
  const gap=spaceRead(e,state.match.sides,t);
  const info=[source,time,label,oppositionRead(e,t),gap,path,path===report.path && shot!==path?shot:"",result,boostLabel(e,t)].filter(Boolean);
  return '<button type="button" data-act="callDetails" class="instruction-receipt" data-tone="'+tone+'" aria-label="'+h(info.join(" "))+'">'+
    '<span>'+h(gap||source+' · '+time)+'</span> <b>'+h(label)+'</b> '+h([shot,result].filter(Boolean).join(' '))+' ›</button>';
}
function readCourt(){
  return viewedMatch(state,clip,clip && clipTime>=clip.duration);
}
function callDetails(){
  const m=readCourt(),t=rosterText;
  const history=m.events.filter(reviewedPlay).slice(-4).reverse();
  const rows=history.map(e=>{
    const tactic=e.court.playCall??(e.side===0?e.court.offense:e.court.defense);
    const report=callReport(e,m.sides,t);
    const {result,tone}=report,path=executionPath(e,report,t);
    const helper=m.sides[e.side].find(p=>p.id===e.assistId);
    const board=e.rebounderId && m.sides[e.reboundSide]?.find(p=>p.id===e.rebounderId);
    const defender=m.sides[1-e.side]?.find(p=>p.id===e.defenderId)?.name??e.defenderName;
    const actor=(helper?localize(helper.name)+' → ':'')+localize(e.name);
    const rebound=board?(e.reboundSide===0?t('우리 리바운드 ','Our rebound '):t('상대 리바운드 ','Rival rebound '))+localize(board.name):'';
    const outcome=[actor,defender?t('수비 ','Defender ')+localize(defender):'',rebound].filter(Boolean).join(' · ');
    const fit=fitNames[e.court.fit];
    const fitLine=fit?(e.side===Number(e.court.fit==="cover")?t("우리","Us"):t("상대","Rival"))+' · '+fitText(fit):'';
    const matchup=(e.court.previousCover?localize(tacticLabels[e.court.previousCover])+' → ':'')+
      localize(tacticLabels[e.side?e.court.offense:e.court.defense]??'');
    const shot=shotLabel(e,t);
    const play=[localize(tacticLabels[tactic]??tactic),path,path===report.path && shot!==path?shot:'',result].filter(Boolean).join(' → ');
    const phase=e.side?t('수비','Defense'):t('공격','Offense');
    const caption=[periodLabel(e.quarter)+' '+clockLabel(e.clock),phase,callSource(e,t)].join(' · ');
    const notes=[spaceRead(e,m.sides,t),boostLabel(e,t),matchup?t('상대 전술 ','Against ')+matchup:'',fitLine].filter(Boolean).join(' / ');
    return '<article data-tone="'+tone+'"><small>'+h(caption)+'</small><b>'+h(play)+'</b>'+h(outcome)+'<small>'+h(notes)+'</small></article>';
  });
  modal(t('최근 작전 결과','Recent calls'),'<section class="callLog">'+rows.join('')+'</section>');
}
function watchMenu(){
  return '<div class="watch-choices">'+Object.keys(watchLabels).map(mode=>btn("watchMode",
    `<strong>${h(localize(watchLabels[mode]))}</strong><small>${h(localize(watchDescriptions[mode]))}</small>`,"",
    `data-mode="${mode}" aria-pressed="${watch===mode}"`)).join("")+`</div><label><input type="checkbox" id="autoBench" ${autoBench?"checked":""}> ${rosterText("클러치 작전판 자동 열기","Open clutch play calls automatically")}</label><p class="small">${rosterText("4쿼터·연장 마지막 1분, 3점 차 이내면 한 번 멈춥니다.","Pause once in the final minute of Q4 or each overtime when the margin is three or less.")}</p>`;
}
function matchScreen() {
  const m = state.match;
  if (!m && state.reward && !isCareer()) return rewardPanel();
  if (!m && !isCareer() && state.phase === "ended" && state.lastMatch) {
    const last = state.lastMatch;
    return `<section class="legendResult">${legendScore(wonMatch(last),last.opponent)}${sidelineRecap(last)}${matchPanel()}</section>`;
  }
  if(!m && isCareer() && state.lastMatch && (state.history.at(-1)?.season??state.season)===state.season)
    return careerPostgame(state.lastMatch);
  if (!m)
    return (
      panel("경기 센터", matchPanel()) +
      (state.lastMatch ? lastMatch(state.lastMatch) : "")
    );
  const currentClip=clip?.before===state?clip:null;
  const signal=readBenchSignal(m);
  const focusCourt=pref('controls',state.mode)==='focus';
  const layout=btn('focusCourt',focusCourt?rosterText('상세 조작 ＋','More +'):rosterText('집중 관전','Focus'),'','aria-expanded='+!focusCourt);
  const options=btn("watchOptions",watchLabels[watch],"watch-mode");
  const result=btn("skip", "결과 보기");
  const simple = !isCareer() && state.phase === "regular";
  const queued=currentClip?.pending;
  const waiting=[0,1].filter(i=>queued?.calls?.[i] || queued?.tactics?.[i?"defense":"offense"]);
  const pendingSides=reviewSides();
  const reviewSide = pendingSides.includes(currentClip?.event.side) ? currentClip.event.side : pendingSides[0]??waiting[0];
  const reviewKey = reviewSide === 0 ? "offense" : "defense";
  const executing=currentClip && reviewSide===currentClip.event.side && pendingSides.includes(reviewSide);
  const pendingCall=m.playCalls?.[reviewSide]??queued?.calls?.[reviewSide];
  const planned=reviewSide==null?null:executing?currentClip.event.court?.[reviewKey]:pendingCall??queued?.tactics?.[reviewKey]??state.tactics[reviewKey];
  const single=executing?currentClip.event.court?.playCall:pendingCall;
  const stage=executing?(reviewSide?rosterText("이번 수비","Defending"):rosterText("이번 공격","Attacking")):nextSideLabel(reviewSide);
  const source=single?rosterText("1회 지시","One play"):executing?callSource(currentClip.event,rosterText):rosterText("기본","Base");
  const bonus=m.instructions?.[reviewSide]===2?rosterText("작전타임","Timeout"):"";
  const reviewCue=reviewSide==null?"":[source,planned?localize(tacticLabels[planned]??planned):"",bonus].filter(Boolean).join(" · ")||rosterText("전술 변경","Scheme change");
  // Keep a deliberate call on court while the next shot uses a separate
  // timeout boost. The live ticker identifies the scheme on that shot.
  const receipt=executing || pendingCall || waiting.length || m.reviewPlans?.[reviewSide]?"":instructionReceipt(m.events);
  const lines=currentClip?.event.court?.active??m.active;
  const countLabel=courtCountLabel(lines);
  const strength='<small data-court-count'+(countLabel?'':' hidden')+'>'+countLabel+'</small>';
  const quickTimeout=btn("timeout",queued?.timeout?rosterText("작전 대기","Timeout queued"):rosterText("작전타임","Timeout")+" · "+num(m.timeouts[0]),"quickTimeout",m.timeouts[0]>0&&!queued?.timeout?"":"disabled");
  const quickTactics = `<div class="match-tactics">
    ${field(rosterText("기본 공격","Base offense"), "quickOffense", select(rules.offense, currentClip?.pending?.tactics?.offense??state.tactics.offense, tacticLabels))}
    ${field(rosterText("기본 수비","Base defense"), "quickDefense", select(rules.defense, currentClip?.pending?.tactics?.defense??state.tactics.defense, tacticLabels))}
    ${focusCourt?"":quickTimeout}
  </div>`;
  const [home,away]=uniforms(m.opponent);
  const rival=m.opponent??state.opponent;
  const awayLabel=m.rivalStyle?"’"+String(state.opponentYear).slice(-2)+" "+rival:teamLabel(rival);
  return `<section class="live-match${focusCourt?" focused":""}" style="--home:${home};--away:${away}" data-watch-mode="${watch}" data-watch-event="${m.events.length}" data-watch-quarter="${m.quarter}" data-watch-clock="${m.clock}" data-watch-progress="1"><div class="score"><div><span>${h(teamLabel(state.team))}</span><b>${num(m.score[0])}</b></div><div><small>${periodLabel(m.quarter)}</small><strong>${clockLabel(m.clock)}</strong>${strength}</div><div><span${m.rivalStyle?' translate="no"':""}>${h(awayLabel)}</span><b>${num(m.score[1])}</b></div></div>
    <div class="match-floor">${pref("camera",state.mode)==="wide"?'<canvas width="472" height="96" class="courtOverview" aria-hidden="true"></canvas>':""}<small class="instantBadge" hidden>${rosterText("↻ 다시 보기","↻ Replay")}</small>${simple?liveGoal(state,m,runCtx()):""}<canvas data-arena="match" class="court" aria-label="포제션별 경기 상황"></canvas><div class="onAir" hidden><canvas aria-hidden="true"></canvas><div><strong></strong><span></span></div><button data-act="runCall" hidden>${rosterText("대응 작전","Counter")}</button></div>${quickTactics}${reviewCue || receipt?`<div class="court-instruction" data-side="${reviewSide??""}" role="status">${receipt}${reviewCue&&!receipt?`<b${executing?' data-stage="live"':""}>${stage}</b> ${h(reviewCue)}`:""}</div>`:""}</div>
    <div class="call" aria-live="off"><small data-watch-beat></small> <span data-watch-call>${h(exitCall(m.last) || playCaption(m.last,localize,rosterText) || (!m.events.length && towerStory(state,rosterText)) || "경기 시작을 기다립니다.")}</span></div>
    <div class="match-controls">${btn("play", !watching ? "▶ 관전" : "Ⅱ 일시정지", "primary")}${btn("benchCall",rosterText("작전 지시","Call play")+(signal?`<small class="bench-signal">${rosterText("벤치 보고","Bench note")}</small>`:""),"sideline-call")}${focusCourt?quickTimeout:(simple?"":btn("step", rosterText("다음 공격","Next play")))+options+result}</div>
    ${possessionPanel(currentClip ? {...m,ball:currentClip.event.side}:m)}
    <div class="match-sheets">${focusCourt?options+layout+result:btn("matchStats", "박스 스코어")+btn("matchPlayers", "라인업")+btn("matchCoaching", "감독 전술")+layout}</div></section>`;

}
function boxScore(m) {
  if (!m?.box) return "";
  const groups = Array.isArray(m.box) ? m.box : Object.values(m.box);
  const columns = [
    "선수",
    rosterText("시간","Mins"),
    rosterText("득점","PTS"),
    rosterText("리바","REB"),
    rosterText("도움","AST"),
    rosterText("스틸","STL"),
    rosterText("블록","BLK"),
    rosterText("실책","TO"),
    rosterText("파울","PF"),
    "야투",
    "3점",
    "자유투",
    "+/-",
  ];
  function statCells(row) {
    const made = (a, b) => num(a) + "/" + num(b);
    return [
      row.name ?? row.id,
      clockLabel(row.seconds),
      num(row.pts),
      num(row.reb),
      num(row.ast),
      num(row.stl),
      num(row.blk),
      num(row.tov),
      num(row.pf),
      made(row.fgm, row.fga),
      made(row.threeMade, row.threeAtt),
      made(row.ftm, row.fta),
      num(row.plusMinus),
    ]
      .map((value) => "<td>" + h(value) + "</td>")
      .join("");
  }
  return groups
    .map((group, i) => {
      const entries = Array.isArray(group) ? group : Object.values(group ?? {});
      if (!entries.some((v) => v && typeof v === "object")) return "";
      return panel(
        i === 0 ? "우리 팀 기록" : "상대 팀 기록",
        `<div class="tableWrap boxTable"><table><thead><tr>${columns.map((c) => "<th>" + c + "</th>").join("")}</tr></thead><tbody>${entries.map((row) => "<tr>" + statCells(row) + "</tr>").join("")}</tbody></table></div>`,
      );
    })
    .join("");
}
function highLights(m) {
  const events = m.events ?? [];
  const highlights = events.map((event,index)=>{
    const details=highlightDetails(event,events[index+1]);
    return {event,index,details};
  }).filter(play=>play.details.length)
    .sort((a,b)=>b.details[0].priority-a.details[0].priority || b.index-a.index)
    .slice(0,12).sort((a,b)=>a.index-b.index);
  return panel("경기 하이라이트",highlights.map(({event,details})=>{
    const playsByPlayer=new Map();
    for(const detail of details){
      const name=detail.name ?? m.sides?.[detail.side]?.find(player=>player.id===detail.playerId)?.name;
      const player=name?localize(name):"";
      if(!playsByPlayer.has(player))playsByPlayer.set(player,[]);
      playsByPlayer.get(player).push(highlightLabel(detail,getLanguage()));
    }
    const titles=[...playsByPlayer].map(([name,plays])=>[name,...plays].filter(Boolean).join(" · "));
    return list(periodLabel(event.quarter)+" "+clockLabel(event.clock)+" · "+titles.join(" / "),
      event.score.join(" – "));
  }).join("") || "<p>아직 주요 장면이 없습니다.</p>");
}
function liveLineup(m) {
  if (!m.active?.some((line) => line.length)) return "";
  const rest=(m.foulRest??[]).map(r=>'<p>'+h(localize(m.box[0][r.id].name))+' · '+rosterText('벤치 휴식 ','Resting ')+clockLabel(r.seconds)+'</p>').join("");
  return rest+'<section class="floorUnits">'+m.active.map((ids,side)=>{
    const head='<div class="unitHead"><b>'+h(teamLabel(side===0?state.team:m.opponent))+'</b><span>'+rosterText("피로","Fatigue")+'</span><span>'+rosterText("파울","PF")+'</span></div>';
    const rows=ids.map(id=>{
      const p=m.sides[side].find(v=>v.id===id);
      if(!p)return "";
      const fouls=m.box[side][id].pf;
      return '<div class="lineItem"><span>'+h(p.pos+" · "+p.name)+'</span><span>'+num(p.fatigue)+'</span><b'+(fouls>=5?' class="dangerFouls"':'')+'>'+num(fouls)+'</b></div>';
    }).join("");
    return '<section>'+head+rows+'</section>';
  }).join("")+'</section>';
}
function careerPostgame(m){
  const active=["regular","playoffs"].includes(state.phase) && !pending() && !state.reward;
  let next;
  if(active){
    const issue=getClubIssue(state),meeting=getRelationship(state);
    const half=allStarBreakReport(state);
    const desk=Boolean(half);
    const rows=requests(state,issue,meeting);
    const fresh=newRequests(state,rows);
    const prepare='<a class="button career-prepare'+(desk?' primary':'')+'" href="#career/home">'+(half?rosterText("올스타 휴식기","All-Star break"):rosterText("다음 경기 준비","Prepare next game"))+'</a>';
    const tip=tipoffButton(rosterText("바로 경기 시작","Tip off now"),desk?"":"primary",'data-autoplay="true"');
    const agenda=fresh.length?(fresh.some(row=>row.startsWith("issue/"))?rosterText("새 구단 안건","New club issue"):rosterText("새 요청 "+fresh.length,"New requests "+fresh.length)):"";
    const nextLabel=rosterText("다음 상대","Next opponent")+" · "+localize(teamLabel(state.opponent))+(agenda?" · "+agenda:"");
    next='<div class="career-next"><small>'+h(nextLabel)+'</small><div class="actions">'+
      (desk?prepare+tip:tip+prepare)+'</div>'+matchRosterNote()+benchPreview()+'</div>';
  }else{
    next='<div class="career-next">'+matchPanel()+'</div>';
  }
  const record=state.history.at(-1)?.coach;
  const style=coachStyle(record?.id);
  const usage=style && record.total?'<small class="styleUsage">'+rosterText(...style.name)+
    rosterText(" · 공수 전술 일치 "," · Scheme use ")+record.hits+"/"+record.total+"</small>":"";
  const closing=m.periods.at(-1);
  const recap=filmLink(state,rosterText,h)+sidelineRecap(m)|| (closing?'<div class="desk-recap"><small>'+h(periodLabel(m.periods.length)+" · "+closing.join(" – "))+'</small></div>':"");
  return '<section class="panel career-final">'+legendScore(wonMatch(m),m.opponent)+
    recap+gameMemory(state,{h,teamLabel,seasonLabel})+next+lastMatchDetails(m)+
    (usage?'<details><summary>'+rosterText("전술 분석","Scheme breakdown")+'</summary>'+usage+'</details>':"")+'</section>';
}
function lastMatchDetails(m){
  const quarters=m.periods.map((score,i)=>list(periodLabel(i+1),score.join(" – "))).join("");
  return '<div class="period-strip">'+quarters+'</div><div class="actions">'+
    btn("finalHighlights",storyPlays(m).some(r=>r.from!=null)?rosterText("▶ 하이라이트 · 성장","▶ Highlights · Growth"):"경기 하이라이트")+btn("finalStats","박스 스코어")+'</div>';
}
function lastMatch(m) {
  return (
    panel(
      "최근 경기",
      "<strong>" +
        h(teamLabel(state.team)) +
        " " +
        h(m.score?.join(" – ")) +
        " " +
        h(teamLabel(m.opponent)) +
        "</strong>" +
        forfeitNote(m) + sidelineRecap(m) + lastMatchDetails(m),
    )
  );
}
const archive = { query: "", team: "", page: 0 };
function playerArchive() {
  const needle = archive.query.trim().toLocaleLowerCase();
  const matches = data.players.filter(
    (p) =>
      (!archive.team || p.team === archive.team) &&
      playerNameMatches(p.name, needle),
  );
  const offset = archive.page * 30;
  modal(
    "선수 도감",
    `<div class="inputGrid"><label class="field">선수 이름<input id="archiveSearch" type="search" value="${h(archive.query)}"></label>${field("프랜차이즈", "archiveTeam", select(["", ...data.teams], archive.team, { "": "전체 구단", ...cities }))}</div><p class="small">${num(matches.length)}개 시즌 · ${data.profileName === "original" ? "생성 선수" : "역사 데이터 프로필"}</p><div class="tableWrap"><table><thead><tr><th>선수 / 시즌</th><th>포지션</th><th>OVR</th></tr></thead><tbody>${matches
      .slice(offset, offset + 30)
      .map(
        (p) =>
          `<tr><td>${btn("archivePlayer", h(p.name) + " · " + h(p.year), "playerLink", `data-id="${h(p.id)}"`)}</td><td>${h(p.pos)}</td><td>${num(p.ovr)}</td></tr>`,
      )
      .join(
        "",
      )}</tbody></table></div><div class="controls space">${btn("archivePrev", "이전", "compact", offset ? "" : "disabled")}<small>${matches.length ? offset + 1 : 0}–${Math.min(matches.length, offset + 30)}</small>${btn("archiveNext", "다음", "compact", offset + 30 < matches.length ? "" : "disabled")}</div>`,
  );
}
function evidenceDetails(player) {
  const details = data.seasonDetailsFor(player.sourceSeasonId ?? player.id);
  const tendencies = player.tendencies ?? {};
  const tendencyLabels = {
    usage: "공격 관여",
    threePoint: "3점 비중",
    driving: "돌파",
    post: "포스트업",
    passing: "패스",
    offBall: "오프볼",
    screen: "스크린",
    defensiveAggression: "수비 적극성",
    reboundingAggression: "리바운드 적극성",
    transition: "속공",
    clutch: "클러치",
  };
  let content = Object.keys(tendencies).length
    ? `<details><summary>게임 행동 성향</summary><p class="small">${player.tendencyProvenance === "ESTIMATED" ? "시즌 기록과 역할을 바탕으로 추정한 게임 수치입니다." : "생성 선수의 게임 수치입니다."}</p>${Object.entries(
        tendencies,
      )
        .map(([k, v]) => list(tendencyLabels[k] ?? k, num(v * 100) + " / 100"))
        .join("")}</details>`
    : "";
  if (!details) return content;
  const asPercent = (n, m = 1) => (Number.isFinite(n) ? num(n * m) + "%" : "—");
  const advanced = details.advanced,
    shoot = details.shooting,
    pbp = details.playByPlay;
  const rows = [
    ["선수 효율 지수 (PER)", num(advanced?.per)],
    ["트루 슈팅 (TS%)", asPercent(advanced?.ts_percent, 100)],
    ["사용률 (USG%)", asPercent(advanced?.usg_percent)],
    [
      "평균 슛 거리",
      Number.isFinite(shoot?.avg_dist_fga)
        ? num(shoot.avg_dist_fga) + " ft"
        : "—",
    ],
    [
      "골밑 0–3 ft 시도 비중",
      asPercent(shoot?.percent_fga_from_x0_3_range, 100),
    ],
    ["코트 위 100포제션당 득실차", num(pbp?.on_court_plus_minus_per_100_poss)],
  ];
  if (pbp)
    for (const pos of data.positions)
      rows.push([
        pos + " 출전 비중",
        asPercent(pbp[pos.toLowerCase() + "_percent"]),
      ]);
  return (
    content +
    `<details><summary>역사적 시즌 기록</summary><p class="small">수집된 원본 통계 · 자료가 없는 항목은 —로 표시합니다.</p>${rows.map(([key, val]) => list(key, val)).join("")}</details>`
  );
}

function archiveDetail(id) {
  const p = data.players.find((p) => p.id === id);
  if (!p) return;
  modal(
    p.name,
    `<div class="player"><canvas data-person="${h(p.identityId)}"></canvas><strong>${h(teamLabel(p.team))} · ${h(p.pos)} · OVR ${num(p.ovr)}</strong></div>${list("시즌 / 버전", p.year + " / " + versionName[p.version])}${list("나이 / 신장", num(p.age) + "세 / " + num(p.height) + " cm")}${p.legendary ? list("명예의 전당", p.passive ?? "헌액") : ""}${list("수상", p.awards?.join(", ") || "기록 없음")}<details><summary>능력치 25개</summary>${Object.entries(
      p.attributes ?? {},
    )
      .map(([k, v]) => list(attrNames[k] ?? k, num(v)))
      .join(
        "",
      )}</details>${evidenceDetails(p)}${btn("archive", "도감으로 돌아가기")}`,
  );
}
function emergencyEditor() {
  modal(
    "긴급 선수 영입",
    field(
      "포지션",
      "emergencyPos",
      select(["", ...data.positions], "", { "": "부족한 포지션 자동 선택" }),
    ) +
      "<p>영입 비용 0.25 M · 연봉 0.5 M</p>" +
      btn("emergency", "긴급 선수 영입", "primary"),
  );
}
function releaseEditor(id) {
  const p = state.roster.find((v) => v.id === id);
  if (!p) return;
  const savings = -gameCostChange(state,-p.salary);
  modal(
    "선수 방출 확인",
    "<p><b>" +
      h(p.name) +
      "</b> 선수를 선수단에서 방출합니다.</p>" +
      list(rosterText("방출 비용","Release fee"), "0 M") +
      list(rosterText("다음 경기 절감액 · 세금 포함","Next-game savings incl. tax"), num(savings) + " M") +
      '<div class="actions space">' +
      btn("release", "방출 확정", "danger", 'data-id="' + h(id) + '"') +
      btn("player", "취소", "", 'data-id="' + h(id) + '"') +
      "</div>",
  );
}
function coachEditor(role) {
  const labels = {
    prospect: "유망주 육성",
    veteran: "베테랑 관리",
    morale: "사기 관리",
    crisis: "재정 위기 대응",
  };
  const current = state.coachProfiles?.[role];
  const effects = {
    prospect: "24세 이하 훈련 효과 +15%",
    veteran: "30세 이상 훈련 효과 +15%",
    morale: "경기당 사기 +1",
    crisis: "적자 운영 시 경기당 수입 +0.6 M",
  };
  const benefits =
    Object.entries(effects)
      .map(([key, description]) => list(labels[key], description))
      .join("") +
    "<p class='small'>같은 전문 분야의 효과는 한 번만 적용됩니다.</p>";
  modal(
    "코칭스태프 전문 분야",
    field(
      "전문 분야",
      "coachProfile",
      select(Object.keys(labels), current, labels),
    ) +
      list("현재 전문 분야", labels[current] ?? "미배정") +
      benefits +
      list("교체 비용", num(rules.coachFee ?? 2) + " M") +
      '<div class="actions space">' +
      btn("coach", "코치 교체", "primary", 'data-role="' + h(role) + '"') +
      "</div>",
  );
}

const rosterText=(ko,en)=>getLanguage()==="ko"?ko:en;

function rotationLabel(slot){
  if(slot==="sixth")return rosterText("핵심 식스맨","Sixth man");
  if(slot==="reserve")return rosterText("예비 선수","Reserve");
  const [role,pos]=slot.split("-");
  return localize(pos)+" "+(role==="starter"?rosterText("주전","starter"):rosterText("백업","backup"));
}
function playerSlot(assignments,id){
  return rotationSlots.find(slot=>assignments[slot]===id);
}
function rosterStatus(p){
  if(p.injury>0){
    if(p.health?.playThrough)return rosterText("부상 출전","Playing hurt");
    return rosterText("부상","Injured")+" · "+num(p.injury)+rosterText("경기"," games");
  }
  const condition=rosterText("컨디션","Condition")+" "+num(p.condition??100);
  return p.fatigue>65?condition+" · "+rosterText("피로","Fatigue")+" "+num(p.fatigue):condition;
}
let rosterOrder="rotation";
const orderLabels=()=>({
  rotation:rosterText("역할순","Rotation"),favorite:rosterText("★ 관심 선수 우선","★ Favorites first"),
  energy:rosterText("체력순","Energy"),growth:rosterText("성장 여력순","OVR room"),fit:rosterText("전술 적합도순","Tactical fit")
});
function playerControls(p){
  const roster=orderedRoster(state,rosterOrder,stars(state));
  const index=roster.findIndex(r=>r.p.id===p.id);
  const turn=(offset,label)=>btn("player",offset<0?"◀":"▶","",
    'data-id="'+h(roster[(index+offset+roster.length)%roster.length].p.id)+'" aria-label="'+label+'" '+(roster.length>1?'':'disabled'));
  const marked=roster[index].starred;
  return '<div class="profileNav">'+turn(-1,rosterText("이전 선수","Previous player"))+
    btn("watchPlayer",(marked?"★ ":"☆ ")+rosterText("관심","Favorite"),"",'aria-pressed="'+marked+'" data-id="'+h(p.id)+'"')+
    btn("compareRoster",rosterText("비교","Compare"),"",'data-id="'+h(p.id)+'" '+(roster.length>1?'':'disabled'))+
    turn(1,rosterText("다음 선수","Next player"))+'</div>';
}
function compareRoster(leftId,rightId){
  const players=orderedRoster(state,rosterOrder,stars(state)).map(r=>r.p);
  if(players.length<2)return;
  const a=players.find(p=>p.id===leftId)??players[0];
  const b=players.find(p=>p.id===rightId&&p!==a)??players.find(p=>p!==a&&p.pos===a.pos)??players.find(p=>p!==a);
  const picker=(id,player,other,title)=>'<label>'+title+'<select id="'+id+'">'+
    select(players.filter(p=>p!==other).map(p=>p.id),player.id,Object.fromEntries(players.map(p=>[p.id,localize(p.name)])))+'</select></label>';
  const metric=(name,x,y)=>{
    const cell=(n,opponent)=>'<span class="'+(n>opponent?'higher':'')+'"><i style="width:'+Math.max(0,Math.min(100,n||0))+'%"></i><b>'+num(n)+'</b></span>';
    return '<div class="compStat">'+cell(x,y)+'<strong>'+h(name)+'</strong>'+cell(y,x)+'</div>';
  };
  const line=(title,get)=>metric(title,get(a),get(b));
  const ratings=key=>line(localize(attrNames[key]??key),p=>(p.currentAttributes??p.attributes)?.[key]);
  const first=["threePoint","insideScoring","passing","ballHandling","perimeterDefense","interiorDefense","defensiveRebound"];
  const extra=data.attributes.filter(k=>!first.includes(k)&&k!=="potential");
  modal(rosterText("선수 비교","Compare players"),'<div class="compareDesk"><div class="compPick">'+
    picker("compLeft",a,b,localize(a.pos))+picker("compRight",b,a,localize(b.pos))+'</div>'+
    line(rosterText("종합","OVR"),p=>p.ovr)+line(rosterText("잠재력","Potential"),p=>p.potential)+
    line(rosterText("체력","Energy"),p=>rosterMetrics(state,p).energy)+
    line(rosterText("전술 적합도","Tactical fit"),p=>rosterMetrics(state,p).fit)+first.map(ratings).join("")+
    '<details><summary>'+rosterText("세부 능력치","More ratings")+'</summary>'+extra.map(ratings).join("")+'</details>'+
    '<div class="compPick">'+[a,b].map(p=>btn("player",rosterText("정보 보기","Profile"),"",'data-id="'+h(p.id)+'"')).join("")+'</div></div>');
  $("dialogbody").scrollTop=0;
}
function playbookInput(){
  return {offense:read("offense"),defense:read("defense"),focusId:read("focus"),
    tempo:Number(read("tempo")),outside:Number(read("outside"))};
}
function presetControls(){
  const slots=getPresets(state).map((plan,index)=>{
    const attrs='data-choice="'+index+'"';
    const labels=plan?localize(tacticLabels[plan.offense])+' · '+localize(tacticLabels[plan.defense]):rosterText("빈 슬롯","Empty");
    const focus=plan&&state.roster.find(p=>p.id===plan.focusId);
    const extra=plan?(plan.missing?rosterText("선수 없음 · 팀 중심","Absent · team focus"):focus?localize(focus.name):rosterText("팀 중심","Team focus"))+
      " · "+[rosterText("느림","Slow"),rosterText("균형","Even"),rosterText("빠름","Fast")][plan.tempo+1]+
      " · "+[rosterText("골밑","Paint"),rosterText("균형","Even"),rosterText("외곽","Outside")][plan.outside+1]:"";
    return '<div class="presetLine"><span><b>'+(index+1)+' · '+h(labels)+'</b><small>'+h(extra)+'</small></span>'+
      btn("savePlan",plan?rosterText("교체","Replace"):rosterText("저장","Save"),"",attrs)+
      btn("loadPlan",rosterText("적용","Apply"),"primary",attrs+(plan?"":" disabled"))+'</div>';
  });
  return '<details class="presetTray"><summary>'+rosterText("전술 프리셋","Tactic presets")+'</summary><small>'+
    rosterText("현재 선택한 전술과 세부 지시를 이 기기에 저장합니다.","Save selected schemes and instructions on this device.")+
    '</small>'+slots.join("")+'</details>';
}
function openSeasonFilm(id){
  const players=state.roster.filter(p=>seasonPairs(state,p).length);
  const selected=players.find(p=>p.id===id)??(players.length===1?players[0]:null);
  if(selected){
    playerDetail(selected.id);
    const film=$("dialogbody").querySelector(".seasonPair");
    if(film){
      film.open=true;
      film.scrollIntoView({block:"center"});
      film.querySelector("summary")?.focus({preventScroll:true});
    }
  }else if(players.length){
    const options=players.map(player=>{
      const years=[player.year,...seasonPairs(state,player).map(other=>other.year)].sort((a,b)=>a-b);
      return btn("seasonFilm",h(localize(player.name))+"<small>"+years.join(" · ")+"</small>","",'data-id="'+h(player.id)+'"');
    });
    modal(rosterText("시즌 연구","Season film"),'<div class="filmRoster">'+options.join("")+'</div>');
  }
}
// Pixel glyphs share the five visible scouting categories.
function signatureSkill(p){
  const skills=p.currentAttributes??p.attributes??{};
  return data.attributes.slice(0,20).filter(key=>Number.isFinite(skills[key])).sort((a,b)=>skills[b]-skills[a])[0];
}
function skillMark(key){
  if(!key)return "";
  const paths=[
    "M5 0h2v2H5zM2 2h3v1H2zm5 0h3v1H7zM2 4h8v6H2zM0 6h12v2H0zM5 2h2v10H5z",
    "M6 0h2v2H6zm2 2h2v2H8zm2 2h2v4h-2zM0 5h10v2H0zm8 3h2v2H8zm-2 2h2v2H6z",
    "M5 0h2v1h4v6h-1v2H8v2H7v1H5v-1H4V9H2V7H1V1h4zM5 3v5h2V3z",
    "M5 0h2v2h2v2h2v2H8V5H7v4H5V5H4v1H1V4h2V2h2zM1 10h10v2H1z",
    "M6 0h4L7 5h4l-7 7 1-5H1z"
  ];
  const path=paths[scoutingGroups.findIndex(([, ,keys])=>keys.includes(key))];
  return path?`<svg class="skillMark" role="img" aria-label="${h(localize(attrNames[key]))}" width="12" height="12" viewBox="0 0 12 12"><title>${h(localize(attrNames[key]))}</title><path fill="currentColor" fill-rule="evenodd" d="${path}"/></svg>`:"";
}
function rosterScreen() {
  const labels=orderLabels();
  const shortName=courtNames([state.roster],localize);
  const rows=orderedRoster(state,rosterOrder,stars(state)).map(({p,slot,metrics,starred})=>{
    const metric={fit:rosterText("전술 적합도","Fit"),energy:rosterText("체력","Energy"),growth:rosterText("성장 여력","OVR room")}[rosterOrder];
    const status=!metric||p.injury>0?rosterStatus(p):metric+" "+num(metrics[rosterOrder]);
    const role=rotationLabel(slot);
    const full=localize(p.name);
    const abbreviated=full.length>(getLanguage()==="en"?10:6)?shortName(p.name):full;
    const label=abbreviated===full?h(full):
      `<span class="rosterFull">${h(full)}</span><span class="rosterShort">${h(abbreviated)}</span>`;
    const summary=`<span class="rosterIdentity"><strong translate="no" title="${h(full)}" aria-label="${h(full)}">${skillMark(signatureSkill(p))}${starred?"★ ":""}${label}</strong><small>${h(role)}</small><small class="rosterCondition">${h(status)}</small></span>`;
    const portrait=`<canvas aria-hidden="true" width="42" height="38" data-person="${h(p.identityId)}"></canvas>`;
    const rating=`<span class="rosterOVR"><small>${rosterText("종합","OVR")}</small>${num(p.ovr)}</span>`;
    const opener=btn("player",portrait+summary+rating,"playerLink rosterPlayer",
      `data-id="${h(p.id)}" aria-haspopup="dialog" aria-controls="modal"`);
    return `<tr><td>${opener}</td><td>${h(role)}</td><td><strong>${num(p.ovr)}</strong></td><td>${num(p.stars)}★</td><td>${h(status)}</td>${isCareer()?`<td>${num(p.salary)} M / ${num(p.years)}년</td>`:""}</tr>`;
  });
  const editors=state.roster.length?`<div class="rosterEditors">${btn("autoLineupEdit",rosterText("자동 편성","Auto lineup"),"primary")}${btn("lineup",rosterText("수동 편성","Manual lineup"))}</div>`:"";
  const films=state.roster.filter(p=>seasonPairs(state,p).length).length;
  const study=films?btn("seasonFilm",rosterText("시즌 연구 "+films+"명","Film · "+films+(films===1?" player":" players")),"filmIndex"):"";
  const tools=state.roster.length?'<div class="rosterSort"><select aria-label="'+rosterText("정렬","Sort")+'" id="orderRoster">'+select(Object.keys(labels),rosterOrder,labels)+'</select>'+
    btn("compareRoster",rosterText("선수 비교","Compare"),"",' '+(state.roster.length>1?'':'disabled'))+study+'</div>':"";
  const resources=`<div class="rosterTools">${isCareer() && state.roster.length<12?btn("emergencyEdit","긴급 선수 영입"):""}${link("gacha","영입 센터")}${btn("archive","선수 도감")}</div>`;
  return panel("선수단 · "+state.roster.length+" / 12",editors+tools+
    (rows.length?`<div class="tableWrap"><table><thead><tr><th>선수</th><th>역할</th><th>OVR</th><th>별</th><th>상태</th>${isCareer()?"<th>계약</th>":""}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`:'<p class="empty">선수 영입 또는 긴급 영입으로 첫 선수단을 구성하세요.</p>')+resources,"rosterPanel");
}
function healthDetails(p) {
  const hState = p.health;
  const label = {
    minor: "경미한 부상",
    moderate: "중간 부상",
    severe: "장기 부상",
    illness: "질병",
    recurring: "재발",
  };
  const history = hState?.history ?? [];
  const control =
    hState?.kind === "minor" && !state.match
      ? btn(
          "availability",
          hState.playThrough ? "회복 전념" : "위험을 감수하고 출전",
          "",
          `data-id="${h(p.id)}" data-active="${hState.playThrough ? 0 : 1}"`,
        )
      : "";
  return (
    '<details><summary>컨디션 및 건강</summary><p class="small">이 구단 운영에서 발생한 게임 기록입니다.</p>' +
    list(
      "게임 내 상태",
      hState?.kind
        ? (label[hState.kind] ?? hState.kind)
        : p.injury > 0
          ? "부상"
          : "정상",
    ) +
    (hState?.daysRemaining
      ? list(
          "예상 회복",
          num(hState.daysRemaining) + "일 / 약 " + num(p.injury) + "경기",
        )
      : "") +
    list(
      "경기 감각 / 스트레스",
      num(p.sharpness ?? 75) + " / " + num(p.stress ?? 20),
    ) +
    list(
      "팀 호흡 / 잔여 내구도",
      num(p.chemistry ?? 20) +
        " / " +
        num(hState?.residualDurability ?? p.attributes?.durability),
    ) +
    (hState?.kind === "minor"
      ? list("경미한 부상 출전", hState.playThrough ? "출전 허용" : "회복 중") +
        "<p class='small'>출전하면 부상이 악화될 수 있습니다.</p>"
      : "") +
    control +
    history
      .slice(-4)
      .reverse()
      .map((e) =>
        list(
          "게임 " + num(e.day) + "일차 · " + (label[e.kind] ?? e.kind),
          num(e.duration) + "일",
        ),
      )
      .join("") +
    "</details>"
  );
}
function playerSkillRow(p,key,value){
    const name=h(localize(attrNames[key]??key));
    const cap=key==="potential"?null:attributeCeiling(p,key);
    return Number.isFinite(cap)?inspectRating(name,ratingMeter(value,cap),rosterText("현재 ","Current ")+num(value)+rosterText(" · 한계 "," · Cap ")+num(cap)):'<div>'+name+' <b>'+num(value)+'</b></div>';
}
function representativeRatings(p,entries){
  // One actual skill per area keeps every bar on the same scale as the full profile.
  const highlights=[[0,6],[6,9],[9,15],[15,19]].map(([start,end])=>
    entries.filter(([key])=>data.attributes.slice(start,end).includes(key)).sort((a,b)=>b[1]-a[1])[0]).filter(Boolean);
  return highlights.length?ratingLegend()+'<div class="profileBars">'+highlights.map(([key,value])=>playerSkillRow(p,key,value)).join('')+'</div>':'';
}
function playerDetail(id) {
  const p = state.roster.find((v) => v.id === id),
    source = data.players.find(
      (v) => v.id === (p?.sourceSeasonId ?? p?.sourceId),
    );
  if (!p) return;
  const entries=Object.entries(p.currentAttributes??p.attributes??source?.attributes??{});
  const skillRow=([key,value])=>playerSkillRow(p,key,value);
  const ratings=entries.length
    ? '<div class="playerRatingGrid">'+entries.map(skillRow).join('')+'</div>'
    : "";
  const skill=signatureSkill(p);
  const profile=representativeRatings(p,entries);
  $("modal").setAttribute("aria-labelledby", "dialogtitle");
  modal(
    p.name,
    playerControls(p)+`<div class="player"><canvas data-person="${h(p.identityId)}"></canvas><b>${h(p.pos)} · OVR ${num(p.ovr)} · ${num(p.stars)}★${skill?" · "+skillMark(skill)+h(localize(attrNames[skill])):""}</b></div>${profile}${pairPanel(state,p,{h,btn,rosterText,localize})}<div class="playerRole"><b>${h(rotationLabel(playerSlot(rosterAssignments(state),p.id)))}</b>${btn("lineup",rosterText("역할 변경","Change role"),"compact",`data-id="${h(id)}"`)}</div><div class="playerVitals">${list("컨디션 / 사기", num(p.condition ?? 100) + " / " + num(p.morale ?? 65)) + list("연령 / 잠재력", num(p.age) + "세 / " + num(p.potential))}</div><details><summary>선수 능력치</summary>${
      ratings || "<p>개별 능력치 기록이 없습니다.</p>"
    }</details><details><summary>${rosterText("선수 정보 · 경력","Player profile & career")}</summary>${list("시즌 버전", versionName[p.version ?? source?.version] ?? "생성 선수")}${list("피로 / 부상", num(p.fatigue) + " / " + num(p.injury) + "경기")}${p.legendary ? list("명예의 전당", p.passive?.name ?? p.passive ?? "헌액") : ""}${isCareer() ? list("연봉 / 계약", num(p.salary) + " M / " + num(p.years) + "년") : ""}${p.styles?.length ? list("플레이 스타일", p.styles.join(", ")) : ""}${p.awards?.length ? list("수상", p.awards.join(", ")) : ""}${list("성장", num(p.growth))}</details>${playerMemories(state,{h,teamLabel,seasonLabel},p)}${evidenceDetails(p)}${healthDetails(p)}${isCareer() && !state.match ? btn("releaseEdit", "선수 방출", "danger", `data-id="${h(p.id)}"`) : ""}${isCareer() && state.phase === "offseason" && p.years === 1 && !(p.contractStartSeason>state.season) ? field("재계약 기간", "renewYears", select(["1", "2", "3", "4"], "2")) + btn("renew", "재계약", "primary", `data-id="${h(p.id)}"`) : ""}`,
  );
  const body=$("dialogbody");
  body.scrollTop=0;
  let start;
  body.onpointerdown=e=>{
    start=e.isPrimary && e.pointerType==="touch" && !e.target.closest("button,select,input,summary")?[e.clientX,e.clientY]:null;
  };
  body.onpointerup=e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];
    start=null;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*2)
      body.querySelector(dx<0?".profileNav button:last-child":".profileNav button:first-child")?.click();
  };
}
function targetMinutes(player,slot){
  return plannedRoleMinutes(state,player,slot);
}
function promiseReminder(player){
  const r=state.relationships?.decision;
  return r?.response==="trust" && player.identityId===r.identityId?
    '<p class="promiseTerms">'+h(rosterText("약속 · ","Promise · ")+promiseText(r.promise))+'</p>':"";
}
function rotationEditor(id = state.roster[0]?.id) {
  const player = state.roster.find((p) => p.id === id);
  if (!player) return;
  modal(
    "역할 및 출장 시간",
    promiseReminder(player)+field(
      "선수",
      "rotId",
      select(
        state.roster.map((p) => p.id),
        id,
        Object.fromEntries(state.roster.map((p) => [p.id, p.name])),
      ),
    ) +
      field(
        "공격 역할",
        "role",
        select(["core", "normal", "support"], player.role ?? "normal", {
          core: "핵심",
          normal: "일반",
          support: "지원",
        }),
      ) +
      field(
        "목표 출장 시간",
        "minutes",
        select(
          Array.from({ length: 49 }, (_, i) => String(i)),
          String(
            targetMinutes(player,state.rotationPlan && playerSlot(rosterAssignments(state),id)),
          ),
        ),
      ) +
      btn("rotation", "선수 역할 적용", "primary"),
  );
}
function autoLineupEditor(mode="overall"){
  const assignments=autoAssignments(state,mode);
  const labels={
    overall:rosterText("종합 능력치 우선","Highest ratings"),
    balanced:rosterText("포지션 균형","Position balance"),
    tactical:rosterText("전술 적합도","Tactical fit")
  };
  const plan=rotationSlots.map(slot=>{
    const p=state.roster.find(player=>player.id===assignments[slot]);
    if(!p)return "";
    return `<li><small>${h(rotationLabel(slot))}</small><strong>${h(localize(p.name))}</strong><b>${num(p.ovr)}</b></li>`;
  }).join("");
  const explanations={
    overall:rosterText("종합 능력치가 높은 선수부터 기용합니다.","Give priority to players with the highest overall ratings."),
    balanced:rosterText("주 포지션과 보조 포지션을 고려해 다섯 자리를 채웁니다.","Cover all five positions using primary and secondary positions."),
    tactical:localize(tacticLabels[state.tactics.offense])+" · "+localize(tacticLabels[state.tactics.defense])
  };
  modal(rosterText("자동 편성","Auto lineup"),`<div class="rotationDesk">
    ${field(rosterText("편성 기준","Selection criteria"),"autoLineupMode",select(Object.keys(labels),mode,labels))}
    <p class="rotationNote">${h(explanations[mode])}</p>
    <div class="rotationSection"><b>${rosterText("편성 미리보기","Lineup preview")}</b><span>${rosterText("종합","OVR")}</span></div>
    <ul class="rotationPreview">${plan}</ul>
    ${btn("autoLineupSave",rosterText("이 조합 적용","Apply this lineup"),"primary rotationSave")}
  </div>`);
}
function lineupEditor(id=state.roster[0]?.id,selected,compareKey){
  const assignments=rosterAssignments(state);
  const p=state.roster.find(player=>player.id===id);
  if(!p)return;
  const current=playerSlot(assignments,id);
  const destination=selected??current;
  const other=state.roster.find(player=>player.id===assignments[destination] && player.id!==id);
  const roles=Object.fromEntries(rotationSlots.map(slot=>[slot,rotationLabel(slot)]));
  const ordered=rotationSlots.map(slot=>state.roster.find(player=>player.id===assignments[slot])).filter(Boolean);
  const names=Object.fromEntries(ordered.map(player=>[player.id,localize(player.name)+" · "+localize(player.pos)+" · "+num(player.ovr)]));
  const live=state.match?.sides[0].find(player=>player.id===id)??p;
  const ratings=live.currentAttributes??live.attributes??{};
  const keyStats=["threePoint","passing","perimeterDefense","interiorDefense","defensiveRebound","speed"];
  const profile=`<div class="rotationProfile"><canvas data-person="${h(p.identityId)}" aria-hidden="true"></canvas><div><b>${h(localize(p.name))}</b><small>${h([p.pos,...(p.secondaryPositions??[])].map(pos=>localize(pos)).join(" / "))} · ${h(rosterStatus(live))}</small></div><span><small>${rosterText("종합","OVR")}</small><b>${num(p.ovr)}</b></span></div>`;
  if(compareKey && !keyStats.includes(compareKey))keyStats.splice(-1,1,compareKey);
  const stats=keyStats.filter(key=>Number.isFinite(ratings[key])).map(key=>playerSkillRow(p,key,ratings[key])).join("");
  const switchNote=other?rosterText("자리 교환","Swap roles")+" · "+localize(other.name)+" → "+rotationLabel(current):"";
  modal(rosterText("수동 편성","Manual lineup"),`<div class="rotationDesk">
    ${field(rosterText("선수 선택","Select player"),"lineupPlayer",select(ordered.map(v=>v.id),id,names))}
    ${profile}<div class="profileBars">${stats}</div>
    <p class="rotationHealth">${rosterText("피로","Fatigue")} <b>${num(live.fatigue??0)}</b> · ${rosterText("사기","Morale")} <b>${num(live.morale??65)}</b></p>
    ${field(rosterText("로테이션 역할","Rotation role"),"lineupRole",select(rotationSlots,destination,roles))}
    <p class="rotationNote">${rosterText("목표 출장","Target minutes")} <b>${num(targetMinutes(p,destination))}${rosterText("분"," min")}</b></p>
    ${switchNote?`<p class="rotationNote">${h(switchNote)}</p>`:""}
    ${btn("lineupsave",rosterText("역할 적용","Apply role"),"primary rotationSave")}
  </div>`);
}
const playDescriptions={
  'Pick and Roll':['스크린 후 골밑으로 롤','Screen, then roll to the rim'],
  'Triangle Offense':['삼각 대형에서 패스','Pass through the triangle'],
  'Five Out':['다섯 명이 외곽으로','Spread all five outside'],
  'Run and Gun':['빠른 속공 · 실책과 피로 ↑','Push pace · more turnovers & fatigue'],
  'Isolation':['공간을 비워 일대일','Clear space for a one-on-one'],
  'Post Up':['골밑 공략 · 반칙 유도','Attack inside · draw fouls'],
  'Motion Offense':['오프볼 강점으로 컷인','Find skilled cutters'],
  'Man to Man':['각자 한 명을 수비','Each defender guards one player'],
  '2-3 Zone':['골밑 보호 · 외곽 노출','Guard paint · allow 3s'],
  '3-2 Zone':['외곽 압박 · 골밑 노출','Guard arc · expose paint'],
  'Switch Defense':['스크린 때 수비 교대','Switch assignments on screens'],
  'Full Court Press':['실책 유도 · 피로와 반칙 ↑','Force TOs · fatigue & fouls ↑'],
  'Double Team':['협공 · 패스에 취약','Trap · vulnerable to passes'],
  'Drop Coverage':['빅맨이 골밑으로 물러남','Drop the big toward the rim']
};
function tacticDescription(value){
  const copy=playDescriptions[value];
  return copy?rosterText(copy[0],copy[1]):'';
}
function rotationChoices(){
  return {
    balanced:[rosterText("균형 운영","Balanced"),rosterText("주전과 벤치에 고르게 기회 배분","Share minutes across both units")],
    starters:[rosterText("주전 집중","Lean on starters"),rosterText("주전 출전 증가 · 피로 부담","Longer starter shifts, more fatigue")],
    deep:[rosterText("벤치 확대","Deep bench"),rosterText("백업을 더 자주 투입해 주전 휴식","More bench minutes to rest starters")],
    stagger:[rosterText("에이스 교대","Stagger stars"),rosterText("주전 상위 두 명 중 한 명은 코트에","Keep one of your top two starters on court")]
  };
}
function rotationTitle(){
  return rotationChoices()[state.rotationStrategy]?.[0]??rosterText("기본 편성","Current lineup");
}
function showRotationPlan(strategy=state.rotationStrategy??"balanced",bench=state.benchOffense??""){
  const choices=rotationChoices();
  const minutes=projectedMinutes(state,strategy);
  const plan=rosterAssignments(state);
  const rows=rotationSlots.map(slot=>state.roster.find(p=>p.id===plan[slot])).filter(Boolean);
  const unit=(players,title)=>{
    const total=players.reduce((sum,p)=>sum+(minutes[p.id]??0),0);
    const ovr=total?Math.round(players.reduce((sum,p)=>sum+p.ovr*(minutes[p.id]??0),0)/total):"—";
    return '<div><b>'+title+' · '+total+rosterText("분"," min")+" · "+rosterText("종합 ","OVR ")+ovr+'</b>'+players.map(p=>
      '<div class="shiftRow" style="--share:'+Math.min(100,(minutes[p.id]??0)*100/48)+'%"><canvas data-person="'+h(p.identityId)+'"></canvas><span>'+h(localize(p.name))+'</span><strong>'+ (available(p)?num(minutes[p.id]??0):rosterText("결장","OUT"))+'</strong></div>'
    ).join("")+'</div>';
  };
  const presets=Object.entries(choices).map(([key,[title,detail]])=>
    btn("previewRotation","<b>"+title+"</b><small>"+detail+"</small>","",`data-choice="${key}" aria-pressed="${strategy===key}"`)).join("");
  const starters=rows.slice(0,5).filter(available);
  const fatigue=fn=>Math.round(starters.reduce((sum,p)=>sum+fn(p),0)/Math.max(1,starters.length));
  const forecast=starters.length && !state.match?'<div class="workload">'+rosterText("선발 평균 피로 예상","Starter fatigue forecast")+'<b>'+fatigue(p=>p.fatigue)+' → '+fatigue(p=>projectedFatigue(p,state,minutes[p.id]??0))+'</b></div>':"";
  const selected=strategy??"";
  modal(rosterText("출전 시간 · 벤치 전술","Minutes & bench offense"),
    '<div class="shiftPlans">'+presets+'</div><div class="minuteSplit"><i style="width:'+rows.slice(0,5).reduce((sum,p)=>sum+minutes[p.id],0)/2.4+'%"></i></div><div class="shiftUnits">'+
    unit(rows.slice(0,5),rosterText("주전","Starters"))+unit(rows.slice(5),rosterText("벤치","Bench"))+'</div>'+
    forecast+field(rosterText("벤치 2명 이상 출전 시 공격","Offense with 2+ reserves"),"benchOffense",
      select(["",...rules.offense],bench,{"":rosterText("주전 전술 유지","Same as starters"),...tacticLabels}))+
    '<div class="applyDock">'+btn("saveRotation",rosterText("운영 적용","Apply rotation"),"primary",`data-choice="${selected}"`)+'</div>');
}

function tacticsScreen() {
  const t = state.tactics,
    live = state.match;
  const matchup = live
    ? "<details><summary>수비 매치업</summary>" +
      field("수비 선수", "defender", playerOptions()) +
      field(
        "상대 득점원",
        "opponentId",
        live.sides[1]
          .map(
            (p) =>
              '<option value="' +
              h(p.id) +
              '">' +
              h(p.name) +
              " · " +
              h(p.pos) +
              "</option>",
          )
          .join(""),
      ) +
      btn("matchup", "매치업 적용") +
      "</details>"
    : "";
  const rotation = state.roster.length
    ? btn("rotationEdit", "역할 및 출장 시간")
    : "";

  return panel(
    "감독 전술",
    `${careerDesk(state,runCtx())}<div class="playbookChoices">
      <div>${field("공격 전술","offense",select(rules.offense,t.offense,tacticLabels))}<small data-play-hint="offense">${h(tacticDescription(t.offense))}</small></div>
      <div>${field("수비 전술","defense",select(rules.defense,t.defense,tacticLabels))}<small data-play-hint="defense">${h(tacticDescription(t.defense))}</small></div>
    </div><details class="playbookDetails"><summary>${rosterText("세부 지시 · 선수 호흡","Game plan · Pairs")}</summary><div class="inputGrid">
      ${field("공격 템포","tempo",select(["-1","0","1"],String(t.tempo??0),{"-1":"느리게",0:"균형",1:"빠르게"}))}
      ${field("외곽 공격 비중","outside",select(["-1","0","1"],String(t.outside??0),{"-1":"골밑 중심",0:"균형",1:"외곽 중심"}))}
      ${field("공격 중심 선수","focus",select(["",...state.roster.map(p=>p.id)],t.focusId??"",{"":"팀 중심",...Object.fromEntries(state.roster.map(p=>[p.id,p.name]))}))}
    </div><div class="linkPreview" aria-live="polite">${partnership(t.offense,t.focusId)}</div></details>${presetControls()}<div class="actions playbookActions">${btn("tactics","전술 적용","primary")}${state.roster.length?btn("lineup","라인업 설정"):""}${rotation}</div>${state.roster.length?btn("rotationPlan",rosterText("주전·벤치 운영","Rotation")+" · "+rotationTitle()+"<small>"+rosterText("벤치 공격 · ","Bench offense · ")+localize(tacticLabels[state.benchOffense]??rosterText("주전 전술 유지","Same as starters"))+"</small>","shiftOpen"):""}${tacticsBoard(state,projectedFive(),t.offense,runCtx())}${fitReport(projectedFive(),t)}${matchup}`, "playbook"
  );
}
function trainingScreen() {
  return renderTraining(state,{h,num,select,field,btn,panel});
}
function financePanel(payroll) {
  const f = fanMetrics(state),
    rows = state.finance ?? {};
  const categories = {
    tickets: "입장권",
    merchandise: "굿즈",
    broadcast: "중계권",
    sponsor: "후원",
    performance: "성적 보상",
    salary: "연봉",
    tax: "사치세",
    minimum: rosterText("최저 연봉 미달분","Payroll floor shortfall"),
    operations: rosterText("구단 운영비","Club operations"),
    postseason: rosterText("플레이오프 급여·사치세","Playoff pay & tax"),
  };
  return panel(
    "시즌 수입·지출",
    list(rosterText("시즌 경기 손익","Season game profit / loss"),num(Object.values(rows).reduce((sum,value)=>sum+value,0))+" M")+
    '<details class="seasonLedger"><summary>'+rosterText("항목별 내역","Itemized ledger")+'</summary>'+
      list("총 연봉",num(payroll)+" M")+list("샐러리캡",num(rules.cap)+" M")+
      list(rosterText("최저 팀 연봉","Payroll floor"),num(economy.minimumPayroll)+" M")+
      list("연간 사치세",num(currentTax(state,payroll))+" M")+list("팬 지지",num(state.fans))+
      Object.entries(categories).map(([k,label])=>list(label,num(rows[k]??0)+" M")).join("")+
      list("팬 규모 지수",num(f.market))+list("구단 명성",num(f.prestige))+list("스타 선수",num(f.stars)+"명")+'</details>',"accountsPanel"
  );
}
function clubScreen() {
  const payroll = state.roster.reduce((n, p) => n + p.salary, 0);
  const labels = {
    stadium: "경기장",
    training: "훈련 시설",
    medical: "의료 시설",
    head: "감독 코칭",
    offense: "공격 코치",
    defense: "수비 코치",
  };
  const charges=gamePayroll(state,payroll);
  const capRoom=rules.cap-payroll;
  const capLabel=capRoom>=0?rosterText("샐러리캡 여유","Cap room"):rosterText("샐러리캡 초과","Over cap");
  const financeSummary='<section class="clubBudget">'+
    '<div class="budgetLead"><small>'+rosterText("운영 자금","Club cash")+'</small><strong>'+num(state.money)+' M</strong></div>'+
    '<div><small>'+rosterText("경기당 선수단 비용","Roster cost per game")+'</small><b>'+num(charges.salary+charges.tax+charges.minimum)+' M</b></div>'+
    '<div class="'+(capRoom<0?'overCap':'')+'"><small>'+capLabel+'</small><b>'+num(Math.abs(capRoom))+' M</b></div></section>';
  return `${financeSummary}${financialWarning()}${eventPanel()}${investmentBoard(state,rosterText)}<div class="two space clubInvestments">${[
    state.buildings,
    state.coaches,
  ]
    .map((obj, i) =>
      panel(
        i ? "코칭스태프" : "구단 시설",
        Object.entries(obj)
          .map(
            ([key, v]) =>
              `<div class="lineItem"><span>${h(labels[key] ?? key)} · Lv.${num(v)}${investmentEffect(state,key,rosterText)}</span>${btn("upgrade", v >= 10 ? "최고 레벨" : num(v * 3) + " M 투자", "compact", `data-key="${h(key)}" ${v >= 10 || state.money < v * 3 ? "disabled" : ""}`)}${i ? btn("coachEdit", "전문 분야", "compact", `data-role="${h(key)}"`) : ""}</div>`,
          )
          .join(""),
      ),
    )
    .join("")}</div>${financePanel(payroll)}`;
}
function eventPanel() {
  const event=state.event;
  if(!event || state.phase==="ended" || state.match)return "";
  const fallback=event.kind==="sponsor"?"스폰서 제안 · 운영 자금 +4 M, 팬 지지 −1":"훈련 캠프 · 2 M을 투자해 선수단을 성장시킵니다.";
  const option=(choice,label,effect)=>btn("event","<b>"+h(label)+"</b>"+(effect?"<small>"+h(effect)+"</small>":""),choice==="accept"?"primary":"","data-choice="+choice);
  const names=event.targets?.map(t=>localize(t.name)).join(", ");
  const context=event.acceptEffect?'<details><summary>'+h(names||rosterText("조건 보기","View terms"))+' ›</summary><p>'+h(event.description)+'</p></details>':'<p>'+h(event.description??fallback)+'</p>';
  return panel(event.title??"구단 이벤트",context+'<div class="eventChoices">'+
    option("accept",event.acceptLabel??"제안 수락",event.acceptEffect)+
    option("pass",event.declineLabel??"거절",event.declineEffect)+'</div>',"careerEvent");
}
let awardYear = null,
  milestoneTeam = "";
function awardsPanel() {
  const all = state.seasons.map((s) => s.awards).filter(Boolean);
  if (
    state.seasonAwards &&
    !all.some((a) => a.season === state.seasonAwards.season)
  )
    all.push(state.seasonAwards);
  if (!all.length) return "";
  const years = all.map((a) => String(a.season)).reverse();
  if (!years.includes(awardYear)) awardYear = years[0];
  const a = all.find((x) => String(x.season) === awardYear);
  const sources = {
    BOX_SCORE: "경기 박스 스코어",
    BOX_SCORE_AND_PROJECTION: "박스 스코어 + AI 시즌 추정",
    SERIES_PROJECTION: "AI 시리즈 추정",
  };
  function recipient(label, p) {
    if (!p) return "";
    const stats = p.perGame;
    const line = stats
      ? " · 팀 경기당 " +
        num(stats.pts) +
        "득점 / " +
        num(stats.reb) +
        "리바운드 / " +
        num(stats.ast) +
        "도움"
      : "";
    return `<div class="lineItem"><span>${h(label)}</span><span><b>${h(p.name)} · ${h(teamLabel(p.team))}</b><br><small>${h(sources[p.source] ?? p.source)}${h(line)}</small></span></div>`;
  }
  const awards = {
    mvp: "MVP",
    dpoy: "올해의 수비수",
    rookie: "신인상",
    sixth: "식스맨",
    improved: "기량발전상",
    finalsMvp: "파이널 MVP",
  };
  const teams = [
    ["올 리그 팀", a.allLeague],
    ["올스타", a.allStars],
  ]
    .map(([label, rows]) =>
      rows?.length
        ? `<details><summary>${label} · ${rows.length}명</summary>${rows.map((p) => recipient(p.pos, p)).join("")}</details>`
        : "",
    )
    .join("");
  return panel(
    "시즌 시상식",
    field(
      "시즌",
      "awardYear",
      select(
        years,
        awardYear,
        Object.fromEntries(years.map((y) => [y, seasonLabel(Number(y))])),
      ),
    ) +
      Object.entries(awards)
        .map(([k, l]) => recipient(l, a[k]))
        .join("") +
      teams,
  );
}

function clubIssueHistory(){
  const book=state.clubIssues;
  if(!isCareer() || !book)return "";
  const entries=book.history??(book.lastResult?[book.lastResult]:[]);
  if(!entries.length)return "";
  const rows=entries.slice(-5).reverse().map(entry=>{
    const match=state.history[entry.game-1];
    const date=seasonLabel(entry.season)+(match?.opponent?" · "+localize(teamLabel(match.opponent)):"");
    return '<li><small>'+h(date)+'</small><strong>'+h(issueText(entry.title))+'</strong><p>'+h(clubIssueOutcome(entry))+'</p></li>';
  });
  return '<details class="panel club-issue-history"><summary>'+rosterText("구단 결정 기록","Club decisions")+
    ' ('+entries.length+')</summary><ol>'+rows.join("")+'</ol></details>';
}
function recordsScreen() {
  const news = state.news?.length
    ? panel(
        "최근 구단 소식",
        state.news
          .slice(-12)
          .reverse()
          .map((n) => "<p class='lineItem'>" + h(n) + "</p>")
          .join(""),
      )
    : "";
  return (
    coachTrail()+trophyRoom(state,runCtx())+careerDesk(state,runCtx(),true)+(isCareer()?clubHall(state,runCtx()):towerBook(state,runCtx()))+memoryBook(state,{h,teamLabel,seasonLabel}) + farewellBook(state,{h,seasonLabel}) + awardsPanel() +
    clubIssueHistory() +
    news +
    `<div class="two">${panel(
      "경기 기록",
      state.history
        .slice()
        .reverse()
        .map((r) =>
          list(
            (r.won ? "승" : "패") + " · " + teamLabel(r.opponent),
            r.score.join(" – "),
          ),
        )
        .join("") || "<p>첫 경기를 마치면 기록됩니다.</p>",
    )}${panel(
      "리그 순위",
      ranking(state)
        .map((t, i) =>
          list(
            i + 1 + "위 · " + teamLabel(t),
            num(state.table[t]?.wins ?? state.table[t]?.w) + "승",
          ),
        )
        .join(""),
    )}</div>${panel(
      "선수 통산 기록",
      Object.values(state.records)
        .sort((a, b) => b.pts - a.pts)
        .map((r) =>
          list(
            r.name,
            num(r.pts) +
              "득점 · " +
              num(r.reb) +
              "리바운드 · " +
              num(r.ast) +
              "도움",
          ),
        )
        .join("") || "<p>등록된 기록이 없습니다.</p>",
    )}${panel("지난 시즌", state.seasons.map((r) => list(r.season ? seasonLabel(r.season) : "레전더리 시즌", r.wins + "승 " + r.losses + "패")).join("") || "<p>완료한 시즌이 없습니다.</p>")}`
  );
}
function achievementsScreen() {
  const team = milestoneTeam || state.team;
  const offers = franchiseMilestones.filter((m) => m.team === team);
  const progress=state.franchiseProgress;
  const counts={
    prospects:[progress?.developed?.[team]?.length??0,2],
    eras:[progress?.eras?.[team]?.length??0,3],
    dynasty:[progress?.streak?.[team]??0,3]
  };
  const done=m=>state.achievements.includes(m.name);
  const tally=m=>counts[m.id.split("/")[1]];
  const rank=m=>done(m)?-1:(tally(m)?.[0]??0);
  offers.sort((a,b)=>rank(b)-rank(a));
  const rows=offers
      .map(
        (m) =>
          '<div class="lineItem"><div><b>' +
          h(m.name) + (!done(m)&&tally(m)?.[0]?" · "+tally(m).join("/"):"") +
          '</b><p class="small">' +
          h(m.description) +
          "</p></div><small>" +
          h(
            state.achievements.includes(m.name)
              ? "달성"
              : "보상 " + m.coins + "코인",
          ) +
          "</small></div>",
      );
  const n=Math.min(3,offers.filter(m=>!done(m)).length);
  const catalog=field("프랜차이즈","milestoneTeam",select(data.teams,team,cities))+
    rows.slice(0,n).join("")+'<details class="moreGoals"><summary>'+
    rosterText("나머지 도전","Other goals")+" · "+(rows.length-n)+'</summary>'+rows.slice(n).join("")+'</details>';
  return (
    panel("프랜차이즈 도전", catalog, "franchiseGoals") +
    panel(
      "달성한 업적",
      state.achievements.map((x) => list("★", x)).join("") ||
        "<p>첫 승리와 리그 우승에 도전하세요.</p>",
    ) +
    eventPanel()
  );
}
function poolOptions() {
  return recruitmentOptions(state, {
    machine,
    filters: machine === "general" ? [] : filters,
    team: machineTeam,
  });
}
let revealState = null;
const scoutingText = (ko, en) => (getLanguage() === "ko" ? ko : en);
const capsuleKey = () => "bd-capsule-tray-" + state.mode;
const pendingKey = () =>
  JSON.stringify([
    state.team,
    state.season,
    state.rng,
    state.pending.map((p) => p.id),
  ]);
function rememberTray() {
  if (!revealState) return;
  revealState.key = pendingKey();
  try {
    localStorage.setItem(
      capsuleKey(),
      JSON.stringify({ ...revealState, animate: false }),
    );
  } catch {}
}
function currentTray() {
  const key = pendingKey();
  if (revealState?.key === key && revealState.mode === state.mode)
    return revealState;
  try {
    const old = JSON.parse(localStorage.getItem(capsuleKey()));
    if (
      old?.key === key &&
      old.mode === state.mode &&
      Array.isArray(old.slots) &&
      old.slots.length === pending() &&
      old.slots.includes(old.selected) &&
      Array.isArray(old.opened)
    ) {
      revealState = old;
      return old;
    }
  } catch {}
  return freshTray(false);
}
function freshTray(animate) {
  const slots = state.pending.map((_, i) => i + 1);
  revealState = {
    mode: state.mode,
    size: slots.length,
    slots,
    selected: slots[0],
    opened: [slots[0]],
    animate,
  };
  rememberTray();
  return revealState;
}
function animateDraw() {
  if (!pending()) return;
  const tray=freshTray(false);
  const grades=Object.keys(capsuleGrades);
  const featured=state.pending.reduce((best,p,i)=>grades.indexOf(legendGrade(p))>grades.indexOf(legendGrade(state.pending[best]))?i:best,0);
  tray.selected=tray.slots[featured];
  tray.opened=[tray.selected];
  rememberTray();
  render();
  if(reduced||pref("reveal")==="instant")return;
  const sheet=document.querySelector(".recruitDesk .scoutSheet");
  if(sheet && pref("reveal")==="quick"){
    playSound("reveal");
    sheet.animate([{opacity:0,transform:"scale(.88)"},{opacity:1,transform:"none"}],{duration:300,easing:"ease-out"});
    return;
  }
  if(!sheet)return;
  const film=document.createElement("dialog");
  film.className="drawFilm";
  film.setAttribute("aria-label",scoutingText("캡슐 개봉","Capsule reveal"));
  film.innerHTML='<div class="drawRig"><canvas class="drawCabinet"></canvas><canvas class="drawLever"></canvas><i class="drawCoin"></i></div>'+
    '<div class="drawEgg"><canvas class="drawFace"></canvas><i class="capsuleHalf capTop"></i><i class="capsuleHalf capBottom"></i></div>'+
    '<button type="button">'+scoutingText("건너뛰기","Skip")+'</button>';
  sheet.append(film);
  capsuleDial(film.querySelector(".drawLever"));
  capsuleMachine(film.querySelector(".drawCabinet"),false,true);
  portrait(film.querySelector(".drawFace"),state.pending[featured].identityId,"#337d67");
  film.showModal();
  playSound("coin");
  const timers=[];
  const later=(fn,ms)=>timers.push(setTimeout(()=>{if(film.isConnected)fn();},ms));
  const finish=()=>{
    timers.forEach(clearTimeout);
    film.close();
    film.remove();
    sheet.querySelector(".scoutPaper").animate([{opacity:0,transform:"perspective(600px) rotateX(-65deg) scale(.82)"},{opacity:1,transform:"none"}],{duration:360,easing:"ease-out"});
  };
  film.querySelector("button").onclick=finish;
  film.oncancel=e=>{e.preventDefault();finish();};
  later(()=>playSound("lever"),580);
  later(()=>playSound("capsule"),1080);
  later(()=>playSound("reveal"),2190);
  later(finish,2880);
}
function openCapsule(index, all = false) {
  const tray = currentTray(),
    slot = tray.slots[index];
  if (!slot) return;
  const first = !tray.opened.includes(slot);
  tray.opened = all ? [...tray.slots] : [...new Set([...tray.opened, slot])];
  tray.selected = slot;
  tray.animate = false;
  rememberTray();
  if (first || all) playSound("reveal");
  render();
  document
    .querySelector('.recruitTray [aria-pressed="true"]')
    ?.focus({ preventScroll: true });
}
const capsuleGrades = {
  common:["일반급","Common"], bench:["벤치급","Bench"], rotation:["로테이션급","Rotation"],
  starter:["주전급","Starter"], allStar:["올스타급","All-Star"], superstar:["슈퍼스타급","Superstar"],
  mvp:["MVP","MVP"], hall:["명예의 전당","Hall of Fame"]
};
function capsuleStage(p){
  return p.version==="STANDARD"?scoutingText("주전","Starter"):localize(versionName[p.version]??p.version);
}
const scoutingGroups=[
  ["득점","Scoring",data.attributes.slice(0,6)],
  ["플레이메이킹","Playmaking",data.attributes.slice(6,9)],
  ["수비","Defense",data.attributes.slice(9,13)],
  ["리바운드","Rebounding",data.attributes.slice(13,15)],
  ["신체·경기 이해","Physical & IQ",data.attributes.slice(15,20)],
  ["성장·컨디션","Development & fitness",data.attributes.slice(20)]
];
const openingWindow=()=>isCareer() && state.season===2020 && !state.games && !state.match && state.phase==="regular";
function reviewClass(optimize=false){
  const review=openingClass(state,optimize);
  if(!review)return;
  const {decisions,next}=review;
  const payroll=s=>s.roster.reduce((n,p)=>n+p.salary,0);
  const label={replace:rosterText("시즌 교체","Version"),sign:rosterText("영입","Sign"),star:rosterText("★ 재료","★ material"),pass:rosterText("포기","Pass")};
  const slots=rosterAssignments(next);
  const rows=decisions.map(({pick,action})=>{
    const starter=playerSlot(slots,pick.id)?.startsWith("starter-");
    const status=action==="sign"?(starter?rosterText("선발","Start"):rosterText("벤치","Bench")):label[action];
    return '<li class="'+action+'"><canvas data-person="'+h(pick.identityId)+'"></canvas><span>'+h(pick.pos+" "+localize(pick.name))+'</span><b>'+pick.ovr+'</b><strong>'+status+'</strong></li>';
  }).join("");
  const outgoing=decisions.map(d=>d.release).filter(Boolean);
  const cuts=outgoing.length;
  const cutList=cuts?'<div class="classCuts"><b>'+rosterText("방출 ","Cuts ")+cuts+' · </b>'+outgoing.map(p=>'<span>'+h(localize(p.name)+" "+p.ovr)+'</span>').join("")+'</div>':"";
  const old=openingImpact(state),current=openingImpact(next);
  const coverage=rosterText("포지션 ","Positions ")+(5-old.gaps.length)+" → "+(5-current.gaps.length)+"/5"+
    (current.gaps.length?" · "+rosterText("미충원 ","Open ")+current.gaps.join(" · "):"");
  const materials=decisions.filter(d=>d.action==="star").length;
  const consumed=materials?'<b>'+rosterText("중복 카드 "+materials+"장 → ★ 강화 재료로 소모",materials+" duplicate(s) used for ★ progress")+'</b>':"";
  const remaining=12-next.roster.length;
  const draws=remaining>0 && next.coins<data.drawCost({machine:"general"})*Math.min(10,remaining)?1:Math.min(10,remaining);
  const spend=data.drawCost({machine:"general"})*draws;
  const passed=decisions.filter(d=>d.action==="pass").length;
  const followUp=remaining?'<b>'+rosterText("빈자리 "+remaining+" · 일반 "+draws+"회 "+spend+"코인",remaining+" open · "+draws+" standard · "+spend+(spend===1?" coin":" coins"))+'</b>':"";
  const balance='<span>'+rosterText("잔액 "+next.coins+"코인",next.coins+" coins left")+
    (passed?rosterText(" · 포기 "+passed+"장"," · Pass "+passed):"")+'</span>';
  const summary='<div class="classImpact"><b>'+rosterText("균형 ","Balanced ")+state.roster.length+' → '+next.roster.length+'/12 · '+rosterText("선발 평균 ","Starters OVR ")+(old.mean??"–")+' → '+(current.mean??"–")+'</b>'+coverage+consumed+followUp+balance+'</div>';
  const before=lineupFit(state.roster.slice(0,5),state.tactics);
  const linkUp=next.roster.length>=5 && lineupFit(next.roster.slice(0,5),next.tactics).find(f=>!f.warning &&
    !before.some(b=>b.key===f.key && b.ids.every(id=>f.ids.includes(id))));
  const pair=linkUp?'<div class="newPair">★ '+h(fitText(linkUp))+' · '+
    h(linkUp.ids.map(id=>localize(next.roster.find(p=>p.id===id).name)).join(" + "))+'</div>':"";
  const switchPlan=state.roster.length && (state.roster.length+state.pending.length>12 || state.pending.some(p=>state.roster.some(q=>q.identityId===p.identityId && q.ovr<p.ovr)))?
    btn("reviewClass",optimize?rosterText("기존 선수 유지","Keep current players"):rosterText("교체 포함 비교","Preview replacements"),"compact","data-optimize="+!optimize):"";
  modal(rosterText("개막 추천 편성","Opening lineup"),'<div class="classDesk">'+summary+switchPlan+cutList+'<div class="classScroll" tabindex="0">'+pair+'<ul>'+rows+'</ul></div>'+
    budgetPreview(payroll(next)-payroll(state),next.roster)+'<div class="classConfirm">'+btn("manualClass",rosterText("직접 선택","Pick manually"))+
    btn("confirmClass",cuts?rosterText(cuts+"명 방출 후 적용","Release "+cuts+" & apply"):rosterText("추천안 적용","Apply plan"),"primary","data-optimize="+optimize)+'</div></div>');
}

function pendingMachine(tray) {
  const pills = tray.slots
    .map((slot, i) => {
      const current = slot === tray.selected,
        open = tray.opened.includes(slot);
      const player=state.pending[i], grade=legendGrade(player);
      const guarantee =
        tray.size === 10 && slot >= 9
          ? localize(slot === 9 ? "루키 보장" : "전성기 보장")
          : "";
      const label =
        (getLanguage() === "en" ? "Capsule " + slot : slot + "번 캡슐") +
        (open ? " · " + localize(state.pending[i].name) : "") +
        " · "+scoutingText(...capsuleGrades[grade])+" · "+capsuleStage(player)+(guarantee ? " · " + guarantee : "");
      return btn(
        "reveal",
        '<i class="miniEgg" aria-hidden="true"></i><span>' +
          String(slot).padStart(2, "0") +
          "</span>",
        "traySlot" + (open ? " isOpen" : "") + (current ? " selected" : ""),
        'data-grade="'+grade+'" data-version="'+h(player.version)+'" data-index="' +
          i +
          '" aria-label="' +
          h(label) +
          '" title="' +
          h(label) +
          '" aria-pressed="' +
          current +
          '"',
      );
    })
    .join("");
  const unseen = tray.slots.some((slot) => !tray.opened.includes(slot));
  const guarantees =
    tray.size === 10
      ? '<span class="trayGuarantees">' +
        scoutingText(
          "09 루키 · 10 전성기 보장",
          "09 Rookie · 10 Prime guaranteed",
        ) +
        "</span>"
      : "";
  const openingBatch=openingWindow() && tray.size>1;
  const remaining=openingBatch
    ? scoutingText("캡슐별 직접 선택 ↓","Pick a capsule ↓")
    : scoutingText("남은 영입 결정", "Decisions left")+" <b>"+pending()+"</b>";
  return (
    '<div class="trayHead"><h2>' +
    (isCareer()?rosterProgress():scoutingText("영입 캡슐", "Recruitment capsules")) +
    "</h2><span>" +
    remaining +
    "</span></div>" +
    '<div class="recruitTray" role="group" aria-label="' +
    scoutingText("캡슐 선택", "Choose capsule") +
    '">' +
    pills +
    "</div>" +
    (tray.size > 1
      ? '<div class="trayFoot">' +
        (openingBatch?btn("reviewClass",rosterText(pending()+"장 추천 편성 ›","Auto lineup · "+pending()+" ›"),"draftBatch primary"):guarantees) +
        btn(
          "revealAll",
          scoutingText("전체 즉시 공개", "Reveal all"),
          "compact",
          unseen ? "" : "disabled",
        ) +
        "</div>"
      : "")
  );
}

function newDeal(p){
  return {salary:salaryFor(p.ovr),years:initialContractYears(p.version),
    contractStartSeason:state.season+Number(state.phase==="offseason")};
}
function budgetPreview(annualChange,roster){
  const booked=futureCommitments(state,roster);
  const {perGame,min,max,shortTotal,longTotal}=recruitmentBudget(state,annualChange);
  const amount=n=>num(Math.abs(n));
  const games=min===max?num(min):num(min)+'–'+num(max);
  const total=amount(shortTotal)+(min!==max && perGame!==0?'–'+amount(longTotal):'')+' M';
  const period=state.phase==='playoffs'?scoutingText('플레이오프','Playoffs'):scoutingText('정규시즌','Regular season');
  const impact=perGame>0?scoutingText('더 지출','more'):scoutingText('절약','saved');
  const underFloor=state.roster.reduce((n,p)=>n+p.salary,0)+annualChange<=economy.minimumPayroll;
  const headline=!max?scoutingText('이번 시즌 지출 없음','No cost this season'):perGame===0?(underFloor?scoutingText('추가 지출 없음 · 하한 적용','No extra cost · floor'):scoutingText('추가 지출 없음','No added cost')):
    total+' '+impact;
  const tight=longTotal>Math.max(0,state.money);
  const payroll=state.roster.reduce((sum,p)=>sum+p.salary,0);
  const future=payroll+annualChange;
  const charges=gamePayroll(state,future);
  const gameTotal=scoutingText('경기당 총 ','Total/game ')+num(charges.salary+charges.minimum+charges.tax)+' M';
  const caption=max?period+' · '+scoutingText(games+'경기 남음',games+' left'):scoutingText('다음 시즌부터 정산','Pay starts next season');
  return '<div class="recruitBudget" data-impact="'+(tight?'tight':perGame<0?'saving':'standard')+'"><div><small>'+caption+'</small><strong>'+headline+'</strong></div>'+
    '<div class="budgetGame">'+(max?gameTotal+(perGame?' ('+(perGame>0?'+':'−')+amount(perGame)+')':''):'')+
    '<button type="button" class="budgetInfo" data-act="budgetInfo" data-change="'+annualChange+'" data-future="'+h(JSON.stringify(booked))+'">'+scoutingText('내년 연봉 ','Next payroll ')+num(booked.salary)+' M ›</button></div>'+
    (tight?'<b class="budgetAlert">'+scoutingText('추가 지출이 보유 자금을 넘을 수 있음','Added cost may exceed cash on hand')+'</b>':'')+
    (future>rules.cap?'<small class="budgetTax">'+scoutingText('사치세 포함','Luxury tax included')+'</small>':'')+'</div>';
}
function showBudgetDetails(change,booked){
  const fromClass=Boolean(document.querySelector('#dialogbody .classDesk'));
  const base=futureCommitments(state);
  const payroll=state.roster.reduce((sum,p)=>sum+p.salary,0),next=payroll+change;
  const money=v=>num(v)+' M';
  modal(scoutingText('영입 비용 상세','Recruitment costs'),
    list(scoutingText('지금 지불','Due now'),money(0))+
    list(scoutingText('보유 자금','Cash on hand'),money(state.money))+
    list(scoutingText('구단 연봉 · 영입 전 → 후','Payroll · before → after'),money(payroll)+' → '+money(next))+
    list(scoutingText('최저 팀 연봉 미달분 · 전 → 후','Payroll floor shortfall · before → after'),money(Math.max(0,economy.minimumPayroll-payroll))+' → '+money(Math.max(0,economy.minimumPayroll-next)))+
    list(scoutingText('샐러리캡','Salary cap'),money(rules.cap))+
    list(scoutingText('연간 사치세 · 전 → 후','Annual tax · before → after'),money(currentTax(state,payroll))+' → '+money(currentTax(state,next)))+
    '<h3>'+scoutingText('다음 시즌 계약 · 전 → 후','Next season · before → after')+'</h3>'+
    list(scoutingText('계약 인원','Under contract'),base.places+' → '+booked.places)+
    list(scoutingText('확정 연봉','Committed salary'),money(base.salary)+' → '+money(booked.salary))+
    list(scoutingText('예상 사치세','Estimated tax'),money(base.tax)+' → '+money(booked.tax))+
    list(scoutingText('최저 연봉·세금 포함','With payroll floor and tax'),money(base.cost)+' → '+money(booked.cost))+
    '<p class="small">'+scoutingText('현재 계약 기준입니다. 추가 영입·재계약·은퇴에 따라 달라집니다.','Current contracts only. Signings, extensions and retirements may change the forecast.')+'</p>'+
    (fromClass?btn("reviewClass",scoutingText("추천 편성으로","Back to draft"),"primary"):""));
}
function suggestedSwap(roster,incoming){
  const plan=rosterAssignments(state);
  const starters=new Set(Object.entries(plan).filter(([slot])=>slot.startsWith("starter-")).map(([,id])=>id));
  const weakest=[...roster].sort((a,b)=>a.ovr-b.ovr);
  const backups=weakest.filter(p=>!starters.has(p.id) &&
    (p.pos===incoming.pos || roster.some(other=>other.id!==p.id && other.pos===p.pos)));
  return backups.find(p=>p.pos===incoming.pos && p.ovr<=incoming.ovr) ?? backups[0] ?? weakest[0];
}
function swapSummary(incoming,outgoing,index){
  if(!incoming || !outgoing)return '';
  const score=p=>num(p.ovr)+'/'+num(p.potential??p.attributes?.potential);
  const salaryChange=isCareer()?salaryFor(incoming.ovr)-outgoing.salary:0;
  let projection='';
  if(state.mode==='legendary' && state.identity && state.phase!=='ended'){
    const next=command(state,'sign',{index,action:'sign',releaseId:outgoing.id,fitLineup:Boolean($('fitLineup')?.checked)});
    const fit=s=>identityFit(s,state.identity.id)+'%';
    projection='<small class="swapFit">'+rosterText('팀 철학 적합도 ','Identity fit ')+fit(state)+' → '+fit(next)+'</small>';
  }
  return '<span>'+scoutingText('종합','OVR')+scoutingText('/잠재력','/POT')+' · '+score(outgoing)+' → <b>'+score(incoming)+'</b></span>'+
    projection+btn('scoutCompare',scoutingText('능력 비교','Compare skills'),'compact','data-index="'+index+'"')+
    (isCareer()?budgetPreview(salaryChange,state.roster.map(p=>p.id===outgoing.id?newDeal(incoming):p)):'');
}
function showSwapComparison(incoming,outgoing){
  if(!incoming || !outgoing)return;
  const row=(label,a,b)=>'<tr><th>'+h(label)+'</th><td>'+h(a)+'</td><td>'+h(b)+'</td></tr>';
  const metrics=[row(scoutingText('포지션','Position'),localize(outgoing.pos),localize(incoming.pos)),
    row(scoutingText('종합','OVR'),num(outgoing.ovr),num(incoming.ovr))];
  metrics.push(row(scoutingText('잠재력','Potential'),num(outgoing.potential),num(incoming.potential)));
  for(const key of data.attributes.filter(k=>k!=='potential')){
    const pair=p=>num(p.attributes?.[key])+' / '+num(attributeCeiling(p,key));
    metrics.push(row(localize(attrNames[key]),pair(outgoing),pair(incoming)));
  }
  modal(scoutingText('능력 비교','Compare skills'),'<table class="swapTable"><thead><tr><th>'+scoutingText('현재 / 한계','Current / cap')+'</th>'+
    [ [outgoing,scoutingText('방출','Outgoing')],[incoming,scoutingText('영입','Incoming')] ].map(([p,label])=>'<th>'+label+'<br>'+h(localize(p.name))+'</th>').join('')+'</tr></thead><tbody>'+metrics.join('')+'</tbody></table>');
}
function transferGain(change) {
  return change.gain<.005?"<0.01":"+"+num(change.gain);
}
// Mirror the default selection. Choosing a different player only updates this
// candidate sheet, leaving the club and its pending rewards untouched.
function recruitTradeoff(card,player,swap){
  const name=courtNames([state.roster],localize)(player.name);
  if(swap){
    const diff=card.ovr-player.ovr;
    return name+scoutingText(" 방출 · 종합 "," out · OVR ")+(diff>0?"+":"")+num(diff);
  }
  const [lesson]=exchangePreview(card,player);
  return name+" · "+localize(attrNames[lesson.key])+" "+transferGain(lesson);
}
function transferSummary(card,player) {
  if(!player)return "";
  return exchangePreview(card,player).map(change=>{
    const rating=change.after>change.before?change.before+" → "+change.after:change.before+" · "+scoutingText("성장 누적","Progress banked");
    return '<div class="transferStat"><b>'+h(localize(attrNames[change.key]))+'</b><strong>'+h(transferGain(change))+'</strong><small>'+h(rating)+'</small></div>';
  }).join("");
}
function recommendationComparison(p){
  const target=state.pendingOfficeTarget;
  const filter=data.filterCatalog.find(f=>f.id===target);
  if(!isCareer() || !filter)return "";
  const depth=data.positions.includes(target);
  const position=depth?target:p.pos;
  const assignments=rosterAssignments(state);
  const slots=target==="style-sixth"?["sixth","backup-"+position,"starter-"+position,...rotationSlots]:["starter-"+position,"backup-"+position,...rotationSlots];
  const peers=slots.map(slot=>state.roster.find(v=>v.id===assignments[slot])).filter(v=>v && available(v) && v.minutes!==0);
  const peer=peers[0];
  const keys=({
    "style-rebounder":["defensiveRebound","offensiveRebound"],
    "style-playmaker":["ballHandling","passing"],
    "attr-threePoint":["threePoint"],
    "style-sixth":["ovr","stamina"]
  })[target]??["ovr","stamina"];
  const title=depth?localize(target)+" "+rosterText("보강","depth"):localize(filter.label);
  const status=filter.matches(p)?rosterText("추천 일치","Match"):rosterText("추천 빗나감","Miss");
  const header=peer?rotationLabel(playerSlot(assignments,peer.id))+" · "+localize(peer.name):rosterText("비교할 출전 선수 없음","No active rotation player");
  const value=(player,k)=>k==="ovr"?player?.ovr:player?.attributes?.[k];
  const meter=v=>'<span class="compareMeter"><i style="width:'+Math.max(0,Math.min(100,v??0))+'%"></i><b>'+num(v)+'</b></span>';
  return '<section class="officeComparison"><strong>'+h(title)+'</strong><small>'+h(status)+'</small><div class="compareGrid"><span></span><b>'+rosterText("후보","Candidate")+'</b><b>'+h(header)+'</b>'+
    keys.map(k=>'<span>'+h(k==="ovr"?rosterText("종합","OVR"):localize(attrNames[k]))+'</span>'+meter(value(p,k))+meter(value(peer,k))).join("")+'</div></section>';
}
function results(tray) {
  const i = tray.slots.indexOf(tray.selected),
    p = state.pending[i];
  const owned = state.roster.find((v) => v.identityId === p.identityId);
  const transferable=isCareer()?[]:exchangeStrengths(p);
  const grade=legendGrade(p), gradeLabel=scoutingText(...capsuleGrades[grade]);
  const ratings=p.attributes??{};
  const best=keys=>keys.filter(k=>Number.isFinite(ratings[k])).sort((a,b)=>ratings[b]-ratings[a]);
  const strengths=best(data.attributes.slice(0,20)).slice(0,2);
  const awards=[...new Set([...(p.legendary?['hof']:[]),...(p.awards??[])])];
  const priority=['hof','mvp','finalsMVP','dpoy','allNBA','allStar'];
  const rank=k=>priority.includes(k)?priority.indexOf(k):priority.length;
  awards.sort((a,b)=>rank(a)-rank(b));
  const tags=[...awards.slice(0,2).map(k=>'<span class="scoutHonor">'+h(localize(k))+'</span>'),...strengths.map(k=>'<span>'+skillMark(k)+h(localize(attrNames[k]))+'</span>')];
  const fit=prospectFit(p);
  if(fit)tags.unshift(fit);
  const teammate=state.roster.find(q=>q.identityId!==p.identityId && q.year===p.year && q.team===p.team);
  if(teammate)tags.unshift('<span class="scoutHonor">'+h(seasonLabel(p.year)+' · '+localize(teammate.name)+rosterText("의 동료"," · Teammate"))+'</span>');
  const previousOpponent=!isCareer() && state.lastMatch?.sides[1].find(other=>other.id===p.id);
  const lastLine=previousOpponent && state.lastMatch.box[1][previousOpponent.id];
  if(lastLine?.seconds>0){
    const line=scoutingText("지난 맞대결 · "+lastLine.pts+"득점 "+lastLine.reb+"리바운드 "+lastLine.ast+"도움",
      "Last matchup · "+lastLine.pts+" PTS "+lastLine.reb+" REB "+lastLine.ast+" AST");
    tags.unshift('<span class="scoutHonor">'+h(line)+'</span>');
  }
  if(state.identity)tags.unshift(styleScout(state,p,rosterText));
  if(owned && owned.year!==p.year){
    const projected=action=>command(state,'sign',{action,index:i}).roster.find(v=>v.identityId===p.identityId).ovr;
    const star=owned.stars<5?"★ "+projected("star")+" · ":"";
    const note=scoutingText("시즌 연구","Season film")+" · "+star+scoutingText("교체 ","Swap ")+projected("replace")+" OVR";
    tags.unshift('<span class="scoutHonor">'+h(note)+'</span>');
  }
  const comparison=recommendationComparison(p);
  if(!comparison && !owned && strengths.length){
    const starter=rosterAssignments(state)["starter-"+p.pos];
    const peer=state.roster.find(v=>v.id===starter);
    const key=strengths[0], current=(peer?.currentAttributes??peer?.attributes)?.[key];
    if(Number.isFinite(current)){
      const delta=ratings[key]-current;
      const label=rosterText("선발 ","Starting ")+p.pos+" · "+courtNames([state.roster],localize)(peer.name);
      tags.unshift('<span class="scoutHonor">'+h(rosterText(label+" 대비 ", "vs "+label+" · ")+localize(attrNames[key])+" "+(delta>0?"+":"")+num(delta))+'</span>');
    }
  }
  const stats=comparison || representativeRatings(p,Object.entries(ratings));
  const detailRating=key=>playerSkillRow(p,key,ratings[key]);
  const details='<details class="scoutDetails"><summary>'+
    scoutingText("상세 능력치","Detailed ratings")+" · "+Object.keys(ratings).length+"</summary>"+ratingLegend()+
    scoutingGroups.map(([ko,en,keys])=>`<section class="scoutGroup"><h4>${scoutingText(ko,en)}</h4>${keys.filter(k=>Number.isFinite(ratings[k])).map(detailRating).join("")}</section>`).join("")+
    list("나이 / 신장", num(p.age)+" / "+num(p.height)+" cm")+
    (p.styles?.length?list("플레이 스타일",p.styles.map(k=>localize(k)).join(", ")):"")+
    (p.awards?.length?list("수상",p.awards.map(k=>localize(k)).join(", ")):"")+
    (p.legendary?list("명예의 전당",p.passive?.name??p.passive??"헌액"):"")+evidenceDetails(p)+(!isCareer()?'<p class="small">'+scoutingText("카드의 강점이 더 높고 배울 선수에게 성장 여유가 있을 때 전수할 수 있습니다. 소수점 성장은 다음 전수에도 남습니다.","A roster player can learn a stronger skill from this card if they have room to grow. Fractional progress carries over to later transfers.")+"</p>":"")+"</details>";
  const actions = (
    owned
      ? [
          ["star", "별 강화"],
          ["replace", "시즌 버전 교체"],
        ]
      : [["sign", "선수 영입"]]
  ).concat(isCareer() ? [["pass", "영입 포기"]] : rewardExchangeTargets(state,p).length
    ? [["exchange",scoutingText("강점 전수","Pass on skills")]]
    : [["pass",transferable.length?scoutingText("배울 선수 없음 · 선수단 유지","No learner · Keep roster"):scoutingText("전수할 강점 없음 · 선수단 유지","No skill to transfer · Keep roster")]]);
  const other=state.scoutPair?.other;
  const actionCaption=(choice,label)=>{
    const swap=choice==="sign" && state.roster.length>=12;
    const target=swap?suggestedSwap(state.roster,p):choice==="exchange"?rewardExchangeTargets(state,p)[0]:null;
    if(!target)return label;
    return (swap?scoutingText("교체 영입","Swap player"):label)+'<small class="pickImpact">'+h(recruitTradeoff(p,target,swap))+'</small>';
  };
  const controls =
    (state.scoutPair?btn("comparePick",other?scoutingText("다른 후보 · ","Alternative · ")+h(localize(other.name))+" "+num(other.ovr)+" ↔":scoutingText("◆4 후보 추가 · 2명 중 1명","◆4 Add candidate · Pick one"),"compact pickPair"):"")+
    (!owned && isCareer()
      ? '<div class="recruitContract"><b>'+scoutingText('첫 계약','Initial contract')+'</b> '+scoutingText(initialContractYears(p.version)+'년',initialContractYears(p.version)+' yr')+
        ' · '+scoutingText('연봉 ','Annual salary ')+num(salaryFor(p.ovr))+' M</div>'+(state.roster.length<12?budgetPreview(salaryFor(p.ovr),[...state.roster,newDeal(p)]):'')
      : "") +
    (!isCareer() && transferable.length ? '<p class="transferHint">'+scoutingText('전수 강점','Transferable skills')+' · '+transferable.map(key=>h(localize(attrNames[key]))).join(' / ')+'</p>' : '')+
    '<div class="scoutActions">' +
    actions
      .map(([choice, label], n) =>
        btn(
          choice==="exchange" || (choice==="sign" && state.roster.length>=12) ? "chooseRecruitTarget" : "sign",
          actionCaption(choice,label),
          n === 0 ? "primary" : "",
          'data-index="' +
            i +
            '" data-choice="' +
            choice +
            '" ' +
            (choice === "star" && owned.stars >= 5 ? "disabled" : ""),
        ),
      )
      .join("") +
    "</div>";
  const animate = tray.animate && !reduced && pref("reveal")==="full";
  tray.animate = false;
  const shell =
    '<div class="shellStage" aria-hidden="true"><div class="capsuleHalf capTop"></div><div class="capsuleHalf capBottom"></div></div>';
  const version = capsuleStage(p);
  const seasonTags = [localize(p.pos), localize(teamLabel(p.team)), p.year]
    .map((t) => "<span>" + h(t) + "</span>")
    .join("");
  return (
    '<article class="scoutSheet ' +
    (animate ? "unseal" : "") +
    '" data-grade="'+grade+'" data-version="' +
    h(p.version) +
    '">' +
    shell +
    '<div class="scoutPaper">' +
    '<div class="scoutPlayer"><canvas data-year="'+h(p.year)+'" data-color="#'+(clubInk[p.team]??"337d67")+'" data-person="' +
    h(p.identityId) +
    '" aria-hidden="true"></canvas><div><h3>' +
    h(p.name) +
    "</h3><p>" +
    seasonTags +
    '</p></div><div class="scoutRating"><small>' +
    scoutingText("종합", "OVR") +
    "</small><strong>" +
    num(p.ovr) +
    "</strong></div></div>" +
    (tags.length?'<div class="scoutStrength">'+tags.join('')+'</div>':'')+
    '<div class="scoutHeading"><span>' +
    '<i class="gradeSwatch" aria-hidden="true"></i>' + h(gradeLabel) +
    "</span><b>" +
    h(version) +
    "</b></div>" +
    '<div class="scoutStats">' +
    stats +
    "</div>" +
    details +
    '<div class="scoutDecision">' +
    controls +
    "</div></div></article>"
  );
}
function gachaScreen() {
  if (pending()) {
    const tray=currentTray();
    return '<section class="panel recruitDesk" data-remaining="'+pending()+'"><div class="recruitSelection">'+pendingMachine(tray)+'</div>'+results(tray)+'</section>';
  }
  if (!isCareer() && state.reward) return rewardPanel();
  if (!isCareer())
    return panel(
      "상대 구단 영입",
      "<p>정규시즌 경기 후 상대 구단 선수 영입권을 받을 수 있습니다.</p>",
    );
  if (machine === "special" && !specialOptions(state)) machine = "general";
  const theme = specialOptions(state);
  const scoutingBreak=location.hash==="#career/gacha/all-star" && allStarBreakReport(state);
  const opts = poolOptions(),
    cost = data.drawCost(opts),
    machineLabels = {
      general: "일반 머신",
      enhanced: "확률 강화 머신",
      franchise: "구단 머신",
      special: theme
        ? theme.label + " · " + theme.remaining + "경기"
        : "스페셜 머신",
    };
  let invalid = "";
  try {
    for (const version of ["ROOKIE", "PRIME"])
      data.preview({ ...opts, version });
  } catch (e) {
    invalid = e.message;
  }
  const vacancies=12-state.roster.length;
  const recommended=openingWindow() && machine==="general"?Math.min(10,vacancies,Math.floor(state.coins/cost)):0;
  const fill=recommended>1 && recommended<10 && recommended===12-state.roster.length;
  const featured=fill || recommended===10?recommended:1;
  const draws=[...new Set([featured,1,10])].map(n=>btn("draw",rosterText(n+"회 · "+cost*n+"코인",n+"× · "+cost*n+" coins"),
    n===featured?"primary":"",'data-count="'+n+'" '+(state.coins<n*cost || (n===10 && invalid)?"disabled":""))).join("");
  return panel(
    "캡슐 영입 센터",
    (state.games===0 && state.phase==="regular" && !state.match ? '<div class="actions">'+(needsMatchRoster()?matchRosterNote():rosterProgress()+tipoffButton(rosterText("첫 경기 시작","Play opening game"),"primary",'data-autoplay="true"'))+'</div>' : "")+
    (recommended?'<div class="draftGuide">'+(featured>1?rosterText("추첨 후 추천 편성 · 중복 가능","Preview a lineup · Duplicates possible"):rosterText("중복 가능","Duplicates possible"))+'</div>':"")+
    `<div class="machineWrap"><div class="machine"><canvas data-machine aria-label="레트로 캡슐 머신"></canvas></div><div>${field(
      "머신 선택",
      "machine",
      select(
        Object.keys(machineLabels).filter(
          (k) => k !== "special" || specialOptions(state),
        ),
        machine,
        machineLabels,
      ),
    )}${machine === "franchise" ? field("프랜차이즈", "machineTeam", select(data.teams, machineTeam, cities)) : ""}${machine !== "general" ? `<details ${filters.length && !scoutingBreak ? "open" : ""}><summary>${scoutingBreak && filters.length ? h(rosterText("확률 강화 · ","Boosted odds · ")+filters.map(id=>localize(data.filterCatalog.find(f=>f.id===id).label)).join(" · ")) : "확률 강화 필터 · "+filters.length+"개 선택"}</summary><p class="small">${rosterText("일치하는 조건마다 가중치 ×","Weight per matching condition ×")}${num(gachaBalance.filterMultiplier)}</p><div class="chips">${data.filterCatalog.map((f) => `<label><input type="checkbox" data-filter="${h(f.id)}" ${filters.includes(f.id) ? "checked" : ""}> ${h(f.label)} +${f.cost}</label>`).join("")}</div></details>` : ""}<div class="actions space">${draws}${btn("prob", "실제 확률 보기")}</div><p class="small space">${invalid ? h("10회 불가 · " + invalid) : "10회 영입 시 9번째 루키, 10번째 전성기 버전 보장"}</p></div></div>`,
  );
}
function oddsReport(opts) {
  const key = JSON.stringify([
    rewardOddsChoice,
    opts.minimumOvr,
    opts.excludedIdentities,
    opts.machine,
    opts.team,
    opts.filters,
    opts.requiredFilters,
    opts.version,
    opts.boost,
    opts.year,
    opts.round,
    state.team,
    state.special?.active?.id,
    state.season,
    state.draftClass?.length,
  ]);
  if (oddsCache?.key === key) return oddsCache;
  const rows = data.preview(opts);
  const base = opts.filters?.length
    ? data.preview({ ...opts, filters: [] })
    : rows;
  const before = new Map(base.map((r) => [r.player.id, r.probability]));
  const identities = new Map(),
    shares = {},
    all = new Set();
  const filterSet = data.filterCatalog.filter((f) =>
    opts.filters?.includes(f.id),
  );
  const matched = [0, 0, 0],
    seasons = [];
  for (const { player, probability } of rows) {
    const n = filterSet.filter((f) => f.matches(player)).length;
    matched[n === filterSet.length ? 2 : n ? 1 : 0] += probability;
    if (n === filterSet.length) all.add(player.identityId);
    shares[player.version] = (shares[player.version] ?? 0) + probability;
    const prior = before.get(player.id) ?? 0;
    const identity = identities.get(player.identityId) ?? {
      name: player.name,
      label: player.name,
      p: 0,
      b: 0,
    };
    identity.p += probability;
    identity.b += prior;
    identities.set(player.identityId, identity);
    seasons.push({
      name: player.name,
      label:
        player.name + " · " + player.year + " " + versionName[player.version],
      p: probability,
      b: prior,
    });
  }
  let budgetComparison=null;
  if(opts.machine==="enhanced" && !opts.version && filterSet.length){
    const general=recruitmentOptions(state,{machine:"general"});
    const budget=data.drawCost(opts);
    const generalOdds=data.walletOdds(general,budget,player=>filterSet.every(filter=>filter.matches(player)));
    budgetComparison={budget,count:generalOdds.cards,general:generalOdds.chance,selected:matched[2]};
  }
  const order = (a, b) => b.p - a.p || a.label.localeCompare(b.label);
  oddsCache = {
    key,
    matched,
    budgetComparison,
    shares,
    all: all.size,
    identity: [...identities.values()].sort(order),
    season: seasons.sort(order),
  };
  return oddsCache;
}
const pct = (x) => (x * 100).toFixed(4) + "%";
function probability() {
  const r = !isCareer() ? state.reward : null;
  const opts = r
    ? data.opponentOptions(r,rewardOddsChoice)
    : poolOptions();
  if (slot !== "normal" && !r) opts.version = slot;
  let report;
  try {
    report = oddsReport(opts);
  } catch (e) {
    return modal("추첨 확률", `<p>${h(e.message)}</p>`);
  }
  const { identity, season, matched, shares } = report;
  const cmp=report.budgetComparison;
  const comparison=cmp?'<p class="small">'+h(rosterText(
    cmp.budget+"코인으로 모든 조건을 충족하는 카드 1장 이상 · 일반 "+cmp.count+"장 "+pct(cmp.general)+" / 필터 1장 "+pct(cmp.selected),
    "At least one card matching all filters for "+cmp.budget+" coins · "+cmp.count+" general draws "+pct(cmp.general)+" / one filtered draw "+pct(cmp.selected)
  ))+'</p>':"";
  const filtered = report[probView].filter((v) =>
    playerNameMatches(v.name, probSearch.toLowerCase()),
  );
  const pageSize = 35,
    start = probPage * pageSize;
  const heading = (probView === "identity" ? "선수" : "시즌") + "별 확률";
  modal(
    "실제 추첨 확률",
    `${r ? "" : field("슬롯", "probSlot", select(["normal", "ROOKIE", "PRIME"], slot, { normal: "일반 슬롯", ROOKIE: "루키 보장 슬롯", PRIME: "전성기 보장 슬롯" }))}<p>선수 ${num(identity.length)}명 · 시즌 ${num(season.length)}개</p>${comparison}${r?"":`<p class="small">개별 선수 최대 50% · 현재 50% 도달 ${identity.filter((v) => v.p >= 0.5 - 1e-12).length}명</p>`}<details><summary>버전 및 필터 분포</summary>${Object.entries(
      shares,
    )
      .map(([k, v]) => list(versionName[k], pct(v)))
      .join(
        "",
      )}${opts.filters?.length ? list("모두 충족 · " + report.all + "명", pct(matched[2])) + list("일부 충족", pct(matched[1])) + list("불충족", pct(matched[0])) : ""}</details><div class="inputGrid">${field("표시 단위", "probView", select(["identity", "season"], probView, { identity: "선수별", season: "시즌별" }))}<label class="field">선수 검색<input id="probSearch" type="search" value="${h(probSearch)}"></label></div><div class="tableWrap"><table><thead><tr><th>${heading}</th><th>기본</th><th>현재</th></tr></thead><tbody>${filtered
      .slice(start, start + pageSize)
      .map(
        (v) =>
          `<tr><td>${h(v.label)}</td><td>${pct(v.b)}</td><td>${pct(v.p)}</td></tr>`,
      )
      .join(
        "",
      )}</tbody></table></div><div class="controls space">${btn("probprev", "이전", "compact", probPage === 0 ? "disabled" : "")}<small>${filtered.length ? start + 1 : 0}–${Math.min(start + pageSize, filtered.length)} / ${num(filtered.length)}</small>${btn("probnext", "다음", "compact", start + pageSize >= filtered.length ? "disabled" : "")}</div>`,
  );
}
let importing = null;
function syncWatchPrefs(){
  if(!state)return;
  watch=pref('watch',state.mode);
  autoBench=pref('stop',state.mode)!=='off';
}
function settings(tab='quick',mode=state?.mode??'career') {
  const available = Object.values(saves).filter(Boolean);
  const volume=(id,label)=>{
    const value=getVolume(id);
    return `<label class="volumeRow"><span>${label}</span><output id="${id}Level" for="${id}">${Math.round(value*100)}%</output><input id="${id}" type="range" min="0" max="1" step=".05" value="${value}" aria-valuetext="${Math.round(value*100)}%"></label>`;
  };
  const version=document.querySelector('meta[name="game-version"]')?.content;
  const build=version ? 'v · '+h(version.slice(0,8)) : rosterText("개발 버전","Development");
  const language=["ko","en"].map(code=>`<label><input name="language" type="radio" value="${code}" ${code===getLanguage()?"checked":""}><span>${code==="ko"?"한국어":"영어"}</span></label>`).join("");
  const files=available.map(s=>{
    const stamp=lastSavedAt(s.mode);
    const date=usedBackup(s.mode)?rosterText("백업 복원","Backup restored"):stamp?
      new Date(stamp).toLocaleString(getLanguage()==="ko"?"ko-KR":"en-GB",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}):"";
    return `<div class="lineItem"><span>${modeName[s.mode]} · ${h(teamLabel(s.team))}<small>${h(date)}</small></span>${btn("export","내보내기","compact",`data-mode="${s.mode}"`)}</div>`;
  }).join("")||'<small>'+rosterText("저장된 게임이 없습니다.","No saved games yet.")+'</small>';
  const controls='<fieldset class="language-switch"><legend>언어</legend>'+language+'</fieldset><label class="motionPref"><input id="reduced" type="checkbox" '+(reduced?'checked':'')+'> 화면 효과 감소</label>';
  const profile=data.profileName === "original" ? "오리지널 가상 선수" : "역사적 선수";
  modal("설정 및 저장",preferencesView({tab,mode,language:controls,files,build,volume,btn,t:rosterText,profile}));
}
async function commit(next,origin) {
  await save(next);
  unreadable.delete(next.mode);
  saves[next.mode] = next;
  if (origin===undefined || state===origin) state = next;
}
let writeReady = Promise.resolve();
let writingGame = false;
async function waitForGameWrite() {
  while (writingGame) await writeReady;
}
async function apply(type, payload = {}, refresh = true, projected = null) {
  if (busy) return false;
  busy = true;
  writingGame = true;
  let finish;
  writeReady = new Promise(resolve => { finish = resolve; });
  try {
    const origin=state;
    const next = projected ?? command(origin, type, payload);
    await commit(next,origin);
    if(type==="matchup" && state===next && next.match &&
      origin.tactics.matchups?.[payload.opponentId]!==payload.id){
      if($("modal").open)$("modal").setAttribute("data-coach-on-close","");
      else startSidelineCue("instruction");
    }
    if(type==="tactics" && state===next && next.match && page==="match" &&
      Object.keys(payload).some(key=>origin.tactics[key]!==next.tactics[key])){
      startSidelineCue("instruction");
      if($("modal").open)close();
    }
    if (refresh) render();
    return true;
  } catch (e) {
    stop();
    toast(e.message);
    return false;
  } finally {
    busy = false;
    writingGame = false;
    finish();
  }
}
function prepareCourt(){
  const end=clip.next.match??clip.next.lastMatch;
  const previous=end.events.at(-2);
  // Only use idle setup time. Shots, instructions and switches keep the ticker.
  if(state.phase==='tower' && !clip.before.match.events.length)clip.dateline=towerStory(state,rosterText);
  if(state.phase==='tower' && clip.event.court?.rivalStyle && clip.event.side===1 && clip.detailed && !clip.event.court.rivalPlan){
    clip.rivalTitle=rivalReport(clip.event.court.rivalStyle,rosterText,state).title;
  }
  const fit=fitNames[clip.event.court?.fit];
  const fitSide=clip.event.court?.fit==="cover"?1-clip.event.side:clip.event.side;
  clip.fitLabel=fit?(fitSide===1?rosterText("상대 · ","Rival · "):"")+fitText(fit):"";
  const story=storyBeat(end.events,end.events.length-1);
  clip.story=story && (clip.detailed || ["record","horn","plan","stop","run","lead"].includes(story.kind))?story:null;
  clip.responseWindow=story?.side===1 && responseRun(story.run,clip.event.points) &&
    clip.event.clock>0 && !!clip.next.match;
  if(clip.responseWindow)clip.story=story;
  const highlights=pref('highlights',state.mode);
  if(highlights==='off'&&!clip.responseWindow)clip.story=null;
  clip.hold=reviewedPlay(clip.event)?Math.ceil(1550*pref("speed",state.mode)):highlights==='off'?0:highlights==='short'?320:
    ["horn","lead","tie"].includes(clip.story?.kind)?1300:clip.highlight?950:clip.story?820:0;
  // Replay only recorded frames after the score settles, without replaying audio or possession logic.
  clip.cutaway=!reduced && pref("instantReplay",state.mode)==="on" && clip.event.type==="make" &&
    !clip.event.exits?.length && !clip.responseWindow && ["horn","lead","tie","dunk"].includes(clip.story?.kind);
  if(clip.cutaway)clip.hold=2800;
  clip.sounds=broadcastSoundCues(clip,previous);
  clip.court={...end,quarter:clip.event.quarter,clock:clip.startClock,score:clip.score,last:clip.event};
}
async function settleDeadBallForfeit(next){
  clip=null;
  pausePlayback();
  if(await apply("step",{count:1},true,next))playSound("buzzer");
}
function startClip(){
  if(!watching || !state?.match || page!=="match" || $("modal").open || document.hidden){stop();return;}
  if(!clip || clip.before!==state){
    const previous=clipThrough;
    const stopAtBench=autoBench && lastBenchPeriod[state.mode]!==benchPeriodKey();
    if(stopAtBench && !reviewSides().length && clutchBenchWindow(state.match)){
      render();openCallSheet(state.match.ball,false,true);return;
    }
    try{
      const risk=pref('stop',state.mode)==='risk';
      clip=planClip(state,watch,previous,false,reviewSides(),stopAtBench,risk);
      clip.stopAtRisk=risk;
      if(!clip.event){void settleDeadBallForfeit(clip.next);return;}
      clip.stopAtBench=stopAtBench;
      clip.previousThrough=previous;clipThrough=clip.through;clipTime=0;checkpointSecond=-1;
      prepareCourt();rememberPlayback();
    }catch(e){stop();clip=null;toast(e.message);render();return;}
  }
  lastFrame=null;
  render();
  scheduleCourts();
}
function queueCoaching(change,resume){
  if(!clip || clip.before!==state || clipTime>=clip.duration)return false;
  if(!clip.next.match){
    close();toast(rosterText("현재 플레이 후 확인","Review after this play"));
  }else{
    const pending={...clip.pending};
    if(change.tactics)pending.tactics={...pending.tactics,...change.tactics};
    if(change.call)pending.calls={...pending.calls,[change.call.side]:change.call.tactic};
    if(change.timeout)pending.timeout=true;
    try{atBoundary(clip.next,pending);}
    catch(error){toast(error.message);return true;}
    clip.pending=pending;
    close();rememberPlayback();
    toast(pending.timeout?rosterText("현재 플레이 후 작전타임","Timeout after this play"):
      rosterText("현재 플레이 후 적용","Applies after this play"));
  }
  if(resume && page==="match" && !document.hidden){watching=true;startClip();}
  else render();
  return true;
}
async function finishClip(continuePlay=false,action=""){
  if(!clip || clip.before!==state)return true;
  const completed=clip;
  clipTime=completed.duration;
  lastFrame=null;
  const pending=completed.pending;
  const next=atBoundary(completed.next,pending);
  const ok=await apply("step",{count:completed.count},false,next);
  if(!ok){
    if(state===completed.before){clip=completed;clipTime=completed.duration;stop();}
    return false;
  }
  if(clip===completed)clip=null;
  if(state!==next || page!=="match")return true;
  // The camera follows one play per edit. A pending shot boost, if any,
  // remains in the match independently until the shot is actually taken.
  tacticReview=tacticReview.filter(side=>side!==completed.event.side);
  if(pending && state.match){
    for(const [side,key] of ["offense","defense"].entries()){
      if(state.tactics[key]!==completed.next.tactics[key] && !tacticReview.includes(side))tacticReview.push(side);
    }
    if(!pending.timeout && (pending.calls || tacticReview.length))startSidelineCue("instruction");
  }
  try{sessionStorage.removeItem("bd-watch-"+state.mode);localStorage.removeItem("bd-resume-"+state.mode);}catch{}
  rememberPlayback();
  if(!state.match){pausePlayback();clearPlayback();}
  if(continuePlay || action==="step")emitClipSounds(completed,1,true);
  else if(!state.match && (completed.soundProgress??0)<completed.clockStop)playSound("buzzer");
  if(pending?.timeout && state.match && (continuePlay || action==="step")){
    stop();render();startSidelineCue("timeout");openCallSheet(state.match.ball,true);playSound("buzzer");return true;
  }
  const risk=state.match && completed.stopAtRisk && benchRisk(state.match.events,state.match.events.length-1);
  if(continuePlay && watching && risk){
    stop();render();
    riskSheet(state.match,risk);
  }else if(continuePlay && watching && state.match)startClip();
  else render();
  return true;
}
function runEvidence(r,limit){
  const t=rosterText;
  return [r.turnovers&&t("우리 턴오버 "+r.turnovers+"회","Our turnovers ×"+r.turnovers),
      r.threes&&t("상대 3점슛 "+r.threes+"개","Threes allowed ×"+r.threes),
      r.paint&&t("골밑 득점 허용 "+r.paint+"회","Inside baskets ×"+r.paint),
      r.boards&&t("상대 공격 리바운드 "+r.boards+"개","Opponent OREB ×"+r.boards),
      r.free&&t("상대 자유투 "+r.free+"점","Opponent FT points · "+r.free)].filter(Boolean).slice(0,limit).join(" · ");
}
function riskSheet(m,risk){
  const e=m.events.at(-1),t=rosterText;
  const id=e.type==="offFoul"?e.playerId:e.defenderId;
  let title,detail="",primary="";
  if(risk==="run"){
    const r=runReport(m.events,m.events.length-1);
    title=t(r.points+"점 연속 실점","Opponent run · "+r.points+"–0");
    detail=runEvidence(r,3);
    primary=btn("benchCall",t("작전 지시","Call play"),"primary");
  }else if(risk==="fouls"){
    title=localize(e.court.fifthFoul)+t(" · 5반칙"," · 5 fouls");
    if(canRest(m,id)){
      detail=t("한 번 더 반칙하면 퇴장합니다.","One more foul and they're out.");
      primary=btn("restFouls",t("2분간 벤치로","Rest for 2 min"),"primary",'data-id="'+h(id)+'"');
    }else detail=t("교체할 선수가 없습니다.","No substitute available.");
  }else{
    title=exitCall(e);
    const sub=m.active[0].filter(id=>!e.court.active[0].includes(id)).map(id=>localize(m.box[0][id].name));
    detail=sub.length?t("교체 투입 · ","In · ")+sub.join(", "):t("교체할 선수가 없습니다.","No substitute available.");
  }
  const timeouts=m.timeouts[0];
  modal(t("벤치 경보","Bench alert"),'<div class="risk-read"><small>'+periodLabel(e.quarter)+' · '+clockLabel(e.clock)+'　'+m.score.join(" – ")+'</small><h3>'+h(title)+'</h3>'+
    (detail?'<p>'+h(detail)+'</p>':'')+'</div><div class="risk-actions">'+primary+
    (timeouts?btn("timeout",t("작전타임","Timeout")+" ×"+timeouts):"")+btn("matchPlayers",t("라인업","Lineup"))+btn("resumeCourt",t("계속 관전","Resume"))+'</div>');
}
function download(mode) {
  const text = exportSave(saves[mode]),
    url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `basketball-dynasty-${mode}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function click(a) {
  $("toast").textContent="";
  const act = a.dataset.act,
    id = a.dataset.id,
    m = a.dataset.mode,
    choice = a.dataset.choice;
  if (writingGame && ["play","step","skip","timeout","runCall","benchCall","callPlay","watchMode","matchCoaching","matchStats","matchPlayers","watchOptions","moreNav"].includes(act)) {
    const mode = state.mode;
    const played = state.games;
    await waitForGameWrite();
    if (mode !== state?.mode || (act !== "moreNav" && (!state.match || state.games !== played))) return;
  }
  if (busy) return;
  // Opening a playbook is read-only. Only committing a coaching edit
  // carries the current play through to its next legal intervention point.
  if(page==="match" && clip && ["saveRotation","rotation","matchup","autoLineupSave","lineupsave"].includes(act)){
    if(!(await finishClip()))return;
    if(!state?.match){close();return;}
  }
  if(act==="focusCourt"){setPref('controls',pref('controls',state.mode)==='focus'?'full':'focus',state.mode);render();return;}
  if(act==="callDetails" && state.match){stop();render();callDetails();return;}
  if(act==="balancePreview"){autoLineupEditor("balanced");return;}
  if(act==="reviewClass"){reviewClass(a.dataset.optimize==="true");return;}
  if(act==="manualClass"){close();return;}
  if(act==="confirmClass"){
    const review=openingClass(state,a.dataset.optimize==="true");
    if(review && await apply("sign",{},false,review.next)){
      close();
      try{localStorage.removeItem(capsuleKey());}catch{}
      revealState=null;
      if(state.roster.length===12)go("career/home");
      else render();
      clearTimeout(toastTimer);$("toast").textContent="";
    }
    return;
  }
  if(act==="filmRoom"){
    modal(rosterText("승부처 분석","Game film"),filmContent(state,rosterText,h,btn,isCareer()?'':identityLine(state,rosterText,true)));
    return;
  }
  if(act==="filmPlan"){
    const tactic=a.dataset.tactic;
    if(tactic || state.filmPlan){
      if(!await apply("filmPlan",{tactic}))return;
      toast(tactic?rosterText("첫 작전 예약 · ","Opening call · ")+localize(tacticLabels[tactic]):rosterText("기본 전술 유지","Keeping your base scheme"));
    }
    close();return;
  }
  if(act==="matchBrief"){showMatchBrief();return;}
  if(act==="promiseRotation"){
    const r=getRelationship(state);
    const p=state.roster.find(p=>p.identityId===r?.identityId);
    if(r?.response==="trust" && p)rotationEditor(p.id);
    return;
  }
  if(act==="relationshipDesk"){showRelationship();return;}
  if(act==="clubIssueDesk"){showClubIssue();return;}
  if(act==="clubIssue"){
    if(await apply("clubIssue",{id,choice})){
      close();
      document.querySelector('[data-act="clubIssueDesk"]')?.focus({preventScroll:true});
    }
    return;
  }
  if(act==="previewFit"){
    $("offense").value=choice;
    $("offense").dispatchEvent(new Event("change",{bubbles:true}));
    return;
  }
  if(act==="rotationPlan"){showRotationPlan();return;}
  if(act==="previewRotation"){showRotationPlan(choice,read("benchOffense"));return;}
  if(act==="saveRotation"){
    const plan={benchOffense:read("benchOffense")};
    if(choice && choice!==state.rotationStrategy)plan.strategy=choice;
    if(await apply("rotationStrategy",plan))close();
    return;
  }
  if(act==="trialDesk"){showTrial();return;}
  if(act==="prepareMatch" || act==="relationship"){
    const payload=act==="prepareMatch"?{selected:choice==="on"}:{choice,playerId:id};
    if(await apply(act,payload)){
      if($("modal").open)close();
      else if(act==="prepareMatch")document.querySelector(".prep-toggle")?.focus({preventScroll:true});
    }
    return;
  }
  if(act==="trialAction"){
    const payload={action:choice};
    if(choice==="start")payload.id=read("trialPlayer");
    if(choice==="pair")payload.partnerId=read("trialPartner");
    if(choice==="keep")payload.partnerId=read("trialKeepPartner");
    if(await apply("roleTrial",payload)){
      if(choice==="start"||choice==="pair")showTrial();else close();
    }
    return;
  }
  if(act==="finishStory"){finishStory();return;}
  if(act==="enterClub"){
    const cover=document.querySelector(".entrance");
    if(!cover)return;
    busy=true;
    try{
      cover.classList.add("turning");
      playSound("lever");
      if(!reduced)
        await new Promise(resolve=>setTimeout(resolve,1550));
      if(document.querySelector(".entrance")) go(showIntro()?"story":"modes");

    }catch(error){cover.classList.remove("turning");throw error;}
    finally{busy=false;}
    return;
  }
  if(act==="settingsTab"){
    settings(a.dataset.tab,m??state?.mode);
    const focus=$("dialogbody").querySelector(m?'[data-tab="match"][data-mode="'+m+'"]':'[data-tab="'+a.dataset.tab+'"]');
    focus?.focus({preventScroll:true});
    return;
  }
  if(act==="updateFromSettings"){
    if($("checkUpdate").disabled)return;
    a.disabled=true;
    a.textContent=rosterText("확인 중…","Checking…");
    try{await $("checkUpdate").onclick();}finally{
      a.disabled=false;a.textContent=rosterText("최신 버전 확인","Check for updates");
    }
    return;
  }
  if(act==="resetOptions"){
    modal(rosterText("설정 초기화","Reset options"),
      '<p>'+rosterText("언어와 저장한 경기는 유지합니다. 두 모드의 화면·중계 설정과 음량을 기본값으로 돌립니다.","Keep language and saves. Restore display, broadcast and audio defaults for both modes.")+'</p><div class="actions">'+
      btn("settings",rosterText("취소","Cancel"))+btn("confirmReset",rosterText("초기화","Reset"),"primary")+'</div>');
    return;
  }
  if(act==="confirmReset"){
    resetPrefs();resetVolume();syncWatchPrefs();
    motionOverride=false;reduced=systemMotion.matches;
    document.body.classList.toggle("reduced",reduced);
    document.body.dataset.density=pref("density");
    if(state?.match && page==="match")render();
    settings();return;
  }
  if (act === "settings") {
    settings();
    return;
  }
  if (act === "moreNav") {
    stop();
    const play = document.querySelector('[data-act="play"]');
    if (play) play.textContent = localize("▶ 관전");
    const nav = document.querySelector("nav.tabs");
    const open = nav.classList.toggle("show-more");
    a.setAttribute("aria-expanded",String(open));
    if(open && a.matches(":focus-visible")){
      (nav.querySelector(".secondary-tab[aria-current]")??nav.querySelector(".secondary-tab")).focus();
    }
    return;
  }
  if (act === "title" || act === "modes") {
    go(act === "modes" ? "modes" : "home");
    return;
  }
  if (act === "allrecords") {
    modal(
      "시즌 기록",
      Object.values(saves)
        .filter(Boolean)
        .map(
          (s) =>
            list(
              modeName[s.mode] + " · " + teamLabel(s.team),
              s.wins + "승 " + s.losses + "패",
            ) + btn("records", "상세 기록", "", 'data-mode="' + s.mode + '"'),
        )
        .join("") || "<p>저장된 시즌이 없습니다.</p>",
    );
    return;
  }
  if (act === "records") {
    go(m + "/records");
    return;
  }
  if (act === "choose") {
    choose(m);
    return;
  }
  if (act === "newsetup") {
    setup(m);
    return;
  }
  if (act === "continue") {
    const s=saves[m];
    go(m + (s.pending?.length?"/gacha":s.match||s.reward?"/match":"/home"));
    return;
  }
  if (act === "start") {
    revealState = null;
    if(unreadable.has(m))return choose(m);
    const next = createGame(
      m,
      read("startTeam"),
      undefined,
      read("difficulty", "Normal"),
    );
    busy = true;
    try {
      await commit(next);
      newClubPrefs(next.mode);
    } finally {
      busy = false;
    }
    filters = [];
    machine = "general";
    machineTeam = next.team;
    go(m + "/home");
    return;
  }
  if(act==="importPicker"){$("importFile").click();return;}
  if (act === "export") {
    download(m);
    return;
  }
  if (act === "import") {
    revealState = null;
    if (!importing) return;
    busy = true;
    const next = importing;
    try {
      await commit(next);
      newClubPrefs(next.mode);
      importing = null;
    } finally {
      busy = false;
    }
    go(next.mode + "/home");
    toast("저장한 시즌을 불러왔습니다.");
    return;
  }
  if (!state) return;
  if (state.lastMatch && ["replayGame","finalHighlights","finalStats","replaySwitch"].includes(act)) {
    if (act !== "finalStats"){
      const m=state.lastMatch;
      if(!openReel(m,{switches:act==="replaySwitch"?towerFilm(state):null,court:courtOptions(true),floor:venueFloor(state,true),modal,h,periodLabel,clockLabel,colors:uniforms(m.opponent),emit:emitClipSounds,quiet:stopCourtSounds,reduced,teamLabel}))
        modal("경기 하이라이트",highLights(m));
    }
    else modal("박스 스코어", boxScore(state.lastMatch));
    return;
  }
  if(act==="waitForFive"){await apply("waitForFive");return;}
  if(act==="benchCoverage"){showBenchCoverage();return;}
  if (act === "openmatch") {
    const tipoff=!state.match;
    const before=state;
    const rows=tipoff&&isCareer()?requests(before,getClubIssue(before),getRelationship(before)):null;
    if (tipoff && !(await apply("startMatch", {}, false))) return;
    if(rows)rememberOffice(before,rows);
    playOnArrival = a.dataset.autoplay === "true";
    if(tipoff)tipoffOnArrival=state.match;
    go(state.mode + "/match");
    return;
  }
  if(act==="watchMode" && Object.hasOwn(watchLabels,m)){
    if(watch!==m){
      // Changing presentation cannot finish an unseen play. Keep this
      // frame and use the selected edit when the next clip is planned.
      clipThrough=0;watch=m;
      setPref("watch",watch,state.mode);
    }
    close();render();return;
  }
  if(act==="restFouls" && state.match){
    if(await apply("restFouls",{id:a.dataset.id})){close();watching=true;startClip();}
    return;
  }
  if(act==="benchCall" || act==="timeout" || act==="runCall"){
    stop();
    if(act==="timeout" && queueCoaching({timeout:true},true))return;
    if(clip && clipTime<clip.duration){
      openCallSheet(act==="runCall"?1:1-clip.event.side);
      return;
    }
    if(!(await finishClip()) || !state.match)return;
    if(act==="timeout"){
      if(!(await apply("timeout")))return;
      startSidelineCue("timeout");
    }
    openCallSheet(act==="runCall"?1:state.match.ball,act==="timeout");
    if(act==="timeout")playSound("buzzer");
    return;
  }
  if(act==="compareCalls"){
    const show=a.getAttribute("aria-pressed")!=="true";
    a.setAttribute("aria-pressed",String(show));
    for(const line of $("dialogbody").querySelectorAll(".formLine")){
      line.previousElementSibling.hidden=show;
      line.hidden=!show;
    }
    a.querySelector("strong").textContent=show?rosterText("작전 설명 ›","Play guide ›"):rosterText("맞대결 기록","Matchup log");
    if(!a.dataset.preview)a.dataset.preview=a.querySelector("small").textContent;
    a.querySelector("small").textContent=show?rosterText("최근 3회 · 최신 →","Last 3 · Newest →"):a.dataset.preview;
    return;
  }
  if(act==="callSide" && state.match){openCallSheet(Number(a.dataset.side),a.dataset.timeout==="1",a.dataset.automatic==="1",true);return;}
  if(act==="callPlay" && state.match){
    if(queueCoaching({call:{side:Number(a.dataset.side),tactic:a.dataset.tactic}},true))return;
    if(!(await apply("callPlay",{side:Number(a.dataset.side),tactic:a.dataset.tactic},false)))return;
    startSidelineCue("instruction");close();watching=true;startClip();return;
  }
  if(act==="resumeCourt" && state.match){close();watching=true;startClip();return;}
  if (["matchStats", "matchPlayers", "matchCoaching", "watchOptions"].includes(act) && state.match) {
    stop();
    render();
    if (act === "matchStats") {
      const snapshot=readCourt();
      const prior=snapshot.events.some(reviewedPlay);
      const cutoff=clip && clipTime<clip.duration?'<small>'+rosterText("완료된 플레이 기준","Completed plays only")+' · '+snapshot.score.join(' – ')+'</small>':"";
      modal("경기 박스 스코어",cutoff+(prior?btn("callDetails",rosterText("최근 작전 결과 ›","Recent calls ›"),"compact"):"")+boxScore(snapshot));
    }
    if (act === "matchPlayers") modal("코트 위 라인업", liveLineup(readCourt()));
    if (act === "matchCoaching") modal("감독 전술", tacticsScreen());
    if (act === "watchOptions") modal("관전 방식",watchMenu());
    return;
  }
  if (act === "play") {
    if (watching || quickSelection) {
      watching = false;
      stop();
      render();
    } else {
      watching = true;
      startClip();
    }
    return;
  }
  if(act==="skip" && pref("confirmSkip")==="on"){
    modal(rosterText("결과 보기","Sim to end"),'<p>'+rosterText("남은 경기를 감독 지시 없이 진행할까요?","Simulate the rest of this game without further calls?")+'</p><div class="actions">'+btn("resumeCourt",rosterText("계속 관전","Keep watching"))+btn("confirmSkip",rosterText("결과 보기","Sim to end"),"primary")+'</div>');return;
  }
  if (act === "step" || act === "skip" || act==="confirmSkip") {
    if(act==="confirmSkip")close();
    watching = false;
    stop();
    const finishingCurrent=!!clip && clip.before===state;
    if(!(await finishClip(false,act)) || !state.match)return;
    if(act==="step"){
      if(finishingCurrent)return;
      clip=planClip(state,watch,0,true);
      if(!clip.event){await settleDeadBallForfeit(clip.next);return;}
      prepareCourt();
      await finishClip(false,"step");
    }else if(await apply("skip"))playSound("buzzer");
    return;
  }
  if (act === "rotationEdit") {
    rotationEditor();
    return;
  }
  if (act === "rotation") {
    if (
      await apply("rotation", {
        id: read("rotId"),
        role: read("role"),
        minutes: Number(read("minutes")),
      })
    ) {
      close();
      toast("선수 역할을 저장했습니다.");
    }
    return;
  }
  if (act === "matchup") {
    if (
      await apply("matchup", {
        id: read("defender"),
        opponentId: read("opponentId"),
      })
    )
      toast("매치업을 설정했습니다.");
    return;
  }
  if (act === "trainingPlan" || act === "trainingReport" || act === "trainingResultPlayer") {
    updateTraining(act,a.dataset.id);
    render();
    return;
  }
  if (act === "train" || act === "teamtrain") {
    if(await apply("train",{id,team:act==="teamtrain",category:read("category"),intensity:read("intensity","normal")},false)){
      completedTraining();
      render();
    }
    return;
  }
  if (act === "archive") {
    playerArchive();
    return;
  }
  if (act === "archivePrev" || act === "archiveNext") {
    archive.page += act === "archivePrev" ? -1 : 1;
    playerArchive();
    return;
  }
  if (act === "archivePlayer") {
    archiveDetail(id);
    return;
  }
  if (act === "emergencyEdit") {
    emergencyEditor();
    return;
  }
  if (act === "emergency") {
    if (await apply("emergency", { pos: read("emergencyPos") || undefined })) {
      close();
      toast("긴급 선수를 영입했습니다.");
    }
    return;
  }
  if(act==="budgetInfo"){
    showBudgetDetails(Number(a.dataset.change),JSON.parse(a.dataset.future));
    return;
  }
  if(act==="scoutCompare"){
    const i=Number(a.dataset.index);
    showSwapComparison(state.pending[i],state.roster.find(p=>p.id===read("release"+i)));
    return;
  }
  if (act === "releaseEdit") {
    releaseEditor(id);
    return;
  }
  if (act === "release") {
    if (await apply("release", { id })) {
      close();
      toast("선수를 방출했습니다.");
    }
    return;
  }
  if (act === "coachEdit") {
    coachEditor(a.dataset.role);
    return;
  }
  if (act === "coach") {
    if (
      await apply("coach", {
        role: a.dataset.role,
        profile: read("coachProfile"),
      })
    ) {
      close();
      toast("코치를 교체했습니다.");
    }
    return;
  }
  if(act==="watchPlayer"){
    const player=state.roster.find(p=>p.id===id);
    if(!player)return;
    if(toggleStar(state,player)){
      if(page==="roster")render();
      playerDetail(id);
    }else toast(rosterText("저장 공간을 확인하세요.","Check device storage."));
    return;
  }
  if(act==="seasonFilm"){openSeasonFilm(id);return;}
  if(act==="compareRoster"){compareRoster(id);return;}
  if(act==="savePlan"){
    if(savePreset(state,Number(choice),playbookInput())){
      const parent=a.closest(".playbook");
      a.closest(".presetTray").outerHTML=presetControls();
      parent.querySelector(".presetTray").open=true;
      toast(rosterText("전술을 저장했습니다.","Preset saved."));
    }else toast(rosterText("저장 공간을 확인하세요.","Check device storage."));
    return;
  }
  if(act==="coachStyle"){
    if(await apply("coachStyle",{id:choice==="clear"?null:choice}))
      toast(choice==="clear"?rosterText("현재 전술을 유지합니다.","Current tactics kept."):rosterText("감독 철학과 전술 적용","Style and tactics applied"));
    return;
  }
  if(act==="loadPlan"){
    const plan=getPresets(state)[Number(choice)];
    if(plan){
      const {offense,defense,tempo,outside,focusId}=plan;
      if(queueCoaching({tactics:{offense,defense,tempo,outside,focusId}},false))return;
      if(clip && (!(await finishClip()) || !state.match)){close();return;}
      if(await apply("tactics",{offense,defense,tempo,outside,focusId})){
        close();
        toast(rosterText("전술을 적용했습니다.","Tactics applied."));
      }
    }
    return;
  }
  if(act==="autoLineupEdit"){autoLineupEditor();return;}
  if(act==="autoLineupSave"){
    if(await apply("autoLineup",{mode:read("autoLineupMode")})){
      close();toast(rosterText("자동 편성을 적용했습니다.","Auto lineup applied."));
    }
    return;
  }
  if(act==="lineup"){lineupEditor(id,a.dataset.slot,a.dataset.stat);return;}
  if(act==="jumpToForm"){
    const panel=$("teamForm");
    panel?.scrollIntoView({block:"center"});
    panel?.querySelector("button[data-id]")?.focus({preventScroll:true});
    return;
  }
  if(["pairDrill","pairTactics","applyPair"].includes(act)){
    if(state.match || state.pending.length || state.reward || state.phase==="ended")return;
    const player=state.roster.find(p=>p.id===id);
    const row=seasonPairs(state,player).find(r=>r.year===Number(a.dataset.year));
    if(!row)return;
    if(act==="pairDrill"){
      if(!row.drill)return;
      updateTraining("trainingPlan");
      updateTraining("trainingScope","individual");
      updateTraining("trainingPlayer",id);
      updateTraining("intensity","normal");
      updateTraining("category",row.drill);
      go("career/training");return;
    }
    const field=rules.offense.includes(row.tactic)?"offense":"defense";
    if(act==="applyPair"){
      if(await apply("tactics",{[field]:row.tactic})){close();toast("전술을 적용했습니다.");}
      return;
    }
    const old=state.tactics[field],now=state.familiarity??0;
    const title=field==="offense"?rosterText("팀 공격","Team offense"):rosterText("팀 수비","Team defense");
    const change=localize(tacticLabels[old])+" → "+localize(tacticLabels[row.tactic]);
    const save=old===row.tactic?rosterText("현재 사용 중","Already active"):
      btn("applyPair",rosterText("전술 적용","Apply tactic"),"primary",'data-id="'+h(id)+'" data-year="'+row.year+'"');
    modal(title+" · "+row.year,'<b>'+h(change)+'</b><p>'+h(tacticDescription(row.tactic))+'</p>'+
      (old!==row.tactic && now>0?list(rosterText("숙련도","Familiarity"),now+" → "+Math.max(0,now-12)):"")+
      '<div class="actions">'+btn("player",rosterText("선수로 돌아가기","Back to player"),"",'data-id="'+h(id)+'"')+save+'</div>');
    return;
  }
  if(act==="formTraining"){
    updateTraining("trainingPlan");
    updateTraining("trainingScope","individual");
    updateTraining("trainingPlayer",id);
    updateTraining("intensity","normal");
    updateTraining("category",a.dataset.drill);
    go("career/training");
    return;
  }
  if(act==="lineupsave"){
    if(await apply("assignRole",{id:read("lineupPlayer"),slot:read("lineupRole")})){
      close();toast(rosterText("선수 역할을 저장했습니다.","Rotation role saved."));
    }
    return;
  }
  if (act === "tactics") {
    if(queueCoaching({tactics:playbookInput()},false))return;
    if(clip && (!(await finishClip()) || !state.match)){close();return;}
    if (
      await apply("tactics",playbookInput())
    )
      toast("전술을 적용했습니다.");
    return;
  }
  if(act==="pairFocus"){
    $("focus").value=id;
    $("focus").dispatchEvent(new Event("change",{bubbles:true}));
    return;
  }
  if (act === "availability") {
    if (
      await apply("availability", { id, playThrough: a.dataset.active === "1" })
    ) {
      playerDetail(id);
      toast("출전 방침을 저장했습니다.");
    }
    return;
  }
  if (act === "player") {
    playerDetail(id);
    return;
  }
  if (act === "prob") {
    rewardOddsChoice=a.dataset.rewardDraw??"draw";
    probSearch = "";
    slot = "normal";
    probPage = 0;
    probability();
    return;
  }
  if (act === "probprev" || act === "probnext") {
    probPage += act === "probnext" ? 1 : -1;
    probability();
    return;
  }
  if (act === "draw") {
    if (
      await apply("draw", { ...poolOptions(), officeRecommendation: location.hash==="#career/gacha/all-star", count: Number(a.dataset.count) }, false)
    ) {
      animateDraw();
    }
    return;
  }
  if (act === "revealAll") {
    const tray=currentTray();
    openCapsule(tray.slots.indexOf(tray.selected),true);
    return;
  }
  if (act === "reveal") {
    openCapsule(Number(a.dataset.index));
    return;
  }
  if (act === "chooseRecruitTarget") {
    const index = Number(a.dataset.index);
    const incoming = state.pending[index];
    if (!incoming) return;
    const swap = choice === "sign";
    const suggested=swap?suggestedSwap(state.roster,incoming):null;
    const candidates=swap?[suggested,...state.roster.filter(p=>p!==suggested)]:rewardExchangeTargets(state,incoming);
    const remembered=candidates.findIndex(v=>v.id===a.dataset.target);
    if(remembered>0)candidates.unshift(...candidates.splice(remembered,1));
    const actions = a.closest(".scoutActions");
    actions.hidden = true;
    const label = swap ? scoutingText("교체할 선수","Player to swap") : scoutingText("강점을 배울 선수","Choose a learner");
    actions.insertAdjacentHTML("afterend", '<div class="recruitTarget">'+
      field(label,(swap?"release":"target")+index,playerOptions(candidates))+
      (swap ? '<div class="swapSummary" data-swap-summary>'+swapSummary(incoming,candidates[0],index)+'</div>' : '<div class="transferPreview" data-transfer-preview aria-live="polite">'+transferSummary(incoming,candidates[0])+'</div><p class="transferHint">'+h(localize(incoming.name))+' · '+incoming.year+scoutingText(' 시즌 카드 1장 소모 · 영입 없음',' card consumed · no signing')+'</p>')+
      (!swap && state.phase==="ended"?'<p class="small">'+scoutingText("이 성장은 선택한 선수가 은퇴하지 않고 계승될 때 이어집니다.","This gain carries over if the learner is inherited and stays active.")+"</p>":"")+
      (swap && !isCareer()?'<label class="fitLine"><input type="checkbox" id="fitLineup">'+scoutingText("영입 후 전술 자동편성","Auto-fit lineup after signing")+'</label>':'')+
      '<div class="actions">'+btn("cancelRecruit",scoutingText("뒤로","Back"))+
      btn("sign",swap?scoutingText("교체 확정","Confirm swap"):scoutingText("강점 전수 확정","Confirm transfer"),"primary",'data-choice="'+choice+'" data-index="'+index+'"')+'</div></div>');
    translateTree(actions.nextElementSibling);
    actions.nextElementSibling.querySelector("select").focus({preventScroll:true});
    return;
  }
  if (act === "cancelRecruit") {
    const target = a.closest(".recruitTarget");
    const actions = target.previousElementSibling;
    const swap = !!target.querySelector("[data-swap-summary]");
    const button=actions.querySelector('[data-choice="'+(swap?"sign":"exchange")+'"]');
    const player=state.roster.find(p=>p.id===target.querySelector("select").value);
    if(player){
      button.dataset.target=player.id;
      button.querySelector(".pickImpact").textContent=recruitTradeoff(state.pending[Number(button.dataset.index)],player,swap);
    }
    target.remove();
    actions.hidden = false;
    button.focus();
    return;
  }
  if (act === "sign") {
    const index = Number(a.dataset.index);
    const learner=choice==="exchange"?state.roster.find(p=>p.id===read("target"+index)):null;
    const receipt=learner?[localize(learner.name),...exchangePreview(state.pending[index],learner).map(change=>localize(attrNames[change.key])+" "+transferGain(change))].join(" · "):null;
    if (
      await apply(
        "sign",
        {
          index,
          action: choice,
          fitLineup: Boolean($("fitLineup")?.checked),
          releaseId: read("release" + index),
          targetId: read("target" + index),
        },
        false,
      )
    ) {
      if (revealState) {
        revealState.slots.splice(index, 1);
        if (pending()) {
          revealState.selected=revealState.slots[Math.min(index,revealState.slots.length-1)];
          revealState.animate=false;
          if(!revealState.opened.includes(revealState.selected))revealState.opened.push(revealState.selected);
          rememberTray();
        } else {
          try {localStorage.removeItem(capsuleKey());} catch {}
          revealState=null;
        }
      }
      if (!isCareer() && !pending()) go(state.mode+"/home");
      else render();
      const signed=!isCareer()&&choice==="sign"&&state.roster.find(p=>p.joinedAtGame===state.history.length);
      const slot=signed&&playerSlot(rosterAssignments(state),signed.id);
      if(slot)toast(localize(signed.name)+" · "+rotationLabel(slot));
      else if(receipt || isCareer())toast(receipt??"영입 결정을 저장했습니다.");
    }
    return;
  }
  if(act==="contractReview"){
    const p=state.roster.find(player=>player.id===read("expiringPlayer"));
    if(p)modal(localize(p.name),list(rosterText("재계약 연봉","New annual salary"),num(salaryFor(p.ovr))+" M")+
      field("재계약 기간","renewYears",select(["1","2","3","4"],"2"))+
      btn("renew","재계약","primary",'data-id="'+h(p.id)+'"'));
    return;
  }
  if (act === "renew") {
    if (await apply("renew", { id, years: Number(read("renewYears", "2")) })) {
      close();
      toast("계약을 연장했습니다.");
    }
    return;
  }
  if (act === "rewardSetup" && state.reward) {
    const growth = choice === "growth";
    const eligible=growth?growthPick(state,projectedFive()).targets:state.roster.filter(p=>p.injury>0);
    modal(growth?"선수 강화":"선수 치료",field(growth?"성장 대상":"치료 대상","rewardId",playerOptions(eligible)) +
      (growth?'<p>'+h(trainingOffer(state.reward))+'</p><p id="individualGains" aria-live="polite">'+individualReport(eligible[0]?.id)+'</p>':"") +
      btn("reward",growth?"선수 강화":"선수 치료","primary",'data-choice="'+choice+'"'));
    return;
  }
  if(act==="enterTower"){await apply(act);return;}
  if(act==="ceremony"){
    modal(rosterText("우승 세리머니","Trophy ceremony"),ceremony(state,rosterText));
    return;
  }
  if(act==="pickHeir"){
    $("inheritId").value=id;
    $("inheritId").dispatchEvent(new Event("change",{bubbles:true}));
    return;
  }
  if(act==="identityDesk"||act==="viewStyle"){
    modal(rosterText("팀 철학","Team identity"),identityDesk(state,runCtx(),id));
    return;
  }
  if(act==="scoutDesk"){
    modal(rosterText("상대 분석","Scouting"),scoutDesk(state,runCtx()));
    return;
  }
  if(act==="payScout"){
    if(await apply("scoutOpponent"))modal(rosterText("상대 분석","Scouting"),scoutDesk(state,runCtx()));
    return;
  }
  if(act==="towerCounter" && state.phase==="tower" && state.scoutedGame===state.history.length && !state.match){
    const {attack,defense,plan}=scouting(state);
    const change=plan.rivalStyle==='press'?{offense:attack}:{defense};
    if(await apply("tactics",change))modal(rosterText("상대 분석","Scouting"),scoutDesk(state,runCtx()));
    return;
  }
  if(act==="scoutTactics"){close();go(state.mode+"/tactics");return;}
  if(act==="runNotes"){modal(rosterText("이번 도전","This run"),runNotes(state,runCtx()));return;}
  if(act==="routeDesk"&&state.alternate){
    modal(rosterText("오늘의 상대 선택","Choose opponent"),routeDesk(state,runCtx()));
    return;
  }
  if(act==="keepOpponent"){close();return;}
  if(act==="changeOpponent"){
    if(await apply(act))close();
    return;
  }
  if(act==="comparePick"){
    if(await apply(act,{},false)){freshTray(false);render();}
    return;
  }
  if(act==="spotlight"){
    const g=spotlight(state);
    if(!g)return;
    const goal=rosterText(g.ko,g.en)+" "+g.target+(g.unit==="rate"?"%":"")+(g.stamps===2&&(state.stamps??0)<=4?" · ◆2":"");
    modal(rosterText("팀 철학 도전","Style challenge"),'<h3>'+rosterText("승리 + ","Win + ")+goal+'</h3><p>'+
      rosterText("이번 목표를 바꿉니다. 두 조건을 채우면 일반 가챠에서 2명 중 1명을 고르거나, 다른 보상을 무료로 교체합니다. 도전 실패 시 목표 보상은 없습니다.","Replace this goal. Win and hit the target to choose between two recruits or reroll rewards for free. Miss either and forfeit the objective reward.")+'</p>'+
      btn("setSpotlight",state.spotlightGame===state.games?rosterText("기본 목표로 복귀","Restore standard goal"):rosterText("도전하기","Accept challenge"),"primary"));
    return;
  }
  if(act==="setSpotlight"){
    if(await apply("spotlight",{selected:state.spotlightGame!==state.games}))close();
    return;
  }
  if(act==="chooseIdentity" || act==="applyStylePlan"){
    const choose=act==="chooseIdentity";
    const chosen=choose?command(state,act,{id,branch:a.dataset.branch}):state;
    const recommendation=(!choose || $("styleProposal")?.checked)?identityPlan(chosen,chosen.identity.id):null;
    if(await apply(act,{},true,recommendation?.next??chosen)){
      close();
      const fit=identityFit(state,state.identity.id);
      toast(rosterText("팀 철학 · 적합도 ","Team identity · Fit ")+fit+"%");
    }
    return;
  }
  if(act==="refreshOffers"){
    const r=state.reward;
    const cards=[...document.querySelectorAll(".rewardGrid .rewardCard")];
    const keep=r.offers.map((key,index)=>btn("confirmReroll",h(cards[index+1].querySelector("b").textContent)+rosterText(" 유지"," · Keep"),"","data-choice="+key)).join("");
    modal(rosterText("보상 교체","Reroll rewards"),'<p>'+(bonusPick(r)?rosterText("무료 교체를 쓰면 일반 가챠 후보가 2명에서 1명으로 줄어듭니다.","A free reroll gives up the extra candidate in this draw."):rosterText("기본 가챠는 그대로입니다. 한 칸 또는 두 칸을 바꿀 수 있습니다. 경기당 한 번 · ◆3","The basic draw stays. Replace one or both alternatives. Once per game · ◆3"))+'</p><div class="rerollDesk">'+btn("confirmReroll",rosterText("두 칸 모두 교체","Replace both"),"primary")+keep+'</div>');
    return;
  }
  if(act==="confirmReroll"){
    if(await apply("refreshOffers",{keep:choice}))close();
    return;
  }
  if (act === "reward") {
    const before=state;
    if (
      await apply("reward", {
        choice,
        id: read("rewardId"),
      })
    ) {
      if (pending()) {
        go(state.mode + "/gacha");
        setTimeout(() => {
          if (pending() && page === "gacha") animateDraw();
        }, 0);
      } else {
        if ($("modal").open) close();
        go(state.mode+"/home");
        if(choice==="teamPractice"){
          const rows=practiceForecast(before,choice);
          const n=rows.filter(row=>row.after>row.before).length;
          toast(rosterText("합동 훈련 · OVR 상승 "+n+"명","Team practice · "+n+" gain OVR"));
        }
        if(choice==="prospectCamp"){
          const results=(before.reward.prospectIds??[]).map(id=>{
            const previous=before.roster.find(p=>p.id===id),now=state.roster.find(p=>p.id===id);
            if(!previous || !now)return "";
            if(previous.ovr!==now.ovr)return localize(now.name)+" "+num(previous.ovr)+" → "+num(now.ovr);
            const gains=data.attributes.filter(key=>now.attributes?.[key]>previous.attributes?.[key]).length;
            return localize(now.name)+" · "+(gains?rosterText("능력 "+gains+"개 상승",gains+" skills improved"):rosterText("OVR 유지","OVR unchanged"));
          }).filter(Boolean);
          toast(results.join(" / "));
        }
      }
    }
    return;
  }
  if (act === "inherit") {
    if (await apply("inherit", { id: read("inheritId") })) {
      go(state.mode + "/home");
      const result=state.seasons.at(-1)?.inheritance;
      if(result){
        const name=localize(result.name);
        toast(result.retired?rosterText(name+" 은퇴 · 새 도전을 시작합니다.",name+" retired. A new run begins."):rosterText(name+" 합류 · 새 도전을 시작합니다.",name+" joins your new run."));
      }
    }
    return;
  }
  if(act==="event" && state.event){
    const event=state.event;
    const cash=state.money;
    const effect=localize(decisionEffect(state,choice));
    if(await apply("event",{choice})){
      const selected=choice==="accept"?event.acceptLabel:event.declineLabel;
      const names=event.targets?.map(t=>localize(t.name)).join(", ");
      const actual=state.money!==cash?rosterText("잔액 ","Balance ")+num(state.money)+" M":"";
      toast([names,localize(selected??event.title),effect,actual].filter(Boolean).join(" · "));
    }
    return;
  }
  if (["upgrade", "nextSeason"].includes(act)) {
    if (await apply(act, { id, key: a.dataset.key, choice }))
      toast(
        {
          train: "훈련을 마쳤습니다.",
          upgrade: "투자를 완료했습니다.",
          emergency: "긴급 선수를 영입했습니다.",
          nextSeason: "새 시즌이 시작되었습니다.",
        }[act],
      );
  }
}
document.addEventListener("focusin", (e) => {
  if(page!=="match")return;
  const quick=e.target.closest("#quickOffense,#quickDefense");
  if(quick){
    // A customizable select transfers focus into its options. Returning to
    // the control without a change dismisses the picker and resumes playback.
    if(e.relatedTarget?.closest("select")===quick){
      if(e.target===quick && quickSelection===quick)cancelPicker();
    }else if(quickSelection!==quick && (watching || quickSelection)){
      stop();quickSelection=quick;
    }
    return;
  }
  if(!watching)return;
  if (
    e.target.matches(
      "select, summary, [data-act=tactics], [data-act=lineup], [data-act=rotationEdit], [data-act=matchup]",
    )
  ) {
    stop();
    const play = document.querySelector('[data-act="play"]');
    if (play) play.textContent = localize("▶ 관전");
  }
});
// Closing the native picker without a change also returns to its previous play state.
function cancelPicker(){
  if(!quickSelection || page!=="match" || $("modal").open || document.hidden)return;
  quickSelection=null;watching=true;startClip();
}
document.addEventListener("pickerdismiss",e=>{if(quickSelection===e.target)cancelPicker();});
document.addEventListener("keydown",e=>{
  const expanded=e.target.closest("nav.tabs.show-more");
  if(expanded && expanded.querySelector(".more-tab").getClientRects().length){
    const toggle=expanded.querySelector(".more-tab");
    if(e.key==="Escape"){
      expanded.classList.remove("show-more");
      toggle.setAttribute("aria-expanded","false");
      toggle.focus();
      return;
    }
    if(e.key==="Tab" && e.target.matches(".secondary-tab")){
      // macOS Safari may skip links on Tab. Keep the expanded row reachable
      // while allowing the browser to leave it after the first or last link.
      const links=[...expanded.querySelectorAll(".secondary-tab")];
      const next=links[links.indexOf(e.target)+(e.shiftKey?-1:1)];
      if(next){e.preventDefault();next.focus();}
    }
  }else if(e.key==="Escape" && quickSelection===e.target)cancelPicker();
});
document.addEventListener("focusout",e=>{
  if(!quickSelection || e.target!==quickSelection || e.relatedTarget?.closest("button,a,select"))return;
  const picker=quickSelection;
  setTimeout(()=>{if(quickSelection===picker && !picker.matches(":focus"))cancelPicker();},0);
});
document.querySelector(".skip").addEventListener("click",e=>{
  e.preventDefault();
  focusContent();
});
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-act]");
  if (a) click(a).catch((err) => toast(err.message));
});
$("checkUpdate").onclick = async () => {
  const button = $("checkUpdate");
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),20000);
  const bounded=async task=>{
    const signal=controller.signal;
    if(signal.aborted)throw Error("timeout");
    let cancel;
    try{
      return await Promise.race([task,new Promise((_,reject)=>{
        cancel=()=>reject(Error("timeout"));
        signal.addEventListener("abort",cancel,{once:true});
      })]);
    }finally{signal.removeEventListener("abort",cancel);}
  };
  button.setAttribute("aria-busy","true");
  button.disabled = true;
  const notify = (ko,en) => toast(rosterText(ko,en));
  try {
    const current = document.querySelector('meta[name="game-version"]')?.content;
    if (!current) {
      notify("개발 버전으로 실행 중입니다.","Running the development version.");
      return;
    }
    button.textContent = rosterText("확인 중…","Checking…");
    const response = await fetch("./version.json?t="+Date.now(), {cache:"no-store",signal:controller.signal});
    if (!response.ok) throw Error("version");
    const {version} = await response.json();
    if (!version) throw Error("version");
    if (version === current) {
      notify("이미 최신 버전입니다.","You're up to date.");
      return;
    }
    button.textContent = rosterText("업데이트 중…","Updating…");
    const registration = await bounded(navigator.serviceWorker?.getRegistration());
    if (registration) {
      await bounded(registration.update());
      const worker = registration.installing || registration.waiting || registration.active;
      if (worker && worker.state !== "activated") {
        await bounded(new Promise((resolve,reject) => {
          const check = () => {
            if (!["activated","redundant"].includes(worker.state)) return;
            worker.removeEventListener("statechange",check);
            if (worker.state === "activated") resolve(); else reject(Error("install"));
          };
          worker.addEventListener("statechange",check,{signal:controller.signal});
          check();
        }));
      }
    }
    if (!state && location.hash==="#modes" && !$("modal").open) location.reload();
    else notify("새 버전 준비 완료 · 다시 열면 적용됩니다.","Update ready. Reopen the game to apply it.");
  } catch {
    notify("업데이트를 확인하지 못했습니다. 연결 후 다시 시도하세요.","Couldn't check for updates. Check your connection and try again.");
  } finally {
    clearTimeout(timeout);
    button.removeAttribute("aria-busy");
    button.disabled = false;
    button.textContent = rosterText("↻ 최신 버전 확인","↻ Check for updates");
  }
};
$("settings").onclick = settings;
document.addEventListener("change", async (e) => {
  const el = e.target;
  try {
    if(el.id==="rewardId" && $("individualGains")){
      $("individualGains").innerHTML=individualReport(el.value);
      return;
    }
    if(el.id==="orderRoster"){
      rosterOrder=el.value;
      render();
      $("orderRoster").focus({preventScroll:true});
      return;
    }
    if(el.id==="compLeft"||el.id==="compRight"){
      compareRoster(read("compLeft"),read("compRight"));
      $(el.id)?.focus({preventScroll:true});
      return;
    }
    if(el.id==="trialKeepPartner"){
      $("trialPairEvidence").textContent=pairEvidence(trialKeepOptions(state).find(p=>p.id===el.value));
      return;
    }
    if(el.dataset.pref){
      const key=el.dataset.pref,value=optionValues[key][Number(el.value)];
      setPref(key,value,el.dataset.mode);
      if(key==="haptics")pulse();
      if(key==="camera")$("dialogbody").querySelector(".prefWide").hidden=value!=="wide";
      if(key==="stop"){
        settings("match",el.dataset.mode);
        $("dialogbody").querySelector('[data-pref="stop"]:checked').focus({preventScroll:true});
      }
      if(key==="duck")setVolume('music',getVolume('music'));
      if(key==="density")document.body.dataset.density=pref("density");
      if(state?.mode===el.dataset.mode){
        syncWatchPrefs();
        if(state.match && page==="match" && !["speed","stop"].includes(key))render();
      }
      return;
    }
    if(el.id==="autoBench"){
      autoBench=el.checked;
      setPref("stop",autoBench?"clutch":"off",state.mode);
      return;
    }
    if(["offense","focus"].includes(el.id) && el.closest(".playbook")){
      const playbook=el.closest(".playbook");
      playbook.querySelector(".linkPreview").innerHTML=partnership(read("offense"),read("focus"));
      if(el.id==="focus")playbook.querySelector(".playbookActions").scrollIntoView({block:"nearest"});
    }
    if((el.id==="offense" || el.id==="defense") && el.closest(".playbook")){
      const map=el.closest(".playbook").querySelector(".schemeMap");
      if(map&&el.id==="offense")map.outerHTML=tacticsBoard(state,projectedFive(),el.value,runCtx());
      const report=el.closest(".playbook").querySelector(".fitReport");
      if(report)report.outerHTML=fitReport(projectedFive(),{...state.tactics,offense:read("offense"),defense:read("defense")});
      const hint=el.closest(".playbook").querySelector(`[data-play-hint="${el.id}"]`);
      hint.textContent=tacticDescription(el.value);
    }
    if(page==="gacha" && /^target\d+$/.test(el.id)){
      const card=state.pending[Number(el.id.slice(6))];
      const target=state.roster.find(p=>p.id===el.value);
      el.closest(".recruitTarget").querySelector("[data-transfer-preview]").innerHTML=transferSummary(card,target);
      return;
    }
    if(page==="gacha" && (/^release\d+$/.test(el.id)||el.id==="fitLineup")){
      const field=el.id==="fitLineup"?el.closest(".recruitTarget").querySelector("select"):el;
      const i=Number(field.id.slice(7));
      document.querySelector('[data-swap-summary]').innerHTML=swapSummary(state.pending[i],state.roster.find(p=>p.id===field.value),i);
      return;
    }
    if(el.name==="language"){
      const controls=[...$("main").querySelectorAll("input[id],select[id]")].map(node=>({id:node.id,value:node.value,checked:node.checked}));
      const expanded=[...$("main").querySelectorAll("details")].map(node=>node.open);
      setLanguage(el.value);oddsCache=null;
      render();
      for(const draft of controls){const node=$(draft.id);if(node){node.value=draft.value;if(node.type==="checkbox")node.checked=draft.checked;}}
      $("inheritId")?.dispatchEvent(new Event("change",{bubbles:true}));
      $("main").querySelector('.scoutDecision select[id^="release"]')?.dispatchEvent(new Event("change",{bubbles:true}));
      $("main").querySelectorAll("details").forEach((node,i)=>node.open=!!expanded[i]);
      settings();translateTree(document.documentElement);document.querySelector('[name="language"]:checked').focus();return;
    }
    if(page==="training" && ["trainingScope","trainingPlayer","trainingResultPlayer","category","intensity"].includes(el.id)){
      updateTraining(el.id,el.value);
      render();
      $(el.id)?.focus({preventScroll:true});
      return;
    }
    if (el.id === "quickOffense" || el.id === "quickDefense") {
      const resume=watching || quickSelection===el;
      stop();
      const request=pauseGeneration;
      const key = el.id === "quickOffense" ? "offense" : "defense";
      const mode = state.mode, match = state.match?.opponent, value = el.value;
      await waitForGameWrite();
      if (state?.mode !== mode || !state.match || state.match.opponent !== match) return;
      if(queueCoaching({tactics:{[key]:value}},resume && request===pauseGeneration))return;
      if(!(await finishClip()) || !state.match)return;
      if(await apply("tactics",{[key]:value},false) && state?.match && state.mode===mode){
        const side=key==="offense"?0:1;
        if(!tacticReview.includes(side))tacticReview.push(side);
        rememberPlayback();
        if(resume && request===pauseGeneration && page==="match" && !$("modal").open && !document.hidden){
          watching=true;startClip();
        }else render();
      }
      return;
    }
    if (el.id === "awardYear") {
      awardYear = el.value;
      render();
    }
    if (el.id==="difficulty")$("difficultyNote").textContent=difficultyNote(el.value);
    if (el.id === "milestoneTeam") {
      milestoneTeam = el.value;
      render();
    }
    if((el.id==="machine" || el.hasAttribute("data-filter")) && beforeBreakMachine){
      beforeBreakMachine=null;
      history.replaceState(null,"","#career/gacha");
    }
    if (el.id === "machine") {
      machine = el.value;
      filters = [];
      render();
    }
    if (el.id === "machineTeam") {
      machineTeam = el.value;
      render();
    }
    if (el.hasAttribute("data-filter")) {
      filters = el.checked
        ? [...filters, el.dataset.filter]
        : filters.filter((k) => k !== el.dataset.filter);
      render();
    }
    if (el.id === "probSlot") {
      slot = el.value;
      probPage = 0;
      probability();
    }
    if (el.id === "probView") {
      probView = el.value;
      probPage = 0;
      probability();
    }
    if (el.id === "archiveTeam") {
      archive.team = el.value;
      archive.page = 0;
      playerArchive();
    }
    if (el.id === "inheritId") {
      document.querySelectorAll('[data-act="pickHeir"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.id===el.value)));
      const p = el.value ? inheritancePreview(state, el.value) : null;
      $("inheritNote").textContent = p
        ? rosterText(`계승 후 ${p.age}세 · OVR ${p.ovr} · ${p.stars}★ · 은퇴 확률 ${num(Math.round(p.retirementRisk*1000)/10)}%`,`Age ${p.age} · OVR ${p.ovr} · ${p.stars}★ · Retirement risk ${num(Math.round(p.retirementRisk*1000)/10)}%`)
        : "";
    }
    if(el.id==="autoLineupMode"){autoLineupEditor(el.value);$("autoLineupMode").focus();return;}
    if(el.id==="lineupPlayer"){lineupEditor(el.value);$("lineupPlayer").focus();return;}
    if(el.id==="lineupRole"){lineupEditor(read("lineupPlayer"),el.value);$("lineupRole").focus();return;}
    if (el.id === "rotId") rotationEditor(el.value);
    if (el.id === "reduced") {
      motionOverride=true;
      reduced = el.checked;
      document.body.classList.toggle("reduced", reduced);
      try {
        localStorage.setItem("bd-reduced", reduced ? "1" : "0");
      } catch {}
    }
    if (el.id === "importFile" && el.files?.[0]) {
      const file = el.files[0];
      if (file.size > 64 * 1024 * 1024)
        throw Error("64 MB 이하의 세이브 파일을 선택하세요.");
      importing = importSave(await file.text());
      modal(
        "세이브 가져오기",
        `<p>${modeName[importing.mode]} · ${h(teamLabel(importing.team))} · ${num(importing.games)}경기</p><p>이 모드의 현재 세이브를 가져온 기록으로 교체합니다.</p><div class="actions space">${btn("import", "가져오기", "primary")}</div>`,
      );
    }
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener("input", (e) => {
  if (["music", "effects","master","machine","court","crowd"].includes(e.target.id) && e.target.type==="range") {
    setVolume(e.target.id, e.target.value);
    const level=Math.round(getVolume(e.target.id)*100)+"%";
    $(e.target.id+"Level").textContent=level;
    e.target.setAttribute("aria-valuetext",level);
    if (["effects","court"].includes(e.target.id)) playSound("dribble");
  }
  if (e.target.id === "archiveSearch") {
    archive.query = e.target.value;
    archive.page = 0;
    playerArchive();
    $("archiveSearch").focus();
    $("archiveSearch").setSelectionRange(
      archive.query.length,
      archive.query.length,
    );
  }
  if (e.target.id === "probSearch") {
    probSearch = e.target.value;
    probPage = 0;
    probability();
    $("probSearch").focus();
    $("probSearch").setSelectionRange(probSearch.length, probSearch.length);
  }
});
window.addEventListener("hashchange", route);
window.addEventListener("pagehide",stop);
document.addEventListener("visibilitychange", () => {
  if(document.hidden){stop();}
  else {if(page==="match")render();scheduleCourts();}
});
window.addEventListener(
  "offline-ready",
  () => ($("offline").textContent = "오프라인 플레이 준비 완료"),
);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.ready.then(
    () => ($("offline").textContent = "오프라인 플레이 준비 완료"),
  );
async function init() {
  const openGame = new URL(location.href);
  if (["clubhouse","broadcast","clutch"].includes(openGame.searchParams.get("play"))) {
    openGame.searchParams.delete("play");
    location.replace(openGame.href);
    return;
  }
  translateTree(document.documentElement);
  for (const m of Object.keys(modeName)) {
    try {
      saves[m] = await load(m);
    } catch (e) {
      unreadable.add(m);
      toast(e.message);
    }
  }
  migratePrefs(saves);
  document.body.dataset.density=pref("density");
  route();
  const launchURL = new URL(location.href);
  if (launchURL.searchParams.has("settings")) {
    launchURL.searchParams.delete("settings");
    history.replaceState(history.state, "", launchURL);
    settings();
  }
}
init();
