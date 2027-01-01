/*
  The hour over the lake: the time in India, and what it looks like at it.
  Hours run from 0 to 24 and may go past either end; a day is a day.
*/
import { toLch, toRgb } from "../about/journey/colours.ts";

/** the hour it is in India, which is five and a half ahead all year round */
export const india = (now = Date.now()) => (((now / 36e5 + 5.5) % 24) + 24) % 24;

/** "9:42" and "pm" */
export function spoken(hour: number): [string, string] {
  const all = Math.floor((((hour % 24) + 24) % 24) * 60 + 1e-6) % 1440;
  const h = Math.floor(all / 60);
  return [`${h % 12 || 12}:${String(all % 60).padStart(2, "0")}`, h < 12 ? "am" : "pm"];
}

/* the sky at the top and at the horizon, the air, what the light reaches and
   what it does not (as the climb has them, ../about/climb/hours.ts) */
const PARTS = ["top", "low", "air", "lit", "shade"] as const;
type Part = (typeof PARTS)[number];
const DAY: [number, string, string, string, string, string][] = [
  [0.0, "#0a0a24", "#29235c", "#1c1a49", "#a5b2ff", "#262a63"],
  [4.6, "#0c0d2b", "#33296a", "#221d52", "#a5b2ff", "#2a2d69"],
  [5.5, "#2a2b70", "#b9688f", "#67488c", "#d79bbd", "#4b4798"],
  [6.4, "#5a54c4", "#ffb296", "#e29ab2", "#ffc9a6", "#7a78d2"],
  [8.0, "#6b8fee", "#ffdcc0", "#eecbd0", "#ffeccf", "#8a97e0"],
  [12.0, "#3f86e8", "#cbe6fb", "#b9d6f3", "#fff4e2", "#6f91da"],
  [15.4, "#4f8ae6", "#f4e2cd", "#d9d5e4", "#ffedcf", "#7a90d8"],
  [17.4, "#5b4cba", "#ffa06c", "#de94ab", "#ffcb92", "#6c52b6"],
  [18.5, "#2f2571", "#e2708c", "#7f5094", "#cf90b8", "#46398a"],
  [19.8, "#0d0c2c", "#3d2c73", "#251f56", "#a5b2ff", "#2a2b68"],
];
const LCH = DAY.map(([at, ...c]) => ({ at, c: c.map(toLch) }));

export type Look = Record<Part, number[]> & {
  /* the sun, or at night the moon: across from 0 to 1, up from 0 to 1 */
  ball: [number, number];
  moon: boolean;
  /* how strong it is, and how much of it comes from the left, above, the right */
  sun: number;
  from: [number, number, number];
  /* how far out the stars are, and the lamps */
  stars: number;
  lamps: number;
};

const ease = (a: number, b: number, v: number) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const UP = 5.9;
const DOWN = 18.1;
const RISE = 18.7;
const SET = 29.3;

export function look(hour: number): Look {
  const t = ((hour % 24) + 24) % 24;
  let i = LCH.length - 1;
  while (LCH[i].at > t) i--;
  const a = LCH[i];
  const b = LCH[(i + 1) % LCH.length];
  const f = (t - a.at) / ((b.at || 24) - a.at);
  const out = {} as Look;
  PARTS.forEach((p, k) => {
    const [x, y] = [a.c[k], b.c[k]];
    const turn = y[2] - x[2];
    out[p] = toRgb([x[0] + (y[0] - x[0]) * f, x[1] + (y[1] - x[1]) * f, x[2] + (turn - Math.round(turn)) * f]).map((v) => v / 255);
  });
  /* the moon comes up when the sun has gone, and is gone before it is back */
  const late = t < 12 ? t + 24 : t;
  out.moon = late > (DOWN + RISE) / 2 && late < (SET + UP + 24) / 2;
  const way = out.moon ? (late - RISE) / (SET - RISE) : (t - UP) / (DOWN - UP);
  const high = Math.sin(Math.PI * Math.max(-0.08, Math.min(1.08, way)));
  out.ball = [0.12 + 0.76 * way, high];
  out.sun = out.moon ? 0.5 * ease(0, 0.3, high) : ease(-0.06, 0.16, high);
  const left = 1 - ease(0.1, 0.52, way);
  const right = ease(0.48, 0.9, way);
  out.from = [left, 1 - left - right, right];
  out.stars = Math.max(ease(18.3, 20, t), 1 - ease(4.4, 5.8, t));
  out.lamps = Math.max(ease(17.5, 18.4, t), 1 - ease(5.3, 6.3, t));
  return out;
}

/** the sky just above the water through the whole day, as a CSS gradient */
export const dayStrip = () =>
  `linear-gradient(90deg, ${[...DAY, [24, ...DAY[0].slice(1)] as (typeof DAY)[number]]
    .map(([at, top, low]) => {
      const mid = toRgb(toLch(low).map((v, k) => (k === 2 ? v : v * 0.8 + toLch(top)[k] * 0.2)) as [number, number, number]);
      return `rgb(${mid.map(Math.round).join(" ")}) ${+((at / 24) * 100).toFixed(1)}%`;
    })
    .join(", ")})`;
