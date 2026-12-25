import { test } from "node:test";
import assert from "node:assert/strict";
import { canStand, FOLK, FRAMES, ITEMS, LANES, MAP_H, MAP_W, PLACES, placeAt, SPAWN, STROLLS, TAPES, DISTRICTS, districtAt } from "./world.ts";
import { findPath, smoothLine, clear } from "./path.ts";

/* The map is made by a script and played by an engine. These are the
   promises between the two: every door, tape and person can be reached. */

test("every door and tape can be walked to from the start", () => {
  assert.equal(PLACES.length, 15);
  assert.ok(canStand(SPAWN.x, SPAWN.y));
  for (const [name, x, y] of [...PLACES.map((p) => [p.id, p.x, p.y] as const), ...TAPES.map((t, i) => [`tape ${i}`, t[0], t[1]] as const)]) {
    const path = findPath(SPAWN.x, SPAWN.y, x, y);
    assert.ok(path.length, `no way to ${name}`);
    const [ex, ey] = path[path.length - 1];
    assert.ok(Math.hypot(ex - x, ey - y) < 22, `${name}: the path stops ${Math.hypot(ex - x, ey - y)} short`);
    let [ax, ay] = [SPAWN.x, SPAWN.y];
    for (const [bx, by] of path) {
      assert.ok(clear(ax, ay, bx, by), `${name}: the path walks through something at ${bx},${by}`);
      [ax, ay] = [bx, by];
    }
  }
});

test("every door and person has a name or something to say, and nobody stands in a wall", () => {
  for (const p of PLACES) assert.ok(p.name, p.id);
  for (const f of FOLK) {
    assert.ok(canStand(f.x, f.y), `${f.id} is stuck`);
    if (f.id !== "fan") assert.ok(f.lines.length, `${f.id} says nothing`);
  }
});

test("there is something to do in every district", () => {
  for (const d of DISTRICTS) {
    const here = PLACES.filter((p) => p.district.id === d.id).length + TAPES.filter((t) => districtAt(t[0], t[1]).id === d.id).length;
    assert.ok(here > 0, d.name);
  }
});

test("everything placed has a picture", () => {
  for (const i of ITEMS) assert.ok(FRAMES[i.name], i.name);
  for (const s of ["gondola0", "wheelrim", "wheelfront", "sails", "tape", "hero-d-idle0", "hero-ur-ride1", "spider-r-run7", "spider-ur-leap", "spider-d-crouch", "npc9-u-walk7"]) assert.ok(FRAMES[s], s);
});

test("no two lanes of traffic cross", () => {
  const lines = LANES.map((l) => smoothLine(l.p, l.loop, 46));
  for (let a = 0; a < lines.length; a++)
    for (let b = a + 1; b < lines.length; b++)
      for (let i = 0; i < lines[a].length; i += 4)
        for (let j = 0; j < lines[b].length; j += 4) {
          const [x, y] = lines[a][i];
          if (x < 0 || y < 0 || x > MAP_W || y > MAP_H) continue;
          assert.ok(Math.hypot(x - lines[b][j][0], y - lines[b][j][1]) > 38, `lanes ${a} and ${b} meet at ${x | 0},${y | 0}`);
        }
});

test("people out walking stay on ground they could stand on", () => {
  STROLLS.forEach((s, n) => {
    const bad = smoothLine(s, false, 12).filter(([x, y]) => !canStand(x, y - 6) || !canStand(x, y + 6));
    assert.ok(bad.length < 6, `stroll ${n} goes through something near ${bad[0]}`);
  });
});

test("every place has ground of its own that opens it and lets go of it", () => {
  assert.equal(placeAt(SPAWN.x, SPAWN.y), null, "nothing is open when you arrive");
  for (const p of PLACES) {
    const [x0, x1, y0, y1] = p.area;
    assert.equal(placeAt(p.x, p.y + 12), p, `${p.id}: its own door is not on its ground`);
    let free = 0;
    let all = 0;
    for (let x = x0 + 4; x < x1; x += 8) for (let y = y0 + 4; y < y1; y += 8) { all++; if (canStand(x, y)) free++; }
    assert.ok(free / all > 0.5, `${p.id}: only ${free} of ${all} can be stood on`);
    for (const q of PLACES) if (q !== p) assert.ok(x1 <= q.area[0] || q.area[1] <= x0 || y1 <= q.area[2] || q.area[3] <= y0, `${p.id} and ${q.id} share ground`);
    /* on the way out it holds a little past the edge, and no further */
    assert.equal(placeAt(p.x, y1 + 8, p), p);
    assert.equal(placeAt(p.x, y1 + 8), null);
    assert.notEqual(placeAt(p.x, y1 + 20, p), p);
  }
});
