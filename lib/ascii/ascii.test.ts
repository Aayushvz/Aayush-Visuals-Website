import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { asciiSides } from "./draw.js";
import { ASCII_BOOT } from "./inline.ts";

type F = { w: number; h: number; t: number; enter: number; exit: number; load: number };
type Out = { v: number; hue: number; lit: number };
type Maths = {
  shoreline(y: number, side: number, f: F): number;
  sample(cx: number, cy: number, x: number, y: number, shore: number, side: number, f: F, o: Out): void;
};
/* a stand-in window, so it does not take this for a worker */
const scope = {} as { asciiMaths: Maths };
(globalThis as Record<string, unknown>).document ??= {};
asciiSides(scope);
const A = scope.asciiMaths;

test("the inline script parses on its own", () => {
  assert.doesNotThrow(() => new vm.Script(ASCII_BOOT));
  assert.ok(!ASCII_BOOT.includes("</"));
});

const base: F = { w: 1440, h: 800, t: 6, enter: 1, exit: 0, load: 1 };
function each(f: F, fn: (x: number, y: number, o: Out, i: number) => void) {
  const o: Out = { v: 0, hue: 0, lit: 0 };
  let i = 0;
  for (let cy = 0; cy * 15 < f.h; cy++)
    for (let cx = 0; cx * 15 < f.w; cx++) {
      const x = (cx + 0.5) * 15;
      const y = (cy + 0.5) * 15;
      const side = x < f.w / 2 ? 0 : 1;
      A.sample(cx, cy, x, y, A.shoreline(y, side, f), side, f, o);
      fn(x, y, o, i++);
    }
}
const lit = (f: F) => {
  let n = 0;
  each(f, (_, __, o) => (n += o.v > 0 ? 1 : 0));
  return n;
};

test("the word in the middle is never drawn over", () => {
  for (const w of [360, 390, 768, 1440, 2560])
    for (let t = 4; t < 9; t += 0.37)
      each({ ...base, w, t }, (x, y, o) => {
        if (Math.abs(x - w / 2) < 90 && Math.abs(y - 400) < 40) assert.equal(o.v, 0, `${w}px t=${t} (${x},${y})`);
      });
});

test("there from the first frame, fuller by the end, gone after the exit", () => {
  const start = lit({ ...base, t: 4, enter: 0, load: 0 });
  assert.ok(start > 200, `first frame has ${start}`);
  assert.ok(lit(base) > start * 2);
  assert.equal(lit({ ...base, exit: 1 }), 0);
});

test("no flicker: from one frame to the next a cell barely changes", () => {
  const seen: number[] = [];
  each(base, (_, __, o, i) => (seen[i] = o.v));
  let worst = 0;
  each({ ...base, t: base.t + 1 / 60 }, (_, __, o, i) => (worst = Math.max(worst, Math.abs(o.v - seen[i]))));
  assert.ok(worst < 0.17, `largest step was ${worst}`); // under one character
});

test("colour and opacity stay in range", () => {
  each(base, (_, __, o) => assert.ok(o.hue >= 0 && o.hue < 1 && o.lit >= 0 && o.lit <= 1));
});
