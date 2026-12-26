// Matched starting seeds. Both groups accept the same *type* of growth rewards,
// draft the best pre-edit identity, and keep that philosophy in the second half.
// Only the second group accepts the suggested tactical and rotation edits.
import {createGame,command} from '../src/game.js';
import {teams} from '../src/data.js';
import {draftOptions} from '../src/run-plan.js';
import {identityFit} from '../src/identity.js';
import {identityPlan,identityUsage} from '../src/identity-plan.js';
import {exportSave,importSave} from '../src/storage.js';
import assert from 'node:assert/strict';
const first=12345;
for(const accept of [false,true]){
  const groups={};
  let clears=0,entries=0,changes=0;
  for(const [i,team] of teams.entries()){
    let s=createGame('legendary',team,first+i);
    while(s.phase!=='ended'){
      const opts=draftOptions(s);
      if(opts.length){
        const id=s.identity?.id??opts.sort((a,b)=>identityFit(s,b)-identityFit(s,a))[0];
        s=command(s,'chooseIdentity',{id});
        if(accept){
          const plan=identityPlan(s,id);
          if(plan?.after>plan?.before){s=plan.next;changes++;}
        }
      }
      if(s.towerEntry&&!s.towerEntry.seen){
        assert.equal(s.games,82);
        s=command(importSave(exportSave(s)),'enterTower');
        entries++;
      }
      const key=s.phase==='tower'?s.floor<=5?'tower1_5':s.floor<=10?'tower6_10':'tower11_15':
        s.games<5?'opening':s.games<41?'first':'second';
      const bucket=groups[key]??={games:0,wins:0,active:0,total:0};
      s=command(s,'skip');
      const game=s.history.at(-1),usage=identityUsage(s.lastMatch);
      bucket.games++;bucket.wins+=Number(game.won);
      if(usage){bucket.active+=usage.active;bucket.total+=usage.total;}
      if(s.phase==='ended')break;
      const choice=['teamPractice','prospectCamp','growth','tactics','recover','heal'].find(k=>s.reward.offers.includes(k));
      s=command(s,'reward',{choice});
    }
    clears+=Number(s.reason==='clear');
  }
  assert.equal(entries,teams.length);
  console.log(JSON.stringify({accept,first,changes,entries,clears,groups}));
}
