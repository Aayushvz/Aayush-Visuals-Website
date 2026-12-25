/*
  Finding the way across town, for "tap somewhere and walk there".

  A* over the collision grid, then the corners are pulled tight so nobody
  walks in staircase steps. Pure, and tested against the real map.
*/
import { CELL, GRID_H, GRID_W, canStand, solidCell, type Pt } from "./world.ts";

const N = GRID_W * GRID_H;
/* cells too near a wall for a pair of feet */
let tight: Uint8Array | null = null;
function blocked() {
  if (tight) return tight;
  tight = new Uint8Array(N);
  for (let y = 0; y < GRID_H; y++)
    for (let x = 0; x < GRID_W; x++) tight[y * GRID_W + x] = canStand((x + 0.5) * CELL, (y + 0.5) * CELL) ? 0 : 1;
  return tight;
}

/** nearest cell to a point where someone can stand, looking outwards */
function nearest(cx: number, cy: number, reach = 14): number {
  const b = blocked();
  let best = -1;
  let bd = Infinity;
  for (let r = 0; r <= reach && best < 0; r++)
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r; x <= cx + r; x++) {
        if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H || b[y * GRID_W + x]) continue;
        const d = (x - cx) ** 2 + (y - cy) ** 2;
        if (d < bd) { bd = d; best = y * GRID_W + x; }
      }
  return best;
}

/** nothing in the way between two points */
export function clear(ax: number, ay: number, bx: number, by: number) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
  for (let i = 0; i <= n; i++) if (!canStand(ax + ((bx - ax) * i) / n || ax, ay + ((by - ay) * i) / n || ay)) return false;
  return true;
}

export function findPath(ax: number, ay: number, bx: number, by: number): Pt[] {
  const b = blocked();
  const start = nearest(Math.floor(ax / CELL), Math.floor(ay / CELL), 4);
  const goal = nearest(Math.floor(bx / CELL), Math.floor(by / CELL));
  if (start < 0 || goal < 0) return [];

  const g = new Float32Array(N).fill(Infinity);
  const from = new Int32Array(N).fill(-1);
  const gx = goal % GRID_W;
  const gy = Math.floor(goal / GRID_W);
  const h = (i: number) => {
    const dx = Math.abs((i % GRID_W) - gx);
    const dy = Math.abs(Math.floor(i / GRID_W) - gy);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
  };
  /* a small binary heap of [priority, cell] */
  const hp: number[] = [];
  const hi: number[] = [];
  const push = (p: number, i: number) => {
    let k = hp.length;
    hp.push(p); hi.push(i);
    while (k > 0) {
      const q = (k - 1) >> 1;
      if (hp[q] <= p) break;
      hp[k] = hp[q]; hi[k] = hi[q]; k = q;
    }
    hp[k] = p; hi[k] = i;
  };
  const pop = () => {
    const out = hi[0];
    const p = hp.pop()!;
    const i = hi.pop()!;
    if (hp.length) {
      let k = 0;
      for (;;) {
        let c = 2 * k + 1;
        if (c >= hp.length) break;
        if (c + 1 < hp.length && hp[c + 1] < hp[c]) c++;
        if (hp[c] >= p) break;
        hp[k] = hp[c]; hi[k] = hi[c]; k = c;
      }
      hp[k] = p; hi[k] = i;
    }
    return out;
  };

  g[start] = 0;
  push(h(start), start);
  const done = new Uint8Array(N);
  while (hp.length) {
    const i = pop();
    if (done[i]) continue;
    done[i] = 1;
    if (i === goal) break;
    const x = i % GRID_W;
    const y = Math.floor(i / GRID_W);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        const j = ny * GRID_W + nx;
        if (b[j] || done[j]) continue;
        if (dx && dy && (b[y * GRID_W + nx] || b[ny * GRID_W + x])) continue;
        const c = g[i] + (dx && dy ? 1.414 : 1);
        if (c < g[j]) { g[j] = c; from[j] = i; push(c + h(j), j); }
      }
  }
  if (goal !== start && from[goal] < 0) return [];

  const cells: Pt[] = [];
  for (let i = goal; i >= 0; i = from[i]) cells.push([((i % GRID_W) + 0.5) * CELL, (Math.floor(i / GRID_W) + 0.5) * CELL]);
  cells.reverse();
  /* end exactly where they asked, if that is somewhere you can stand */
  if (canStand(bx, by)) cells.push([bx, by]);

  const out: Pt[] = [];
  let ax2 = ax;
  let ay2 = ay;
  let i = 0;
  while (i < cells.length) {
    let far = i;
    for (let k = Math.min(cells.length - 1, i + 60); k > i; k--)
      if (clear(ax2, ay2, cells[k][0], cells[k][1])) { far = k; break; }
    out.push(cells[far]);
    [ax2, ay2] = cells[far];
    i = far + 1;
  }
  return out;
}

/** a polyline with its corners rounded, as evenly spaced points */
export function smoothLine(p: Pt[], loop: boolean, r: number, step = 4): Pt[] {
  const raw: Pt[] = [];
  const n = p.length;
  for (let i = 0; i < n; i++) {
    const at = p[i];
    if (!loop && (i === 0 || i === n - 1)) { raw.push(at); continue; }
    const a = p[(i - 1 + n) % n];
    const c = p[(i + 1) % n];
    const la = Math.hypot(a[0] - at[0], a[1] - at[1]);
    const lc = Math.hypot(c[0] - at[0], c[1] - at[1]);
    const k = Math.min(r, la / 2, lc / 2);
    const s: Pt = [at[0] + ((a[0] - at[0]) / la) * k, at[1] + ((a[1] - at[1]) / la) * k];
    const e: Pt = [at[0] + ((c[0] - at[0]) / lc) * k, at[1] + ((c[1] - at[1]) / lc) * k];
    for (let j = 0; j <= 8; j++) {
      const t = j / 8;
      raw.push([
        s[0] * (1 - t) ** 2 + 2 * at[0] * t * (1 - t) + e[0] * t * t,
        s[1] * (1 - t) ** 2 + 2 * at[1] * t * (1 - t) + e[1] * t * t,
      ]);
    }
  }
  if (loop) raw.push(raw[0]);
  const out: Pt[] = [raw[0]];
  let over = 0;
  for (let i = 1; i < raw.length; i++) {
    const [x0, y0] = raw[i - 1];
    const [x1, y1] = raw[i];
    const L = Math.hypot(x1 - x0, y1 - y0);
    let d = step - over;
    for (; d <= L; d += step) out.push([x0 + ((x1 - x0) * d) / L, y0 + ((y1 - y0) * d) / L]);
    over = L - (d - step);
  }
  return out;
}

export { solidCell };
