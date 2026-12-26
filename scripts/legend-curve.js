// node scripts/legend-curve.js [team-count=30] [base-seed=12345] [repeat-count=1]
import {createGame,command,rewardExchangeTargets} from '../src/game.js';
import {readCounter} from '../src/ai.js';
import {teams} from '../src/data.js';
import {legendarySeasons} from '../src/legend-rosters.js';
import {autoAssignments,rotationSlots} from '../src/roster-plan.js';

const [count=30,baseSeed=12345,repeats=1]=process.argv.slice(2).map(Number);
if(![count,baseSeed,repeats].every(Number.isSafeInteger)||count<1||count>teams.length||repeats<1||baseSeed<0||baseSeed+teams.length*repeats>2**32){
  throw Error('Expected team count 1–30, a uint32 seed, and a positive repeat count.');
}
const seasons=new Map(legendarySeasons.map(r=>[r.team+'-'+r.year,r]));
const regular=[[1,10],[11,25],[26,40],[41,55],[56,70],[71,82]];
const tower=[[1,3],[4,6],[7,9],[10,12],[13,15]];
function buckets(ranges){
  return ranges.map(([lo,hi])=>({lo,hi,runs:0,games:0,wins:0,margin:0,starter:0,peak:0,opponent:0,
    historicalGames:0,historicalPct:0,starterChange:0,peakChange:0,opponents:new Set()}));
}
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
function rosterRatings(s){
  return [mean(s.roster.slice(0,5).map(p=>p.ovr)),Math.max(...s.roster.map(p=>p.ovr))];
}
function manageReward(s,prioritizeRest){
  // The two coaching strategies share a reward policy. A third run isolates recovery.
  const best=[...s.roster].sort((a,b)=>b.ovr-a.ovr);
  const tired=mean(best.slice(0,5).map(p=>p.fatigue))>50;
  const canRest=prioritizeRest && tired && s.reward.offers.includes('recover');
  const choice=canRest?'recover':s.reward.offers.includes('teamPractice')?'teamPractice':'draw';
  s=command(s,'reward',{choice});
  if(s.pending.length){
    const pick=s.pending[0],owned=best.find(p=>p.identityId===pick.identityId),weak=best.at(-1);
    const eligible=new Set(rewardExchangeTargets(s,pick).map(p=>p.id));
    const target=best.find(p=>eligible.has(p.id));
    const action=owned&&owned.stars<5?'star':!owned&&pick.ovr>weak.ovr?'sign':target?'exchange':'pass';
    s=command(s,'sign',{action,releaseId:weak.id,targetId:target?.id});
  }
  return s;
}
function halftimePlan(s){
  const attack={'2-3 Zone':'Five Out','3-2 Zone':'Post Up','Drop Coverage':'Five Out','Switch Defense':'Motion Offense'};
  const defense={'Five Out':'3-2 Zone','Pick and Roll':'Switch Defense','Post Up':'2-3 Zone','Isolation':'Double Team'};
  return {offense:attack[s.aiTactics.defense]??'Pick and Roll',defense:defense[s.aiTactics.offense]??'Man to Man'};
}
function run(strategy,team,seed,summary){
  let s=createGame('legendary',team,seed);
  const visits=new Map();
  while(s.phase!=='ended'){
    s=command(s,'autoLineup',{mode:'overall'});
    const phase=s.phase,step=phase==='regular'?s.games+1:s.floor;
    const group=summary[phase].find(b=>step>=b.lo&&step<=b.hi);
    const [starter,peak]=rosterRatings(s);
    if(!visits.has(group)){group.runs++;visits.set(group,{starter,peak});}
    group.starter+=starter;group.peak+=peak;group.games++;
    const opponent=s.opponent+'-'+s.opponentYear;
    group.opponents.add(opponent);
    const historical=seasons.get(opponent);
    if(historical&&historical.wins+historical.losses>0){
      group.historicalPct+=historical.wins/(historical.wins+historical.losses);
      group.historicalGames++;
    }
    const adjusts=strategy==='adaptive'||strategy==='benchRead';
    if(adjusts){
      s=command(s,'step',{count:95});
      if(s.match){
        const plan=strategy==='benchRead'?{offense:readCounter(0,s.aiTactics.defense),defense:readCounter(1,s.aiTactics.offense)}:halftimePlan(s);
        if(s.tactics.offense!==plan.offense||s.tactics.defense!==plan.defense){
          s=command(s,'timeout');
          s=command(s,'tactics',plan);
        }
      }
    }
    if(!adjusts||s.match)s=command(s,'skip');
    const m=s.lastMatch;
    group.wins+=Number(m.score[0]>m.score[1]);group.margin+=m.score[0]-m.score[1];
    group.opponent+=mean(m.starters[1].map(id=>m.sides[1].find(p=>p.id===id).ovr));
    s=manageReward(s,strategy==='fixedWithRecovery');
    // Re-evaluate the same starter assignment after rewards, including injuries.
    [visits.get(group).lastStarter,visits.get(group).lastPeak]=projectedRatings(s);
  }
  for(const [group,visit] of visits){
    group.starterChange+=visit.lastStarter-visit.starter;group.peakChange+=visit.lastPeak-visit.peak;
  }
  summary.clears+=Number(s.reason==='clear');
}
function projectedRatings(s){
  // Ended challenges restrict manager commands. Rank the last roster for the
  // exit snapshot with the same assignment used at the next game's start.
  const plan=autoAssignments(s,'overall');
  const byId=new Map(s.roster.map(p=>[p.id,p]));
  const roster=rotationSlots.map(slot=>byId.get(plan[slot])).filter(Boolean);
  return rosterRatings({roster});
}
function report(group){
  const rate=(sum,n)=>n?Number((sum/n).toFixed(3)):null;
  return {range:[group.lo,group.hi],runsReached:group.runs,games:group.games,wins:group.wins,
    winRate:rate(group.wins,group.games),meanMargin:rate(group.margin,group.games),
    opponentSeasons:group.opponents.size,opponentHistoricalWinRate:rate(group.historicalPct,group.historicalGames),
    meanOpponentStarterOVR:rate(group.opponent,group.games),meanStartingOVR:rate(group.starter,group.games),
    meanBestOVR:rate(group.peak,group.games),meanWithinRunStarterChange:rate(group.starterChange,group.runs),
    meanWithinRunBestChange:rate(group.peakChange,group.runs)};
}
const output={teams:teams.slice(0,count),baseSeed,repeats,seedRule:'baseSeed + teamIndex + repeat * 30',strategies:{}};
for(const strategy of ['fixed','adaptive','benchRead','fixedWithRecovery']){
  const summary={regular:buckets(regular),tower:buckets(tower),clears:0};
  for(let pass=0;pass<repeats;pass++)for(let i=0;i<count;i++)run(strategy,teams[i],baseSeed+pass*teams.length+i,summary);
  output.strategies[strategy]={runs:count*repeats,clears:summary.clears,regular:summary.regular.map(report),tower:summary.tower.map(report)};
}
console.log(JSON.stringify(output,null,2));
