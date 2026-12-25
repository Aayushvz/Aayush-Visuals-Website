/* The flight of the packs, on its own so it can be tested. */

/* Which pack is in the middle, as a fraction, for a share `p` of the scroll.
   Every pack stops for a while: the first and last quarter of each step
   stand still, and they fly in between. */
export function along(p: number, count: number) {
  const steps = count - 1;
  const t = Math.min(1, Math.max(0, p)) * steps;
  const k = Math.min(Math.floor(t), steps - 1);
  const f = Math.min(1, Math.max(0, (t - k - 0.24) / 0.52));
  return k + f * f * (3 - 2 * f);
}

/* where to scroll to for pack i to be standing still in the middle */
export const restAt = (i: number, count: number) => i / (count - 1);

/* Where a pack is on its way past: `off` is how many packs away it is, 0 the
   one being read. They come in from the distance on the right, small and
   turned away, and leave past you on the left. x is in pack widths, y in pack
   heights. */
export function flight(off: number) {
  if (off >= 0) {
    const far = off / (1 + off * 0.28);
    return { x: far * 1.12, y: -0.10 * Math.sin(Math.min(1, off) * Math.PI) - 0.05 * off, s: 1 / (1 + off * 0.42), turn: -15 * Math.min(1, off), lean: 2.4 * off };
  }
  const by = -off;
  return { x: -1.14 * by, y: 0.12 * by * by + 0.05 * by, s: 1 + 0.10 * by, turn: 10 * Math.min(1, by), lean: -3 * by };
}

/* How a pack rocks on its cloud: an angle in degrees, and how fast it turns.
   `push` is how hard the cloud is being pulled out from under it. */
export type Swing = { a: number; w: number };
export function swing(s: Swing, push: number, dt: number, i: number) {
  const k = 30 + (i % 3) * 4; // no two neighbours keep quite the same time
  const n = 4;
  for (let q = 0; q < n; q++) {
    const h = dt / n;
    s.w += (-k * s.a - 2.1 * s.w - push) * h;
    s.a += s.w * h;
  }
  if (s.a > 5) { s.a = 5; s.w = Math.min(0, s.w); }
  if (s.a < -5) { s.a = -5; s.w = Math.max(0, s.w); }
  return Math.abs(s.a) > 0.01 || Math.abs(s.w) > 0.05;
}
