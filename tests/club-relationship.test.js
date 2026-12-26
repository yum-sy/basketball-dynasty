import assert from "node:assert/strict";
import test from "node:test";
import {getRelationship,respondToRelationship,settleRelationship} from "../src/club-relationship.js";

const p={id:"card",identityId:"person",name:"Player",age:30,joinedAtGame:0,years:2,morale:70};
const create=()=>({mode:"career",phase:"regular",season:2020,games:0,history:[],roster:[{...p}]});
test("new signing discussion is optional, once per encounter, with no repeated morale farm",()=>{
  const s=create();
  assert.equal(getRelationship(s).kind,"arrival");
  respondToRelationship(s,{playerId:"card",choice:"talk"});
  assert.equal(s.roster[0].morale,71);
  assert.throws(()=>respondToRelationship(s,{playerId:"card",choice:"talk"}));
  s.history.push({});
  settleRelationship(s,{});
  assert.equal(getRelationship(s),null);
});
test("minute commitments use real floor seconds, honor a card swap, and excuse unavailable players",()=>{
  for(const [seconds,injury,outcome,morale] of [[719,0,"missed",68],[720,0,"kept",73],[0,2,"excused",70]]){
    const s=create();
    respondToRelationship(s,{playerId:"card",choice:"trust"});
    s.history.push({});
    s.roster[0].id="new-card";
    const live={...s.roster[0],injury};
    settleRelationship(s,{sides:[[live],[]],box:[{[live.id]:{seconds}},{}]});
    assert.equal(s.relationships.lastResult.outcome,outcome);
    assert.equal(s.roster[0].morale,morale);
  }
});
test("minutes compare the last game to earlier appearances; expiring contracts surface late in the season",()=>{
  const s=create();s.roster[0].joinedAtGame=undefined;
  s.seasonRecords={person:{games:4,seconds:60*76}};
  s.lastMatch={box:[{card:{seconds:60*10}}]};
  assert.deepEqual([getRelationship(s).kind,getRelationship(s).usualMinutes],["minutes",22]);
  s.games=24;s.roster[0].years=1;
  assert.equal(getRelationship(s).kind,"renewal");
  s.mode="legendary";assert.equal(getRelationship(s),null);
});

test("three contrasting last games create distinct commitments, settled against actual opportunity",()=>{
  const cases=[
    {line:{seconds:35*60,pts:14},fatigue:61,kind:"workload",result:{seconds:24*60+1},outcome:"missed"},
    {line:{seconds:20*60,threeAtt:6,threeMade:1},kind:"coldShot",result:{seconds:820,threeAtt:3,threeMade:0},outcome:"kept"},
    {line:{seconds:19*60,pts:14},kind:"benchBreak",result:{seconds:15*60+59},outcome:"missed"}
  ];
  for(const {line,fatigue,kind,result,outcome} of cases){
    const s=create();s.games=6;s.history=[{season:s.season}];
    delete s.roster[0].joinedAtGame;
    s.roster[0].fatigue=fatigue??0;
    s.lastMatch={box:[{card:line}],starters:[["other"]]};
    assert.equal(getRelationship(s).kind,kind);
    respondToRelationship(s,{playerId:"card",choice:"trust"});
    s.history.push({season:s.season});
    settleRelationship(s,{sides:[s.roster],box:[{card:result}]});
    assert.equal(s.relationships.lastResult.outcome,outcome);
  }
});
test("already-addressed player situations cannot hide another eligible concern",()=>{
  const s=create();s.games=25;s.roster[0].years=1;
  s.relationships={lastGame:-5,seen:{person:{arrival:2020,renewal:2020}}};
  s.lastMatch={box:[{card:{seconds:1140,threeAtt:6,threeMade:0}}]};
  assert.equal(getRelationship(s).kind,"coldShot");
});

test("signings ask for minutes based on their role and keep the terms when the coach edits the rotation",()=>{
  const s=create();
  s.roster[0].minutes=31;
  for(let i=1;i<12;i++)s.roster.push({id:'x'+i,identityId:'other'+i,age:20,years:1});
  assert.equal(getRelationship(s).promise.target,34);
  respondToRelationship(s,{playerId:p.id,choice:"trust"});
  s.roster[0].minutes=36;
  assert.equal(getRelationship(s).promise.target,34);
  settleRelationship(s,{sides:[s.roster,[]],box:[{card:{seconds:32*60}}]});
  assert.equal(s.relationships.lastResult.outcome,"missed");
  delete s.relationships;
  s.roster[0].minutes=11;
  assert.equal(getRelationship(s).promise.target,16);
  s.roster.length=5;
  assert.equal(getRelationship(s),null);
});
