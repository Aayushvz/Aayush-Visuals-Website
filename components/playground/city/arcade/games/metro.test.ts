import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../kit.ts";
import { DAY, Metro, ROOM, type Shape, type Stop } from "./metro.ts";

const make = (at: [number, number, Shape][]) => {
  const m = new Metro(400, 300, seeded(1));
  m.stops = at.map(([x, y, k], id): Stop => ({ id, x, y, k, wait: [], full: 0, born: 0 }));
  return m;
};
const calm = (m: Metro, n: number) => { for (let i = 0; i < n && !m.over; i++) { const t = m.t; m.t = 1; m.step(); m.t = t; } };

test("a rider is taken to the shape they want", () => {
  const m = make([[50, 50, 0], [150, 50, 1], [250, 50, 2]]);
  m.draw(0, 1);
  m.extend(0, "tail", 2);
  m.stops[0].wait = [2, 1];
  calm(m, 900);
  assert.equal(m.score, 2);
  assert.equal(m.trains[0].riders.length, 0);
});

test("a rider changes trains when that is the way", () => {
  const m = make([[50, 50, 0], [150, 50, 0], [150, 200, 2]]);
  m.draw(0, 1);
  m.draw(1, 2);
  m.stops[0].wait = [2];
  calm(m, 1400);
  assert.equal(m.score, 1);
});

test("nobody boards a train that cannot help them", () => {
  const m = make([[50, 50, 0], [150, 50, 0], [150, 200, 2]]);
  m.draw(0, 1);
  m.stops[0].wait = [2];
  calm(m, 900);
  assert.deepEqual(m.stops[0].wait, [2]);
});

test("closing a line gives its train back and leaves its riders on a platform", () => {
  const m = make([[50, 50, 0], [150, 50, 0], [250, 50, 2]]);
  m.draw(0, 1);
  m.extend(0, "tail", 2);
  m.stops[0].wait = [2, 2];
  calm(m, 60);
  assert.equal(m.trains[0].riders.length, 2);
  m.clear(0);
  assert.equal(m.spare, 3);
  assert.equal(m.stops.reduce((n, s) => n + s.wait.length, 0), 2);
});

test("lines can be extended, looped, cut into and trimmed without losing a train", () => {
  const m = make([[50, 50, 0], [150, 50, 1], [250, 50, 2], [250, 200, 0], [50, 200, 1]]);
  m.draw(0, 1);
  assert.ok(m.extend(0, "tail", 2));
  assert.ok(m.extend(0, "tail", 3));
  assert.ok(!m.extend(0, "tail", 1), "a line calls once at each stop");
  assert.ok(m.extend(0, "tail", 0));
  assert.ok(m.lines[0]!.loop);
  calm(m, 700);
  assert.ok(m.insert(0, 3, 4));
  calm(m, 700);
  for (let i = 0; i < 6; i++) { m.trim(0, i % 2 ? "head" : "tail"); calm(m, 50); }
  assert.equal(m.lines[0], null);
  assert.equal(m.spare, 3);
});

/** a plain player: joins every new stop to the nearest line that will have it */
const manage = (m: Metro) => {
  if (m.gift) m.choose(m.gift.includes("line") && m.lines.every(Boolean) ? "line" : m.gift[0]);
  const lonely = m.stops.find((s) => !m.lines.some((l) => l?.stops.includes(s.id)));
  if (!lonely) return;
  const free = m.lines.indexOf(null);
  const near = m.stops.filter((s) => s !== lonely).sort((a, b) => Math.hypot(a.x - lonely.x, a.y - lonely.y) - Math.hypot(b.x - lonely.x, b.y - lonely.y));
  if (free >= 0) { const i = m.draw(lonely.id, near[0].id); m.extend(i, "tail", near.find((s) => s.k !== near[0].k)!.id); return; }
  let best = { d: Infinity, i: 0, end: "tail" as "head" | "tail" };
  m.lines.forEach((l, i) => { if (l && !l.loop) for (const end of ["head", "tail"] as const) { const s = m.stops[end === "head" ? l.stops[0] : l.stops[l.stops.length - 1]]; const d = Math.hypot(s.x - lonely.x, s.y - lonely.y); if (d < best.d) best = { d, i, end }; } });
  m.extend(best.i, best.end, lonely.id);
};

test("a careful player lasts for days, a careless one does not", () => {
  const days: number[] = [];
  for (let s = 0; s < 12; s++) {
    const m = new Metro(400, 300, seeded(s));
    for (let i = 0; i < DAY * 30 && !m.over; i++) { if (i % 20 === 0) manage(m); m.step(); }
    days.push(m.day);
    assert.ok(m.over, "it always ends");
    assert.ok(m.stops.every((a) => m.stops.every((b) => a === b || Math.hypot(a.x - b.x, a.y - b.y) > 30)));
  }
  days.sort((a, b) => a - b);
  assert.ok(days[6] >= 5, `half the nights end by day ${days[6]}`);
  const m = new Metro(400, 300, seeded(1));
  for (let i = 0; i < DAY * 9 && !m.over; i++) { if (m.gift) m.choose(m.gift[0]); m.step(); }
  assert.ok(m.over && m.day <= 6, `with no trains it lasted ${m.day}`);
  assert.ok(m.at!.wait.length > ROOM);
});
