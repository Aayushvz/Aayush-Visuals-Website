import { test } from "node:test";
import assert from "node:assert/strict";
import { EVENING, KEYS, LEAD, TAIL, follow, hours, keysFor, leaves, liftIn, liftOut, path, type Marks } from "./path.ts";
import { HOURS, light } from "./hours.ts";
import { CAMPS } from "./camps.ts";
import { RIDGE } from "./ridge.ts";

const at = path(KEYS);
const parts = ["x", "y", "z", "veil", "name", "sun", "sunx", "rise", "side", "cloud", "top", "night"] as const;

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

/* as measured on the page: a laptop, a phone, and a phone on its side */
const PAGES: Record<string, Marks> = {
  laptop: { ledge: [[2.04, 2.7], [3.52, 4.18], [5, 5.66]], camps: Array.from({ length: 7 }, (_, i) => [6.9 + i, 7.42 + i] as [number, number]), cover: [15.06, 21.6], say: [22, 22.6] },
  phone: { ledge: [[1.54, 2.4], [2.55, 3.5], [3.6, 5.1]], camps: Array.from({ length: 7 }, (_, i) => [6.17 + i * 0.94, 6.6 + i * 0.94] as [number, number]), cover: [13.9, 24.4], say: [24.9, 25.6] },
  side: { ledge: [[1.6, 3.2], [3.4, 5.2], [5.4, 7.7]], camps: Array.from({ length: 7 }, (_, i) => [8.8 + i * 1.3, 9.3 + i * 1.3] as [number, number]), cover: [18.4, 32.1], say: [32.6, 33.3] },
};

for (const [name, m] of Object.entries(PAGES)) {
  test(`${name}: the camera is at each camp while its words are up`, () => {
    const keys = keysFor(m);
    const go = path(keys);
    keys.slice(1).forEach((k, i) => assert.ok(k.at > keys[i].at, `key ${i}`));
    m.camps.forEach(([from, to], i) => {
      for (const t of [from, (from + to) / 2, to]) {
        const s = go(t);
        assert.ok(Math.abs(s.rise - RIDGE.camps[i][1]) < 0.035, `camp ${i} at ${t}: ${s.rise}`);
        assert.ok(s.veil < 0.01, `mist over camp ${i}`);
      }
    });
  });

  test(`${name}: one scene is only changed for another where neither is seen`, () => {
    const go = path(keysFor(m));
    assert.ok(go(leaves(m)).veil >= 1.15);
    assert.ok(go(m.cover[0] + 0.2).cloud >= 0.99);
    assert.ok(go(m.cover[1] - 1.05).cloud >= 0.9);
    assert.equal(go(m.cover[1] - 0.66).cloud < 0.05, true);
  });

  test(`${name}: it ends in the night the projects begin in`, () => {
    assert.ok(go99(m).night === 1);
    assert.ok(m.say[1] < m.cover[1] + EVENING);
  });
}
const go99 = (m: Marks) => path(keysFor(m))(m.cover[1] + EVENING);

test("the sea of cloud comes down to the journey and sinks away after it", () => {
  assert.ok(liftIn(-0.3) >= 1.25);
  assert.equal(liftIn(LEAD), 0);
  assert.ok(liftOut(TAIL) === 0 || Object.is(liftOut(TAIL), -0));
  let was = 2;
  for (let t = -0.3; t <= LEAD; t += 0.05) { assert.ok(liftIn(t) <= was); was = liftIn(t); }
  was = 0;
  for (let t = TAIL; t > -1.5; t -= 0.05) { assert.ok(liftOut(t) <= was + 1e-9); was = liftOut(t); }
});

test("there is a place on the mountain for every camp, each above the last", () => {
  assert.equal(RIDGE.camps.length, CAMPS.length);
  RIDGE.camps.slice(1).forEach((c, i) => assert.ok(c[1] > RIDGE.camps[i][1] + 0.3));
  for (const c of CAMPS) assert.ok(c.name && c.role && c.when && c.did);
});
