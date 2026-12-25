/*
  Where the camera is, and what hour it is, for every place on the page.

  A list of keys along the scroll, counted in screens from the top of the
  climb, and a smooth curve through them: it passes through every key, never
  swings past one, and never changes speed with a jerk.
*/
import type { HourName } from "./hours.ts";

export type Shot = {
  /* the camera, in kilometres: to the right, up, and forward */
  x: number; y: number; z: number;
  /* how far the mist has filled the screen, from the bottom: 0 to 1 */
  veil: number;
  /* how far the name has risen out of the picture: 0 in place, 1 gone */
  name: number;
  /* the height of the sun over the horizon, in screens */
  sun: number;
};
export type Key = Shot & { at: number; is: HourName };

export const KEYS: Key[] = [
  { at: 0, is: "sunrise", x: 0, y: 0, z: 0, veil: 0, name: 0, sun: 0.02 },
  { at: 0.35, is: "sunrise", x: 0, y: 0.006, z: 0.05, veil: 0.02, name: 0.07, sun: 0.055 },
  { at: 1.2, is: "early", x: 0.05, y: 0.0, z: 0.62, veil: 0.24, name: 0.78, sun: 0.16 },
  { at: 1.75, is: "morning", x: 0.12, y: -0.05, z: 0.96, veil: 0.72, name: 1, sun: 0.22 },
  { at: 2, is: "morning", x: 0.14, y: -0.06, z: 1.02, veil: 1, name: 1, sun: 0.24 },
];

const PARTS = ["x", "y", "z", "veil", "name", "sun"] as const;

/* the slope to take at every key (Fritsch and Carlson): flat at a turning
   point, and never so steep that the curve would swing past the next key */
function slopes(keys: Key[], part: (typeof PARTS)[number]) {
  const d = keys.slice(1).map((k, i) => (k[part] - keys[i][part]) / (k.at - keys[i].at));
  return keys.map((k, i) => {
    if (i === 0 || i === keys.length - 1) return 0;
    const a = d[i - 1];
    const b = d[i];
    if (a * b <= 0) return 0;
    const h0 = k.at - keys[i - 1].at;
    const h1 = keys[i + 1].at - k.at;
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  });
}

export function path(keys: Key[]) {
  const m = Object.fromEntries(PARTS.map((p) => [p, slopes(keys, p)])) as Record<(typeof PARTS)[number], number[]>;
  const last = keys.length - 1;
  return (at: number): Shot => {
    const s = Math.max(keys[0].at, Math.min(keys[last].at, at));
    let i = 0;
    while (i < last - 1 && s >= keys[i + 1].at) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const h = b.at - a.at;
    const t = (s - a.at) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const out = {} as Shot;
    for (const p of PARTS) {
      out[p] = (2 * t3 - 3 * t2 + 1) * a[p] + (t3 - 2 * t2 + t) * h * m[p][i] + (3 * t2 - 2 * t3) * b[p] + (t3 - t2) * h * m[p][i + 1];
    }
    return out;
  };
}

/* the hours on either side of a place, and how far it is from one to the next */
export function hours(keys: Key[], at: number): [HourName, HourName, number] {
  let i = 0;
  while (i < keys.length - 2 && at >= keys[i + 1].at) i++;
  const f = Math.max(0, Math.min(1, (at - keys[i].at) / (keys[i + 1].at - keys[i].at)));
  return [keys[i].is, keys[i + 1].is, f * f * (3 - 2 * f)];
}

/* follows a goal without ever running past it, however long the frame took */
export function follow(now: number, speed: number, goal: number, dt: number, pull = 16): [number, number] {
  const d = now - goal;
  const k = (speed + pull * d) * dt;
  const e = Math.exp(-pull * dt);
  return [goal + (d + k) * e, (speed - pull * k) * e];
}
