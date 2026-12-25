import { test } from "node:test";
import assert from "node:assert/strict";
import { word } from "./words.ts";

test("words are there while the camera rests, and gone in between", () => {
  const span: [number, number] = [2, 2.5];
  for (const order of [0, 1, 4, 9]) {
    assert.equal(word(1.7, span, order)[0], 0);
    /* before the page takes them along, not after */
    assert.equal(word(2.5, span, order)[0], 0);
    for (let at = 2.15; at <= 2.35; at += 0.05) {
      assert.ok(word(at, span, order)[0] > 0.99, `block ${order} at ${at}`);
      assert.ok(word(at, span, order)[1] < 0.5);
    }
  }
});

test("the title is ahead of what follows it", () => {
  assert.ok(word(1.92, [2, 2.5], 0)[0] > word(1.92, [2, 2.5], 1)[0]);
});
