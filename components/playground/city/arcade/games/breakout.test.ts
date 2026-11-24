import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BRICK_H,
  createBreakout,
  launch,
  stepBreakout,
  type BreakoutState,
} from "./breakout.ts";

const play = (s: BreakoutState, n: number, px = s.paddle.x) => {
  for (let i = 0; i < n && !s.over; i++) s = stepBreakout(s, px);
  return s;
};

test("the ball rides the paddle until launched", () => {
  const s = play(createBreakout(), 10);
  assert.equal(s.launched, false);
  assert.equal(s.ball.vy, 0);
});

test("the ball tracks the paddle before launch", () => {
  const s = stepBreakout(createBreakout(), 42);
  assert.equal(s.ball.x, s.paddle.x);
});

test("the ball never travels a brick's height in one step", () => {
  let s = launch(createBreakout());
  for (let i = 0; i < 1200 && !s.over; i++) {
    const from = { x: s.ball.x, y: s.ball.y };
    s = stepBreakout(s, s.ball.x);
    const moved = Math.hypot(s.ball.x - from.x, s.ball.y - from.y);
    assert.ok(
      moved < BRICK_H,
      `a step of ${moved.toFixed(2)} can tunnel through a ${BRICK_H}-high brick`
    );
  }
});

test("the ball stays inside the walls", () => {
  let s = launch(createBreakout());
  for (let i = 0; i < 1200 && !s.over; i++) {
    s = stepBreakout(s, s.ball.x);
    assert.ok(s.ball.x >= 0 && s.ball.x <= s.w, `ball escaped at x=${s.ball.x}`);
    assert.ok(s.ball.y >= 0, `ball escaped through the ceiling at y=${s.ball.y}`);
  }
});

test("every brick broken scores exactly one", () => {
  let s = launch(createBreakout());
  let broken = 0;
  let last = s.bricks.filter((b) => b.hit).length;
  for (let i = 0; i < 4000 && !s.over; i++) {
    s = stepBreakout(s, s.ball.x);
    const now = s.bricks.filter((b) => b.hit).length;
    if (now < last) broken = broken; // a rebuilt wall resets the count
    else broken += now - last;
    last = now;
  }
  assert.ok(broken > 0, "the ball never hit anything in 4000 steps");
  assert.equal(s.score, broken);
});

test("losing the ball costs exactly one life", () => {
  const s = launch(createBreakout());
  const falling: BreakoutState = {
    ...s,
    ball: { ...s.ball, y: s.h - 0.5, vy: 4 },
  };
  const after = stepBreakout(falling, 0);
  assert.equal(after.lives, s.lives - 1);
  assert.equal(after.launched, false, "the next ball should wait on the paddle");
});

test("the run ends when the last life goes", () => {
  const s = launch(createBreakout());
  const lastLife: BreakoutState = {
    ...s,
    lives: 1,
    ball: { ...s.ball, y: s.h - 0.5, vy: 4 },
  };
  assert.equal(stepBreakout(lastLife, 0).over, true);
});

test("where the ball strikes the paddle steers it", () => {
  const base = launch(createBreakout());
  const bounceFrom = (offset: number) => {
    const s: BreakoutState = {
      ...base,
      ball: {
        x: base.paddle.x + offset,
        y: base.paddle.y - 0.5,
        vx: 0,
        vy: 3,
      },
    };
    return stepBreakout(s, base.paddle.x).ball.vx;
  };
  assert.ok(
    bounceFrom(-base.paddle.w / 3) < bounceFrom(base.paddle.w / 3),
    "striking left of centre must send the ball left of striking right"
  );
});

test("a paddle bounce sends the ball back upward", () => {
  const base = launch(createBreakout());
  const s: BreakoutState = {
    ...base,
    ball: { x: base.paddle.x, y: base.paddle.y - 0.5, vx: 0, vy: 3 },
  };
  assert.ok(stepBreakout(s, base.paddle.x).ball.vy < 0);
});

test("clearing the wall advances the round and rebuilds it", () => {
  const s = launch(createBreakout());
  const cleared: BreakoutState = {
    ...s,
    bricks: s.bricks.map((b) => ({ ...b, hit: true })),
  };
  const after = stepBreakout(cleared, s.paddle.x);
  assert.equal(after.round, s.round + 1);
  assert.ok(after.bricks.some((b) => !b.hit), "the wall should be rebuilt");
});

test("the paddle stays on the field", () => {
  const s = launch(createBreakout());
  assert.ok(stepBreakout(s, -500).paddle.x >= 0);
  assert.ok(stepBreakout(s, 9999).paddle.x <= s.w);
});

test("a finished game does not keep playing", () => {
  const s = launch(createBreakout());
  const done: BreakoutState = { ...s, over: true };
  assert.deepEqual(stepBreakout(done, 0).ball, done.ball);
});
