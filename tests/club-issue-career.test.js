import test from "node:test";
import assert from "node:assert/strict";
import {createGame,command} from "../src/game.js";
import {exportSave,importSave} from "../src/storage.js";
import {assemble} from "../src/league.js";
import {getClubIssue} from "../src/club-issues.js";

// Play one season through the same commands used by the coach's desk.
test("career issues allow skipping and keep a selected response through the next game",()=>{
  let state=createGame("career","BOS",13917);
  state.roster=assemble(state,state.team,state.season);
  let offered=0,settled=0;
  while(state.phase==="regular"){
    const offer=getClubIssue(state);
    if(offer){
      offered++;
      if(offered%2===0){
        const choice=offer.choices[settled%offer.choices.length].id;
        const previous=state;
        state=command(state,"clubIssue",{id:offer.id,choice});
        assert.ok(!getClubIssue(previous).response);
        state=importSave(exportSave(state));
        assert.ok(getClubIssue(state).response);
        assert.throws(()=>command(state,"clubIssue",{id:offer.id,choice}));
        state=command(state,"startMatch");
        assert.throws(()=>command(state,"clubIssue",{id:offer.id,choice}));
        state=command(state,"skip");
        assert.equal(state.clubIssues.lastResult.game,state.history.length);
        settled++;
        continue;
      }
    }
    state=command(state,"skip");
  }
  assert.ok(offered>=2);
  assert.ok(settled>0);
});

test("a players-only meeting uses the actual losing margin and an active veteran",async()=>{
  const {addLockerRoomIssue}=await import("../src/locker-room-issues.js");
  const state={history:[{score:[95,113],won:false}]};
  const rookie={id:"new",age:20},vet={id:"captain",age:31},offers=[];
  const add=(...args)=>offers.push(args);
  addLockerRoomIssue(state,[rookie],add);
  assert.equal(offers.length,0);
  addLockerRoomIssue(state,[rookie,vet],add);
  const [[kind,,detail,choices,player]]=offers;
  assert.equal(kind,"lockerRoomMeeting");
  assert.ok(detail.ko.includes("95–113"));
  assert.equal(player,vet);
  assert.equal(choices.length,2);
  state.history[0].score=[96,113];
  addLockerRoomIssue(state,[vet],add);
  assert.equal(offers.length,1);
});
