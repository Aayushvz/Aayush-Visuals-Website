import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BOTTOM_RAIL,
  createInvaders,
  stepInvaders,
  type InvadersState,
} from "./invaders.ts";

const play = (s: InvadersState, n: number, x = s.ship.x, fire = false) => {
  for (let i = 0; i < n && !s.over && !s.won; i++) s = stepInvaders(s, x, fire);
  return s;
};

const live = (s: InvadersState) => s.enemies.filter((e) => e.alive);

test("the formation stays inside the playfield", () => {
  let s = createInvaders();
  for (let i = 0; i < 2000 && !s.over && !s.won; i++) {
    s = stepInvaders(s, s.ship.x, false);
    for (const e of live(s)) {
      assert.ok(e.x >= 0, `enemy left the field at x=${e.x}`);
      assert.ok(e.x <= s.w, `enemy left the field at x=${e.x}`);
    }
  }
});

test("the formation drops and reverses at an edge", () => {
  let s = createInvaders();
  const startDir = s.dir;
  const topBefore = Math.min(...live(s).map((e) => e.y));
  for (let i = 0; i < 2000 && s.dir === startDir && !s.over; i++) {
    s = stepInvaders(s, s.ship.x, false);
  }
  assert.notEqual(s.dir, startDir, "the formation never reversed");
  const topAfter = Math.min(...live(s).map((e) => e.y));
  assert.ok(topAfter > topBefore, "it reversed without dropping");
});

test("only one shot is in flight at a time", () => {
  let s = stepInvaders(createInvaders(), 0, true);
  const first = s.shot;
  assert.ok(first, "firing should produce a shot");
  s = stepInvaders(s, 0, true);
  assert.ok(s.shot, "the shot vanished");
  assert.ok(
    s.shot.y < first.y,
    "a second shot replaced the first instead of being refused"
  );
});

test("a shot destroys exactly one enemy, scores one, and is spent", () => {
  const s = createInvaders();
  const target = live(s)[0];
  const aimed: InvadersState = {
    ...s,
    shot: { x: target.x, y: target.y + 1 },
  };
  const after = stepInvaders(aimed, s.ship.x, false);
  assert.equal(live(aimed).length - live(after).length, 1);
  assert.equal(after.score, s.score + 1);
  assert.equal(after.shot, null, "the shot should be spent on impact");
});

test("a shot that hits nothing leaves the formation whole", () => {
  const s = createInvaders();
  const wide: InvadersState = { ...s, shot: { x: s.w - 1, y: 4 } };
  assert.equal(live(stepInvaders(wide, s.ship.x, false)).length, live(s).length);
});

test("a shot leaving the top is cleared", () => {
  const s = createInvaders();
  const escaping: InvadersState = { ...s, shot: { x: s.ship.x, y: 0 } };
  assert.equal(stepInvaders(escaping, s.ship.x, false).shot, null);
});

test("the formation speeds up as it thins", () => {
  const full = createInvaders();
  const thin: InvadersState = {
    ...full,
    enemies: full.enemies.map((e, i) => ({ ...e, alive: i < 3 })),
  };
  assert.ok(
    stepInvaders(thin, thin.ship.x, false).stepEvery <
      stepInvaders(full, full.ship.x, false).stepEvery
  );
});

test("the formation reaching the rail ends the run", () => {
  const s = createInvaders();
  const low: InvadersState = {
    ...s,
    enemies: s.enemies.map((e) => ({ ...e, y: BOTTOM_RAIL })),
  };
  assert.equal(play(low, 300).over, true);
});

test("clearing the formation wins", () => {
  const s = createInvaders();
  const none: InvadersState = {
    ...s,
    enemies: s.enemies.map((e) => ({ ...e, alive: false })),
  };
  assert.equal(stepInvaders(none, s.ship.x, false).won, true);
});

test("the ship stays on the field", () => {
  const s = createInvaders();
  assert.ok(stepInvaders(s, -400, false).ship.x >= 0);
  assert.ok(stepInvaders(s, 9999, false).ship.x <= s.w);
});

test("a finished run does not keep playing", () => {
  const s = createInvaders();
  const done: InvadersState = { ...s, over: true };
  const after = stepInvaders(done, 0, true);
  assert.equal(after.shot, null);
  assert.deepEqual(after.enemies, done.enemies);
});
