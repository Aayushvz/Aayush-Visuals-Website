import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../kit.ts";
import { BW, Brickfall, COLS, H, W, WALLS } from "./brickfall.ts";

test("every wall is drawn to size and can be cleared", () => {
  assert.equal(COLS * BW, W);
  for (const w of WALLS) for (const r of w) assert.match(r, /^[.1-5#@X*]{12}$/);
});

test("a steady player gets through every wall", () => {
  const g = new Brickfall(seeded(4));
  let wobble = 0;
  let levels = 0;
  for (let i = 0; i < 400_000 && !g.won; i++) {
    g.lives = 3;
    const b = [...g.balls].sort((p, q) => q.y - p.y)[0];
    if (i % 50 === 0) wobble = Math.sin(i * 1.7) * 17;
    const was = g.level;
    g.step((b?.x ?? W / 2) + wobble, true);
    if (g.level > was) levels++;
    for (const k of g.balls) assert.ok(k.x >= 0 && k.x <= W && k.y >= 0 && k.y < H + 12, `${k.x},${k.y}`);
  }
  assert.ok(g.won, `stuck on wall ${g.level + 1} with ${g.bricks.filter((b) => !b.steel).length} left`);
  assert.equal(levels, WALLS.length - 1);
});

test("losing every ball costs one life, and three end it", () => {
  const g = new Brickfall(seeded(1));
  g.launch();
  g.balls = [{ x: 5, y: H + 20, vx: 0, vy: 3, stuck: null }];
  g.step(200, false);
  assert.equal(g.lives, 2);
  g.lives = 1;
  g.balls = [];
  g.step(200, false);
  assert.ok(g.over);
});

test("a bomb takes its neighbours, steel included", () => {
  const g = new Brickfall(seeded(1));
  g.bricks = [[0, "*"], [20, "X"], [40, "1"], [100, "1"]].map(([x, c]) => ({ x: x as number, y: 100, c: c as string, hits: 1, steel: c === "X", bomb: c === "*" }));
  g.balls = [{ x: 10, y: 114, vx: 0, vy: -3, stuck: null }];
  for (let i = 0; i < 4; i++) g.step(200, false);
  assert.deepEqual(g.bricks.map((b) => b.x), [40, 100]);
});

test("more balls really are more balls, and never past nine", () => {
  const g = new Brickfall(seeded(1));
  g.launch();
  for (let i = 0; i < 4; i++) g.take("multi");
  assert.ok(g.balls.length > 3 && g.balls.length <= 9);
});
