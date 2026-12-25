import { test } from "node:test";
import assert from "node:assert/strict";
import { SONGS, TAPE_SONGS, chord, hits, midi, songTitle, tune } from "./songs.ts";
import { DISTRICTS, TAPES } from "./world.ts";

test("every bar adds up and every chord can be played", () => {
  for (const s of SONGS) {
    assert.equal(s.chords.length % s.lead.bars.length, 0, `${s.title}: tune and chords drift apart`);
    s.chords.forEach((c) => {
      const k = chord(c);
      assert.ok(k.notes.length >= 2 && k.root >= 33 && k.root < 45, `${s.title}: ${c}`);
      assert.ok(k.notes.every((n) => n >= 53 && n < 65), `${s.title}: ${c} jumps about`);
    });
    s.lead.bars.forEach((b) => tune(b).forEach((e) => assert.ok(e.note >= 64 && e.note <= 88, `${s.title}: a note too far`)));
    for (const r of [...s.bass, ...s.comp.at, ...(s.arp ? [s.arp.at] : []), ...Object.values(s.drums).flat()]) assert.equal(r.length, 16, `${s.title}: ${r}`);
  }
});

test("the tune agrees with the chords on the strong beats", () => {
  for (const s of SONGS) {
    let on = 0;
    let all = 0;
    s.lead.bars.forEach((b, i) => {
      const c = chord(s.chords[i]);
      const pcs = new Set([...c.notes, c.root].map((n) => n % 12));
      for (const e of tune(b)) if (e.len >= 4) { all++; if (pcs.has(e.note % 12) || pcs.has((e.note + 10) % 12)) on++; }
    });
    assert.ok(on / all > 0.66, `${s.title}: only ${on} of ${all} long notes belong to their chord`);
  }
});

test("reads the notation", () => {
  assert.equal(midi("A4"), 69);
  assert.equal(midi("Bb4"), 70);
  assert.deepEqual(hits("x--.o"), [{ step: 0, len: 3, ch: "x" }, { step: 4, len: 1, ch: "o" }]);
  assert.throws(() => tune("C5.4"));
});

test("there is a tape for every district, with a piece on it", () => {
  assert.equal(TAPES.length, DISTRICTS.length);
  assert.deepEqual([...TAPE_SONGS].sort(), DISTRICTS.map((d) => d.id).sort());
  TAPE_SONGS.forEach((id) => assert.ok(songTitle(id)));
});
