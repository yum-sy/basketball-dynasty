import test from "node:test";
import assert from "node:assert/strict";
import {allStarBreakReport,recordHalfGame} from "../src/all-star-break.js";
import {createGame,command} from "../src/game.js";
import {assemble} from "../src/league.js";
import {exportSave,importSave} from "../src/storage.js";

const lineup=()=>Array.from({length:10},(_,i)=>({pos:["PG","SG","SF","PF","C"][i%5]}));
const snapshot=()=>({season:2020,games:0,mode:"career",phase:"regular",roster:lineup(),history:[]});
const box=(us,them)=>({box:[{a:{reb:40,tov:10,threeMade:8,threeAtt:20,...us}},
  {b:{reb:40,tov:10,threeMade:8,threeAtt:20,...them}}]});

test("the entire real first half counts, including weighted shooting volume",()=>{
  const s=snapshot();
  for(let i=0;i<15;i++){
    const game=i<14?box({threeMade:3,threeAtt:10},{threeMade:4,threeAtt:10}):box({threeMade:20,threeAtt:40},{threeMade:10,threeAtt:40});
    recordHalfGame(s,game);recordHalfGame(s,game);s.games++;
  }
  const r=allStarBreakReport(s);
  assert.equal(r.sampleGames,15);assert.equal(r.kind,"keep");
  assert.equal(r.comparisonKind,"perimeter");assert.equal(r.own,34.4);assert.equal(r.opponent,36.7);
  s.firstHalfStats.sides[1].threeMade+=10;
  const worse=allStarBreakReport(s);assert.equal(worse.kind,"perimeter");assert.equal(worse.own,34.4);assert.equal(worse.opponent,42.2);
  assert.equal(allStarBreakReport({...s,match:{}}),null);
  assert.equal(allStarBreakReport({...s,mode:"legendary"}),null);
  assert.equal(allStarBreakReport({...s,phase:"playoffs"}),null);
});

test("legacy data labels actual sample and keeps separate seasons and injuries",()=>{
  const s=snapshot();s.games=15;s.recentTeamStats=[{season:2019,totals:[{reb:0,tov:30},{reb:80,tov:0}]},
    {season:2020,totals:[{reb:29,tov:11},{reb:45,tov:11}]}];
  let r=allStarBreakReport(s);assert.equal(r.sampleGames,1);assert.equal(r.kind,"rebounds");
  delete s.recentTeamStats;
  assert.equal(allStarBreakReport(s).kind,"limited");
  s.roster.filter(p=>p.pos==="C").forEach(p=>p.injury=2);
  r=allStarBreakReport(s);assert.equal(r.kind,"depth");assert.equal(r.position,"C");assert.equal(r.injured,2);
  s.roster=lineup();s.games=14;
  recordHalfGame(s,box({tov:20},{}));s.games++;
  r=allStarBreakReport(s);assert.equal(r.sampleGames,1);assert.equal(r.kind,"turnovers");
});

test("15 real career matches keep the optional break through reload until next tip",()=>{
  let s=createGame("career","BOS",58744);s.roster=assemble(s,s.team,s.season);
  const expected=[0,0];
  for(let i=0;i<15;i++){
    assert.equal(allStarBreakReport(s),null);
    s=command(s,"skip");
    for(let side=0;side<2;side++)expected[side]+=Object.values(s.lastMatch.box[side]).reduce((v,p)=>v+p.reb,0);
    if(s.event)s=command(s,"event",{choice:"pass"});
  }
  assert.deepEqual(s.firstHalfStats.sides.map(t=>t.reb),expected);
  const rng=s.rng,report=allStarBreakReport(s);
  assert.equal(report.sampleGames,15);assert.equal(s.rng,rng);
  assert.deepEqual(allStarBreakReport(importSave(exportSave(s))),report);
  s=command(s,"startMatch");assert.equal(allStarBreakReport(s),null);
  s=command(s,"skip");assert.equal(allStarBreakReport(s),null);assert.equal(s.firstHalfStats.count,15);
});
