import test from "node:test";
import assert from "node:assert/strict";
import { CARD_RATIO, CLEAR, HOLDER, SLOTS, countAt, layout, nextAt, pose } from "./deck.ts";

const SIZES: [number, number, number][] = [
  [1440, 860, 720], [1920, 1000, 860], [1533, 690, 552], [1100, 640, 505], [1024, 700, 565],
  [390, 844, 716], [375, 667, 539], [820, 1180, 1040], [844, 390, 270],
];

test("a card is clear of the glass before it turns", () => {
  for (const [w, h, f] of SIZES) {
    const l = layout(w, h, f);
    SLOTS.forEach((s, i) => {
      const p = pose(i, CLEAR, l);
      const foot = (l.holder.foot - (p.y + (CARD_RATIO * l.card) / 2)) / l.card;
      assert.ok(foot > (s.rear ? HOLDER.rear : HOLDER.front), `card ${i} at ${w}x${h}`);
    });
  }
});

test("the path has no jump and no kink at the lip", () => {
  const l = layout(1440, 860, 720);
  for (let i = 0; i < 6; i++) {
    let last = pose(i, 0, l);
    let speed = 0;
    for (let t = 0.002; t <= 1; t += 0.002) {
      const p = pose(i, t, l);
      const d = Math.hypot(p.x - last.x, p.y - last.y);
      if (t > 0.004) assert.ok(Math.abs(d - speed) < 0.25, `card ${i} at ${t}: ${speed} -> ${d}`);
      speed = d;
      last = p;
    }
    assert.ok(Math.hypot(last.x - l.spots[i].x, last.y - l.spots[i].y) < 2);
  }
});

test("every card lands on the stage, above the title", () => {
  for (const [w, h, f] of SIZES) {
    const l = layout(w, h, f);
    for (const s of l.spots) {
      assert.ok(s.x - l.card / 2 >= 4 && s.x + l.card / 2 <= w - 4, `${w}x${h} sideways`);
      if (h > 420) assert.ok(s.y + (l.card * CARD_RATIO) / 2 <= f, `${w}x${h} down`);
    }
  }
});

test("scrolling deals one card at a time and takes them back in order", () => {
  let n = 0;
  const seen: number[] = [];
  for (let p = 0; p <= 200; p++) { n = countAt(p, n); seen.push(n); }
  assert.equal(n, 6);
  assert.ok(seen.every((v, i) => !i || v - seen[i - 1] <= 1 && v >= seen[i - 1]));
  for (let p = 200; p >= 0; p--) { const m = countAt(p, n); assert.ok(m <= n && n - m <= 1); n = m; }
  assert.equal(n, 0);
  assert.equal(countAt(28, 1), 1);
  assert.equal(countAt(23, 1), 0);
  assert.equal(nextAt(30, 0), 1);
});
