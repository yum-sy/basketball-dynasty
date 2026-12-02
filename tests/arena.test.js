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
    const right = draw(1, 0, 1, true);
    const still = [...canvas.fills];
    draw(1, 100, .2, true);
    assert.deepEqual(canvas.fills, still);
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
