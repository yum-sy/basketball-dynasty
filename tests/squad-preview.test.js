import test from "node:test";
import assert from "node:assert/strict";
import {createGame,command} from "../src/game.js";
import {openingRecruitment,recoveryPreview} from "../src/squad-preview.js";
import {exportSave,importSave} from "../src/storage.js";
import {drawCost} from "../src/data.js";

test("opening-night depth and general draw budget reflect the current club",()=>{
  const state=createGame("career","ATL",808);
  state.coins=drawCost({machine:"general"},10)-1;
  state.roster=[{pos:"PG"},{pos:"C",injury:2}];
  const info=openingRecruitment(state);
  assert.equal(info.signed,2);
  assert.equal(info.openStarterSpots,4);
  assert.equal(info.openRosterSpots,10);
  assert.deepEqual(info.missing,["SG","SF","PF","C"]);
  assert.equal(info.drawNow,1);
  state.coins=0;
  assert.equal(openingRecruitment(state).drawNow,0);
  state.coins=drawCost({machine:"general"},10);
  assert.equal(openingRecruitment(state).drawNow,10);
  state.roster=Array.from({length:12},(_,i)=>({pos:["PG","SG","SF","PF","C"][i%5]}));
  const full=openingRecruitment(state);
  assert.equal(full.openStarterSpots,0);
  assert.equal(full.openRosterSpots,0);
  assert.deepEqual(full.missing,[]);
});

test("recovery preview matches applied reward without modifying an injury record",()=>{
  const state=command(createGame("legendary","ATL",88),"skip");
  state.reward.offers=["recover","tactics"];
  for(const p of state.roster){p.fatigue=0;p.injury=0;p.health.daysRemaining=0;p.health.kind=null;}
  const [tired,injured]=state.roster;
  tired.fatigue=69;injured.fatigue=3;injured.injury=1;injured.health.daysRemaining=1;injured.health.kind="moderate";
  const before=structuredClone(state);
  const preview=recoveryPreview(state);
  assert.deepEqual(state,before);
  const next=command(state,"reward",{choice:"recover"});
  assert.equal(preview.mostTired.name,tired.name);
  assert.equal(preview.mostTired.after,next.roster.find(p=>p.id===tired.id).fatigue);
  assert.equal(preview.lessTired,2);
  assert.equal(preview.days,1);
  assert.equal(preview.returning,1);
  assert.equal(next.roster.find(p=>p.id===injured.id).injury,0);
  assert.deepEqual(next.lastTeamRecovery,preview);
  const saved=importSave(exportSave(next));
  assert.deepEqual(saved.lastTeamRecovery,preview);
  assert.equal(command(saved,"startMatch").lastTeamRecovery,undefined);
});


test("team recovery reports real days for legacy injuries and already-rested rosters",()=>{
  const s=command(createGame("legendary","BOS",41),"skip");
  s.reward.offers=["recover","tactics"];
  for(const p of s.roster){p.fatigue=0;p.stress=0;p.injury=0;p.health.daysRemaining=0;p.health.kind=null;}
  const zero=command(s,"reward",{choice:"recover"}).lastTeamRecovery;
  assert.equal(zero.lessTired+zero.healing+zero.lessStressed,0);
  s.roster[0].injury=4;
  const healed=command(s,"reward",{choice:"recover"});
  assert.equal(healed.lastTeamRecovery.days,6);
  assert.equal(healed.lastTeamRecovery.healing,1);
  assert.equal(healed.lastTeamRecovery.returning,0);
  assert.equal(healed.roster[0].injury,1);
});
