import { test } from "node:test";
import assert from "node:assert/strict";
import { Golf, HOLES, LIMIT, R, type P } from "./golf.ts";

const inside = ([x, y]: P, p: P[]) => {
  let on = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on;
  return on;
};
const roll = (g: Golf) => { for (let i = 0; i < 1600 && !g.still && !g.rest; i++) g.step(); };

/** tries every shot worth trying from wherever it has got to */
const solve = (n: number) => {
  let from: { x: number; y: number; t: number }[] = [{ x: HOLES[n].tee[0], y: HOLES[n].tee[1], t: 0 }];
  for (let shot = 1; shot <= 5; shot++) {
    const seen = new Map<string, { x: number; y: number; t: number }>();
    for (const f of from)
      for (let a = 0; a < 60; a++)
        for (const p of [0.12, 0.25, 0.4, 0.6, 0.8, 1])
          for (const wait of HOLES[n].slide || HOLES[n].mill ? [0, 40, 90] : [0]) {
            const g = new Golf(n);
            g.x = f.x; g.y = f.y; g.t = f.t + wait;
            g.hit((a / 60) * 6.283, p);
            const was = g.strokes;
            roll(g);
            if (g.rest) return shot;
            assert.ok(inside([g.x, g.y], HOLES[n].out), `${HOLES[n].name}: out at ${g.x},${g.y}`);
            if (g.strokes === was) seen.set(`${Math.round(g.x / 14)},${Math.round(g.y / 14)}`, { x: g.x, y: g.y, t: g.t });
          }
    /* keep a spread of places, not every one */
    from = [...seen.values()].filter((_, i, l) => i % Math.ceil(l.length / 9) === 0);
  }
  return 99;
};

for (const [n, h] of HOLES.entries())
  test(`${h.name} can be done in par, ${h.par}`, () => {
    assert.ok(inside(h.tee, h.out) && inside(h.cup, h.out));
    const best = solve(n);
    assert.ok(best <= h.par, `the best found is ${best}`);
  });

test("a splash costs a stroke and puts the ball back", () => {
  const g = new Golf(3);
  g.hit(-Math.PI / 2, 0.7);
  roll(g);
  assert.equal(g.strokes, 2);
  assert.deepEqual([g.x, g.y], HOLES[3].tee);
});

test("nobody is kept on a hole for ever, and nine holes end the round", () => {
  const g = new Golf();
  for (let i = 0; i < 90_000 && !g.done; i++) {
    if (g.still) g.hit(1.57, 0.05);
    g.step();
  }
  assert.ok(g.done);
  assert.equal(g.card.length, 9);
  assert.equal(g.total, 9 * LIMIT);
  assert.ok(R < 7);
});
