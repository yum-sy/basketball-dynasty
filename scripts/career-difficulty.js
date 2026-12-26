// Compare the four selectable coaching levels with identical recruitment and team seeds.
import {command,createGame} from '../src/game.js';
import {openingClass} from '../src/opening-class.js';
import {teams} from '../src/data.js';

// Example: OPENING=draft20 LEVEL=Normal node scripts/career-difficulty.js 31000 61000
const opening=process.env.OPENING??'overall';
if(!['overall','draft20','draft30','first12','deep'].includes(opening))throw Error('Unknown opening strategy');
const all=['Easy','Normal','Hard','Legendary'];
const levels=process.env.LEVEL?[process.env.LEVEL]:all;
if(!levels.every(level=>all.includes(level)))throw Error('Unknown difficulty');
const seeds=process.argv.length>2?process.argv.slice(2).map(Number):[31000,61000,91000];
if(seeds.some(n=>!Number.isSafeInteger(n)||n<0||n+teams.length>2**32))throw Error('Expected uint32 starting seeds.');

function openCareer(team,seed,difficulty){
  let state=createGame('career',team,seed,difficulty);
  for(let batch=0;batch<(opening==='draft20'?2:3);batch++){
    state=command(state,'draw',{machine:'general',count:10});
    if(opening.startsWith('draft')){
      state=openingClass(state).next;
      continue;
    }
    while(state.pending.length){
      const pick=state.pending[0];
      const owned=state.roster.find(p=>p.identityId===pick.identityId);
      const weak=state.roster.toSorted((a,b)=>a.ovr-b.ovr)[0];
      let action='pass';
      if(owned && owned.stars<5)action='star';
      else if(!owned && (state.roster.length<12 || (opening!=='first12' && pick.ovr>weak.ovr)))action='sign';
      state=command(state,'sign',{action,releaseId:weak?.id});
    }
  }
  if(opening==='first12')return state;
  state=command(state,'autoLineup',{mode:'balanced'});
  return opening==='deep'?command(state,'rotationStrategy',{strategy:'deep'}):state;
}

for(const seed of seeds){
  for(const difficulty of levels){
    let games=0,wins=0,margin=0,playoffs=0;
    for(const [i,team] of teams.entries()){
      let state=openCareer(team,seed+i,difficulty);
      while(state.phase==='regular'){
        state=command(state,'skip');
        const [home,away]=state.lastMatch.score;
        margin+=home-away;
        games++;
        if(state.event)state=command(state,'event',{choice:'pass'});
      }
      wins+=state.wins;
      if(state.phase==='playoffs')playoffs++;
    }
    console.log(JSON.stringify({seed,difficulty,games,wins,margin,playoffs,...(opening==='overall'?{}:{opening})}));
  }
}
