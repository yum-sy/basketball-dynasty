// node scripts/tower-sample.js [forks per floor per team=12] [seed=36500] [teams=30]
// node scripts/tower-sample.js --merge wave1.json wave2.json ...
// Natural run is untouched. Forks are diagnostics, never retries in the game.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createGame,command,rewardExchangeTargets} from '../src/game.js';
import {teams} from '../src/data.js';
import {draftOptions} from '../src/run-plan.js';
import {identityFit} from '../src/identity.js';
import {identityPlan} from '../src/identity-plan.js';
import {readCounter} from '../src/ai.js';

const merge=process.argv[2]==='--merge';
const sources=merge?process.argv.slice(3).map(file=>JSON.parse(readFileSync(file,'utf8'))):[];
if(merge)assert(sources.length);
const [forks=12,seed=36500,count=30]=merge?[sources[0].forks]:process.argv.slice(2).map(Number);
assert([forks,seed,count].every(Number.isSafeInteger)&&forks>0&&count>=1&&count<=teams.length&&seed>=0&&seed+count<=2**32);
const policies=['growth','adaptive'];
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
  if(adaptive){
    s=command(s,'step',{count:95});
    if(!s.match)return s;
    const plan={offense:readCounter(0,s.aiTactics.defense),defense:readCounter(1,s.aiTactics.offense)};
    if(s.tactics.offense!==plan.offense||s.tactics.defense!==plan.defense){
      s=command(command(s,'timeout'),'tactics',plan);
    }
  }
  return command(s,'skip');
}
function sample(job){
  const adaptive=!!(job%2),team=teams[Math.floor(job/2)],base=seed+Math.floor(job/2);
  let s=createGame('legendary',team,base);
  for(let i=0;i<82;i++)s=play(i?before(s,adaptive):s,adaptive);
  assert.equal(s.games,82);
  // Estimate reach probability by multiplying observed win fractions. Only
  // actual winning states can advance. Losing all forks ends this team's sample.
  let pool=[s],weight=1;
  const path=[];
  do{
    const ready=before(s,adaptive);
    assert.equal(ready.phase,'tower');
    const key=ready.opponent+'-'+ready.opponentYear;
    assert(!path.some(row=>row.key===key),'Repeated opponent season '+key);
    s=play(ready,adaptive);
    path.push({floor:ready.floor,key,kind:ready.towerDraw?.kind,style:s.lastMatch.rivalStyle,score:s.lastMatch.score});
  }while(s.phase!=='ended');
  const rows=[],entry=s.towerEntry.floor;
  // Mix fork number before the game's LCG so adjacent seeds do not select adjacent opponents.
  let stream=(Math.imul(base,2654435761)^0xa34e8f01)>>>0||1;
  const next=()=>{stream^=stream<<13;stream^=stream>>>17;stream^=stream<<5;return stream>>>0;};
  for(let floor=entry;floor<=15&&pool.length;floor++){
    const winners=[],opponents={},victories={},margins={},kinds={};
    let margin=0;
    for(let j=0;j<forks;j++){
      const checkpoint=pool[Math.floor(next()/2**32*pool.length)];
      const ready=before({...checkpoint,rng:next()},adaptive);
      assert.equal(ready.floor,floor);
      const key=ready.opponent+'-'+ready.opponentYear;
      opponents[key]=(opponents[key]??0)+1;
      const end=play(ready,adaptive);
      const [ours,theirs]=end.lastMatch.score;
      const kind=kinds[ready.towerDraw?.kind??'unknown']??={games:0,wins:0,margin:0};
      kind.games++;kind.wins+=Number(end.history.at(-1).won);kind.margin+=ours-theirs;
      margin+=ours-theirs;
      margins[key]=(margins[key]??0)+ours-theirs;
      if(end.history.at(-1).won){
        victories[key]=(victories[key]??0)+1;
        winners.push(end);
      }
    }
    rows.push({floor,weight,wins:winners.length,kinds,opponents,victories,margins,margin});
    weight*=winners.length/forks;
    pool=winners;
  }
  return {team,policy:policies[job%2],base,entry,path,natural:s.floor,clear:s.reason==='clear',weight,rows};
}
if(!isMainThread){
  for(const j of workerData)parentPort.postMessage(sample(j));
}else{
  const runs=sources.flatMap(wave=>{
    assert.equal(wave.forks,forks);
    assert.equal(wave.runs.length,wave.count*policies.length);
    return wave.runs;
  }),jobs=Array.from({length:merge?0:count*2},(_,i)=>i);
  await Promise.all(jobs.slice(0,4).map(i=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{argv:process.argv.slice(2),workerData:jobs.filter(j=>j%4===i)});
    w.on('message',r=>{runs.push(r);console.error(runs.length,r.team,r.policy,r.natural,r.rows.at(-1).floor,r.weight);});
    w.on('error',reject);
    w.on('exit',code=>code?reject(Error('Worker '+code)):resolve());
  })));
  runs.sort((a,b)=>a.base-b.base||a.policy.localeCompare(b.policy));
  assert.equal(new Set(runs.map(r=>r.base+':'+r.policy)).size,runs.length,'duplicate sampled run');
  if(!merge)assert(runs.every(r=>r.base===seed+teams.indexOf(r.team)));
  const groups=[...policies,'all'].map(policy=>{
    const group=runs.filter(r=>policy==='all'||r.policy===policy);
    const floors=Array.from({length:15},(_,i)=>{
      const rows=group.flatMap(r=>r.rows.filter(row=>row.floor===i+1));
      const sum=f=>rows.reduce((n,r)=>n+f(r),0),mass=sum(r=>r.weight);
      const split={},kinds={};
      for(const r of rows)for(const [k,v] of Object.entries(r.kinds??{})){
        const kind=kinds[k]??={games:0,wins:0,margin:0};
        kind.games+=v.games;kind.wins+=v.wins;kind.margin+=v.margin;
      }
      for(const r of rows)for(const [key,n] of Object.entries(r.opponents)){
        const opponent=split[key]??={games:0,wins:0,margin:0};
        opponent.games+=n;
        opponent.wins+=r.victories[key]??0;
        opponent.margin+=r.margins[key];
      }
      return {floor:i+1,games:forks*rows.length,wins:sum(r=>r.wins),extinct:sum(r=>Number(!r.wins)),
        opponents:Object.keys(split).length,split,kinds,
        weightedRate:sum(r=>r.weight*r.wins)/(forks*mass),weightedMargin:sum(r=>r.weight*r.margin)/(forks*mass),
        effectiveTeams:mass**2/sum(r=>r.weight**2)};
    });
    return {policy,runs:group.length,naturalGames:group.reduce((n,r)=>n+r.natural-r.entry+1,0),natural:group.filter(r=>r.clear).length,estimatedClear:group.reduce((n,r)=>n+r.weight,0)/group.length,floors};
  });
  console.log(JSON.stringify(merge?{forks,seeds:sources.map(w=>w.seed),groups}:{forks,seed,count,groups,runs}));
}
