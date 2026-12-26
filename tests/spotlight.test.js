import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {gameGoal,spotlight} from '../src/tower-goals.js';
import {exportSave,importSave} from '../src/storage.js';
import {autoAssignments} from '../src/roster-plan.js';

test('spotlight is opt-in, fixed per match and requires both the record and win',()=>{
  const s=createGame('legendary','DEN',119);
  s.identity={id:'towers',level:1};
  while(!spotlight(s))s.games++;
  const challenge=command(s,'spotlight',{selected:true});
  assert.equal(challenge.rng,s.rng);
  assert.deepEqual(gameGoal(s),gameGoal(command(challenge,'spotlight',{selected:false})));
  assert.deepEqual(gameGoal(importSave(exportSave(challenge))),spotlight(s));
  const m={score:[85,90],box:[[{reb:50,oreb:20,blk:6}],[{reb:28,oreb:8,blk:2}]]};
  assert.equal(gameGoal(challenge,m).hit,false);
  m.score.reverse();
  assert.equal(gameGoal(challenge,m).hit,true);
  m.box.reverse();
  assert.equal(gameGoal(challenge,m).hit,false);
});

test('two candidates cost stamps once or are free for a won challenge, survive reload and only one can sign',()=>{
  const s=command(createGame('legendary','DEN',224),'skip');
  for(const free of [true,false]){
    s.reward.goal={spotlight:true,hit:free};
    s.stamps=free?0:5;
    const first=command(s,'reward',{choice:'draw'});
    const second=command(first,'comparePick');
    assert.equal(second.stamps,free?0:1);
    assert.notEqual(first.pending[0].identityId,second.pending[0].identityId);
    const again=command(importSave(exportSave(second)),'comparePick');
    assert.equal(again.pending[0].id,first.pending[0].id);
    assert.equal(again.rng,second.rng);
    const signed=command(again,'sign',{action:'sign',releaseId:again.roster.at(-1).id,fitLineup:true});
    assert.equal(signed.pending.length,0);
    assert.ok(!signed.scoutPair);
    assert.throws(()=>command(signed,'comparePick'));
    assert.deepEqual(signed.rotationPlan,autoAssignments(signed,'tactical'));
  }
});

test('free reroll trades away the extra candidate without spending stamps',()=>{
  const s=command(createGame('legendary','DEN',224),'skip');
  s.reward.goal={spotlight:true,hit:true};
  s.stamps=0;
  const next=command(s,'refreshOffers');
  assert.equal(next.stamps,0);
  assert.throws(()=>command(next,'refreshOffers'));
  assert.ok(!command(next,'reward',{choice:'draw'}).scoutPair);
});

test('rival scouting discount is tied to a prior franchise loss in the rivalry stretch',()=>{
  const s=createGame('legendary','DEN',14);
  s.games=20;
  s.stamps=1;
  s.history=[{opponent:s.opponent,phase:'regular',won:false}];
  const paid=command(s,'scoutOpponent');
  assert.equal(paid.stamps,0);
  assert.throws(()=>command(paid,'scoutOpponent'));
  s.history[0].won=true;
  assert.throws(()=>command(s,'scoutOpponent'));
});
