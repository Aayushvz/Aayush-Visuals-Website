import { test } from "node:test";
import assert from "node:assert/strict";
import { KEYS, follow, hours, path } from "./path.ts";
import { HOURS, light } from "./hours.ts";

const at = path(KEYS);
const parts = ["x", "y", "z", "veil", "name", "sun"] as const;

test("the keys are in order", () => {
  KEYS.slice(1).forEach((k, i) => assert.ok(k.at > KEYS[i].at));
});

test("the camera passes through every key", () => {
  for (const k of KEYS) for (const p of parts) assert.ok(Math.abs(at(k.at)[p] - k[p]) < 1e-9, `${p} at ${k.at}`);
});

test("neither its place nor its speed ever jumps", () => {
  const h = 1e-4;
  for (const k of KEYS.slice(1, -1)) {
    for (const p of parts) {
      const before = (at(k.at)[p] - at(k.at - h)[p]) / h;
      const after = (at(k.at + h)[p] - at(k.at)[p]) / h;
      assert.ok(Math.abs(before - after) < 0.02, `${p} at ${k.at}: ${before} then ${after}`);
    }
  }
});

test("it never swings past a key", () => {
  KEYS.slice(1).forEach((b, i) => {
    const a = KEYS[i];
    for (let f = 0; f <= 1; f += 0.02) {
      const s = at(a.at + (b.at - a.at) * f);
      for (const p of parts) {
        assert.ok(s[p] >= Math.min(a[p], b[p]) - 1e-9 && s[p] <= Math.max(a[p], b[p]) + 1e-9, `${p} between ${a.at} and ${b.at}`);
      }
    }
  });
});

test("before the first key and after the last it stays put", () => {
  assert.deepEqual(at(-5), at(KEYS[0].at));
  assert.deepEqual(at(99), at(KEYS[KEYS.length - 1].at));
});

test("at every key it is the hour the key says, and it never jumps", () => {
  const near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) < 0.01);
  for (const k of KEYS) {
    const now = light(...hours(KEYS, k.at));
    for (const p of ["top", "low", "air", "lit", "shade"] as const) {
      assert.ok(near(now[p], light(k.is, k.is, 0)[p]), `${p} at ${k.at}`);
      assert.ok(near(now[p], light(...hours(KEYS, k.at - 1e-3))[p]), `${p} just before ${k.at}`);
    }
  }
});

test("following settles, never runs past, and does not mind a slow frame", () => {
  for (const dt of [1 / 120, 1 / 60, 0.25]) {
    let x = 0;
    let v = 0;
    for (let t = 0; t < 1; t += dt) {
      [x, v] = follow(x, v, 1, dt);
      assert.ok(x <= 1 + 1e-9);
    }
    assert.ok(x > 0.999, `${x} at ${dt}`);
  }
});

test("the light starts and ends as the hours say, and stays a colour on the way", () => {
  const hex = (c: number[]) => "#" + c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
  for (const p of ["top", "low", "air", "lit", "shade"] as const) {
    assert.equal(hex(light("sunrise", "morning", 0)[p]), HOURS.sunrise[p]);
    assert.equal(hex(light("sunrise", "morning", 1)[p]), HOURS.morning[p]);
    for (let f = 0; f <= 1; f += 0.1) for (const v of light("sunrise", "morning", f)[p]) assert.ok(v >= 0 && v <= 1);
  }
});
