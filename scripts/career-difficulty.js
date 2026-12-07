// Compare the four selectable coaching levels with identical recruitment and team seeds.
import {command,createGame} from '../src/game.js';
import {teams} from '../src/data.js';

const levels=['Easy','Normal','Hard','Legendary'];
const seeds=process.argv.length>2?process.argv.slice(2).map(Number):[31000,61000,91000];
if(seeds.some(n=>!Number.isSafeInteger(n)||n<0||n+teams.length>2**32))throw Error('Expected uint32 starting seeds.');

function openCareer(team,seed,difficulty){
  let state=createGame('career',team,seed,difficulty);
  for(let batch=0;batch<3;batch++){
    state=command(state,'draw',{machine:'general',count:10});
    while(state.pending.length){
      const pick=state.pending[0];
      const owned=state.roster.find(p=>p.identityId===pick.identityId);
      const weak=state.roster.toSorted((a,b)=>a.ovr-b.ovr)[0];
      let action='pass';
      if(owned && owned.stars<5)action='star';
      else if(!owned && (state.roster.length<12 || pick.ovr>weak.ovr))action='sign';
      state=command(state,'sign',{action,releaseId:weak?.id});
    }
  }
  return command(state,'autoLineup',{mode:'balanced'});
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
    console.log(JSON.stringify({seed,difficulty,games,wins,margin,playoffs}));
  }
}
