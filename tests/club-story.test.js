import assert from "node:assert/strict";
import test from "node:test";
import {addClubFollowups} from "../src/club-story.js";

const player={id:"new-card",identityId:"same-person",name:"Test Player"};
function state(kind,choiceId,outcome,home=true) {
  return {history:Array(15),season:2021,home,roster:[{...player}],
    clubIssues:{history:[{kind,choiceId,outcome,game:12,season:2021,identityId:player.identityId}]}};
}
function offers(s) {
  const result=[];
  addClubFollowups(s,(kind,title,detail,choices,player,evidence)=>result.push({kind,title,detail,choices,player,evidence}));
  return result;
}

test("both promise outcomes and original choices carry into the follow-up copy and actual decision",()=>{
  for(const [kind,id,follow] of [["secondChances","shift","minutesDebrief"],["milestone","looks","shotDebrief"]]){
    const kept=offers(state(kind,id,"kept"))[0],missed=offers(state(kind,id,"missed"))[0];
    assert.equal(kept.kind,follow);assert.equal(missed.kind,follow);
    assert.notDeepEqual(kept.choices.map(c=>c.id),missed.choices.map(c=>c.id));
    assert.deepEqual(kept.evidence,{parentKind:kind,parentGame:12});
    assert.equal(kept.player.id,"new-card");
    assert.deepEqual(offers(state(kind,id,"excused")),[]);
    assert.deepEqual(offers(state(kind,"rotation","completed")),[]);
  }
});

test("an ineligible, missing or unnamed player is not used as a substitute for the original",()=>{
  for(const invalid of [{identityId:"other"},{injury:1},{temporary:true},{emergency:true}]){
    const s=state("pressTurnovers","coach","completed");Object.assign(s.roster[0],invalid);
    assert.deepEqual(offers(s),[]);
  }
  const legacy=state("milestone","looks","kept");delete legacy.clubIssues.history[0].identityId;
  assert.deepEqual(offers(legacy),[]);
});

test("two media histories give different context, civic and travel branches honor venue and prior choice",()=>{
  const coach=offers(state("pressTurnovers","coach","completed"))[0];
  const joint=offers(state("pressTurnovers","together","completed"))[0];
  assert.equal(coach.kind,"mediaBoundary");assert.notEqual(coach.detail.ko,joint.detail.ko);
  assert.notDeepEqual(coach.choices.map(c=>c.id),joint.choices.map(c=>c.id));
  for(const [kind,follow,ids,home] of [
    ["arenaAccess","accessibleArrival",["guides","preview"],true],
    ["familyTravel","travelRoutine",["travel","local"],false],
  ]){
    const [a,b]=ids.map(id=>offers(state(kind,id,"completed",home))[0]);
    assert.equal(a.kind,follow);assert.equal(b.kind,follow);
    assert.notDeepEqual(a.choices.map(c=>c.id),b.choices.map(c=>c.id));
    assert.equal(a.player,undefined);
    assert.deepEqual(offers(state(kind,ids[0],"completed",!home)),[]);
  }
});

test("offers are read-only, newest first, season-bound, time-limited and never branch recursively",()=>{
  const s=state("secondChances","shift","kept");
  const parent=s.clubIssues.history[0];
  s.clubIssues.history.push({...parent,kind:"arenaAccess",choiceId:"preview",outcome:"completed",game:14});
  const initial=structuredClone(s);
  assert.deepEqual(offers(s).map(o=>o.kind),["accessibleArrival","minutesDebrief"]);
  assert.deepEqual(s,initial);
  s.clubIssues.seen={accessibleArrival:s.season};
  assert.deepEqual(offers(s).map(o=>o.kind),["minutesDebrief"]);
  for(const entry of [
    {...parent,game:15},{...parent,game:16},{...parent,game:6},{...parent,season:2020},
    {...parent,kind:"minutesDebrief"},{...parent,game:null},{...parent,choiceId:undefined}
  ]){
    s.clubIssues.history=[entry];assert.deepEqual(offers(s),[]);
  }
  for(const game of [7,14]){
    s.clubIssues.history=[{...parent,game}];assert.equal(offers(s).length,1);
  }
});

test("each branch exposes exactly two bilingual, priced options supported by issue settlement",()=>{
  for(const [kind,id,outcome,home] of [
    ["secondChances","shift","kept"],["secondChances","shift","missed"],["milestone","looks","kept"],
    ["milestone","looks","missed"],["pressTurnovers","together","completed"],
    ["arenaAccess","guides","completed",true],["arenaAccess","preview","completed",true],
    ["familyTravel","local","completed",false],["familyTravel","travel","completed",false],
  ]){
    const {title,detail,choices}=offers(state(kind,id,outcome,home))[0];
    assert.equal(choices.length,2);
    for(const pair of [title,detail,...choices.flatMap(c=>[c.label,c.detail])]){
      assert.ok(/[가-힣]/.test(pair.ko));assert.ok(pair.en.length);assert.doesNotMatch(pair.en,/[가-힣]/);
    }
    assert.equal(new Set(choices.map(c=>c.id)).size,2);
    for(const c of choices){
      assert.ok(["minutes","community","teamMargin","travel"].includes(c.review));
      assert.ok(Object.keys(c.effects).length);
    }
  }
});
