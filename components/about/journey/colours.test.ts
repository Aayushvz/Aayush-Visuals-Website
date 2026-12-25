import test from "node:test";
import assert from "node:assert/strict";
import { MILESTONES } from "../story.ts";
import { skyColours, toLch, toRgb } from "./colours.ts";

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

test("each year gets exactly its own colours", () => {
  const at = skyColours(MILESTONES);
  MILESTONES.forEach((m, i) => {
    [m.wall, m.paint].forEach((c, w) => at(i, w as 0 | 1).forEach((v, k) => assert.ok(Math.abs(v - hex(c)[k]) < 1.5, `${m.year} ${c}`)));
  });
});

test("the sky never turns grey between two years, and never jumps", () => {
  const at = skyColours(MILESTONES);
  const least = Math.min(...MILESTONES.map((m) => toLch(m.wall)[1]));
  let last = at(0, 0);
  for (let x = 0; x <= MILESTONES.length - 1; x += 0.02) {
    const c = at(x, 0);
    const [, C] = toLch("#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""));
    assert.ok(C > least * 0.8, `grey at ${x}`);
    assert.ok(c.every((v, k) => Math.abs(v - last[k]) < 12), `jump at ${x}`);
    last = c;
  }
  assert.ok(toRgb([1, 0, 0]).every((v) => Math.abs(v - 255) < 0.5));
});
