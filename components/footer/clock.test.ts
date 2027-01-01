import assert from "node:assert/strict";
import { test } from "node:test";
import { dayStrip, india, look, spoken } from "./clock.ts";

test("India is five and a half hours ahead", () => {
  assert.equal(india(Date.UTC(2026, 0, 1, 0, 0)), 5.5);
  /* over midnight, and in the middle of somebody else's summer time */
  assert.equal(india(Date.UTC(2026, 6, 1, 20, 0)), 1.5);
});

test("an hour is said the way people say it", () => {
  assert.deepEqual(spoken(0), ["12:00", "am"]);
  assert.deepEqual(spoken(12.5), ["12:30", "pm"]);
  assert.deepEqual(spoken(21.7), ["9:42", "pm"]);
  assert.deepEqual(spoken(24.25), ["12:15", "am"]);
  /* every minute of the day comes back as itself */
  for (let m = 0; m < 1440; m++) {
    const [clock, half] = spoken(m / 60);
    const [h, min] = clock.split(":").map(Number);
    assert.equal(((h % 12) + (half === "pm" ? 12 : 0)) * 60 + min, m);
  }
});

test("the light never jumps, all day long", () => {
  const step = 1 / 60;
  let was = look(-step);
  for (let t = 0; t <= 24; t += step) {
    const now = look(t);
    for (const p of ["top", "low", "air", "lit", "shade"] as const)
      now[p].forEach((v, i) => assert.ok(Math.abs(v - was[p][i]) < 0.03, `${p} at ${t.toFixed(2)}`));
    assert.ok(Math.abs(now.stars - was.stars) < 0.03 && Math.abs(now.lamps - was.lamps) < 0.03, `lamps at ${t.toFixed(2)}`);
    const all = now.from.reduce((a, b) => a + b);
    assert.ok(Math.abs(all - 1) < 1e-9 && now.from.every((v) => v >= -1e-9), `suns at ${t.toFixed(2)}`);
    /* the sun and the moon change places only while neither gives any light */
    if (now.moon !== was.moon) assert.ok(now.sun < 0.02 && was.sun < 0.02, `handover at ${t.toFixed(2)}`);
    was = now;
  }
});

test("lamps are lit at night and out by day", () => {
  assert.equal(look(23).lamps, 1);
  assert.equal(look(3).lamps, 1);
  assert.equal(look(12).lamps, 0);
  assert.equal(look(12).stars, 0);
});

test("the strip runs from midnight to midnight", () => {
  const s = dayStrip();
  assert.match(s, /^linear-gradient\(90deg, rgb\([\d ]+\) 0%/);
  assert.match(s, /100%\)$/);
  assert.ok(!s.includes("NaN"));
});
