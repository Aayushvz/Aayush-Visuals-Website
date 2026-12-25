/*
  Where the camera is, and what hour it is, for every place on the page.

  A list of keys along the scroll, counted in screens from the top of the
  climb, and a smooth curve through them: it passes through every key, never
  swings past one, and never changes speed with a jerk.
*/
import type { HourName } from "./hours.ts";
import { RIDGE } from "./ridge.ts";

export type Shot = {
  /* the camera in the valley, in kilometres: to the right, up, and forward */
  x: number; y: number; z: number;
  /* how far the mist has filled the screen, from the bottom: 0 to 1 */
  veil: number;
  /* how far the name has risen out of the picture: 0 in place, 1 gone */
  name: number;
  /* how far the sea of cloud has come up into the valley: 0 not at all, 1 to the ledge */
  sea: number;
  /* the height of the sun over the horizon, in screens, and where across */
  sun: number; sunx: number;
  /* on the trail: how high, and how far across, in screens (see ridge.ts) */
  rise: number; side: number;
  /* how far the cloud has come down over everything: 0 to 1 */
  cloud: number;
  /* the summit: 0 under the picture, 1 in place */
  top: number;
  night: number;
};
export type Key = Shot & { at: number; is: HourName };

/* Where things are on the page, in screens from the top of the climb: from
   and to where each group of words stands still, and where the journey, which
   has a sky of its own, begins and ends. */
export type Span = [number, number];
export type Marks = { ledge: Span[]; camps: Span[]; cover: Span; say: Span };

/* where they are before the page has been measured, and for the tests */
export const MARKS: Marks = {
  ledge: [[2.1, 2.75], [3.5, 4.15]],
  camps: Array.from({ length: 7 }, (_, i): Span => [5.4 + i * 1.04, 6.05 + i * 1.04]),
  cover: [13.6, 20.2],
  say: [20.8, 21.3],
};

/* the camera leaves the valley inside the mist, where nobody sees it go */
export const leaves = (m: Marks) => m.ledge[m.ledge.length - 1][1] + 0.4;
/* how long the summit lasts, after the journey has let go of the screen */
export const EVENING = 1.8;

const CAMPS = RIDGE.camps;
const START: Key = { at: 0, is: "sunrise", x: 0, y: 0, z: 0, veil: 0, name: 0, sea: 0, sun: 0.02, sunx: 0.1, rise: 0.42, side: CAMPS[0][0], cloud: 0, top: 0, night: 0 };

export function keysFor(m: Marks): Key[] {
  const keys: Key[] = [START];
  /* whatever a key does not say stays as it was */
  const go = (at: number, is: HourName, to: Partial<Shot> = {}) => {
    const was = keys[keys.length - 1];
    keys.push({ ...was, ...to, is, at: Math.max(at, was.at + 0.02) });
  };
  /* the valley at sunrise, down into its mist */
  go(0.35, "sunrise", { y: 0.006, z: 0.05, veil: 0.02, name: 0.07, sun: 0.055 });
  go(1.2, "early", { x: 0.05, y: 0, z: 0.62, veil: 0.14, name: 0.78, sun: 0.16, sea: 0.35 });
  go(1.75, "morning", { x: 0.12, y: -0.14, z: 0.96, veil: 0.2, name: 1, sun: 0.22, sea: 0.9 });
  /* the ledge: slowly on, while there is something to read */
  go(2.1, "morning", { x: 0.14, y: -0.22, z: 1.02, veil: 0.2, sun: 0.235, sea: 1 });
  go(leaves(m) - 0.4, "morning", { x: 0.2, y: -0.28, z: 1.36, veil: 0.24, sun: 0.27, sea: 1.08 });
  /* the mist closes, sinks, and it is midday on the mountain */
  go(leaves(m), "morning", { y: -0.28, z: 1.42, veil: 1.2, sun: 0.7, sea: 1.3 });
  const out = Math.max(leaves(m) + 0.5, m.camps[0][0] - 0.12);
  go(leaves(m) + (out - leaves(m)) * 0.42, "clear", { veil: 0.62, sun: 0.8, rise: 0.52 });
  go(out, "midday", { veil: 0, sun: 0.9, rise: CAMPS[0][1] - 0.06 });
  m.camps.forEach(([from, to], i) => {
    const [across, up] = CAMPS[i];
    const last = i === m.camps.length - 1;
    go(from, "midday", { rise: up - 0.02, side: across, cloud: last ? 0.2 : 0 });
    go(to, "midday", { rise: up + 0.03, cloud: last ? 0.24 : 0 });
  });
  /* up into the cloud */
  go(m.cover[0] + 0.08, "cloud", { rise: RIDGE.tall + 0.3, cloud: 1 });
  /* behind the journey's sky: it stays put, then the evening is laid out */
  go(m.cover[1] - 1.1, "cloud", { sun: 0.5, sunx: 0.3 });
  go(m.cover[1] - 0.7, "today", { cloud: 0, sun: 0.316, sunx: 0.38 });
  /* the sun does not move until the journey, which has it there too, has gone */
  go(m.cover[1] - 0.08, "today");
  go(m.say[0], "sunset", { sun: 0.075, sunx: 0.28, top: 1 });
  go(m.say[1], "sunset", { sun: 0.02, sunx: 0.27, top: 1.02 });
  go(m.cover[1] + EVENING - 0.12, "dusk", { sun: -0.2, sunx: 0.26, top: 1.03, night: 1 });
  return keys;
}
export const KEYS = keysFor(MARKS);

/* how high the sea of cloud lies: 0 as in the journey, over 1 all round the
   camera, under 0 below it. Both the journey and the summit ask this, so the
   clouds of one are the clouds of the other. */
const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
export const LEAD = 0.8;
export const TAIL = 0.7;
export const liftIn = (since: number) => 1.12 * (1 - ease((since + 0.2) / (LEAD + 0.08)));
export const liftOut = (left: number) => -0.56 * ease((TAIL - left) / 1.75);

const PARTS = ["x", "y", "z", "veil", "name", "sea", "sun", "sunx", "rise", "side", "cloud", "top", "night"] as const;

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
