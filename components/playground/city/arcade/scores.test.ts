import { test } from "node:test";
import assert from "node:assert/strict";
import { createScoreStore, type StorageLike } from "./scores.ts";

/* a storage that lives in a variable, so a test can seed and inspect it */
const mem = (seed: Record<string, string> = {}): StorageLike => {
  const data = { ...seed };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
};

test("an unseen game starts at zero", () => {
  assert.equal(createScoreStore(mem()).get("snake"), 0);
});

test("a higher score replaces the best, a lower one does not", () => {
  const s = createScoreStore(mem());
  assert.equal(s.set("snake", 10), 10);
  assert.equal(s.set("snake", 4), 10);
  assert.equal(s.get("snake"), 10);
});

test("each game keeps its own best", () => {
  const s = createScoreStore(mem());
  s.set("snake", 10);
  s.set("breakout", 3);
  assert.equal(s.get("snake"), 10);
  assert.equal(s.get("breakout"), 3);
});

test("a stored best survives a new store over the same backend", () => {
  const backend = mem();
  createScoreStore(backend).set("invaders", 7);
  assert.equal(createScoreStore(backend).get("invaders"), 7);
});

test("a corrupt stored value reads as zero", () => {
  const s = createScoreStore(mem({ "pg:arcade:snake": "not-a-number" }));
  assert.equal(s.get("snake"), 0);
});

test("a negative stored value reads as zero", () => {
  const s = createScoreStore(mem({ "pg:arcade:snake": "-5" }));
  assert.equal(s.get("snake"), 0);
});

test("a throwing backend never propagates", () => {
  const boom: StorageLike = {
    getItem() {
      throw new Error("site data blocked");
    },
    setItem() {
      throw new Error("site data blocked");
    },
  };
  const s = createScoreStore(boom);
  assert.equal(s.get("snake"), 0);
  assert.equal(s.set("snake", 5), 5);
  /* and the session mirror still holds it, so the best keeps rising
     even where nothing can be written */
  assert.equal(s.get("snake"), 5);
});

test("scores are whole numbers", () => {
  const s = createScoreStore(mem());
  assert.equal(s.set("snake", 9.7), 9);
});
