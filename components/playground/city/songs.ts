/*
  The city's music, written down.

  One piece for each district and one for underground. A piece is a few bars
  of chords, some rhythms and a tune, and a plan that says who plays when, so
  it builds and thins out like a record instead of looping four bars forever.

  Rhythms are sixteen steps to a bar. In a bass line 0 is the chord's root,
  3 5 7 its other notes, 8 the octave, w a step into the next chord, - holds.
  Tunes are note.length pairs, in sixteenths; r is a rest.
*/
export type SongId = "garden" | "oldtown" | "yard" | "sports" | "square" | "festival" | "seaside" | "neon" | "downtown" | "below";
export type Voice = "keys" | "koto" | "nylon" | "organ" | "saw" | "bell" | "flute" | "sitar" | "square" | "pad" | "muted";

export type Song = {
  id: SongId;
  title: string;
  bpm: number;
  /** measured, so walking from one district to the next never needs the volume knob */
  level?: number;
  /** how late the off-beats fall, 0 to 0.3 */
  swing: number;
  chords: string[];
  bass: string[];
  bassTone: "round" | "synth" | "drone";
  comp: { voice: Voice; at: string[]; gain: number };
  arp?: { voice: Voice; at: string; gain: number };
  lead: { voice: Voice; bars: string[]; gain: number };
  pad?: number;
  drums: Record<string, string[]>;
  /** eight bars each: b bass, c chords, a arpeggio, l tune, p pad, d drums, h hats only */
  plan: string[];
};

export const SONGS: Song[] = [
  {
    id: "garden", title: "Koi", bpm: 72, swing: 0,
    chords: ["Dsus2", "Bm7", "Gmaj7", "Asus4", "Dsus2", "F#m7", "Gmaj7", "Asus2"],
    bass: ["0-------5-------", "0-------0---5---"], bassTone: "round",
    comp: { voice: "pad", at: ["x---------------"], gain: 0.5 },
    arp: { voice: "koto", at: "0.2.4..3.1.2....", gain: 0.62 },
    lead: { voice: "flute", gain: 0.55, bars: [
      "r.4 A4.2 B4.2 D5.8", "E5.3 D5.1 B4.8 r.4", "r.2 B4.2 D5.2 E5.2 F#5.6 E5.2", "E5.10 r.6",
      "r.4 A5.4 F#5.4 E5.4", "F#5.2 E5.2 C#5.8 r.4", "B4.4 D5.4 E5.2 D5.6", "B4.2 A4.10 r.4"] },
    pad: 0.5,
    drums: { woodblock: ["x...........x...", "x.........x....."], shaker: ["....x.......x..."] },
    plan: ["pa", "pab", "pabl", "pabld", "pbd", "pabl", "pa", "pabld"],
  },
  {
    id: "oldtown", title: "Clock Street", bpm: 104, swing: 0.24,
    chords: ["Fmaj7", "D7", "Gm7", "C9", "Am7", "D7", "Gm7", "C9"],
    bass: ["0---3---5---w---", "0---5---3---w---", "8---5---3---w---"], bassTone: "round",
    comp: { voice: "keys", at: ["....x-....x-....", "x-....x-....x-..", "..x-....x-..x-.."], gain: 0.52 },
    lead: { voice: "muted", gain: 0.5, bars: [
      "r.2 C5.2 E5.2 G5.2 A5.4 G5.2 E5.2", "F#5.6 D5.2 C5.4 r.4", "r.2 Bb4.2 D5.2 F5.2 A5.2 G5.2 F5.2 D5.2", "E5.6 D5.2 C5.6 r.2",
      "r.2 E5.2 G5.2 E5.2 C6.4 B5.2 A5.2", "C6.2 A5.2 F#5.4 D5.4 r.4", "Bb5.4 A5.2 G5.2 F5.4 D5.2 F5.2", "E5.2 G5.2 D5.4 C5.4 r.4"] },
    drums: { brush: ["x..xx..xx..xx..x"], ride: ["x...x.x.x...x.x."], kick: ["x.......x......."] },
    plan: ["bch", "bcd", "bcdl", "bcdl", "bcd", "bcdl", "cl", "bcdl"],
  },
  {
    id: "yard", title: "Shift Change", level: 1.55, bpm: 98, swing: 0.1,
    chords: ["Em7", "Em7", "A7", "A7", "Em7", "Em7", "Cmaj7", "B7"],
    bass: ["0..0..8.7..5.0..", "0..0..8.0.35.w.."], bassTone: "synth",
    comp: { voice: "muted", at: ["..x...x...x..x..", "..x..x....x.x..."], gain: 0.5 },
    lead: { voice: "organ", gain: 0.36, bars: [
      "E5.2 r.1 G5.1 A5.2 G5.2 E5.4 r.4", "r.4 D5.2 E5.2 G5.2 E5.6", "E5.2 r.1 G5.1 A5.2 C#6.2 A5.4 r.4", "r.2 G5.2 A5.2 G5.2 E5.8",
      "B5.2 r.1 A5.1 G5.2 A5.2 B5.4 r.4", "r.4 D6.2 B5.2 A5.2 G5.6", "G5.4 E5.4 B5.4 G5.4", "F#5.4 D#5.4 A5.6 r.2"] },
    drums: { kick: ["x..x....x.x.....", "x..x....x..x...."], snare: ["....x.......x..."], hat: ["x.x.x.x.x.x.x.xx"], clank: ["......x.......x.", ".............x.."] },
    plan: ["bd", "bcd", "bcdl", "bcd", "cd", "bcdl", "bcdl", "bd"],
  },
  {
    id: "sports", title: "Home Crowd", level: 1.4, bpm: 122, swing: 0,
    chords: ["C", "G", "Am7", "F", "C", "G", "F", "Gsus4"],
    bass: ["0.0.0.0.0.0.5.w.", "0.0.8.0.0.0.5.w."], bassTone: "synth",
    comp: { voice: "organ", at: ["x-..x-..x-x-....", "x-..x-....x-x-.."], gain: 0.36 },
    lead: { voice: "saw", gain: 0.3, bars: [
      "G5.2 G5.2 A5.2 G5.2 E5.4 C5.4", "D5.2 D5.2 E5.2 D5.2 B4.8", "C5.2 D5.2 E5.4 A5.4 G5.4", "F5.6 E5.2 D5.8",
      "G5.2 G5.2 A5.2 G5.2 C6.4 G5.4", "B5.2 A5.2 G5.4 D5.8", "A5.4 G5.2 F5.2 E5.4 D5.4", "D5.4 E5.4 D5.6 r.2"] },
    drums: { kick: ["x...x...x...x..."], clap: ["....x.......x...", "....x.......x.x."], hat: ["..x...x...x...x."], tom: ["................", "................", "................", "..........x.xx.x"] },
    plan: ["bd", "bcd", "bcdl", "bcdl", "cd", "bcd", "bcdl", "bcdl"],
  },
  {
    id: "festival", title: "Big Wheel", level: 0.68, bpm: 112, swing: 0.08,
    chords: ["D5", "D5", "Cadd9", "D5", "D5", "Gm7", "Cadd9", "D5"],
    bass: ["0--0..0-0--0..5-", "0--0..8-0--5..0-"], bassTone: "drone",
    comp: { voice: "bell", at: ["x.....x.....x..."], gain: 0.22 },
    arp: { voice: "sitar", at: "0.1.2.1.3.1.2.1.", gain: 0.3 },
    lead: { voice: "sitar", gain: 0.62, bars: [
      "D5.2 Eb5.2 F#5.4 G5.2 F#5.2 Eb5.4", "D5.2 Eb5.1 D5.1 C5.4 D5.8", "E5.2 G5.2 A5.4 Bb5.2 A5.2 G5.4", "F#5.4 Eb5.2 F#5.2 D5.8",
      "A5.3 Bb5.1 A5.2 G5.2 F#5.4 A5.4", "Bb5.4 A5.2 G5.2 D5.8", "C6.2 Bb5.2 A5.2 G5.2 E5.4 G5.4", "F#5.2 Eb5.2 F#5.2 G5.2 D5.8"] },
    drums: { tabla: ["x..o.xo.x..o.oxo", "x..o.xo.xxo.x.oo"], kick: ["x.......x.......", "x.....x.x......."], shaker: ["x.xxx.xxx.xxx.xx"], clap: ["....x.......x..."] },
    plan: ["ab", "abd", "bdl", "abdl", "abcd", "bdl", "abcdl", "ad"],
  },
  {
    id: "seaside", title: "Low Tide", bpm: 88, swing: 0,
    chords: ["Amaj7", "F#m7", "Bm9", "E7", "Amaj7", "C#m7", "Dmaj7", "E7"],
    bass: ["0-----5-5-----0-", "0-----5-5-----w-"], bassTone: "round",
    comp: { voice: "nylon", at: ["x..x..x...x..x..", "..x..x..x..x.x.."], gain: 0.55 },
    lead: { voice: "flute", gain: 0.46, bars: [
      "r.4 C#5.2 E5.2 G#5.6 F#5.2", "E5.4 C#5.8 r.4", "r.2 D5.2 F#5.2 A5.2 C#6.4 B5.4", "B5.2 G#5.2 E5.8 r.4",
      "r.4 E5.2 A5.2 C#6.4 B5.2 A5.2", "G#5.6 E5.2 C#5.4 r.4", "F#5.2 A5.2 F#5.2 D5.2 E5.4 F#5.4", "G#5.4 F#5.2 E5.6 r.4"] },
    pad: 0.28,
    drums: { rim: ["x..x..x...x.x...", "x..x..x...x..x.."], shaker: ["xoxoxoxoxoxoxoxo"], kick: ["x.....x.x.....x."] },
    plan: ["cp", "bcp", "bcdp", "bcdlp", "bcd", "bcdlp", "bcdl", "clp"],
  },
  {
    id: "neon", title: "After Ten", level: 1.5, bpm: 108, swing: 0,
    chords: ["Am7", "Am7", "Fmaj7", "Fmaj7", "Cmaj7", "Cmaj7", "G", "E7"],
    bass: ["0.00.00.0.00.080"], bassTone: "synth",
    comp: { voice: "pad", at: ["x---------------"], gain: 0.5 },
    arp: { voice: "square", at: "0214321402143214", gain: 0.2 },
    lead: { voice: "saw", gain: 0.36, bars: [
      "E5.6 D5.2 C5.4 A4.4", "B4.4 C5.4 E5.8", "A5.6 G5.2 F5.4 E5.4", "C5.4 D5.4 E5.8",
      "G5.6 E5.2 C5.4 E5.4", "D5.2 E5.2 G5.4 B5.8", "D6.4 B5.4 G5.4 A5.4", "G#5.8 E5.4 r.4"] },
    pad: 0.4,
    drums: { kick: ["x...x...x...x..."], gated: ["....x.......x..."], hat: ["..x...x...x...x.", "..x...x...x.x.x."], tom: ["................", "................", "................", "............xxoo"] },
    plan: ["ap", "abp", "abdp", "abdl", "bdlp", "abdp", "abdlp", "abdl"],
  },
  {
    id: "downtown", title: "Last Train", bpm: 80, swing: 0.2,
    chords: ["Dm9", "G13", "Cmaj9", "A7", "Dm9", "G13", "Em7", "A7"],
    bass: ["0-----0.5---3---", "0-----0.....8.w."], bassTone: "round",
    comp: { voice: "keys", at: ["x-----..x---....", "x---..x-----.x--"], gain: 0.66 },
    lead: { voice: "bell", gain: 0.36, bars: [
      "r.6 A5.2 F5.2 E5.2 C5.4", "D5.2 E5.2 B4.8 r.4", "r.4 G5.2 E5.2 D5.2 B4.6", "C#5.4 E5.2 G5.2 A5.4 r.4",
      "r.4 C6.2 A5.2 F5.2 E5.2 F5.4", "E5.2 D5.2 B4.4 A4.8", "r.2 B4.2 D5.2 G5.2 F#5.2 E5.2 D5.4", "C#5.4 Bb4.4 A4.8"] },
    drums: { kick: ["x......x..x.....", "x..x......x....."], snare: ["....x.......x..."], hat: ["x.x.x.x.x.xxx.x."], crackle: ["x..............."] },
    plan: ["c", "bc", "bcd", "bcdl", "bcd", "bcdl", "cl", "bcdl"],
  },
  {
    id: "below", title: "Below", bpm: 66, swing: 0,
    chords: ["Cm9", "Cm9", "Abmaj7", "Fm7", "Cm9", "Ebmaj7", "Dm7b5", "G7"],
    bass: ["0---------------", "0-------5-------"], bassTone: "drone",
    comp: { voice: "pad", at: ["x---------------"], gain: 0.55 },
    arp: { voice: "bell", at: "0.....3...1.....", gain: 0.22 },
    lead: { voice: "bell", gain: 0.26, bars: [
      "r.8 G5.4 Eb5.4", "D5.8 r.8", "r.4 C5.4 Eb5.4 G5.4", "Ab5.8 r.8", "r.8 Bb5.4 G5.4", "F5.4 Eb5.4 D5.8", "r.4 Ab5.4 F5.4 D5.4", "B4.12 r.4"] },
    pad: 0.5,
    drums: { tom: ["x...............", "..........o....."], woodblock: ["................", "......x........."] },
    plan: ["p", "pab", "pabl", "pabd", "pbl", "pabd", "pabld", "pa"],
  },
];

/** which piece belongs to a place; the square keeps the city's own theme */
export const THEME = { id: "square" as const, title: "City Skyline" };
/** in the order the tapes lie on the map, north-west to south-east */
export const TAPE_SONGS: SongId[] = ["garden", "oldtown", "yard", "sports", "square", "festival", "seaside", "neon", "downtown"];
export const songTitle = (id: SongId) => (id === "square" ? THEME.title : SONGS.find((s) => s.id === id)!.title);

/* ── reading it back ──────────────────────────────────────────────── */

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`not a note: ${name}`);
  return 12 * (Number(m[3]) + 1) + LETTER[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
}

const SHAPES: Record<string, number[]> = {
  "": [0, 4, 7], "5": [0, 7, 12], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], "7": [0, 4, 7, 10], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14],
  "9": [0, 4, 7, 10, 14], "13": [0, 4, 10, 14, 21], add9: [0, 4, 7, 14], sus2: [0, 2, 7], sus4: [0, 5, 7], m7b5: [0, 3, 6, 10],
};
export type Chord = { root: number; third: number; fifth: number; seventh: number; notes: number[] };
export function chord(name: string): Chord {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name);
  const shape = m && SHAPES[m[3]];
  if (!m || !shape) throw new Error(`not a chord: ${name}`);
  const pc = (LETTER[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? 11 : 0)) % 12;
  /* every note folded into one middle octave and a half, so the hand hardly moves */
  const notes = [...new Set(shape.map((i) => 53 + ((pc + i - 53) % 12 + 12) % 12))].sort((a, b) => a - b);
  const root = 33 + ((pc - 33) % 12 + 12) % 12;
  return { root, third: root + (shape[1] ?? 4), fifth: root + (shape[2] ?? 7), seventh: root + (shape[3] ?? 10), notes };
}

export type Ev = { step: number; len: number; note: number };
export function tune(bar: string): Ev[] {
  const out: Ev[] = [];
  let step = 0;
  for (const tok of bar.trim().split(/\s+/)) {
    const [n, l] = [tok.slice(0, tok.lastIndexOf(".")), Number(tok.slice(tok.lastIndexOf(".") + 1))];
    if (n !== "r") out.push({ step, len: l, note: midi(n) });
    step += l;
  }
  if (step !== 16) throw new Error(`a bar of ${step}: ${bar}`);
  return out;
}

/** hits in a rhythm, with how long each is held */
export function hits(p: string): { step: number; len: number; ch: string }[] {
  const out: { step: number; len: number; ch: string }[] = [];
  for (let i = 0; i < p.length; i++) {
    if (p[i] === "." || p[i] === "-") continue;
    let l = 1;
    while (p[i + l] === "-") l++;
    out.push({ step: i, len: l, ch: p[i] });
  }
  return out;
}
