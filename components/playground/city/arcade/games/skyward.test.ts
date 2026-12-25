import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../kit.ts";
import { H, Skyward, W } from "./skyward.ts";

/** flies away from the nearest danger and towards whatever is in front */
const pilot = (g: Skyward) => {
  let mx = 0;
  let my = (H - 60 - g.y) * 0.02;
  for (const s of [...g.theirs, ...g.foes]) {
    const dx = g.x - s.x;
    const dy = g.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d < 46) { mx += (dx / d) * (46 - d) * 0.16; my += (dy / d) * (46 - d) * 0.1; }
  }
  const f = [...g.foes].sort((a, b) => b.y - a.y)[0];
  mx += f ? Math.sign(f.x - g.x) * Math.min(1.4, Math.abs(f.x - g.x) * 0.06) : (W / 2 - g.x) * 0.02;
  const c = (v: number) => Math.max(-3, Math.min(3, v));
  g.step(c(mx), c(my), true, g.theirs.length > 40);
};

test("waves follow one another, with a boss on every fifth", () => {
  const g = new Skyward(seeded(2));
  const bosses = new Set<number>();
  for (let i = 0; i < 60_000 && g.wave < 16; i++) {
    g.lives = 3;
    pilot(g);
    if (g.boss) bosses.add(g.wave);
    assert.ok(g.x >= 0 && g.x <= W && g.theirs.length < 260);
  }
  assert.deepEqual([...bosses], [5, 10, 15]);
});

test("a fair pilot sees the first boss without any help", () => {
  let best = 0;
  for (let s = 0; s < 8; s++) {
    const g = new Skyward(seeded(s));
    for (let i = 0; i < 20_000 && !g.over; i++) pilot(g);
    best = Math.max(best, g.wave);
  }
  assert.ok(best >= 5, `only reached wave ${best}`);
});

test("standing still loses", () => {
  const g = new Skyward(seeded(1));
  for (let i = 0; i < 30_000 && !g.over; i++) g.step(0, 0, false, false);
  assert.ok(g.over);
});

test("a hit takes the shield, then power, then a ship", () => {
  const g = new Skyward(seeded(1));
  g.shield = 1;
  g.power = 3;
  const hit = () => { g.safe = 0; g.theirs = [{ x: g.x, y: g.y, vx: 0, vy: 0, r: 3, c: 1 }]; g.step(0, 0, false, false); };
  hit();
  assert.deepEqual([g.shield, g.power, g.lives], [0, 3, 3]);
  hit();
  assert.deepEqual([g.power, g.lives], [2, 3]);
  hit();
  assert.equal(g.lives, 2);
});

test("a bomb empties the sky and is spent", () => {
  const g = new Skyward(seeded(1));
  g.foes = [{ k: "tank", x: 60, y: 60, hp: 9, max: 9, t: 0, x0: 60, side: 1, hit: 0, r: 14, form: 0 }];
  g.theirs = [{ x: 9, y: 9, vx: 0, vy: 0, r: 3, c: 1 }];
  g.step(0, 0, false, true);
  assert.equal(g.bombs, 1);
  assert.equal(g.theirs.length + g.foes.length, 0);
});
