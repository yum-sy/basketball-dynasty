import test from "node:test";
import assert from "node:assert/strict";
import {readBenchSignal} from "../src/bench-signal.js";

test("bench reports only recent completed action in this quarter, from our perspective", () => {
  const match = {events:[], quarter:2, clock:300, score:[30,35]};
  const add = (side, points, type, quarter=2) => match.events.push({quarter, side, points, type});
  add(1,3,"make",1);
  add(1,3,"make");
  assert.equal(readBenchSignal(match),null);
  add(1,3,"make");
  assert.match(readBenchSignal(match).en,/6–0/);
  add(0,2,"make");
  assert.equal(readBenchSignal(match),null);
  add(0,0,"steal");
  add(1,0,"turnover");
  assert.equal(readBenchSignal(match),null);
  add(0,0,"clock");
  assert.match(readBenchSignal(match).en,/2 recent turnovers/);
  match.quarter=4;match.clock=45;match.score=[68,71];
  assert.match(readBenchSignal(match).en,/Down 3 · 45s left/);
});
test('the coach and the court report the same long scoring run',()=>{
  const events=Array.from({length:12},(_,i)=>({quarter:1,side:i%2,points:i%3===1&&i%2?3:0}));
  events.push({quarter:1,side:1,points:2});
  assert.match(readBenchSignal({events,score:[0,8],quarter:1,clock:50}).ko,/8점 연속/);
});
