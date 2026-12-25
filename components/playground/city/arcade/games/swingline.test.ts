import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../kit.ts";
import { FLOOR, Swingline } from "./swingline.ts";

/** holds while falling or low, lets go on the way up past the hook */
const swing = (g: Swingline) => {
  if (g.rope) return !(g.x > g.rope.x + 24 && g.vy < -1.1) ;
  return g.vy > 0.2 || g.y > 170;
};

test("someone with a little timing gets a long way", () => {
  const runs: number[] = [];
  for (let s = 0; s < 40; s++) {
    const g = new Swingline(seeded(s));
    for (let i = 0; i < 12_000 && !g.over; i++) g.step(swing(g));
    runs.push(g.metres);
  }
  runs.sort((a, b) => a - b);
  assert.ok(runs[20] > 150, `half the runs end by ${runs[20]} m`);
  assert.ok(runs[39] > 500, `the best is ${runs[39]} m`);
  assert.ok(runs.some((r) => r < 2000), "and it does end");
});

test("doing nothing ends on the street, holding on for ever ends in the storm", () => {
  const a = new Swingline(seeded(1));
  for (let i = 0; i < 2000 && !a.over; i++) a.step(false);
  assert.equal(a.why, "street");
  const b = new Swingline(seeded(1));
  for (let i = 0; i < 6000 && !b.over; i++) b.step(true);
  assert.ok(b.over);
});

test("the rope never stretches, and nobody goes through the street", () => {
  for (let s = 0; s < 10; s++) {
    const r = seeded(s + 50);
    const g = new Swingline(seeded(s));
    let hold = false;
    for (let i = 0; i < 5000 && !g.over; i++) {
      if (r() < 0.05) hold = !hold;
      g.step(hold);
      if (g.rope) assert.ok(Math.hypot(g.x - g.rope.x, g.y - g.rope.y) <= g.rope.len + 0.01);
      assert.ok(g.y < FLOOR + 10 && Number.isFinite(g.x));
    }
  }
});
