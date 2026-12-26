import assert from 'node:assert/strict';
import test from 'node:test';
import {command,createGame,rewardOffers} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';
import {applyTrialShift,reconcileRoleTrial,trialKeepOptions} from '../src/role-trial.js';
import {planClip} from '../src/watch-playback.js';

function trialFixture(seed=81) {
  const fresh=createGame('legendary','BOS',seed);
  const id=fresh.roster[8].id,partnerId=fresh.roster[0].id;
  return {fresh,id,partnerId,state:command(fresh,'roleTrial',{action:'start',id,partnerId})};
}
const takeReward=s=>command(s,'reward',{choice:rewardOffers(s.reward).find(choice=>!choice.endsWith('Draw'))});

test('three played games produce actual box scores, shared minutes and a reusable chosen shift',()=>{
  const {fresh,id,partnerId,state}=trialFixture();
  assert.equal(fresh.rng,state.rng);
  assert.deepEqual(fresh.roster,state.roster);
  let s=state;
  const second=s.roster[1].id;
  for(let i=0;i<3;i++){
    if(i===1)s=command(s,'roleTrial',{action:'pair',partnerId:second});
    s=command(s,'skip');
    const m=s.lastMatch, report=s.roleTrial.games.at(-1), row=m.box[0][id];
    assert.deepEqual(m.roleTrialResult,report);
    assert.equal(report.seconds,row.seconds);
    assert.equal(report.threeAtt,row.threeAtt);
    assert.equal(report.threeMade,row.threeMade);
    const shared=m.events.filter(e=>[id,report.partnerId].every(p=>e.court.active[0].includes(p)));
    assert.equal(report.pairSeconds,shared.reduce((total,e)=>total+e.court.elapsed,0));
    assert(report.pairSeconds>0);
    assert.equal(report.pairAstThrees,shared.filter(e=>e.side===0 && e.playerId===id &&
      e.shotType==='threePoint' && (e.type==='make' || e.court.andOne) && e.assistId===report.partnerId).length);
    s=takeReward(s);
  }
  assert.equal(s.roleTrial.games.length,3);
  assert.deepEqual(trialKeepOptions(s).map(p=>p.id),[second,partnerId]);
  assert.throws(()=>command(s,'roleTrial',{action:'keep',partnerId:s.roster[2].id}));
  const kept=command(s,'roleTrial',{action:'keep',partnerId});
  assert.equal(kept.roleTrial,undefined);
  const resumed=command(kept,'startMatch');
  assert.deepEqual(resumed.match.roleShift,{id,partnerId,trial:false});
  const normal=command(command(kept,'roleTrial',{action:'clearRotation'}),'startMatch');
  assert.equal(normal.match.roleShift,undefined);
  const next=command({...kept,phase:'ended',reason:'towerLoss',reward:null},'inherit');
  assert.equal(next.roleTrial,undefined);
  assert.equal(next.roleRotation,undefined);
});

test('a missed trial shot plays in detail across all modes and preserves the skipped score',()=>{
  const {id,state}=trialFixture(82); // Seed 82 yields a missed trial three with the new post entries.
  const s=takeReward(command(state,'skip'));
  const start=command(s,'startMatch'), expected=command(start,'skip').lastMatch;
  const mid=command(start,'step',{count:45});
  const restored=command(importSave(exportSave(mid)),'skip').lastMatch;
  assert.deepEqual(restored.roleTrialResult,expected.roleTrialResult);
  assert.deepEqual(restored.score,expected.score);
  const first=expected.events.find(e=>e.highlights?.some(h=>h.kind==='trialThree'));
  assert(first && first.playerId===id && first.type==='miss');
  for(const mode of ['FAST','SMART','CLUTCH']){
    let game=start,through=0,saw=false;
    while(game.match){
      const clip=planClip(game,mode,through);
      through=clip.through;game=clip.next;
      if(clip.event.quarter===first.quarter && clip.event.clock===first.clock){
        assert(clip.detailed);
        assert.equal(clip.highlight.kind,'trialThree');
        saw=true;
      }
    }
    assert(saw);
    assert.deepEqual(game.lastMatch.score,expected.score);
  }
});

test('pending trial survives an older player-card ID, injured subjects pause and lost partners detach',()=>{
  const {id,partnerId,state}=trialFixture();
  const trial=state.roleTrial;
  state.roster.find(p=>p.id===id).id='different-season';
  state.roster=state.roster.filter(p=>p.id!==partnerId);
  reconcileRoleTrial(state);
  assert.equal(trial.id,'different-season');assert.equal(trial.partnerId,null);
  state.roster.find(p=>p.id===trial.id).injury=12;
  const match=command(state,'skip');
  assert.equal(match.roleTrial.games.length,0);
  assert.equal(match.lastMatch.roleTrialResult,undefined);
  state.roster=state.roster.filter(p=>p.id!==trial.id);
  reconcileRoleTrial(state);
  assert.equal(state.roleTrial,undefined);
});

test('trial substitution respects an unavailable shooter and never duplicates the pair',()=>{
  const {id,partnerId,state}=trialFixture();
  const m=command(state,'startMatch').match;
  m.clock=310;
  const pool=m.sides[0];
  const group=pool.filter(p=>p.id!==id).slice(0,5);
  assert(group.some(p=>p.id===partnerId));
  const healthy=[...group];
  applyTrialShift(m,group,pool.filter(p=>p.id!==id));
  assert.deepEqual(group,healthy);
  applyTrialShift(m,group,pool);
  assert(group.some(p=>p.id===id) && group.some(p=>p.id===partnerId));
  assert.equal(new Set(group.map(p=>p.id)).size,5);
});

test('keep options aggregate actual overlap and only the tested partner’s assists across card versions',()=>{
  const s={roster:[
    {id:'guard-new',identityId:'guard',name:'Guard'},
    {id:'wing',identityId:'wing',name:'Wing'},
  ],roleTrial:{games:[
    {partnerId:'guard-old',partnerIdentity:'guard',pairSeconds:360,pairAstThrees:2,assistedThrees:5},
    {partnerId:'wing',pairSeconds:420,pairAstThrees:0,assistedThrees:1},
    {partnerId:'guard-new',partnerIdentity:'guard',pairSeconds:240,pairAstThrees:1,assistedThrees:2},
  ]}};
  assert.deepEqual(trialKeepOptions(s),[
    {id:'guard-new',name:'Guard',games:2,pairSeconds:600,pairAstThrees:3},
    {id:'wing',name:'Wing',games:1,pairSeconds:420,pairAstThrees:0},
  ]);
  s.roleTrial.games[2].pairSeconds=0;
  s.roster.pop();
  assert.deepEqual(trialKeepOptions(s),[
    {id:'guard-new',name:'Guard',games:1,pairSeconds:360,pairAstThrees:2},
  ]);
});
