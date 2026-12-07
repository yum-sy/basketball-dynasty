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
