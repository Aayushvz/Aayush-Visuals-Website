import { test } from "node:test";
import assert from "node:assert/strict";
import { drainSteps, STEP_MS } from "./timestep.ts";

test("a frame's worth of time yields one step", () => {
  assert.equal(drainSteps(0, STEP_MS).steps, 1);
});

test("time shorter than a step yields none", () => {
  assert.equal(drainSteps(0, 4).steps, 0);
});

test("leftover time carries into the next frame", () => {
  const a = drainSteps(0, STEP_MS * 1.5);
  assert.equal(a.steps, 1);
  /* the banked half-step plus a bit more makes the next one land */
  const b = drainSteps(a.rest, STEP_MS * 0.6);
  assert.equal(b.steps, 1);
});

test("a slow frame runs the steps it owes", () => {
  assert.equal(drainSteps(0, STEP_MS * 3).steps, 3);
});

test("a long stall is clamped instead of fast-forwarding the game", () => {
  const { steps, rest } = drainSteps(0, 60_000);
  assert.ok(steps <= 5, `expected a clamp, got ${steps} steps`);
  assert.equal(rest, 0, "clamping must discard the backlog, not bank it");
});

test("negative elapsed time is ignored rather than rewinding", () => {
  const { steps, rest } = drainSteps(0, -500);
  assert.equal(steps, 0);
  assert.equal(rest, 0);
});

test("the accumulator never grows without bound", () => {
  let acc = 0;
  for (let i = 0; i < 1000; i++) acc = drainSteps(acc, STEP_MS * 1.7).rest;
  assert.ok(acc < STEP_MS, `accumulator drifted to ${acc}`);
});
