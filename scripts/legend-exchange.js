// node scripts/legend-exchange.js [team-count=30] [runs-per-team=2] [base-seed=39154]
// Always take the ordinary capsule. Each run after the first inherits one player.
import {command,createGame,exchangePreview,inheritancePreview} from '../src/game.js';
import {teams} from '../src/data.js';

const [count=30,runs=2,seed=39154]=process.argv.slice(2).map(Number);
if(![count,runs,seed].every(Number.isSafeInteger) || count<1 || count>teams.length || runs<1 || seed<0 || seed+count>2**32){
  throw Error('Expected 1–30 teams, a positive run count, and a uint32 seed.');
}
const bucket=()=>({cards:0,sign:0,star:0,betterVersion:0,exchange:0,noLesson:0,blank:0,
  benchOnly:0,noVisibleGain:0,oneSkill:0,twoSkills:0,teachingPoints:0,
  lowCards:0,lowCardsWithLesson:0,starterOvrTotal:0});
const summary={all:bucket(),early:bucket(),middle:bucket(),late:bucket(),tower:bucket()};
for(let i=0;i<count;i++){
  let s=createGame('legendary',teams[i],seed+i);
  for(let run=0;run<runs;run++){
    while(s.phase!=='ended'){
      const tower=s.phase==='tower';
      s=command(s,'autoLineup',{mode:'overall'});
      s=command(s,'skip');
      s=command(s,'reward',{choice:'draw'});
      const card=s.pending[0];
      const ranked=[...s.roster].sort((a,b)=>b.ovr-a.ovr);
      const owned=ranked.find(p=>p.identityId===card.identityId);
      const ascending=[...s.roster].sort((a,b)=>a.ovr-b.ovr);
      const samePosition=ascending.filter(p=>p.pos===card.pos);
      const outgoing=samePosition[0]??ascending[0];
      const upgrade=!owned && (!samePosition.length || card.ovr>outgoing.ovr);
      const canStar=owned && owned.stars<5;
      const betterVersion=owned && owned.id!==card.id && card.ovr>owned.baseOvr;
      const candidates=s.roster.map(player=>{
        const lessons=exchangePreview(card,player);
        return {player,lessons,points:lessons.reduce((sum,l)=>sum+l.gain,0)};
      }).filter(x=>x.lessons.length).sort((a,b)=>b.points-a.points);
      const best=candidates[0];
      const action=upgrade?'sign':canStar?'star':betterVersion?'replace':best?'exchange':'pass';
      const stage=tower?'tower':s.games<=24?'early':s.games<=55?'middle':'late';
      const topEight=new Set(ranked.slice(0,8).map(p=>p.id));
      for(const row of [summary.all,summary[stage]]){
        row.cards++;row.starterOvrTotal+=ranked.slice(0,5).reduce((sum,p)=>sum+p.ovr,0)/5;
        if(action==='sign')row.sign++;
        if(action==='star')row.star++;
        if(action==='replace')row.betterVersion++;
        if(action==='pass')row.blank++;
        if(!best)row.noLesson++;
        if(best && !candidates.some(c=>topEight.has(c.player.id)))row.benchOnly++;
        if(best && !candidates.some(c=>c.lessons.some(l=>l.after>l.before)))row.noVisibleGain++;
        if(card.ovr<68){row.lowCards++;if(best)row.lowCardsWithLesson++;}
        if(action==='exchange'){
          row.exchange++;row.teachingPoints+=best.points;
          if(best.lessons.length===1)row.oneSkill++;else row.twoSkills++;
        }
      }
      s=command(s,'sign',{action,releaseId:outgoing.id,targetId:best?.player.id});
      if(action==='exchange'){
        const after=s.roster.find(p=>p.id===best.player.id);
        for(const [key,value] of Object.entries(after.attributes)){
          const lesson=best.lessons.find(l=>l.key===key);
          if(value!==(lesson?.after??best.player.attributes[key]))throw Error('Exchange preview mismatch: '+key);
        }
      }
    }
    if(run+1<runs){
      const carry=s.roster.map(p=>({p,preview:inheritancePreview(s,p.id)}))
        .sort((a,b)=>b.preview.ovr*(1-b.preview.retirementRisk)-a.preview.ovr*(1-a.preview.retirementRisk))[0].p;
      s=command(s,'inherit',{id:carry.id});
    }
  }
}
for(const row of Object.values(summary)){
  row.meanTopFive=row.cards?Number((row.starterOvrTotal/row.cards).toFixed(2)):null;
  row.teachingPoints=Number(row.teachingPoints.toFixed(2));
  delete row.starterOvrTotal;
}
console.log(JSON.stringify({teams:teams.slice(0,count),runs,seed,summary},null,2));
