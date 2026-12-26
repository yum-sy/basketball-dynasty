// node scripts/boss-sample.js [replicates=8] [seed=38500] [team-count=30] [entry|deep]
// Add --respond to test reacting after seeing the first play of each tactical change.
// Deep uses the same post-14F winning save for both floors. Entry uses the end of the regular season.
// Use --save to save the paired starting rosters, --load for quick repeat tests.
// Diagnostic only: retried lower floors or fixed matchups do not estimate run survival.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createGame,command,rewardExchangeTargets} from '../src/game.js';
import {teams} from '../src/data.js';
import {draftOptions} from '../src/run-plan.js';
import {identityFit} from '../src/identity.js';
import {identityPlan} from '../src/identity-plan.js';
import {answerTo} from '../src/dynasty.js';
import {possession} from '../src/match.js';
import {readCounter} from '../src/ai.js';

import {towerCandidates} from '../src/tower.js';
import {legendarySeasons} from '../src/legend-rosters.js';

const args=process.argv.slice(2);
const [reps=8,seed=38500,count=30]=args.filter(a=>!a.startsWith('--')).slice(0,3).map(Number);
assert([reps,seed,count].every(Number.isSafeInteger)&&reps>0&&count>=1&&count<=teams.length&&seed>=0&&seed+count<=2**32);
const versions=args.includes('--respond')?['old','new','respond']:['old','new'];
const stage=args.includes('entry')?'entry':'deep';
const policies=['growth','adaptive'];
const cache='.local-data/boss-sample-'+seed;
if(args.includes('--save'))mkdirSync(cache,{recursive:true});

function before(s,adaptive){
  const choice=(adaptive?['teamPractice','draw']:['teamPractice','prospectCamp','growth','tactics','recover','heal']).find(k=>s.reward.offers.includes(k))??'draw';
  s=command(s,'reward',{choice});
  if(s.pending.length){
    const pick=s.pending[0],owned=s.roster.find(p=>p.identityId===pick.identityId);
    const weak=s.roster.reduce((a,b)=>a.ovr<b.ovr?a:b);
    const target=rewardExchangeTargets(s,pick).sort((a,b)=>b.ovr-a.ovr)[0];
    const action=owned&&owned.stars<5?'star':!owned&&pick.ovr>weak.ovr?'sign':target?'exchange':'pass';
    s=command(s,'sign',{action,releaseId:weak.id,targetId:target?.id});
  }
  if(s.towerEntry&&!s.towerEntry.seen)s=command(s,'enterTower');
  return s;
}
function play(s,adaptive){
  if(adaptive)s=command(s,'autoLineup',{mode:'overall'});
  const opts=draftOptions(s);
  if(opts.length){
    const id=s.identity?.id??opts.sort((a,b)=>identityFit(s,b)-identityFit(s,a))[0];
    s=command(s,'chooseIdentity',{id});
    const plan=identityPlan(s,id);
    if(plan?.after>plan?.before)s=plan.next;
  }
  s=command(s,'startMatch');
  return finish(s,adaptive);
}
function adjust(s){
  const plan={offense:readCounter(0,s.aiTactics.defense),defense:readCounter(1,s.aiTactics.offense)};
  if(s.tactics.offense!==plan.offense||s.tactics.defense!==plan.defense){
    return command(command(s,'timeout'),'tactics',plan);
  }
  return s;
}
// Respond only to the last completed play. Pay normal familiarity costs,
// and revert after the opponent shows the original offense again.
function counter(s,adaptive){
  let original=s.tactics.defense,seen;
  while(!s.match.done){
    possession(s,s.match);
    if(s.match.done)break;
    const {side,court}=s.match.last;
    if(adaptive && s.match.events.length===95){
      s=adjust(s);
      original=s.tactics.defense;
    }
    if(side===1)seen=court.rivalPlan;
    const defense=seen?answerTo(seen):original;
    if(defense!==s.tactics.defense)s=command(s,'tactics',{defense});
  }
  return command(s,'skip');
}
function finish(s,adaptive){
  if(adaptive){
    s=command(s,'step',{count:95});
    if(!s.match)return s;
    s=adjust(s);
  }
  return command(s,'skip');
}

function prepare(job){
  const adaptive=!!(job%2),team=teams[Math.floor(job/2)],base=seed+Math.floor(job/2);
  const file=cache+'/'+stage+job+'.json';
  if(args.includes('--load')){
    const saved=JSON.parse(readFileSync(file,'utf8'));
    assert.equal(saved.team,team);
    assert.equal(saved.games,82);
    if(stage==='deep')assert.equal(saved.floor,15);
    return saved;
  }
  let s=createGame('legendary',team,base);
  for(let i=0;i<82;i++)s=play(i?before(s,adaptive):s,adaptive);
  s=before(s,adaptive);
  // Hold the opponent fixed on a diagnostic retry. Only a real win advances
  // the lineup, fatigue and rewards. Neither mode fabricates player ratings.
  let n=0;
  while(stage==='deep' && s.floor<15){
    const end=play(s,adaptive);
    if(end.phase==='ended'){
      assert(++n<100);
      s={...s,rng:(Math.imul(n+100*job,2654435761)+base)>>>0};
    }else s=before(end,adaptive);
  }
  if(args.includes('--save'))writeFileSync(file,JSON.stringify(s));
  return s;
}

const bosses=towerCandidates(legendarySeasons,15);
const controls=towerCandidates(legendarySeasons,14);
const key=row=>row.team+row.year;
function sample(job){
  const adaptive=!!(job%2),base=prepare(job);
  const rows=[];
  const club=adaptive?command(base,'autoLineup',{mode:'overall'}):base;
  for(let i=0;i<reps;i++){
    const rng=Math.imul(seed+Math.floor(job/2)*65536+i,2654435761)>>>0;
    for(const floor of [14,15]){
      const candidates=floor===14?[controls[(Math.floor(job/2)+i)%controls.length]]:bosses;
      for(const rival of candidates){
        const fixture={...club,floor,towerDraw:undefined,opponent:rival.team,opponentYear:rival.year,rng};
        for(const version of versions){
          const s=command(fixture,'startMatch');
          if(version==='old')delete s.match.bossTier;
          const end=version==='respond'?counter(s,adaptive):finish(s,adaptive);
          const {score,events}=end.lastMatch;
          const possessions=events.filter(e=>e.side===1);
          const switched=possessions.filter(e=>e.court.rivalPlan);
          const switchCount=possessions.filter(e=>e.court.rivalSwitch).length;
          if(version==='old')assert(!switched.length,'old engine unexpectedly switched');
          rows.push({version,floor,policy:policies[+adaptive],team:base.team,rival:key(rival),rng,
            won:Number(end.history.at(-1).won),margin:score[0]-score[1],ours:score[0],theirs:score[1],
            covered:switched.filter(e=>answerTo(e.court.rivalPlan)===e.court.defense).length,
            read:events.filter(e=>e.court.rivalRead).length,active:switched.length,switchCount,plan:switched[0]?.court.rivalPlan,first:possessions.indexOf(switched[0]),events:possessions.length,
            planPts:switched.reduce((sum,e)=>sum+e.points,0)});
        }
      }
    }
  }
  return rows;
}
const pct=(n,d)=>d?+(100*n/d).toFixed(2):null;
function summarize(rows){
  const sum=k=>rows.reduce((s,r)=>s+r[k],0);
  const avg=k=>+(sum(k)/rows.length).toFixed(3);
  const used=rows.filter(r=>r.active);
  return {games:rows.length,wins:sum('won'),rate:pct(sum('won'),rows.length),
    margin:avg('margin'),ours:avg('ours'),theirs:avg('theirs'),
    gamesSwitched:used.length,trigger:pct(used.length,rows.length),switches:sum('switchCount'),
    read:avg('read'),coverage:pct(sum('covered'),sum('active')),planShare:pct(sum('active'),sum('events')),planPtsPerEvent:used.length?pct(sum('planPts'),sum('active'))/100:null,
    firstSwitch:used.length?+(used.reduce((s,r)=>s+r.first,0)/used.length).toFixed(2):null};
}
if(!isMainThread){
  for(const j of workerData)parentPort.postMessage(sample(j));
}else{
  const all=[],jobs=Array.from({length:2*count},(_,i)=>i);
  await Promise.all(jobs.slice(0,4).map(i=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{argv:args,workerData:jobs.filter(j=>j%4===i)});
    w.on('message',rows=>{all.push(...rows);console.error(rows[0].team,rows[0].policy,all.length);});
    w.on('error',reject);
    w.on('exit',code=>code?reject(Error('Worker '+code)):resolve());
  })));
  const groups={};
  for(const floor of [14,15])for(const version of versions){
    const rows=all.filter(r=>r.floor===floor&&r.version===version);
    groups[floor+version]={total:summarize(rows)};
    for(const label of [...policies,...new Set(rows.map(r=>r.rival))]){
      groups[floor+version][label]=summarize(rows.filter(r=>r.rival===label||r.policy===label));
    }
  }
  console.log(JSON.stringify({seed,reps,count,stage,groups,all},null,1));
}
