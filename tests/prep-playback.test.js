import assert from 'node:assert/strict';
import test from 'node:test';
import {command,createGame,rewardOffers} from '../src/game.js';
import {matchBrief} from '../src/match-prep.js';
import {planClip} from '../src/watch-playback.js';
import {exportSave,importSave} from '../src/storage.js';

// Reconstruct the deployment from the possession log without using the recap.
// The timestamps used by the opening-shift rules refer to the *start* of a play.
const inStint=e=>e.quarter===1 && e.clock+e.court.elapsed<=630 && e.clock+e.court.elapsed>480;
const sum=(events,read)=>events.reduce((total,e)=>total+read(e),0);
const made=e=>e.type==='make' || e.court.andOne;
const attempt=e=>made(e) || ['miss','block','teamBoard','offReb'].includes(e.type);
const cueNames={security:'prepSecurity',spacing:'prepSpacing',inside:'prepInside',spark:'prepSpark'};

function preparedFixture(plan) {
  // Game numbers move as tactics and cooldowns change. Find the first
  // matching real report without modifying possession or fatigue history.
  let state=createGame('legendary','BOS',plan==='spacing'?2:1);
  for(let i=0;i<41 && matchBrief(state).plan!==plan;i++){
    state=command(state,'skip');
    const choice=rewardOffers(state.reward).find(type=>!type.endsWith('Draw'));
    state=command(state,'reward',{choice});
  }
  const brief=matchBrief(state);
  assert.equal(brief.plan,plan);
  const prepared=command(state,'prepareMatch',{selected:true});
  assert.equal(prepared.rng,state.rng);
  return command(importSave(exportSave(prepared)),'startMatch');
}

for(const [plan,kind] of Object.entries(cueNames)){
  test(plan+' deployment, recap and playback agree on the same on-court shift',()=>{
    const start=preparedFixture(plan);
    const finished=command(start,'skip');
    const m=finished.lastMatch, r=m.prepResult;
    assert.equal(finished.history.at(-1).opponentYear,start.opponentYear);
    const stint=m.events.filter(e=>inStint(e) && e.court.active[0].includes(r.playerId));
    assert(stint.length);
    assert.equal(r.seconds,sum(stint,e=>e.court.elapsed));
    if(plan==='security'){
      const attack=stint.filter(e=>e.side===0);
      assert.equal(r.teamTov,attack.filter(e=>['steal','clock','offFoul','turnover'].includes(e.type)).length);
      assert.equal(r.offensivePlays,attack.length);
    }else if(plan==='spacing'){
      const threes=stint.filter(e=>e.side===0 && e.playerId===r.playerId && e.shotType==='threePoint');
      assert.equal(r.threeAtt,threes.filter(attempt).length);
      assert.equal(r.threeMade,threes.filter(made).length);
    }else if(plan==='inside'){
      const twos=stint.filter(e=>e.side===0 && e.playerId===r.playerId && e.shotType!=='threePoint');
      assert.equal(r.twoAtt,twos.filter(attempt).length);
      assert.equal(r.twoMade,twos.filter(made).length);
    }else{
      assert.equal(r.restSeconds,sum(stint.filter(e=>!e.court.active[0].includes(r.restId)),e=>e.court.elapsed));
      assert.equal(r.points,sum(stint.filter(e=>e.side===0 && e.playerId===r.playerId),e=>e.points));
    }
    const marked=m.events.filter(e=>e.court.prepMoment===plan);
    assert.equal(marked.length,1);
    const index=m.events.indexOf(marked[0]);
    assert(stint.includes(marked[0]));
    for(const mode of ['FAST','SMART','CLUTCH']){
      let state=start,through=0,clip;
      do {
        clip=planClip(state,mode,through);
        through=clip.through;state=clip.next;
      }while(clip.index<index+1);
      assert.equal(clip.index,index+1);
      assert.equal(clip.detailed,true);
      assert.equal(clip.highlight.kind,kind);
      assert.equal(clip.highlight.playerId,r.playerId);
      assert.deepEqual(command(state,'skip').lastMatch.score,m.score);
    }
  });
}

test('a live coach call overrides the prepared opening offense without adding a shot bonus',()=>{
  const start=preparedFixture('spacing');
  let pending=start;
  while(pending.match.clock>625 || pending.match.ball!==0 || !pending.match.active[0].includes(start.match.prep.playerId))
    pending=command(pending,'step');
  assert.equal(pending.match.quarter,1);
  assert(pending.match.clock>480);
  const directed=command(command(pending,'callPlay',{side:0,tactic:'Post Up'}),'step');
  assert.equal(directed.match.last.court.offense,'Post Up');
  assert.equal(directed.match.last.court.prepFocus,undefined);
  const passive=command(pending,'step');
  assert.equal(passive.match.last.court.prepFocus,start.match.prep.playerId);
  assert.equal(passive.match.last.court.instruction,undefined);
});
