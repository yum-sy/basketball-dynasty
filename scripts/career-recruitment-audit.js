// Compare actual career commands under a fixed annual spending target. No game rules are changed.
import {createGame,command} from "../src/game.js";
import {profileName,teams,positions} from "../src/data.js";
import {available} from "../src/health.js";
import {grant} from "../src/league.js";
import {legendGrade} from "../src/legend-rosters.js";

const startSeed=Number(process.argv[2]??90800), years=Number(process.argv[3]??2);
if (!Number.isSafeInteger(startSeed) || startSeed<0 || startSeed+29>2**32-1 ||
    !Number.isInteger(years) || years<1 || years>10)throw Error("Expected seed and 1–10 seasons.");
const schedules={
  rolling:games=>games===0?40:games%3===0&&games<=27?10:0,
  split:games=>games===0?40:games===15?90:0,
  front:games=>games===0?100:games===15?30:0
};
const sum=(arr,f)=>arr.reduce((n,x)=>n+f(x),0);
const sorted=(arr,f)=>[...arr].sort((a,b)=>f(a)-f(b));
const tally=(bag,key,n=1)=>{bag[key]=(bag[key]??0)+n;};
function newTotals(){
  return {seasons:0,games:0,wins:0,draws:0,signed:0,upgrades:0,star:0,passed:0,postOpeningDraws:0,
    postOpeningSigned:0,postOpeningUpgrades:0,postOpeningStar:0,starLevels:0,negativeCash:0,
    incomingOvr:0,deltaOvr:0,startingTop5:0,closingTop5:0,openingCash:0,closingCash:0,
    closingPayroll:0,openingCoins:0,closingCoins:0,regularMinted:0,signingMinted:0,actualGrants:0,
    nearSeasonEnd:0,shortWindow:0,specialDates:0,closedSpecialDates:0,lastWindowCoins:[],remainingCoins:[],positionGap:0,shortRotation:0,
    gapOutside:0,injuryGames:0,grades:{},versions:{}};
}
const top5=s=>sum(sorted(s.roster,p=>-p.ovr).slice(0,5),p=>p.ovr)/Math.min(s.roster.length,5);
function recruit(s,planned,totals){
  if(planned===0)return s;
  const post=s.games>0, packets=Math.min(planned/10,Math.floor(s.coins/10));
  if(packets*10<planned)totals.shortWindow++;
  for(let packet=0;packet<packets;packet++){
    const before=s.coins;
    s=command(s,"draw",{machine:"general",count:10});
    while(s.pending.length){
      const p=s.pending[0],owned=s.roster.find(q=>q.identityId===p.identityId);
      const slots=s.roster.filter(q=>q.pos===p.pos);
      const cut=sorted(s.roster.filter(q=>q.pos===p.pos || s.roster.some(other=>other.id!==q.id && q.pos===other.pos)),q=>q.ovr)[0];
      let action="pass";
      if(owned && owned.stars<5)action="star";
      else if(!owned && (s.roster.length<12 || (cut && (p.ovr>cut.ovr || slots.length===0))))action="sign";
      totals.draws++;tally(totals.grades,legendGrade(p));tally(totals.versions,p.version);
      if(post)totals.postOpeningDraws++;
      if(action==="sign"){
        totals.signed++;totals.incomingOvr+=p.ovr;if(post)totals.postOpeningSigned++;
        if(s.roster.length===12){totals.upgrades++;totals.deltaOvr+=p.ovr-cut.ovr;if(post)totals.postOpeningUpgrades++;}
      }else if(action==="star"){totals.star++;if(owned.copies+1>=owned.stars)totals.starLevels++;if(post)totals.postOpeningStar++;}else totals.passed++;
      s=command(s,"sign",{action,releaseId:cut?.id});
    }
    totals.signingMinted+=s.coins-(before-10);
  }
  return packets?command(s,"autoLineup",{mode:"balanced"}):s;
}
function play(team,seed,policy,annual){
  let s=createGame("career",team,seed,"Normal");
  for(let y=0;y<annual.length;y++){
    const t=annual[y];
    t.seasons++;t.openingCoins+=s.coins;t.openingCash+=s.money;
    while(s.phase==="regular"){
      const planned=schedules[policy](s.games);
      if(s.games===15)t.lastWindowCoins.push(s.coins);
      if(s.special?.active && s.coins>=5){
        t.specialDates++;
        if(policy!=="rolling" && !planned)t.closedSpecialDates++;
      }
      s=recruit(s,planned,t);
      if(!s.games)t.startingTop5+=top5(s);
      const healthy=s.roster.filter(available);
      if(healthy.length<8)t.shortRotation++;
      if(healthy.length<s.roster.length)t.injuryGames++;
      if(positions.some(pos=>s.roster.some(p=>p.pos===pos) && !healthy.some(p=>p.pos===pos))){
        t.positionGap++;if(policy!=="rolling"&&!planned)t.gapOutside++;
      }
      const before=s.coins;
      s=command(s,"skip");
      const minted=s.coins-before;
      t.regularMinted+=minted;t.games++;
      if(s.lastMatch.score[0]>s.lastMatch.score[1])t.wins++;
      if(s.games===15 || s.games===29){
        // The ranking/roster used for regular-season grants are unchanged by the subsequent bracket setup.
        const ledger={...s,coins:0};grant(ledger);t.actualGrants+=ledger.coins;
      }
      if(s.games>15)t.nearSeasonEnd+=minted;
      if(s.event&&s.phase!=="ended")s=command(s,"event",{choice:"pass"});
    }
    t.closingTop5+=top5(s);t.closingCoins+=s.coins;t.remainingCoins.push(s.coins);t.closingCash+=s.money;
    t.closingPayroll+=sum(s.roster,p=>p.salary);if(s.money<0)t.negativeCash++;
    if(y+1<annual.length){
      while(s.phase==="playoffs"){s=command(s,"skip");if(s.event&&s.phase!=="ended")s=command(s,"event",{choice:"pass"});}
      if(s.phase!=="offseason")break;
      s=command(s,"nextSeason");
      if(s.phase==="ended")break;
    }
  }
}
for(const policy of Object.keys(schedules)){
  const annual=Array.from({length:years},newTotals);
  for(const [i,team] of teams.entries())play(team,startSeed+i,policy,annual);
  for(const t of annual){
    t.lastWindowCoins.sort((a,b)=>a-b);t.remainingCoins.sort((a,b)=>a-b);
  }
  console.log(JSON.stringify({policy,profileName,startSeed,annual}));
}
