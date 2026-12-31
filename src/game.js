import {rememberGains,attachGains,recordBench} from './team-story.js';
import {filmOptions,startFilmPlan} from './film-room.js';
import {draftOptions,scoutCost} from './run-plan.js';
import {rivalMemory} from './run-advice.js';
import {legacyMemory} from './legacy-memory.js';
import {specializations,identities as playStyles} from './identity-play.js';
import {settleRunGoal,gameGoal,entryFloor,spotlight,bonusPick,refreshCost} from './tower-goals.js';
import {matchMemory,signatureGame} from './game-memories.js';
import {coachStyle,styleLog,familiarityCost} from './coach-career.js';
import {rotationStrategies,applyRotationStrategy} from './rotation-strategy.js';
import {recordHalfGame,allStarBreakReport,halfSeasonTarget} from "./all-star-break.js";
import {finishMatchPrep,selectMatchPrep,startMatchPrep} from './match-prep.js';
import {finishRoleGame,manageRoleTrial,reconcileRoleTrial,startRoleGame} from './role-trial.js';
import {rememberClubIssueAtTipoff,respondToClubIssue,settleClubIssue} from './club-issues.js';
import {respondToRelationship,settleRelationship} from './club-relationship.js';
import {normalizeLegendPlayer} from './legend-cap.js';
import {collectSeason} from './season-pair.js';
import {legendaryPool} from './legend-rosters.js';
import {applyTrainingGrowth,naturalAttributeCeiling,trainingRoom} from './training-caps.js';
import {trainingSession} from './training.js';
import {bookGame,closeAccounts,financialClock,planClub} from './finance.js';
import {applyTeamRecovery} from './squad-preview.js';
import {recoverySession,available,afterGame,intervalDays,treatment,ageHealth,setAvailability} from './health.js';
import {recordMilestones,finishFranchiseSeason,onSigning,reviewClubMilestones} from './milestones.js';
import {collectAwardGame,issueSeasonAwards,finalsAward} from './season-awards.js';
import {issueEvent,resolveEvent} from './events.js';
import {specialOptions,updateSpecial} from './special.js';
import {profileName,players,teams,draw,drawCost,opponentOptions,rollRecruitFilters,overall} from './data.js';
import {settleOpponent} from "./opponent-load.js";
import {seasonOpponent,advanceBracket,assemble,beginPlayoffs,finishRound,generated,grant,openingLegendRoster,poolFor,ranking,recruitFranchiseAlumnus,seedLeague,setOpponent,snapshot} from './league.js';
import {rotationSlots,rosterAssignments,autoAssignments,setRosterPlan} from './roster-plan.js';
import {coachPlan} from './ai.js';
import {canRest,wonMatch,openMatch,possession,prepareInstruction,updateInstruction} from './match.js';
import {clamp,luxuryTax,positions,random,rules,salaryFor,initialContractYears,shuffle} from './rules.js';
export {luxuryTax,salaryFor,initialContractYears,rules,ranking};
const check=(condition,message)=>{if(!condition)throw new Error(message);};
const findPlayer=(s,id)=>{const p=s.roster.find(x=>x.id===id);check(p,'선수를 선택하세요.');return p;};
const career=s=>check(s.mode==='career','커리어 전용 기능입니다.');
const lastHistoricalYear=profileName==='historical'?players.reduce((max,p)=>Math.max(max,p.year),0):2020;
const payroll=s=>s.roster.reduce((n,p)=>n+(p.salary??0),0);
function refresh(p,mode){
  const base=p.baseAttributes??p.attributes??{};
  p.baseAttributes=base;
  p.attributes=Object.fromEntries(Object.entries(base).map(([key,val])=>[key,key==='potential'?val:
    clamp(Math.round((val+p.growth+(p.specialization?.[key]??0))*(1+rules.stars[p.stars])),1,100)]));
  const rating=Object.keys(base).length===25?overall(p.attributes,p.pos):Math.round((p.baseOvr+p.growth)*(1+rules.stars[p.stars]));
  p.ovr=clamp(rating,1,100);
  if(mode==='legendary')normalizeLegendPlayer(p);
}
function legendGain(amount,rating){
  // Keep full rewards for developing players. The last ten rating points take longer.
  return amount*clamp((100-rating)/25,0,1);
}
function develop(p,amount,mode){
  if(mode==='career' && amount>=0){applyTrainingGrowth(p,[],amount,refresh,mode);return;}
  const gain=mode==='legendary' && amount>0?legendGain(amount,p.ovr):amount;
  p.growth+=gain;refresh(p,mode);
  return gain;
}
export function previewTraining(s,options){
  return trainingSession({...s,roster:structuredClone(s.roster)},options,refresh,true);
}
export const retirementRisk=p=>{
  const base=rules.retirement.find(([min])=>p.age>=min)[1];
  const management=((p.attributes?.workEthic??65)-65)*.004;
  return clamp(base*(1+Math.max(0,65-p.ovr)*.015+(p.injury??0)*.04-management),.001,.98);
};
function agePlayer(p,mode){
  if(p.age<29){develop(p,Math.min(Math.max(0,(p.potential??p.ovr)-p.ovr),Math.max(0,28-p.age)*.16),mode);return;}
  const decline=Math.max(0,p.age-29)*.22;
  p.specialization??={};
  for(const key of ['speed','vertical','stamina','driving','perimeterDefense','strength','offensiveRebound','defensiveRebound','passing','threePoint','midrange','basketballIQ']){
    const weight=['speed','vertical','stamina'].includes(key)?1.6:['passing','threePoint','midrange'].includes(key)?.26:key==='basketballIQ'?-.26:.8;
    p.specialization[key]=(p.specialization[key]??0)-decline*weight;
  }
  refresh(p,mode);
}
function achievement(s,id,coins){
  if(!s.achievements.includes(id)){s.achievements.push(id);if(s.mode==='career')s.coins+=coins;}
}
export function createGame(mode='career',team=teams[0],seed=Math.floor(Math.random()*4294967296),difficulty='Normal'){
  return initializeGame(mode,team,seed,difficulty,0,null);
}
function initializeGame(mode,team,seed,difficulty,serial,carry,previous){
  check(['career','legendary'].includes(mode)&&teams.includes(team),'게임 모드 또는 구단을 확인하세요.');
  const s={version:1,mode,team,season:2020,rng:seed>>>0,serial,phase:'regular',roster:[],match:null,lastMatch:null,
    history:[],seasons:[],records:{},seasonRecords:{},hallOfFame:[],retired:[],achievements:[],news:[],event:null,reward:null,pending:[],
    floor:0,trainingDay:0,tactics:{offense:'Pick and Roll',defense:'Man to Man'},aiTactics:{offense:'Motion Offense',defense:'Man to Man'}};
  if(mode==='career')Object.assign(s,{difficulty,openingAutoFit:true,coins:rules.openingCoins,money:rules.openingMoney,facility:1,staff:1,
    buildings:{stadium:1,training:1,medical:1},coaches:{head:1,offense:1,defense:1},fans:35,crisisDay:null,positiveDays:0,day:0});
  else s.roster=openingLegendRoster(s,carry,previous);
  if(mode==='legendary'){
    s.goalSeed=s.rng;s.runRulesVersion=1;
    for(const p of s.roster){p.runBase=p.ovr;collectSeason(s,p);}
  }
  seedLeague(s);setOpponent(s);return s;
}
function emergency(s,pos){
  career(s);check(s.roster.length<12,'선수단이 가득 찼습니다.');
  const missing=positions.find(pos=>!s.roster.some(p=>p.pos===pos));
  check(pos==null || positions.includes(pos),'포지션을 확인하세요.');
  s.money-=rules.emergencyFee;
  const p=generated(s,pos??missing??positions[s.roster.length%5],44+Math.floor(random(s)*7),true);
  p.salary=.5;s.roster.push(p);
}
function startMatch(s){
  check(!s.match&&!s.pending.length&&!s.reward,'이전 경기 또는 영입 결과를 먼저 처리하세요.');
  check(['regular','playoffs','tower'].includes(s.phase),'시즌 전환이 필요합니다.');
  check(s.roster.length>=5,'경기를 시작하려면 선수가 5명 이상 필요합니다.');
  check(s.roster.filter(available).length>=5,'출전 가능한 선수가 5명 이상 필요합니다.');
  delete s.alternate;
  delete s.openingAutoFit;
  rememberClubIssueAtTipoff(s);
  if(s.phase==='playoffs')setOpponent(s);
  const team=s.opponent;
  if(s.mode==='legendary' && !legendaryPool(team).some(p=>p.year===s.opponentYear)){
    s.opponentYear=legendaryPool(team).reduce((best,p)=>Math.abs(p.year-s.opponentYear)<Math.abs(best.year-s.opponentYear)?p:best).year;
  }
  const target=s.aiStrength[team]+(s.phase==='tower'?s.floor*.55:0);
  let chosen;
  if(s.mode==='career'){
    s.aiRosters??={};
    chosen=s.aiRosters[team]?seasonOpponent(s,team):(s.aiRosters[team]=assemble(s,team,s.season,target));
  }else{
    chosen=assemble(s,team,s.opponentYear,target);
  }
  s.aiTactics=coachPlan(s,chosen.filter(available));
  const trial=startFilmPlan(s);
  s.match=openMatch(s,chosen);
  attachGains(s);
  if(trial){
    s.match.filmTrial=trial;
    s.match.playCalls=[null,null];
    s.match.playCalls[trial.side]=trial.tactic;
  }
  delete s.lastTeamRecovery;
  startMatchPrep(s,s.match);
  startRoleGame(s,s.match);
  s.match.temporaryCoachBonus=s.towerCoachBonus??0;s.towerCoachBonus=0;s.scoutingReport=null;
}
function stats(s,m){
  const reserves=new Set(m.sides[0].filter(p=>p.temporary).map(p=>p.id));
  for(const row of Object.values(m.box[0])){
    if(reserves.has(row.id))continue;
    const player=findPlayer(s,row.id), key=player.identityId;
    if(!row.seconds)continue;
    s.seasonRecords??={};
    for(const book of [s.records,s.seasonRecords]){
      const total={name:player.name,games:0,high:0,...book[key]};book[key]=total;
      total.games++;total.high=Math.max(total.high,row.pts);
      for(const field of ['pts','reb','ast','stl','blk','pf','tov','fgm','fga','threeMade','threeAtt','ftm','fta','seconds','plusMinus']){
        total[field]=(total[field]??0)+row[field];
      }
    }
  }
}
export function matchupTotals(box) {
  return box.map(side=>Object.values(side).reduce((sum,player)=>({
    reb:sum.reb+(player.reb??0), tov:sum.tov+(player.tov??0), ast:sum.ast+(player.ast??0)
  }),{reb:0,tov:0,ast:0}));
}
function campRest(s,days){
  for(const p of s.roster)recoverySession(p,s,days,days*5);
  s.medicalDay=(s.medicalDay??0)+days;
  s.lastMatch.restDays=days;
}
function settle(s){
  const m=s.match,won=wonMatch(m),opponent=s.opponent;
  const memory=matchMemory(s,m,won);
  recordBench(s,m);
  s.lastMatch=m;s.match=null;s.trainingDay++;s.familiarity=Math.min(100,(s.familiarity??0)+1);
  if(s.mode==='career'){
    settleOpponent(s,opponent,!won,m);
    recordHalfGame(s,m);
    const totals=matchupTotals(m.box);
    s.recentTeamStats=[...(s.recentTeamStats??[]).filter(g=>g.season===s.season),
      {season:s.season,totals}].slice(-3);
  }
  finishMatchPrep(m);
  finishRoleGame(s,m);
  stats(s,m);
  collectAwardGame(s,m);recordMilestones(s,m);
  s.history.push({...styleLog(s,m),season:s.season,phase:s.phase,opponent,...(s.phase==='tower' && s.towerDraw?{drawKind:s.towerDraw.kind}:{}),...(memory?{memory}:{}),
    ...(s.mode==='legendary'?{opponentYear:s.opponentYear,...rivalMemory(m)}:{}),...(m.forfeitSide!=null?{forfeitSide:m.forfeitSide}:{}),score:[...m.score],won,quarter:m.quarter});
  for(const p of s.roster){
    const mins=m.box[0][p.id].seconds/60;
    const played=m.sides[0].find(player=>player.id===p.id);
    if(played?.health){
      p.health=structuredClone(played.health);
      p.injury=played.injury;
    }
    afterGame(p,s,mins,won,true);
    if(!p.injury&&p.age<29&&p.ovr<(p.potential??100)&&random(s)<mins/180)develop(p,.3,s.mode);
  }
  settleRelationship(s,m);
  settleClubIssue(s,m);
  s.medicalDay=(s.medicalDay??s.day??0)+intervalDays(s);
  if(s.phase==='regular'){
    const goal=s.mode==='legendary'?gameGoal(s,m):null;
    s.games++;if(won)s.wins++;else s.losses++;
    finishRound(s,m.score,m.forfeitSide);
    if(won)achievement(s,'첫 승리',3);
    if(s.mode==='career'){
      bookGame(s,won);
      if(s.games===15||s.games===29)grant(s);
      issueEvent(s);
      if(s.games===29){issueSeasonAwards(s);beginPlayoffs(s);}
      financialClock(s,10);
    }else{
      if(s.games===82)campRest(s,7);
      s.reward=matchReward(s,won,opponent);
      s.reward.goal=goal;
      delete s.spotlightGame;
      settleRunGoal(s,goal,won);
    }
  }else if(s.phase==='playoffs'){
    setOpponent(s); // Refresh the venue for matches resumed from older saves.
    bookGame(s,won,true);advanceBracket(s,won);
    if(s.champion===s.team)achievement(s,'리그 우승',20);
    financialClock(s,2);
  }else if(s.phase==='tower'){
    const floor=s.floor;
    if(s.towerEntry)s.towerEntry.seen=true;
    if(!won||s.floor===15){s.phase='ended';s.reason=won?'clear':'towerLoss';if(won)achievement(s,'타워 정복',0);}
    else{
      if(s.floor%3===0)campRest(s,3);
      s.floor++;
    }
    s.reward=matchReward(s,won,opponent);
    s.reward.floor=floor;
  }
  if(!s.reward)setOpponent(s);
  if(s.mode==='career'&&s.phase==='offseason'){finalsAward(s);finishFranchiseSeason(s,m);}
  updateSpecial(s,true);
}
export function recruitmentOptions(s,o={}){
  career(s);
  const machine=o.machine??o.type??'general';
  check(['general','enhanced','franchise','special'].includes(machine),'가챠 종류를 확인하세요.');
  const opts={machine,team:o.team??s.team,filters:o.filters??[]};
  if(machine==='special'){
    const active=specialOptions(s);
    check(active,'현재 활성화된 스페셜 머신이 없습니다.');
    opts.pool=active.pool;
  }else if(s.draftClass?.length)opts.pool=[...players,...s.draftClass];
  return opts;
}
function drawPlayers(s,o){
  career(s);check(!s.pending.length,'남은 영입 결과를 처리하세요.');
  const count=o.count??1;
  const opts=recruitmentOptions(s,o);
  const fill=Number.isInteger(count)&&count>1&&count<10&&count===12-s.roster.length&&
    s.phase==='regular'&&s.season===2020&&!s.games&&!s.match&&opts.machine==='general'&&!opts.filters.length;
  check(fill||[1,10].includes(count),'1회 또는 10회를 선택하세요.');
  const cost=fill?drawCost(opts)*count:drawCost(opts,count);check(s.coins>=cost,'코인이 부족합니다.');
  const result=fill?Array.from({length:count},()=>draw(opts,1,()=>random(s))[0]):draw(opts,count,()=>random(s));
  check(result.length===count,'유효한 선수가 부족합니다.');
  const report=o.officeRecommendation && allStarBreakReport(s);
  const target=report && halfSeasonTarget(report);
  if(target)s.pendingOfficeTarget=target;
  else delete s.pendingOfficeTarget;
  s.coins-=cost;s.pending=result;
}
function removeFromRoster(s,p){
  // A pre-album save can lose a signed version before its first duplicate.
  collectSeason(s,p);
  s.roster.splice(s.roster.indexOf(p),1);
  if(s.tactics.focusId===p.id)delete s.tactics.focusId;
  for(const [opponent,defender] of Object.entries(s.tactics.matchups??{})){
    if(defender===p.id)delete s.tactics.matchups[opponent];
  }
}
function sign(s,o){
  const index=o.index??0;check(Number.isInteger(index)&&index>=0&&index<s.pending.length,'영입 결과를 선택하세요.');
  const p=s.pending[index],owned=s.roster.find(x=>x.identityId===p.identityId),action=o.action??'sign';
  // Read the incumbent before replacement overwrites its source season.
  // An invalid action throws away this command's private working copy.
  if(action!=='pass' && (owned||action==='sign')){
    if(owned)collectSeason(s,owned);
    collectSeason(s,p);
  }
  if(action==='sign'){
    check(!owned,'이미 같은 선수가 있습니다.');
    const newcomer=snapshot(p,s,initialContractYears(p.version));
    if(s.mode==='career' && s.phase==='offseason')newcomer.contractStartSeason=s.season+1;
    if(s.roster.length>=12){
      const release=findPlayer(s,o.releaseId);
      removeFromRoster(s,release);
    }
    newcomer.joinedAtGame=s.history.length;
    if(s.mode==='legendary')newcomer.runBase=newcomer.ovr;
    s.roster.push(newcomer);onSigning(s,newcomer);
  }else if(action==='star'){
    check(owned&&owned.stars<5,'강화할 수 없습니다.');
    owned.copies++;if(owned.copies>=owned.stars){owned.copies=0;owned.stars++;refresh(owned,s.mode);}
  }else if(action==='replace'){
    check(owned,'교체할 기존 선수가 없습니다.');
    const preserved={age:owned.age,fatigue:owned.fatigue,injury:owned.injury,health:owned.health,stress:owned.stress??20,sharpness:owned.sharpness??75,chemistry:owned.chemistry??20,growth:owned.growth,stars:owned.stars,copies:owned.copies,trainedAt:owned.trainedAt,specialization:owned.specialization??{},morale:owned.morale??65,condition:owned.condition??100};
    if(owned.trainingMastery)preserved.trainingMastery=owned.trainingMastery;
    if(s.mode==='career')Object.assign(preserved,{salary:owned.salary,years:owned.years});
    const previousId=owned.id;
    const slot=rotationSlots.find(key=>s.rotationPlan?.[key]===previousId);
    Object.assign(owned,snapshot(p,s),preserved,{baseAttributes:p.attributes});refresh(owned,s.mode);onSigning(s,owned);
    if(s.mode==='legendary')owned.runBase=owned.ovr;
    if(slot)s.rotationPlan[slot]=owned.id;
    if(s.tactics.focusId===previousId)s.tactics.focusId=owned.id;
    for(const [opponent,defender] of Object.entries(s.tactics.matchups??{})){
      if(defender===previousId)s.tactics.matchups[opponent]=owned.id;
    }
  }else if(action==='exchange'){
    check(s.mode==='legendary','레전더리 시즌에서만 교환할 수 있습니다.');
    const eligible=rewardExchangeTargets(s,p);
    const target=o.targetId?eligible.find(player=>player.id===o.targetId):eligible[0];
    check(target,'성장 여유가 있는 선수를 선택하세요.');
    exchangeCard(s,p,target);
  }else check(action==='pass','선택을 확인하세요.');
  if(s.mode==='legendary'){
    delete s.scoutPair;
    if(action==='sign' && o.fitLineup)setRosterPlan(s,autoAssignments(s,'tactical'));
  }
  s.pending.splice(index,1);
  if(!s.pending.length)delete s.pendingOfficeTarget;
}
function applyRewardTraining(player,category,amount){
  if(category==='general'){
    develop(player,amount,'legendary');
    return;
  }
  player.specialization??={};
  for(const key of rules.training[category]){
    const gain=legendGain(amount,player.attributes[key]??player.ovr);
    player.specialization[key]=(player.specialization[key]??0)+gain;
  }
  refresh(player,'legendary');
}
const developmentPoints=(player,key)=>(player.growth??0)+(player.specialization?.[key]??0);
function grantPlayerTraining(s,player,category,amount){
  const finalLoss=s.phase==='ended' && s.reason==='towerLoss';
  const keys=category==='general'?Object.keys(player.attributes).filter(key=>key!=='potential'):rules.training[category];
  const before=finalLoss?keys.map(key=>developmentPoints(player,key)):null;
  applyRewardTraining(player,category,amount);
  if(before){
    // Inheritance resets the rest of a failed run. Keep only points this
    // particular final reward actually earned after individual skill caps.
    const gains=Object.fromEntries(keys.map((key,i)=>[key,Math.max(0,developmentPoints(player,key)-before[i])]));
    s.finalTraining={id:player.id,category,gains};
  }
}
function improvesSkills(player,category,amount){
  // Refresh creates new ratings; only specialization is modified in place.
  const trial={...player,specialization:{...player.specialization}};
  applyRewardTraining(trial,category,amount);
  return trial.ovr>player.ovr || Object.keys(player.attributes).some(key=>{
    if(key==='potential')return false;
    if(trial.attributes[key]>player.attributes[key])return true;
    if(player.attributes[key]>=naturalAttributeCeiling(player,key))return false;
    return developmentPoints(trial,key)>developmentPoints(player,key)+1e-9;
  });
}
export function rewardGrowthTargets(s,reward=s.reward){
  const {category,amount}=rewardTraining(reward??{});
  return s.roster.filter(player=>improvesSkills(player,category,amount));
}
// Ranked basketball skills only. Physical and medical ratings do not transfer.
const courtSkills=['insideScoring','midrange','threePoint','freeThrow','driving','postScoring',
  'passing','ballHandling','offBallMovement','perimeterDefense','interiorDefense','steal',
  'block','offensiveRebound','defensiveRebound','basketballIQ'];
const exchangeSkillFloor=78;
const exchangeMinimumGap=8;
function signatureFit(card,key){
  const a=card.attributes;
  const awards=card.awards??[];
  const big=card.pos==='C' || card.pos==='PF';
  const perimeterScorer=a.threePoint+a.freeThrow>a.insideScoring+a.postScoring;
  let fit=0;
  if(awards.includes('blockLeader') && key==='block')fit+=1.5;
  if(awards.includes('stealLeader') && key==='steal')fit+=1.5;
  if(awards.includes('assistLeader') && key==='passing')fit+=1.5;
  if(awards.includes('reboundLeader') && ['defensiveRebound','offensiveRebound'].includes(key))fit+=1.5;
  if(awards.includes('dpoy') || awards.includes('allDefense')){
    if((big?['interiorDefense','block']:['perimeterDefense','steal']).includes(key))fit+=.75;
  }
  if(awards.includes('scoringLeader')){
    const signature=perimeterScorer?'threePoint':big?'insideScoring':'driving';
    if(key===signature)fit+=2.25;
  }
  if((big?['interiorDefense','defensiveRebound','postScoring']:['offBallMovement','ballHandling','passing']).includes(key))fit+=.25;
  return fit;
}
export function exchangeStrengths(card){
  const ratings=card?.attributes??{};
  const peak=Math.max(...courtSkills.map(key=>ratings[key]??0));
  // Near-equal estimates use the season's awards and positional role. No
  // award can turn a weaker rating outside the top four-point band into a lesson.
  const ranked=courtSkills.filter(key=>ratings[key]>=exchangeSkillFloor && ratings[key]>=peak-4)
    .map(key=>({key,score:ratings[key]+signatureFit(card,key)}))
    .sort((a,b)=>b.score-a.score);
  return ranked.slice(0,2).map(skill=>skill.key);
}
export function exchangePreview(card,player){
  if(!player)return [];
  const factor=1+(rules.stars[player.stars]??0);
  const lessons=[];
  for(const [index,key] of exchangeStrengths(card).entries()){
    const before=player.attributes?.[key];
    const mentor=card.attributes[key];
    const cap=naturalAttributeCeiling(player,key);
    if(!Number.isFinite(before) || cap==null || before>=cap || mentor-before<exchangeMinimumGap)continue;
    const base=player.baseAttributes?.[key]??player.attributes[key];
    const raw=(base+developmentPoints(player,key))*factor;
    const distance=mentor-before;
    const strength=index===0?1:.65;
    const gain=Math.min(Math.min(cap,mentor)-raw,legendGain(Math.min(2,distance/16)*strength,before));
    if(gain>1e-9)lessons.push({key,before,after:Math.max(before,Math.round(raw+gain)),gain});
  }
  return lessons;
}
export function rewardExchangeTargets(s,card=s.pending?.[0]){
  if(s.mode!=='legendary' || !card)return [];
  return s.roster.filter(player=>exchangePreview(card,player).length>0);
}
function exchangeCard(s,card,player){
  const lessons=exchangePreview(card,player);
  const factor=1+(rules.stars[player.stars]??0);
  const before=overall(player.attributes,player.pos);
  player.baseOvr??=player.ovr;
  player.baseAttributes??=player.attributes;
  player.attributes={...player.attributes};
  player.specialization??={};
  const gains={};
  for(const {key,after,gain} of lessons){
    gains[key]=gain/factor;
    player.specialization[key]=(player.specialization[key]??0)+gains[key];
    player.attributes[key]=after;
  }
  // Preserve the original season rating offset. Only the skills just taught
  // can contribute to a rounded change in the listed overall rating.
  player.ovr+=overall(player.attributes,player.pos)-before;
  normalizeLegendPlayer(player);
  if(s.phase==='ended' && s.reason==='towerLoss')s.finalTraining={id:player.id,category:'exchange',gains};
}
function matchReward(s,won,team,replace=null,keep=null){
  const fields=["general","shooting","scoring","playmaking","defense","physical"];
  const category=fields[Math.floor(random(s)*fields.length)];
  const reward={won,team,year:s.opponentYear,round:s.games,tower:s.phase!=="regular",category};
  const late=reward.tower || s.games>=45;
  const early=!reward.tower && s.games<=24;
  const pool=legendaryPool(team).filter(p=>!won || p.year===reward.year);
  const injured=s.roster.filter(p=>p.injury>0).length;
  const tired=s.roster.filter(p=>p.fatigue>=45).length;
  const candidates=[["tactics",3],["filterDraw",3]];
  const start=fields.indexOf(category);
  for(let offset=0;offset<fields.length;offset++){
    reward.category=fields[(start+offset)%fields.length];
    const training=rewardTraining(reward);
    if(s.roster.some(p=>improvesSkills(p,training.category,training.amount))){
      candidates.push(["growth",early?6:4]);
      break;
    }
  }
  if(s.phase!=="ended"){
    if(tired || injured || s.roster.some(p=>p.fatigue>0))candidates.push(["recover",tired>=3?7:2]);
    if(s.roster.some(p=>improvesSkills(p,'general',.8)))candidates.push(["teamPractice",3]);
    if(injured)candidates.push(["heal",injured>=2?7:4]);
    const prospects=s.roster.filter(p=>p.age<=25).map(player=>({player,room:trainingRoom(player)}))
      .filter(({player,room})=>room>=1 && improvesSkills(player,'general',won?2:1))
      .sort((a,b)=>b.room-a.room).slice(0,2);
    if(prospects.length){
      reward.prospectIds=prospects.map(({player})=>player.id);
      candidates.push(["prospectCamp",early?7:3]);
    }
  }
  const rotation=[...s.roster].sort((a,b)=>b.ovr-a.ovr);
  const need=positions.map(pos=>{
    const depth=rotation.filter(p=>p.pos===pos && p.injury===0);
    return {pos,score:(depth[0]?.ovr??0)*.75+(depth[1]?.ovr??0)*.25};
  }).filter(row=>pool.some(p=>p.pos===row.pos)).sort((a,b)=>a.score-b.score)[0];
  if(need){
    reward.needPosition=need.pos;
    candidates.push(["positionDraw",late?4:2]);
  }
  const eighth=rotation[7];
  if(late && eighth){
    const owned=new Set(rotation.map(p=>p.identityId));
    const minimum=Math.floor(eighth.ovr)+1;
    const upgrades=pool.filter(p=>p.ovr>=minimum && !owned.has(p.identityId));
    // Keep the ticket a draw even for very narrow historical rosters.
    if(new Set(upgrades.map(p=>p.identityId)).size>=3){
      reward.upgradeMin=minimum;
      reward.excludedIdentities=[...owned];
      candidates.push(["upgradeDraw",4]);
    }
  }
  for(const [choice,version] of [["primeDraw","PRIME"],["rookieDraw","ROOKIE"]]){
    if(pool.some(p=>p.version===version))candidates.push([choice,1]);
  }
  if(replace){
    for(let i=candidates.length-1;i>=0;i--)if(replace.includes(candidates[i][0]))candidates.splice(i,1);
  }
  for(const item of candidates)if(s.previousOffers?.includes(item[0]))item[1]*=.35;
  reward.offers=keep?[keep]:[];
  for(let slot=reward.offers.length;slot<2;slot++){
    let choices=slot===1 && reward.offers[0].endsWith('Draw')?
      candidates.filter(([choice])=>!choice.endsWith('Draw')):candidates;
    if(slot){
      for(const pair of [s.previousOffers,s.previousInitialOffers]){
        if(!pair?.includes(reward.offers[0]))continue;
        const fresh=choices.filter(([key])=>!pair.includes(key));
        if(fresh.length)choices=fresh;
      }
    }
    check(choices.length,'교환할 보상이 부족합니다.');
    let roll=random(s)*choices.reduce((sum,[,weight])=>sum+weight,0);
    const selected=choices.find(([,weight])=>(roll-=weight)<0);
    reward.offers.push(selected[0]);
    candidates.splice(candidates.indexOf(selected),1);
  }
  reward.canRefresh=candidates.length>=2 && candidates.some(([key])=>!key.endsWith('Draw'));
  if(!reward.offers.includes('prospectCamp'))delete reward.prospectIds;
  if(!reward.offers.includes('positionDraw'))delete reward.needPosition;
  if(!reward.offers.includes('upgradeDraw')){
    delete reward.upgradeMin;
    delete reward.excludedIdentities;
  }
  if(keep==='growth')reward.category=s.reward.category;
  if(keep && replace[1]===keep)reward.offers.reverse();
  if(reward.offers.includes("filterDraw"))reward.ticketFilters=keep==='filterDraw'?s.reward.ticketFilters:rollRecruitFilters(reward,()=>random(s));
  return reward;
}
export function rewardOffers(r){
  return r.offers??["growth",r.support??"recover"];
}
export function rewardTraining(r){
  const category=r.category??"general";
  return {category,amount:(category==="general"?1:3)*(r.won?2:1)};
}
function secondPick(s,options){
  return draw({...options,excludedIdentities:[s.pending[0].identityId]},1,()=>random(s))[0];
}
// Forecast and grant use exactly the same capped player transformation.
// Camp develops a single signature skill in addition to the shared workout.
function practicePlayer(p,choice,won,style){
  const camp=choice==='prospectCamp';
  develop(p,camp?(won?2:1):.8,'legendary');
  if(!camp)return null;
  const keys=style?.keys??courtSkills;
  const key=keys.filter(k=>p.attributes[k]<naturalAttributeCeiling(p,k))
    .sort((a,b)=>p.attributes[b]-p.attributes[a])[0];
  if(!key)return null;
  const before=p.attributes[key];
  p.specialization??={};
  p.specialization[key]=(p.specialization[key]??0)+1/(1+rules.stars[p.stars]);
  refresh(p,'legendary');
  return p.attributes[key]>before?key:null;
}
export function individualForecast(s,id){
  const p=s.roster.find(p=>p.id===id);
  if(!p || !s.reward)return null;
  const next=structuredClone(p);
  const {category,amount}=rewardTraining(s.reward);
  applyRewardTraining(next,category,amount);
  const gains=Object.keys(p.attributes).filter(k=>next.attributes[k]>p.attributes[k])
    .map(key=>({key,from:p.attributes[key],to:next.attributes[key]}));
  return {before:p.ovr,after:next.ovr,gains};
}
export function practiceForecast(s,choice){
  if(!s.reward || !['prospectCamp','teamPractice'].includes(choice))return [];
  const style=playStyles.find(x=>x.id===s.identity?.id);
  const players=choice==='prospectCamp'?(s.reward.prospectIds??[]).map(id=>s.roster.find(p=>p.id===id)).filter(Boolean):s.roster;
  return players.map(p=>{
    const next=structuredClone(p);
    const skill=practicePlayer(next,choice,s.reward.won,style);
    const gains=Object.keys(p.attributes).filter(k=>next.attributes[k]>p.attributes[k]);
    return {id:p.id,name:p.name,before:p.ovr,after:next.ovr,skill,gains:gains.length};
  });
}
function chooseReward(s,o){
  const reward=s.reward;check(reward,'선택할 보상이 없습니다.');
  check(['draw',...rewardOffers(reward)].includes(o.choice),'보상 종류를 확인하세요.');
  if(['draw','primeDraw','rookieDraw','filterDraw','positionDraw','upgradeDraw'].includes(o.choice)){
    const options=opponentOptions(reward,o.choice);
    s.pending=draw(options,1,()=>random(s));
    if(o.choice==='draw' && s.phase!=='ended' && (s.stamps>=4 || bonusPick(reward))
      && legendaryPool(options.team).some(p=>(!options.year||p.year===options.year)&&p.identityId!==s.pending[0].identityId)){
      s.scoutPair={options};
      if(bonusPick(reward))s.scoutPair.other=secondPick(s,options);
    }
  }else if(o.choice==='growth'){
    const eligible=rewardGrowthTargets(s,reward);
    const target=o.id?eligible.find(p=>p.id===o.id):eligible[0];
    check(target,'성장 여유가 있는 선수를 선택하세요.');
    const {category,amount}=rewardTraining(reward);
    grantPlayerTraining(s,target,category,amount);
  }else if(o.choice==='prospectCamp'||o.choice==='teamPractice'){
    const style=playStyles.find(x=>x.id===s.identity?.id);
    const players=o.choice==='prospectCamp'?reward.prospectIds.map(id=>findPlayer(s,id)):s.roster;
    for(const p of players)practicePlayer(p,o.choice,reward.won,style);
  }else if(o.choice==='tactics')s.towerCoachBonus=.026;
  else if(o.choice==='heal'){
    const target=findPlayer(s,o.id??s.roster.find(p=>p.injury>0)?.id);
    check(target.injury>0,'부상 중인 선수를 선택하세요.');
    treatment(target,s,Infinity);target.fatigue=0;target.condition=100;
  }
  else if(o.choice==='recover')s.lastTeamRecovery=applyTeamRecovery(s);
  else throw new Error('보상 종류를 확인하세요.');
  s.previousInitialOffers=reward.initialOffers;
  s.previousOffers=rewardOffers(reward);
  s.reward=null;
  if(s.games===82&&s.phase==='regular'){
    const rank=ranking(s).indexOf(s.team)+1;s.floor=entryFloor(rank);s.phase='tower';
    s.towerEntry={rank,floor:s.floor,seen:false};
  }
  setOpponent(s);

}
function newSeason(s){
  career(s);check(s.phase==='offseason'&&!s.pending.length,'시즌 종료 후 진행할 수 있습니다.');
  const breakDays=365-(s.day%365);
  const medicalDay=s.medicalDay??s.day;
  s.seasons.push({awards:s.seasonAwards??null,leader:Object.entries(s.seasonRecords??{}).sort((a,b)=>b[1].pts-a[1].pts)[0]?.[1]??null,season:s.season,wins:s.wins,losses:s.losses,champion:s.champion,rank:ranking(s).indexOf(s.team)+1,table:s.table});
  s.seasonAwards=null;s.finalsBallot={};s.awardSamples={};s.userAwardRoles={};s.awardLeaders={};
  closeAccounts(s);
  financialClock(s,breakDays);
  if(s.phase==='ended')return;
  grant(s);
  s.seasonRecords={};s.season++;s.phase='regular';s.champion=null;s.event=null;
  const survivors=[];
  for(const p of s.roster){
    collectSeason(s,p);
    if(p.contractStartSeason===s.season){survivors.push(p);continue;}
    p.age++;if(random(s)<retirementRisk(p)){
      const entry={id:p.identityId,name:p.name,age:p.age,year:s.season,road:'retired'};
      const career=s.records[p.identityId];
      const last=s.history.findLast(g=>g.memory?.identityId===p.identityId);
      if(career)entry.careerLine={games:career.games,pts:career.pts,high:career.high};
      if(last)entry.lastMemory={season:last.season,memory:{...last.memory}};
      s.retired.push(entry);
      if(p.provenance==='GENERATED' && career?.games>=160 && (career.pts>=4200||career.ast>=1500||career.reb>=1900)){
        s.hallOfFame??=[];s.hallOfFame.push({...entry,source:'게임 커리어',passive:career.ast>career.reb?'Floor General':'Franchise Anchor'});
      }
      continue;
    }
    if(--p.years<=0)continue;
    agePlayer(p,s.mode);ageHealth(p,s,breakDays);survivors.push(p);
  }
  s.roster=survivors;
  s.draftClass=[];
  if(s.season>lastHistoricalYear){
    for(const team of teams){
      const rookie=generated(s,positions[Math.floor(random(s)*5)],46+Math.floor(random(s)*26));rookie.team=team;
      if(rookie.ovr>rookie.potential){
        develop(rookie,rookie.potential-rookie.ovr,s.mode);
      }
      s.draftClass.push({...rookie,baseOvr:rookie.ovr,growth:0,baseAttributes:rookie.attributes});
    }
  }
  for(const team of teams.filter(t=>t!==s.team)){
    s.aiRosters??={};
    const prior=s.aiRosters[team]??assemble(s,team,s.season-1,s.aiStrength[team]);
    const account=planClub(s,team,prior);
    if(s.season<=lastHistoricalYear && poolFor(team).some(p=>p.year===s.season)){
      s.aiRosters[team]=assemble(s,team,s.season,s.aiStrength[team]);
      recruitFranchiseAlumnus(s,team,s.aiRosters[team],account.budget);
      s.aiStrength[team]=s.aiRosters[team].slice(0,8).reduce((n,p)=>n+p.ovr,0)/8;
      continue;
    }
    const rookie=s.draftClass.find(p=>p.team===team);
    let drafted=false;
    // Clubs keep an affordable rotation, replace expiring veterans and draft by positional need.
    const priority=p=>account.strategy==='recovery'?-p.salary:account.strategy==='youth'||account.strategy==='rebuilding'?(p.potential??p.ovr)-p.age*.7:p.ovr;
    const sorted=[...prior].sort((a,b)=>priority(b)-priority(a));let committed=0;
    s.aiRosters[team]=sorted.map(p=>{
      p.age++;p.years--;
      if(random(s)<retirementRisk(p)||committed+p.salary>account.budget||(p.years<=0 && random(s)<.24)){
        const prospect=rookie&&!drafted&&rookie.pos===p.pos?structuredClone(rookie):generated(s,p.pos,50+Math.floor(random(s)*26));
        if(prospect.id===rookie?.id)drafted=true;
        prospect.team=team;prospect.years=3;committed+=prospect.salary;return prospect;
      }
      agePlayer(p,'career');ageHealth(p,s,breakDays);
      if(p.years<=0){p.salary=salaryFor(p.ovr);p.years=1+Math.floor(random(s)*4);}
      committed+=p.salary;return p;
    }).sort((a,b)=>b.ovr-a.ovr);
    recruitFranchiseAlumnus(s,team,s.aiRosters[team],account.budget);
    s.aiStrength[team]=s.aiRosters[team].slice(0,8).reduce((n,p)=>n+p.ovr,0)/8;
  }
  if(s.season%4===0)for(const key of Object.keys(s.buildings))s.buildings[key]=Math.max(1,s.buildings[key]-1);
  s.medicalDay=medicalDay+breakDays;
  seedLeague(s);setOpponent(s);
}
export function inheritancePreview(s,id){
  check(s.mode==='legendary'&&s.phase==='ended','도전 종료 후 계승할 수 있습니다.');
  const original=findPlayer(s,id),player=structuredClone(original),clear=s.reason==='clear';
  player.age+=clear?7:2;
  player.growth=(clear?player.growth*.95:0)-Math.max(0,player.age-31)*.65;
  if(player.specialization){
    player.specialization=Object.fromEntries(Object.entries(player.specialization).map(([k,v])=>[k,clear?v*.95:0]));
  }
  if(!clear && s.finalTraining?.id===id){
    const {category,amount,gains}=s.finalTraining;
    if(gains || category!=='general'){
      player.specialization??={};
      for(const key of gains?Object.keys(gains):rules.training[category]){
        player.specialization[key]=(player.specialization[key]??0)+(gains?.[key]??amount??0);
      }
    }else player.growth+=amount??0;
  }
  refresh(player,s.mode);ageHealth(player,s,365*(clear?7:2));player.condition=100;player.trainedAt=-1;
  return {age:player.age,ovr:player.ovr,stars:player.stars,passive:player.passive??null,retirementRisk:retirementRisk(player),player};
}
function inherit(s,id){
  check(s.mode==='legendary'&&s.phase==='ended','도전 종료 후 계승할 수 있습니다.');
  let carry=null;
  if(id){
    const preview=inheritancePreview(s,id);
    carry=random(s)<preview.retirementRisk?null:preview.player;
  }
  const next=initializeGame('legendary',s.team,s.rng,undefined,s.serial,carry,s.roster);
  for(const player of s.roster)collectSeason(s,player);
  if(s.seasonCards){
    next.seasonCards=s.seasonCards;
    for(const player of next.roster)collectSeason(next,player);
  }
  if(carry)next.medicalDay=(s.medicalDay??0)+365*(s.reason==='clear'?7:2);
  next.towerCoachBonus=s.towerCoachBonus??0;
  const result={result:s.reason,wins:s.wins,losses:s.losses,floor:s.floor,...legacyMemory(s)};
  result.towerWins=s.history.filter(g=>g.phase==='tower' && g.won).map(g=>[g.opponent,g.opponentYear]);
  const moment=signatureGame(s.history);
  if(moment)result.moment=moment;
  if(id)result.inheritance={name:findPlayer(s,id).name,retired:!carry};
  next.seasons=[...s.seasons,result];return next;
}
export function command(state,type,o={}){
  // Preserve the caller’s checkpoint if validation or simulation fails.
  const {history,seasons,retired,lastMatch,aiRosters,records,awardSamples,lastAwardProduction,...active}=state;
  const s=structuredClone(active);
  Object.assign(s,{history:[...history],seasons:[...seasons],retired:[...retired],lastMatch,records:{...records}});
  if(awardSamples)s.awardSamples={...awardSamples};
  if(lastAwardProduction)s.lastAwardProduction=lastAwardProduction;
  if(aiRosters)s.aiRosters=type==='nextSeason'?structuredClone(aiRosters):{...aiRosters};
  if(type==='inherit'){check(!s.reward&&!s.pending.length,'이전 경기 또는 영입 결과를 먼저 처리하세요.');return inherit(s,o.id);}
  check(s.phase!=='ended'||(s.mode==='legendary' && ((type==='reward'&&s.reward)||(type==='sign'&&s.pending.length))),'이 도전은 종료되었습니다.');
  if(s.match)check(['step','skip','tactics','lineup','autoLineup','assignRole','rotation','rotationStrategy','matchup','timeout','callPlay','restFouls'].includes(type),'경기 종료 후 이용하세요.');
  switch(type){
    case 'filmPlan':{
      check(!o.tactic || filmOptions(s).includes(o.tactic),'전술을 확인하세요.');
      if(o.tactic)s.filmPlan={game:s.history.length,tactic:o.tactic};
      else delete s.filmPlan;
      break;
    }
    case 'prepareMatch':selectMatchPrep(s,o.selected);break;
    case 'roleTrial':manageRoleTrial(s,o);break;
    case 'clubIssue':respondToClubIssue(s,o);break;
    case 'relationship':respondToRelationship(s,o);break;
    case 'waitForFive':{
      const ready=s.roster.filter(available).length;
      check(s.mode==='legendary' && !s.reward && !s.pending.length && ready<5 && s.roster.length>=5,'출전 가능한 선수가 5명 이상 필요합니다.');
      const returns=s.roster.filter(p=>!available(p)).map(p=>p.health?.daysRemaining || p.injury*intervalDays(s)).sort((a,b)=>a-b);
      const days=Math.ceil(returns[4-ready]);
      for(const p of s.roster)treatment(p,s,days);
      s.medicalDay=(s.medicalDay??0)+days;
      break;
    }
    case 'startMatch':startMatch(s);break;
    case 'skip':
    case 'step':{
      if(!s.match)startMatch(s);
      const count=type==='skip'?Infinity:(o.count??1);check(count===Infinity||Number.isInteger(count)&&count>0,'진행 수를 확인하세요.');
      for(let i=0;i<count&&!s.match.done;i++)possession(s,s.match);
      if(s.match.done)settle(s);
      break;
    }
    case 'restFouls':{
      check(s.match && canRest(s.match,o.id),'교체 가능한 선수가 없습니다.');
      (s.match.foulRest??=[]).push({id:o.id,seconds:120});
      s.match.dead=true;
      break;
    }
    case 'callPlay':{
      check(s.match,'경기 중에 사용할 수 있습니다.');
      const {side,tactic}=o;
      check((side===0 && rules.offense.includes(tactic)) || (side===1 && rules.defense.includes(tactic)),'전술을 확인하세요.');
      s.match.playCalls??=[null,null];
      s.match.playCalls[side]=tactic;
      break;
    }
    case 'timeout':{check(s.match&&s.match.timeouts[0]>0,'남은 타임아웃이 없습니다.');s.match.timeouts[0]--;prepareInstruction(s.match,0,true);prepareInstruction(s.match,1,true);s.match.dead=true;break;}
    case 'emergency':emergency(s,o.pos);break;
    case 'release':{
      career(s);const p=findPlayer(s,o.id);
      removeFromRoster(s,p);
      break;
    }
    case 'coach':{
      career(s);check(Object.hasOwn(s.coaches,o.role)&&rules.coachProfiles.includes(o.profile),'코치 또는 전문 분야를 확인하세요.');
      s.coachProfiles??={};
      check(s.coachProfiles[o.role]!==o.profile,'이미 배정된 전문 분야입니다.');
      check(s.money>=rules.coachFee,'운영 자금이 부족합니다.');
      s.money-=rules.coachFee;s.coachProfiles[o.role]=o.profile;
      break;
    }
    case 'draw':drawPlayers(s,o);break;
    case 'sign':sign(s,o);reconcileRoleTrial(s);break;
    case 'changeOpponent':{
      const other=s.alternate;
      check(s.mode==='legendary' && s.phase==='regular' && other && !s.reward && !s.pending.length &&
        s.scoutedGame!==s.history.length && other.team!==s.team && teams.includes(other.team) &&
        legendaryPool(other.team).some(p=>p.year===other.year),'대결 상대를 변경할 수 없습니다.');
      s.opponent=other.team;
      s.opponentYear=other.year;
      delete s.matchPrep;
      delete s.alternate;
      break;
    }
    case 'spotlight':
      check(spotlight(s)&&!s.reward&&!s.pending.length,'도전 가능한 경기가 아닙니다.');
      if(o.selected)s.spotlightGame=s.games;
      else delete s.spotlightGame;
      break;
    case 'comparePick':{
      check(s.mode==='legendary' && s.pending.length===1 && s.scoutPair,'후보를 확인하세요.');
      const pair=s.scoutPair;
      if(!pair.other){
        check(s.stamps>=4,'스탬프가 부족합니다.');
        pair.other=secondPick(s,pair.options);
        s.stamps-=4;
      }
      [s.pending[0],pair.other]=[pair.other,s.pending[0]];
      break;
    }
    case 'chooseIdentity':{
      check(draftOptions(s).includes(o.id),'지금 선택할 수 있는 팀 철학을 확인하세요.');
      delete s.spotlightGame;
      const prior=s.identity;
      s.identity={id:o.id,level:prior?.id===o.id?2:1,decided:Boolean(prior),since:s.games,origin:prior?.id??o.id};
      if(o.branch){
        check(s.identity.level===2 && specializations[o.id]?.some(b=>b.key===o.branch),'강화 경로를 확인하세요.');
        s.identity.branch=o.branch;
      }
      break;
    }
    case 'scoutOpponent':
      check(s.mode==='legendary' && !s.pending.length && !s.reward && !s.match && s.opponent && s.stamps>=scoutCost(s) && s.scoutedGame!==s.history.length,'상대 분석 조건을 확인하세요.');
      s.stamps-=scoutCost(s);
      delete s.alternate;
      s.scoutedGame=s.history.length;
      break;
    case 'enterTower':
      check(s.phase==='tower' && s.towerEntry && !s.pending.length && !s.reward,'타워 진입 전 보상을 확인하세요.');
      s.towerEntry.seen=true;
      break;
    case 'refreshOffers':{
      const r=s.reward;
      check(s.mode==='legendary' && r && r.canRefresh && !r.refreshed && (s.stamps??0)>=refreshCost(r),'보상 교환 조건을 확인하세요.');
      check(o.keep==null || r.offers.includes(o.keep),'보상 종류를 확인하세요.');
      s.reward={...matchReward(s,r.won,r.team,r.offers,o.keep),goal:r.goal,floor:r.floor,initialOffers:r.offers,refreshed:true};
      s.stamps=(s.stamps??0)-refreshCost(r);
      break;
    }
    case 'reward':chooseReward(s,o);break;
    case 'coachStyle':
    case 'tactics':{
      if(type==='coachStyle'){
        career(s);
        if(o.id===null){delete s.coachStyle;break;}
        const plan=coachStyle(o.id);
        check(plan,'전술을 확인하세요.');
        s.coachStyle=plan.id;
        o=plan;
      }
      const attack=o.offense??s.tactics.offense, defense=o.defense??s.tactics.defense;
      check(rules.offense.includes(attack)&&rules.defense.includes(defense),'전술을 확인하세요.');
      // A timeout gives the coach time to walk through the new scheme.
      const prepared=s.match?.instructions?.every(value=>value===2);
      if(!prepared && (attack!==s.tactics.offense || defense!==s.tactics.defense))
        s.familiarity=(s.familiarity??0)-familiarityCost(s,{offense:attack,defense});
      const previous=s.tactics;
      s.tactics={...previous,offense:attack,defense};
      if(o.focusId!==undefined)s.tactics.focusId=o.focusId?findPlayer(s,o.focusId).id:undefined;
      for(const key of ['tempo','outside'])if(Number.isFinite(o[key]))s.tactics[key]=clamp(o[key],-1,1);
      updateInstruction(s.match,0,previous,s.tactics);
      updateInstruction(s.match,1,previous,s.tactics);
      break;
    }
    case 'rotationStrategy':{
      if(o.strategy!==undefined){
        check(rotationStrategies.includes(o.strategy),'라인업을 확인하세요.');
        s.rotationStrategy=o.strategy;
        delete s.roleTrial;
        delete s.roleRotation;
        for(const p of s.roster)delete p.minutes;
        if(s.match){
          s.match.rotationStrategy=o.strategy;
          delete s.match.roleShift;
        }
      }
      if(o.benchOffense!==undefined){
        check(o.benchOffense==='' || rules.offense.includes(o.benchOffense),'전술을 확인하세요.');
        s.benchOffense=o.benchOffense;
      }
      break;
    }
    case 'rotation':{
      const p=findPlayer(s,o.id);
      if(o.minutes!==undefined){check(Number.isInteger(o.minutes)&&o.minutes>=0&&o.minutes<=48,'출장 시간은 0~48분입니다.');p.minutes=o.minutes;}
      if(o.role!==undefined){check(['core','normal','support'].includes(o.role),'선수 역할을 확인하세요.');p.role=o.role;}
      if(s.match){const live=s.match.sides[0].find(x=>x.id===p.id);Object.assign(live,{minutes:p.minutes,role:p.role});}
      break;
    }
    case 'matchup':{
      check(s.match,'경기 중 수비 매치업을 설정할 수 있습니다.');
      const defender=findPlayer(s,o.id);check(s.match.sides[1].some(p=>p.id===o.opponentId),'상대 선수를 확인하세요.');
      const previous=s.tactics;
      s.tactics={...previous,matchups:{...previous.matchups,[o.opponentId]:defender.id}};
      updateInstruction(s.match,1,previous,s.tactics);break;
    }
    case 'autoLineup':setRosterPlan(s,autoAssignments(s,o.mode));break;
    case 'assignRole':{
      findPlayer(s,o.id);check(rotationSlots.includes(o.slot),'선수 역할을 확인하세요.');
      const plan=rosterAssignments(s),old=rotationSlots.find(slot=>plan[slot]===o.id);
      if(old!==o.slot){
        if(plan[o.slot])plan[old]=plan[o.slot];else delete plan[old];
        plan[o.slot]=o.id;
      }
      setRosterPlan(s,plan);break;
    }
    case 'lineup':{
      check(Array.isArray(o.ids)&&o.ids.length>=1&&new Set(o.ids).size===o.ids.length,'라인업을 확인하세요.');
      delete s.rotationPlan;
      if(s.match)for(const p of s.match.sides[0])delete p.rotationSlot;
      const selected=o.ids.map(id=>findPlayer(s,id));s.roster=[...selected,...s.roster.filter(p=>!o.ids.includes(p.id))];
      if(s.match){
        const live=s.match.sides[0];s.match.sides[0]=[...s.roster.map(p=>live.find(x=>x.id===p.id)),...live.filter(p=>p.temporary)];
      }
      break;
    }
    case 'availability':{setAvailability(findPlayer(s,o.id),s,o.playThrough);break;}
    case 'train':{
      career(s);
      s.lastTraining=trainingSession(s,o,refresh);
      break;
    }
    case 'upgrade':{
      career(s);const key=({facility:'training',staff:'head'})[o.key]??o.key;
      const store=Object.hasOwn(s.buildings,key)?s.buildings:s.coaches;
      check(Object.hasOwn(store,key)&&store[key]<10,'업그레이드할 수 없습니다.');
      const price=store[key]*3;check(s.money>=price,'운영 자금이 부족합니다.');s.money-=price;store[key]++;
      s.facility=s.buildings.training;s.staff=s.coaches.head;break;
    }
    case 'renew':{
      career(s);const p=findPlayer(s,o.id);const years=o.years??2;check(Number.isInteger(years)&&years>=1&&years<=4&&p.years===1&&!(p.contractStartSeason>s.season),'만료 예정 계약만 1~4시즌 연장할 수 있습니다.');
      // A renewal takes effect after the current season's salary has been settled.
      check(s.phase==='offseason','재계약은 오프시즌에 가능합니다.');p.salary=salaryFor(p.ovr);p.years=years+1;break;
    }
    case 'event':{
      career(s);resolveEvent(s,o.choice,develop);break;
    }
    case 'nextSeason':newSeason(s);break;
    default:throw new Error('지원하지 않는 감독 명령입니다.');
  }
  // Opening recruits can displace earlier picks until the coach takes control.
  // Legacy saves have no flag, so their existing order is left alone.
  if(['lineup','assignRole','autoLineup'].includes(type))delete s.openingAutoFit;
  if(s.openingAutoFit && (type==='release'||type==='emergency'||(type==='sign' && o.action!=='pass')))
    setRosterPlan(s,autoAssignments(s,'balanced'));
  else if(s.rotationPlan && ['release','sign','emergency','nextSeason','event'].includes(type))setRosterPlan(s,rosterAssignments(s));
  if(s.match && ['rotationStrategy','rotation','autoLineup','assignRole','lineup'].includes(type))
    applyRotationStrategy(s,s.match.sides[0]);
  if(['train','reward','sign'].includes(type))rememberGains(state,s);
  reviewClubMilestones(state,s);
  return s;
}
