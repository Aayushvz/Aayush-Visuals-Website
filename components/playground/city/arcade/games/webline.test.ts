import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../kit.ts";
import { H, W, Webline, type Dir } from "./webline.ts";

const quiet = (seed = 1) => {
  const g = new Webline(seeded(seed));
  g.bugs = [];
  return g;
};
const crawl = (g: Webline, n = 1) => { for (let i = 0; i < n * g.pace; i++) g.step(); };

test("closing a ring catches what is inside and nothing outside", () => {
  const g = quiet();
  g.long = 40;
  crawl(g, 5);
  const { x, y } = g.body[0];
  g.hatch("fly", { x: x - 1, y: y + 1 });
  g.hatch("moth", { x: x - 2, y: y + 1 });
  g.hatch("fly", { x: 20, y: 2 });
  g.bugs.forEach((b) => (b.wait = 9999));
  for (const [d, n] of [[2, 2], [3, 3], [0, 2]] as [Dir, number][]) { g.turn(d); crawl(g, n); }
  assert.equal(g.caught, 2);
  assert.ok(g.score >= 80, `${g.score}`);
  assert.ok(g.bugs.some((b) => b.x === 20 && b.y === 2));
  assert.equal(g.lives, 3, "crossing your own web is never a knock");
  assert.ok(g.body.length <= 6, "the ring is spent");
});

test("four bugs in one ring pay more than four times one bug", () => {
  const ring = (n: number) => {
    const g = quiet();
    g.long = 40;
    crawl(g, 6);
    const { x, y } = g.body[0];
    for (let i = 0; i < n; i++) g.hatch("fly", { x: x - 1 - i, y: y + 1 });
    g.bugs.forEach((b) => (b.wait = 9999));
    for (const [d, m] of [[2, 2], [3, 5], [0, 2]] as [Dir, number][]) { g.turn(d); crawl(g, m); }
    assert.equal(g.caught, n);
    return g.score;
  };
  assert.ok(ring(4) > 4 * ring(1));
});

test("a wall costs a life, three end the run", () => {
  const g = quiet(3);
  for (let i = 0; i < 4000 && !g.over; i++) { g.bugs = []; g.step(); }
  assert.equal(g.lives, 0);
  assert.ok(g.over);
  const s = g.score;
  g.step();
  assert.equal(g.score, s);
});

test("a wasp cuts the thread where it crosses", () => {
  const g = quiet();
  g.long = 12;
  crawl(g, 9);
  g.safe = 0;
  const b = g.body[6];
  g.hatch("wasp", { x: b.x, y: b.y - 1 });
  Object.assign(g.bugs[0], { dx: 0, dy: 1, wait: 0 });
  const before = g.body.length;
  const calm = g as unknown as { rnd: () => number };
  calm.rnd = () => 0.99;
  g.step();
  assert.equal(g.body.length, 6, `was ${before}`);
  assert.equal(g.lives, 3);
});

test("the spider cannot turn back on itself, and quick corners are kept", () => {
  const g = quiet();
  g.turn(3);
  crawl(g);
  assert.equal(g.dir, 1);
  g.turn(0);
  g.turn(3);
  crawl(g, 2);
  assert.equal(g.dir, 3);
});

test("played at random for a long time, nothing ever leaves the board", () => {
  for (let s = 0; s < 12; s++) {
    const r = seeded(s);
    const g = new Webline(seeded(s + 100));
    for (let i = 0; i < 6000 && !g.over; i++) {
      if (r() < 0.05) g.turn(Math.floor(r() * 4) as Dir);
      g.step();
      for (const c of [...g.body, ...g.bugs]) assert.ok(c.x >= 0 && c.y >= 0 && c.x < W && c.y < H);
      assert.ok(g.bugs.filter((b) => b.kind !== "wasp").length >= 6);
    }
  }
});
