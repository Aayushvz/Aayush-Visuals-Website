/*
  What every game in the city is made of.

  A game is a runner: it is stepped sixty times a second with whatever the
  player is pressing, drawn once a frame, and asked how it is going. The
  rules of each live in a file of their own with no canvas in it, so they
  can be tested by playing them.
*/
import type { Sfx, SongId } from "../audio.ts";

export type Code = "up" | "down" | "left" | "right" | "a" | "b" | "c";
export const CODES: Code[] = ["up", "down", "left", "right", "a", "b", "c"];
export type Input = {
  held: Record<Code, boolean>;
  /** true for the one step after a press */
  tap: Record<Code, boolean>;
  /** finger or mouse, in the game's own units */
  ptr: { x: number; y: number; down: boolean; went: boolean; left: boolean; seen: boolean };
};
const none = () => ({ up: false, down: false, left: false, right: false, a: false, b: false, c: false });
export const idle = (over: Partial<Input["held"]> = {}, tap: Partial<Input["tap"]> = {}): Input => ({
  held: { ...none(), ...over },
  tap: { ...none(), ...tap },
  ptr: { x: 0, y: 0, down: false, went: false, left: false, seen: false },
});

export type Sound = (k: Sfx, pitch?: number) => void;
export type Status = { score: number; end: "won" | "lost" | null; side: [label: string, value: string][] };
export type Runner = { step(i: Input): void; draw(c: CanvasRenderingContext2D, t: number): void; status(): Status; /** the rules themselves, for looking at from a console */ rules?: unknown };
export type GameDef = {
  title: string;
  song: SongId;
  /** what you are trying to do, in one breath */
  goal: string;
  how: { keys: string[]; text: string }[];
  /** the same, for thumbs */
  touch: string[];
  pad?: { dirs?: "four" | "sides"; a?: string; b?: string; c?: string };
  /** a flick on the picture counts as a direction */
  swipe?: boolean;
  score: string;
  /** golf: fewer is better, and only a finished round counts */
  low?: boolean;
  size(portrait: boolean): [number, number];
  start(size: [number, number], sound: Sound, rnd: () => number): Runner;
};

/** the same numbers every time for the same seed */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ── drawing ──────────────────────────────────────────────────────── */

let face = "monospace";
export const setFace = (f: string) => void (face = f);
export function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, align: CanvasTextAlign = "left", edge?: string) {
  c.font = `${size}px ${face}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  if (edge) {
    c.lineJoin = "round";
    c.lineWidth = size * 0.42;
    c.strokeStyle = edge;
    c.strokeText(s, x, y);
  }
  c.fillStyle = fill;
  c.fillText(s, x, y);
}
export function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
export function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, 7);
  c.fill();
}
/** light spilling from a point */
export function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, a = 0.5) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, "transparent");
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha *= a;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
const pics = new Map<string, HTMLCanvasElement>();
/** a small picture written out as rows of letters, painted once and kept */
export function pixels(c: CanvasRenderingContext2D, key: string, rows: string[], ink: Record<string, string>, x: number, y: number, size: number, flip = false) {
  let p = pics.get(key);
  if (!p) {
    p = document.createElement("canvas");
    p.width = rows[0].length;
    p.height = rows.length;
    const k = p.getContext("2d")!;
    rows.forEach((r, j) => [...r].forEach((ch, i) => {
      if (ink[ch]) { k.fillStyle = ink[ch]; k.fillRect(i, j, 1, 1); }
    }));
    pics.set(key, p);
  }
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  c.drawImage(p, (-p.width * size) / 2, (-p.height * size) / 2, p.width * size, p.height * size);
  c.restore();
}

/** sparks, numbers that float up, and the shake after a bang */
export class Fx {
  bits: { x: number; y: number; vx: number; vy: number; t: number; life: number; c: string; r: number; g: number }[] = [];
  pops: { x: number; y: number; t: number; s: string; c: string; size: number }[] = [];
  shake = 0;
  burst(x: number, y: number, n: number, c: string | string[], speed = 1.6, g = 0.03, r = 1.6) {
    for (let i = 0; i < n && this.bits.length < 420; i++) {
      const a = Math.random() * 6.283;
      const v = speed * (0.3 + Math.random());
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 18 + Math.random() * 26, c: Array.isArray(c) ? c[i % c.length] : c, r: r * (0.5 + Math.random()), g });
    }
  }
  pop(x: number, y: number, s: string, c = "#fff4dc", size = 7) {
    this.pops.push({ x, y, t: 0, s, c, size });
  }
  step() {
    this.shake *= 0.88;
    for (const b of this.bits) { b.t++; b.x += b.vx; b.y += b.vy; b.vy += b.g; b.vx *= 0.98; }
    this.bits = this.bits.filter((b) => b.t < b.life);
    for (const p of this.pops) p.t++;
    this.pops = this.pops.filter((p) => p.t < 50);
  }
  jolt(c: CanvasRenderingContext2D) {
    if (this.shake > 0.2) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
  }
  draw(c: CanvasRenderingContext2D) {
    for (const b of this.bits) {
      c.globalAlpha = 1 - b.t / b.life;
      c.fillStyle = b.c;
      c.fillRect(b.x - b.r / 2, b.y - b.r / 2, b.r, b.r);
    }
    for (const p of this.pops) {
      c.globalAlpha = clamp((50 - p.t) / 16, 0, 1);
      text(c, p.s, p.x, p.y - p.t * 0.34, p.size, p.c, "center", "rgba(8,9,24,.8)");
    }
    c.globalAlpha = 1;
  }
}
