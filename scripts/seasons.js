// Headless end-to-end runs through the same public commands as the browser.
import {performance} from 'node:perf_hooks';
import {createGame,command} from '../src/game.js';
import {teams} from '../src/data.js';
const mode=process.argv[2]??'career';
const runs=Number(process.argv[3]??1), seasons=Number(process.argv[4]??1);
if (!['career','legendary'].includes(mode)||![runs,seasons].every(x=>Number.isSafeInteger(x)&&x>0)) throw Error('Usage: node scripts/seasons.js career|legendary runs seasons');
const seedOffset=Number(process.argv[5]??0);
if(!Number.isSafeInteger(seedOffset)||seedOffset<0)throw Error('Invalid seed offset');
const report={mode,seedOffset,runs,seasons,matches:0,homePoints:0,awayPoints:0,clears:0,bankruptcies:0,outcomes:[]};
const started=performance.now();
for(let i=0;i<runs;i++){
  let s=createGame(mode,teams[(seedOffset+i)%teams.length],12345+seedOffset+i);
  for(let year=0;year<seasons;year++){
    if(mode==='career'){
      while(s.roster.length<12 && s.coins>0){
        s=command(s,'draw',{count:1});
        const p=s.pending[0],owned=s.roster.find(x=>x.identityId===p.identityId);
        s=command(s,'sign',{action:owned?(owned.stars<5?'star':'pass'):s.money>=50?'sign':'pass',years:3});
      }
    }
    let games=0;
    while(!['offseason','ended'].includes(s.phase)){
      if(++games>150) throw Error('Season did not terminate');
      s=command(s,'skip');
      const [home,away]=s.lastMatch.score;
      if(home===away||![home,away].every(Number.isSafeInteger))throw Error('Invalid final score');
      report.matches++;report.homePoints+=home;report.awayPoints+=away;
      if(s.event)s=command(s,'event',{choice:'pass'});
      if(s.reward){
        const choice=s.reward.tower?'recover':s.reward.won?'growth':'draw';
        s=command(s,'reward',{choice,id:s.roster[0]?.id});
        if(s.pending.length){
          const p=s.pending[0],weak=[...s.roster].sort((a,b)=>a.ovr-b.ovr)[0];
          const owned=s.roster.find(x=>x.identityId===p.identityId);
          s=command(s,'sign',{action:owned&&owned.stars<5?'star':!owned&&p.ovr>weak.ovr?'sign':'exchange',releaseId:weak.id,targetId:s.roster[0].id});
        }
      }
    }
    report.outcomes.push({seed:12345+seedOffset+i,year:s.season,wins:s.wins,losses:s.losses,result:s.reason??s.champion,coins:s.coins,money:s.money,floor:s.floor});
    if(s.reason==='bankruptcy'){report.bankruptcies++;break;}
    if(s.reason==='clear')report.clears++;
    if(year+1<seasons)s=command(s,mode==='career'?'nextSeason':'inherit',{id:[...s.roster].sort((a,b)=>b.ovr-a.ovr)[0]?.id});
  }
}
console.log(JSON.stringify({...report,meanScore:[report.homePoints/report.matches,report.awayPoints/report.matches],seconds:(performance.now()-started)/1000},null,2));
