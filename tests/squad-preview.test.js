import test from "node:test";
import assert from "node:assert/strict";
import {createGame,command} from "../src/game.js";
import {openingRecruitment,recoveryPreview} from "../src/squad-preview.js";
import {drawCost} from "../src/data.js";

test("opening-night depth and general draw budget reflect the current club",()=>{
  const state=createGame("career","ATL",808);
  state.coins=drawCost({machine:"general"},10)-1;
  state.roster=[{pos:"PG"},{pos:"C",injury:2}];
  const info=openingRecruitment(state);
  assert.equal(info.signed,2);
  assert.deepEqual(info.missing,["SG","SF","PF","C"]);
  assert.equal(info.tenPulls,0);
  assert.equal(info.singlePulls,Math.floor(state.coins/drawCost({machine:"general"})));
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
});
