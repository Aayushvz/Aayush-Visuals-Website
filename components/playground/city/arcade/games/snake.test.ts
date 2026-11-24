import { test } from "node:test";
import assert from "node:assert/strict";
import { createSnake, stepSnake, turn, type SnakeState } from "./snake.ts";

/* a deterministic generator, so a test replays one exact game */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const run = (s: SnakeState, n: number, rng: () => number) => {
  for (let i = 0; i < n && !s.over; i++) s = stepSnake(s, rng);
  return s;
};

test("the snake advances one cell per move tick", () => {
  const s = createSnake(seeded(1));
  const head = { ...s.body[0] };
  const next = run(s, s.ticksPerMove, seeded(2));
  const moved =
    Math.abs(next.body[0].x - head.x) + Math.abs(next.body[0].y - head.y);
  assert.equal(moved, 1);
});

test("it holds still between move ticks", () => {
  const s = createSnake(seeded(1));
  assert.ok(s.ticksPerMove > 1, "this test needs a multi-tick cadence");
  const head = { ...s.body[0] };
  const next = stepSnake(s, seeded(2));
  assert.deepEqual(next.body[0], head);
});

test("eating grows the body by exactly one and scores one", () => {
  let s = createSnake(seeded(3));
  /* put the pellet directly ahead so the next move eats it */
  s = { ...s, dir: "right", pellet: { x: s.body[0].x + 1, y: s.body[0].y } };
  const before = s.body.length;
  const after = run(s, s.ticksPerMove, seeded(4));
  assert.equal(after.body.length, before + 1);
  assert.equal(after.score, s.score + 1);
});

test("a pellet never spawns under the snake", () => {
  let s = createSnake(seeded(5));
  const rng = seeded(6);
  for (let i = 0; i < 600 && !s.over; i++) {
    s = stepSnake(s, rng);
    const onBody = s.body.some(
      (b) => b.x === s.pellet.x && b.y === s.pellet.y
    );
    assert.equal(onBody, false, `pellet landed under the snake at step ${i}`);
  }
});

test("the body never occupies one cell twice while alive", () => {
  let s = createSnake(seeded(7));
  const rng = seeded(8);
  for (let i = 0; i < 600 && !s.over; i++) {
    s = stepSnake(s, rng);
    if (s.over) break;
    const seen = new Set(s.body.map((b) => `${b.x},${b.y}`));
    assert.equal(seen.size, s.body.length, `overlap at step ${i}`);
  }
});

test("a wall ends the run", () => {
  let s = createSnake(seeded(9));
  s = { ...s, dir: "left", body: [{ x: 0, y: 5 }], tick: 0 };
  assert.equal(run(s, s.ticksPerMove, seeded(10)).over, true);
});

test("running into its own body ends the run", () => {
  let s = createSnake(seeded(11));
  s = {
    ...s,
    dir: "right",
    tick: 0,
    body: [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 4 },
      { x: 5, y: 4 },
      { x: 6, y: 4 },
      { x: 6, y: 5 },
      { x: 6, y: 6 },
    ],
  };
  assert.equal(run(s, s.ticksPerMove, seeded(12)).over, true);
});

test("following its own vacating tail is survivable", () => {
  let s = createSnake(seeded(22));
  /* the head moves onto the cell the tail leaves on the same move,
     which is legal Snake — the cell is empty by the time it arrives */
  s = {
    ...s,
    dir: "right",
    tick: 0,
    body: [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 4 },
      { x: 5, y: 4 },
      { x: 6, y: 4 },
      { x: 6, y: 5 },
    ],
  };
  assert.equal(run(s, s.ticksPerMove, seeded(23)).over, false);
});

test("a reversal into its own neck is ignored", () => {
  const s = createSnake(seeded(13));
  const facing: SnakeState = {
    ...s,
    dir: "right",
    body: [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
    ],
  };
  assert.equal(turn(facing, "left").dir, "right");
});

test("a turn across the current heading is allowed", () => {
  const s = createSnake(seeded(14));
  const facing: SnakeState = {
    ...s,
    dir: "right",
    body: [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
    ],
  };
  assert.equal(turn(facing, "up").dir, "up");
});

test("a single-segment snake may turn anywhere", () => {
  const s = createSnake(seeded(15));
  const solo: SnakeState = { ...s, dir: "right", body: [{ x: 5, y: 5 }] };
  assert.equal(turn(solo, "left").dir, "left");
});

test("the snake speeds up as it eats", () => {
  const slow = createSnake(seeded(16));
  const fed: SnakeState = {
    ...slow,
    score: 20,
    tick: slow.ticksPerMove - 1,
  };
  assert.ok(stepSnake(fed, seeded(17)).ticksPerMove < slow.ticksPerMove);
});

test("the speed has a floor, so it never becomes unplayable", () => {
  const s = createSnake(seeded(18));
  const gorged: SnakeState = { ...s, score: 10_000, tick: s.ticksPerMove - 1 };
  assert.ok(stepSnake(gorged, seeded(19)).ticksPerMove >= 3);
});

test("a finished run does not keep moving", () => {
  let s = createSnake(seeded(20));
  s = { ...s, over: true };
  const after = run(s, 50, seeded(21));
  assert.deepEqual(after.body, s.body);
});
