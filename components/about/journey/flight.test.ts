import test from "node:test";
import assert from "node:assert/strict";
import { along, flight, restAt, swing } from "./flight.ts";

test("every pack gets its turn, standing still in the middle", () => {
  for (let i = 0; i < 8; i++) {
    const p = restAt(i, 8);
    for (const d of [-0.02, 0, 0.02]) assert.ok(Math.abs(along(p + d, 8) - i) < 0.001, `pack ${i}`);
  }
  let last = -1;
  for (let p = 0; p <= 1; p += 0.001) { const x = along(p, 8); assert.ok(x >= last); last = x; }
});

test("a pack that is pushed comes back to rest, and never spins", () => {
  const s = { a: 0, w: 0 };
  for (let i = 0; i < 12; i++) { swing(s, 900, 1 / 60, 1); assert.ok(Math.abs(s.a) <= 5); }
  let moving = true;
  let t = 0;
  while (moving && t < 12) { moving = swing(s, 0, 1 / 60, 1); t += 1 / 60; }
  assert.ok(t < 9, `${t}s`);
});

test("a pack flies in from the right, passes and leaves on the left without a jump", () => {
  const here = flight(0);
  assert.deepEqual([here.x, here.y, here.s, here.turn, here.lean].map((v) => Math.abs(v)), [0, 0, 1, 0, 0]);
  let last = flight(2.4);
  for (let off = 2.4; off >= -1.4; off -= 0.01) {
    const f = flight(off);
    assert.ok(f.x <= last.x + 1e-9 && f.s >= last.s - 1e-9, `at ${off}`);
    assert.ok(Math.abs(f.x - last.x) < 0.03 && Math.abs(f.y - last.y) < 0.02, `at ${off}`);
    last = f;
  }
});
