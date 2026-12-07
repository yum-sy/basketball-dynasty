import test from 'node:test';
import assert from 'node:assert/strict';
import {scoutingDepth, coachPlan, scoutedGuard} from '../src/ai.js';

const lineup=['PG','SG','SF','PF','C'].map((pos,i)=>({
  id:'p'+i,pos,ovr:72,attributes:{threePoint:i===1?92:70,postScoring:i===4?90:65}
}));
const state=()=>({mode:'legendary',phase:'tower',floor:9,games:82,rng:1,
  tactics:{offense:'Five Out',defense:'3-2 Zone',outside:1,focusId:'ace'}});

test('scouting increases smoothly through regular games, tower entry and the final',()=>{
  const opening={...state(),phase:'regular',games:0};
  assert.equal(scoutingDepth(opening),0);
  assert.equal(scoutingDepth({...opening,games:34}),0);
  assert.equal(scoutingDepth({...state(),mode:'career'}),0);
  assert.equal(coachPlan(opening,lineup).closeOut,undefined);
  const stages=[...Array.from({length:82},(_,games)=>({...opening,games})),
    ...Array.from({length:15},(_,i)=>({...state(),floor:i+1}))];
  const depths=stages.map(scoutingDepth);
  for(let i=1;i<depths.length;i++){
    assert(depths[i]>=depths[i-1]);
    assert(depths[i]-depths[i-1]<.02);
  }
  assert.equal(depths.at(-1),1);
});

test('late scouts attack zone space and react to observed shots when the play call stays the same',()=>{
  const plan=coachPlan(state(),lineup);
  assert.equal(plan.offense,'Post Up');assert.equal(plan.focusId,'p4');
  assert(plan.closeOut);assert.equal(plan.defense,'3-2 Zone');
  const match={events:Array.from({length:12},()=>({side:0,type:'make',shotType:'inside',playerId:'actualScorer'}))};
  const s=state();s.tactics.defense='2-3 Zone';
  const changed=coachPlan(s,lineup,match);
  assert.equal(changed.offense,'Five Out');assert.equal(changed.focusId,'p1');
  assert.equal(changed.defense,'2-3 Zone');assert.equal(changed.primaryThreat,'actualScorer');
  assert(!changed.closeOut);
});

test('primary defender assignment uses on-court personnel and keeps five distinct matchups',()=>{
  const defenders=lineup.map((p,i)=>({...p,id:'d'+i,attributes:{perimeterDefense:i===1?95:66}}));
  const before=structuredClone(defenders);
  const assignments=lineup.map((p,i)=>scoutedGuard(defenders,lineup,i,'p0'));
  assert.equal(assignments[0].id,'d1');assert.equal(assignments[1].id,'d0');
  assert.equal(new Set(assignments).size,5);assert.deepEqual(defenders,before);
  assert.equal(scoutedGuard(defenders,lineup,0,'bench'),defenders[0]);
});

test('identical rosters face a gradual mix of tactical reads at the old difficulty boundaries',()=>{
  const reads=stage=>Array.from({length:512},(_,i)=>
    coachPlan({...state(),...stage,rng:Math.imul(i+1,2654435761)>>>0},lineup).closeOut===true
  );
  for(const [first,second] of [
    [{phase:'regular',games:54},{phase:'regular',games:55}],
    [{phase:'tower',floor:4},{phase:'tower',floor:5}]
  ]){
    const before=reads(first),after=reads(second);
    const changes=before.filter((value,i)=>value!==after[i]).length;
    assert(changes>0 && changes<20);
  }
  assert.deepEqual(reads({phase:'regular',games:81}),reads({phase:'tower',floor:1}));
});
