import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { asciiSides } from "./draw.js";
import { ASCII_BOOT } from "./inline.ts";

type F = { w: number; h: number; t: number; enter: number; exit: number; load: number };
type Out = { v: number; hue: number; lit: number };
type Maths = {
  frame(f: F, cell: number, each: (cx: number, cy: number, o: Out) => void): void;
  layout(w: number, h: number, cell: number): { cols: number; rows: number; ox: number; oy: number };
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
const CELL = 7;
function each(f: F, fn: (x: number, y: number, o: Out, i: number) => void) {
  const g = A.layout(f.w, f.h, CELL);
  A.frame(f, CELL, (cx, cy, o) => fn(g.ox + (cx + 0.5) * CELL, g.oy + (cy + 0.5) * CELL, o, cy * g.cols + cx));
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
  const was: number[] = [];
  const now: number[] = [];
  each(base, (_, __, o, i) => (was[i] = o.v));
  each({ ...base, t: base.t + 1 / 60 }, (_, __, o, i) => (now[i] = o.v));
  let worst = 0;
  for (let i = 0; i < Math.max(was.length, now.length); i++) worst = Math.max(worst, Math.abs((was[i] ?? 0) - (now[i] ?? 0)));
  assert.ok(worst < 0.15, `largest step was ${worst}`); // under one character
});

test("colour and opacity stay in range", () => {
  each(base, (_, __, o) => assert.ok(o.hue >= 0 && o.hue < 1 && o.lit >= 0 && o.lit <= 1));
});
