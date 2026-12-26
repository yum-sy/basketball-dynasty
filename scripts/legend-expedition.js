// Reproduce a full climb with the same deterministic non-draw policy each game.
import {createGame,command} from '../src/game.js';
import {draftOptions} from '../src/run-plan.js';
import {identityFit} from '../src/identity.js';
import {teams} from '../src/data.js';
import {exportSave,importSave} from '../src/storage.js';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
for(let i=0;i<Number(process.argv[2]??30);i++){
 let s=createGame('legendary',teams[i%teams.length],12345+i);
 while(s.phase!=='ended'){
   s=command(s,'autoLineup',{mode:'overall'});
   const ids=draftOptions(s);
   if(ids.length){
     const id=s.identity?.id??ids.sort((a,b)=>identityFit(s,b)-identityFit(s,a))[0];
     s=command(s,'chooseIdentity',{id});
   }
   if(s.towerEntry && !s.towerEntry.seen)s=command(s,'enterTower');
   s=command(s,'skip');
   if(s.reason==='clear' && process.env.CLEAR_SAVE)writeFileSync(process.env.CLEAR_SAVE,exportSave(s));
   const choice=['teamPractice','tactics','prospectCamp','growth','recover','heal'].find(x=>s.reward.offers.includes(x));
   s=command(s,'reward',{choice});
 }
 console.log(s.team,s.wins,s.identity.id,s.towerEntry.floor,s.floor,s.reason);
 const next=command(importSave(exportSave(s)),'inherit',{id:s.roster[0].id});
 assert.equal(next.seasons.at(-1).lastDuel.team,s.lastMatch.opponent);
 assert.equal(next.identity,undefined);
 if(s.reason==='clear')break;
}
