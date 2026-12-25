/*
  What each place does when you step up to it.

  `c` is its colour, the one its light and its edge take; `rate` is how many
  things a second it throws into the air, and `mote` is what those are.
  Kinds: 1 falls, 2 flutters down, 3 hangs about.
*/
import type { Mote } from "./engine.ts";
import type { Place } from "./world.ts";

type Rnd = (a: number, b: number) => number;
type Life = { c: [number, number, number]; rate: number; mote(p: Place, t: number, rnd: Rnd): Partial<Mote> };

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
const pick = <T,>(a: T[], rnd: Rnd) => a[Math.min(a.length - 1, Math.floor(rnd(0, a.length)))];
const rgb = ([r, g, b]: [number, number, number]) => ({ r, g, b });
/* lit in its own colour, brighter than what is round it */
const LIT = 6 * 16 + 12;

/* squares of light rising off a pad, as if the screen were leaking */
const pixels = (c: string, more: string): Life => ({
  c: hex(c), rate: 26,
  mote: (_, __, rnd) => ({ ...rgb(hex(pick([c, c, more], rnd))), z: 1, vz: rnd(22, 52), life: rnd(0.9, 1.7), size: pick([2, 3], rnd), glow: LIT, kind: 0 }),
});
/* sheets of paper let go from above the door */
const paper = (c: string, sheet: string): Life => ({
  c: hex(c), rate: 9,
  mote: (p, _, rnd) => ({ ...rgb(hex(sheet)), x: p.x + rnd(-62, 62), y: p.y + rnd(8, 40), z: rnd(60, 86), vx: rnd(-10, 10), vz: rnd(-30, -18), life: rnd(2.4, 3.4), size: 4, kind: 2 }),
});

export const LIFE: Record<string, Life> = {
  pond: {
    c: hex("#ffb3cd"), rate: 20,
    mote: (_, __, rnd) => ({ z: rnd(6, 40), life: rnd(2, 4), r: 0.86, g: 1, b: 0.5, glow: 3 * 16 + 14, size: 2, kind: 3 }),
  },
  invoice: {
    c: hex("#ffc94a"), rate: 11,
    /* coins, tossed */
    mote: (p, _, rnd) => ({ ...rgb(hex("#ffd35c")), x: p.x + pick([-60, 62], rnd) + rnd(-5, 5), y: p.y + 12, z: 18, vx: rnd(-26, 26), vz: rnd(70, 130), life: rnd(0.9, 1.4), size: 3, glow: 4 * 16 + 9, kind: 1 }),
  },
  contract: paper("#7fa2ff", "#fff6e0"),
  cat: {
    c: hex("#ffbe1f"), rate: 60,
    /* a grinder at the edge of the bay */
    mote: (p, t, rnd) => Math.sin(t * 2.3) > -0.2
      ? { x: p.area[1] - 14, y: p.area[2] + 34, z: 14, vx: rnd(-90, -10), vy: rnd(-4, 16), vz: rnd(20, 100), life: rnd(0.25, 0.6), r: 1, g: 0.84, b: 0.45, glow: 4 * 16 + 15, size: 1.5, kind: 1 }
      : { life: 0 },
  },
  dpl: {
    c: hex("#5fe39a"), rate: 13,
    mote: (_, __, rnd) => ({ ...rgb(hex(pick(["#ffffff", "#e0463c", "#ffd35c", "#3fb27a"], rnd))), z: rnd(70, 110), vx: rnd(-8, 8), vz: rnd(-34, -20), life: rnd(2.4, 3.6), size: 3, kind: 2 }),
  },
  "mike-tyson-invitational": {
    c: hex("#ff4a50"), rate: 7,
    /* cameras going off along the ropes */
    mote: (p, _, rnd) => ({ x: pick([p.area[0] + 8, p.area[1] - 8], rnd) + rnd(-6, 6), y: rnd(p.area[2] + 10, p.area[3]), z: rnd(16, 30), life: 0.16, size: 5, r: 1, g: 1, b: 1, glow: LIT + 3, kind: 0 }),
  },
  yantra: {
    c: hex("#ffb02e"), rate: 40,
    /* sparks going round the figure on the floor */
    mote: (p, t, rnd) => {
      const a = t * 1.7 + pick([0, 2.094, 4.189], rnd);
      const [x0, x1, y0, y1] = p.area;
      return { ...rgb(hex(pick(["#ffb531", "#ff7ab0"], rnd))), x: (x0 + x1) / 2 + Math.cos(a) * 78, y: (y0 + y1) / 2 + Math.sin(a) * 38, z: 3, vz: rnd(8, 30), life: rnd(0.5, 1), glow: LIT, kind: 0 };
    },
  },
  dropby: {
    c: hex("#ff7a55"), rate: 30,
    /* the call going out, ring after ring */
    mote: (p, _, rnd) => {
      const a = rnd(0, 6.283);
      const [x0, x1, y0, y1] = p.area;
      return { ...rgb(hex("#ff8a6a")), x: (x0 + x1) / 2 - 4, y: (y0 + y1) / 2 - 4, z: 2, vx: Math.cos(a) * 46, vy: Math.sin(a) * 34, vz: 3, life: 1.1, glow: LIT, kind: 0 };
    },
  },
  golf: {
    c: hex("#7be08c"), rate: 9,
    mote: (_, __, rnd) => ({ ...rgb(hex("#a9ec9c")), z: rnd(20, 56), vx: rnd(14, 34), vz: rnd(-16, -8), life: rnd(1.6, 2.6), kind: 2 }),
  },
  webline: pixels("#4fe58d", "#d6ffe6"),
  brickfall: pixels("#ffa63d", "#ffe3b8"),
  skyward: pixels("#b77bff", "#e9d8ff"),
  metro: {
    c: hex("#5bb8ff"), rate: 34,
    /* four trains running out along their lines */
    mote: (p, t, rnd) => {
      const n = Math.floor(rnd(0, 4));
      const u = ((t * 0.5 + n * 0.25) % 1) * 2 - 1;
      const cx = (p.area[0] + p.area[1]) / 2;
      const cy = (p.area[2] + p.area[3]) / 2;
      const at = [[-26, u * 28], [(u * 28 + 4) * 0.9, u * 28], [u * 50, -4], [14 - u * 28, u * 28]][n];
      return { ...rgb(hex(["#ff6a60", "#5aa9ff", "#5fdc97", "#b98cff"][n])), x: cx + at[0], y: cy + at[1], z: 1, life: 0.4, size: 3, glow: LIT, kind: 0 };
    },
  },
  swing: {
    c: hex("#ff5561"), rate: 12,
    mote: (_, __, rnd) => ({ r: 0.94, g: 0.97, b: 1, z: rnd(40, 90), vx: rnd(-8, 8), vz: rnd(-26, -14), life: rnd(1.8, 3), glow: 6 * 16 + 5, size: 2, kind: 2 }),
  },
  undercity: {
    c: hex("#7dffb0"), rate: 26,
    /* something breathing out through the cracks */
    mote: (p, _, rnd) => {
      const x = rnd(-46, 46);
      return { ...rgb(hex("#7dffb0")), x: (p.area[0] + p.area[1]) / 2 + x, y: (p.area[2] + p.area[3]) / 2 + 6 * Math.sin(x / 9), z: 0, vz: rnd(10, 34), life: rnd(0.8, 1.8), glow: LIT, kind: 3 };
    },
  },
};
