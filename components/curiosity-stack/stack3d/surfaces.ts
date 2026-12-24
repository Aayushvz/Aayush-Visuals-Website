/*
  Surfaces for the stack, made from height fields.

  Each one starts as a tileable height map of how the real stuff is made
  (threads crossing, pebbles pressed into vinyl, paint levelling out) and
  the normal, roughness and tone maps all come from that one field, so
  the light, the gloss and the colour agree with each other. Nothing is
  downloaded.

  Nothing in here touches the page or three.js: it runs in a worker
  (surfaces.worker.ts), because seven of these cost about a second of
  arithmetic and that second must not land in the middle of a scroll.
*/

const N = 512;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** value noise that wraps every `px` by `py` cells */
function tileNoise(px: number, py: number, seed: number) {
  const r = rng(seed);
  const g = new Float32Array(px * py);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (u: number, v: number) => {
    const x = u * px;
    const y = v * py;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = f(x - xi);
    const fy = f(y - yi);
    const x0 = ((xi % px) + px) % px;
    const y0 = ((yi % py) + py) % py;
    const x1 = (x0 + 1) % px;
    const y1 = (y0 + 1) % py;
    const a = g[y0 * px + x0];
    const b = g[y0 * px + x1];
    const c = g[y1 * px + x0];
    const d = g[y1 * px + x1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function fbm(cells: number, octaves: number, seed: number, stretch = 1) {
  const layers = Array.from({ length: octaves }, (_, o) =>
    tileNoise(Math.max(1, Math.round(cells * stretch)) << o, cells << o, seed + o * 17)
  );
  return (u: number, v: number) => {
    let s = 0;
    let a = 0.5;
    let t = 0;
    for (const l of layers) {
      s += l(u, v) * a;
      t += a;
      a *= 0.5;
    }
    return s / t;
  };
}

/** distance to the nearest and second nearest scattered point, wrapped */
function worley(cells: number, seed: number) {
  const r = rng(seed);
  const p = new Float32Array(cells * cells * 2);
  for (let i = 0; i < p.length; i++) p[i] = r();
  return (u: number, v: number): [number, number] => {
    const x = u * cells;
    const y = v * cells;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let a = 9;
    let b = 9;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const cx = (((xi + i) % cells) + cells) % cells;
        const cy = (((yi + j) % cells) + cells) % cells;
        const k = (cy * cells + cx) * 2;
        const dx = xi + i + p[k] - x;
        const dy = yi + j + p[k + 1] - y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < a) {
          b = a;
          a = d;
        } else if (d < b) b = d;
      }
    return [a, b];
  };
}

/** one surface as plain bytes, so it can be made on any thread */
export interface Raw {
  size: number;
  tile: number;
  maps: Uint8Array<ArrayBuffer>[]; // normal, rough, tone (or just the one)
}

/*
  height(u, v) in 0..1. `depth` is how steep the relief reads, `tile` the
  size of one repeat in world units.
*/
function surface(
  height: (u: number, v: number) => number,
  opt: {
    tile: number;
    depth: number;
    tone: (h: number, u: number, v: number) => number;
    rough: (h: number, u: number, v: number) => number;
  }
): Raw {
  const H = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = height(x / N, y / N);
  const n = new Uint8Array(N * N * 4);
  const r = new Uint8Array(N * N * 4);
  const c = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const l = H[y * N + ((x + N - 1) % N)];
      const rr = H[y * N + ((x + 1) % N)];
      const d = H[((y + N - 1) % N) * N + x];
      const u = H[((y + 1) % N) * N + x];
      let nx = (l - rr) * opt.depth;
      let ny = (d - u) * opt.depth;
      const len = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nx *= len;
      ny *= len;
      const k = i * 4;
      n[k] = nx * 127 + 128;
      n[k + 1] = ny * 127 + 128;
      n[k + 2] = len * 127 + 128;
      n[k + 3] = 255;
      const ro = Math.max(0, Math.min(1, opt.rough(H[i], x / N, y / N))) * 255;
      r[k] = r[k + 1] = r[k + 2] = ro;
      r[k + 3] = 255;
      const to = Math.max(0, Math.min(1, opt.tone(H[i], x / N, y / N))) * 255;
      c[k] = c[k + 1] = c[k + 2] = to;
      c[k + 3] = 255;
    }
  return { size: N, tile: opt.tile, maps: [n, r, c] };
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** pebbled vinyl, the covering on amps and record cases */
export function tolex(): Raw {
  const w = worley(24, 5);
  const big = fbm(4, 3, 31);
  return surface(
    (u, v) => {
      const du = (big(u, v) - 0.5) * 0.03;
      const [a, b] = w(u + du, v - du);
      return Math.pow(clamp01((b - a) * 1.5), 0.55);
    },
    {
      tile: 0.78,
      depth: 3.4,
      tone: (h) => 0.7 + h * 0.3,
      rough: (h, u, v) => 0.98 - h * 0.3 + (big(u, v) - 0.5) * 0.2,
    }
  );
}

/** plain-weave book cloth: every thread dives under the next one */
export function bookcloth(): Raw {
  const T = 40;
  const slubX = tileNoise(6, T, 3);
  const slubY = tileNoise(T, 6, 8);
  const fuzz = fbm(64, 2, 12);
  return surface(
    (u, v) => {
      const x = u * T;
      const y = v * T;
      const fx = x - Math.floor(x) - 0.5;
      const fy = y - Math.floor(y) - 0.5;
      const over = (Math.floor(x) + Math.floor(y)) % 2 === 0;
      const warp = Math.sqrt(Math.max(0, 1 - 4 * fx * fx)) * (over ? 1 : 0.55 - 0.3 * (1 - 4 * fy * fy));
      const weft = Math.sqrt(Math.max(0, 1 - 4 * fy * fy)) * (over ? 0.55 - 0.3 * (1 - 4 * fx * fx) : 1);
      const s = over ? slubY(u, v) : slubX(u, v);
      return clamp01(Math.max(warp, weft) * (0.74 + s * 0.26) + (fuzz(u, v) - 0.5) * 0.16);
    },
    {
      tile: 0.72,
      depth: 1.5,
      tone: (h, u, v) => 0.6 + h * 0.34 + (slubX(u, v) - 0.5) * 0.1,
      rough: () => 1,
    }
  );
}

/** pressed vulcanised fibre, the board film shipping cases are made of */
export function fibreboard(): Raw {
  const long = fbm(28, 3, 41, 0.18);
  const cross = fbm(8, 3, 47, 5);
  const mott = fbm(3, 4, 53);
  const pit = worley(17, 9);
  return surface(
    (u, v) => {
      const p = pit(u, v)[0];
      return clamp01(long(u, v) * 0.5 + cross(u, v) * 0.35 + mott(u, v) * 0.3 - (p < 0.07 ? 0.14 : 0));
    },
    {
      tile: 1.5,
      depth: 2.1,
      tone: (h, u, v) => 0.8 + (h - 0.5) * 0.2 + (mott(u, v) - 0.5) * 0.24,
      rough: (h, u, v) => 0.86 + (mott(u, v) - 0.5) * 0.4,
    }
  );
}

/** the spark-eroded grain moulded into good ABS */
export function moulded(): Raw {
  const g = fbm(96, 2, 61);
  const g2 = worley(90, 66);
  const hand = fbm(3, 3, 69);
  return surface((u, v) => clamp01(g(u, v) * 0.6 + g2(u, v)[0] * 0.45), {
    tile: 0.9,
    depth: 1.25,
    tone: (_h, u, v) => 0.95 + (hand(u, v) - 0.5) * 0.06,
    rough: (_h, u, v) => 0.82 + (hand(u, v) - 0.5) * 0.36,
  });
}

/** sprayed enamel: nearly flat, with the faint peel of real paint */
export function enamel(): Raw {
  const p = fbm(20, 2, 71);
  const smudge = fbm(3, 4, 75);
  return surface((u, v) => p(u, v), {
    tile: 0.9,
    depth: 1.1,
    tone: (_h, u, v) => 0.97 + (smudge(u, v) - 0.5) * 0.05,
    rough: (_h, u, v) => 0.6 + (smudge(u, v) - 0.5) * 0.9,
  });
}

/** cotton webbing for the straps */
export function webbing(): Raw {
  const T = 20;
  const f = fbm(64, 2, 83);
  return surface(
    (u, v) => {
      const y = v * T * 2;
      const x = u * T + (Math.floor(y) % 2) * 0.5;
      const fx = x - Math.floor(x) - 0.5;
      const fy = y - Math.floor(y) - 0.5;
      const d = 1 - 3.2 * fx * fx - 3.4 * fy * fy;
      return clamp01(Math.sqrt(Math.max(0, d)) + (f(u, v) - 0.5) * 0.25);
    },
    { tile: 0.5, depth: 2.2, tone: (h) => 0.6 + h * 0.4, rough: () => 1 }
  );
}

/** the fore-edge of a book block: a few hundred leaves, none quite level */
export function pageEdges(): Raw {
  const leaf = tileNoise(2, 128, 91);
  const sig = tileNoise(1, 14, 95);
  const drift = tileNoise(5, 40, 97);
  return surface(
    (u, v) => clamp01(leaf(u, v) * 0.7 + sig(u, v) * 0.2 + drift(u, v) * 0.25),
    {
      tile: 0.52,
      depth: 1.4,
      tone: (h, u, v) => 0.76 + h * 0.2 + (sig(u, v) - 0.5) * 0.08,
      rough: () => 1,
    }
  );
}

/** general handling: smudges and the odd scuff, used for edge wear */
export function handling(): Raw {
  const a = fbm(6, 5, 101);
  const b = fbm(24, 3, 107);
  const d = new Uint8Array(256 * 256 * 4);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const u = x / 256;
      const v = y / 256;
      const k = (y * 256 + x) * 4;
      d[k] = clamp01((a(u, v) - 0.3) * 2.4) * 255;
      d[k + 1] = clamp01((b(u, v) - 0.3) * 2.4) * 255;
      d[k + 2] = 0;
      d[k + 3] = 255;
    }
  return { size: 256, tile: 1, maps: [d] };
}
