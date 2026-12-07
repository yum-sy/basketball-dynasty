import assert from "node:assert/strict";
import test from "node:test";
import { arena } from "../src/art.js";

function mockCanvas() {
  const pans = [], fills = [];
  const context = {
    fillRect(...args) { fills.push(args); },
    drawImage(_source, x) { pans.push(x); },
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {},
    lineTo() {}, fill() {}, clip() {}, translate() {}, scale() {},
  };
  return { getContext: () => context, pans, fills };
}

test("sideline camera follows the other end after halftime; reduced motion holds still", () => {
  const original = globalThis.document;
  globalThis.document = { createElement: mockCanvas };
  try {
    const canvas = mockCanvas(), camera = {};
    const event = { type:"make", side:0, playerId:"shooter", points:3, shotType:"threePoint" };
    const draw = (quarter, time, progress, reducedMotion) => {
      canvas.fills.length=0;
      arena(canvas, { quarter, last:event }, progress, {time,camera,reducedMotion});
      return canvas.pans.at(-1);
    };
    draw(1, 0, .14, true);
    const still = [...canvas.fills];
    draw(1, 100, .2, true);
    assert.deepEqual(canvas.fills, still);
    const right = draw(1, 105, 1, true);
    assert.notDeepEqual(canvas.fills, still,"The early still must not show the completed shot");
    const earlyPan = draw(3, 120, .9, false);
    const latePan = draw(3, 520, .9, false);
    const left = draw(5, 540, 1, true);
    assert(right > earlyPan && earlyPan > latePan && latePan > left);
    const made = {...event,quarter:1};
    const next = {...made,side:1,playerId:"next"};
    const tracking = {};
    arena(canvas,{last:made,events:[made]},1,{time:1000,camera:tracking,reducedMotion:false});
    const basket = canvas.pans.at(-1);
    arena(canvas,{last:next,events:[made,next]},0,{time:1100,camera:tracking,reducedMotion:false});
    assert.equal(canvas.pans.at(-1),basket,"Keep the scoring basket framed as the other team retrieves the ball");
    assert.equal(canvas.width, 480);
    assert.equal(canvas.height, 220);
  } finally {
    if (original) globalThis.document = original;
    else delete globalThis.document;
  }
});

test("timeout walks to a fixed bench, holds the huddle, and a sideline call leaves the court intact",()=>{
  const original=globalThis.document;
  globalThis.document={createElement:mockCanvas};
  try{
    const match={quarter:1,active:[["p1","p2","p3","p4","p5"],["v1","v2","v3","v4","v5"]]};
    const draw=(kind,t,reduced=false)=>{
      const canvas=mockCanvas();
      canvas.dataset={arena:kind==="timeout"?"timeout":"match"};
      canvas.clientWidth=360;canvas.clientHeight=kind==="timeout"?100:250;
      arena(canvas,match,1,{time:100,camera:{},reducedMotion:reduced,sideline:kind && {kind,progress:t}});
      return canvas;
    };
    const start=draw("timeout",0), huddle=draw("timeout",1);
    assert.notEqual(start.pans[0],huddle.pans[0]);
    assert.deepEqual(draw("timeout",.1,true).fills,huddle.fills);
    assert.deepEqual(draw("timeout",.85,true).fills,huddle.fills);
    const floor=draw(null,1);
    assert(draw("instruction",.5).fills.length>floor.fills.length);
    assert.deepEqual(draw("instruction",1).fills,floor.fills);
  }finally{
    if(original)globalThis.document=original;else delete globalThis.document;
  }
});
