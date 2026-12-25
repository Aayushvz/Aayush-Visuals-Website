import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../kit.ts";
import { FLOORS, N, Undercity, type Boon } from "./undercity.ts";

const empty = () => {
  const g = new Undercity(seeded(1));
  g.foes = [];
  g.items = [];
  g.map.fill(1);
  [g.x, g.y] = [10, 10];
  return g;
};

test("on every floor the stairs and everything lying about can be reached", () => {
  for (let s = 0; s < 60; s++) {
    const g = new Undercity(seeded(s));
    for (let f = 1; f <= FLOORS; f++) {
      const d = g.field([{ x: g.x, y: g.y }]);
      if (f < FLOORS) assert.ok(d[g.map.indexOf(3)] < 200, `seed ${s} floor ${f}`);
      else assert.ok(g.boss);
      for (const o of [...g.items, ...g.foes]) assert.ok(d[o.y * N + o.x] < 200);
      if (f === FLOORS) break;
      const i = g.map.indexOf(3);
      g.foes = [];
      g.items = [];
      g.x = (i % N) + (g.tile((i % N) + 1, Math.floor(i / N)) ? 1 : -1);
      g.y = Math.floor(i / N);
      g.move(i % N - g.x, 0);
      assert.ok(g.offer && new Set(g.offer).size === 3);
      g.take(g.offer[0]);
      assert.equal(g.floor, f + 1);
    }
  }
});

test("a brute can be stepped away from, because it shows its hand", () => {
  const g = empty();
  const b = g.add("brute", { x: 11, y: 10 });
  b.awake = true;
  g.wait();
  assert.equal(b.wind, 1);
  g.move(0, 1);
  assert.equal(g.hp, 12);
  b.x = 11; b.y = 11; b.at = 0; b.wind = 0;
  g.wait();
  g.wait();
  assert.equal(g.hp, 7);
});

test("an arrow flies where it was aimed", () => {
  const g = empty();
  const a = g.add("archer", { x: 14, y: 10 });
  a.awake = true;
  g.wait();
  assert.equal(a.wind, 1);
  g.move(0, 1);
  assert.equal(g.hp, 12);
});

test("the coat softens a blow but never stops it, and a flask never overfills", () => {
  const g = empty();
  g.coat = 2;
  g.add("rat", { x: 11, y: 10 }).awake = true;
  g.wait();
  assert.equal(g.hp, 11);
  g.foes = [];
  g.drink();
  assert.deepEqual([g.hp, g.potions], [12, 0]);
  assert.equal(g.drink(), false);
});

/** explores, fights in the open, drinks when low and steps out of the way */
const play = (seed: number) => {
  const g = new Undercity(seeded(seed));
  const want: Boon[] = ["blade", "heart", "plate", "leech", "potions", "thorns", "bombs", "swift"];
  let dodged = 0;
  for (let i = 0; i < 4000 && !g.over && !g.won; i++) {
    if (g.offer) { g.take(want.find((b) => g.offer!.includes(b))!); continue; }
    if (g.hp <= g.max * 0.4 && g.drink()) continue;
    const close = g.foes.filter((f) => Math.max(Math.abs(f.x - g.x), Math.abs(f.y - g.y)) <= 2);
    if ((close.length > 2 || (g.boss && close.includes(g.boss))) && g.throwBomb()) continue;
    const bad = (x: number, y: number) => g.marks.some((m) => m.x === x && m.y === y) || g.foes.some((f) => f.wind && f.k === "brute" && f.x + f.dir.x === x && f.y + f.dir.y === y);
    if (bad(g.x, g.y) && dodged++ < 40) { const o = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([x, y]) => g.tile(g.x + x, g.y + y) && !g.foeAt(g.x + x, g.y + y) && !bad(g.x + x, g.y + y)); if (o) { g.move(o[0], o[1]); continue; } }
    const goals = g.foes.filter((f) => g.lit[f.y * N + f.x]).length ? g.foes.filter((f) => g.lit[f.y * N + f.x]) : g.items.length ? g.items : [{ x: g.map.indexOf(3) % N, y: Math.floor(g.map.indexOf(3) / N) }];
    const d = g.field([{ x: g.x, y: g.y }]);
    const to = [...goals].sort((a, b) => d[a.y * N + a.x] - d[b.y * N + b.x])[0];
    const p = g.route(g.floor === FLOORS && g.boss ? g.boss : to);
    if (p) g.move(p.x - g.x, p.y - g.y); else g.wait();
    assert.ok(g.tile(g.x, g.y) && g.foes.every((f) => g.tile(f.x, f.y) && (f.x !== g.x || f.y !== g.y)));
  }
  return g;
};

test("it can be won with sense, and is not won every time", () => {
  let won = 0;
  let deep = 0;
  for (let s = 0; s < 60; s++) { const g = play(s); if (g.won) won++; deep += g.floor; assert.ok(g.won || g.over, `seed ${s} never finished on floor ${g.floor}`); }
  assert.ok(won >= 6 && won <= 50, `${won} of 60 won, floor ${(deep / 60).toFixed(1)} on average`);
});
