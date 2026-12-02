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
    assert.equal(canvas.width, 480);
    assert.equal(canvas.height, 220);
  } finally {
    if (original) globalThis.document = original;
    else delete globalThis.document;
  }
});
