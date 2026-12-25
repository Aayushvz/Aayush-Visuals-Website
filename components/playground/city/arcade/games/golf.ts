/*
  Pocket Golf: nine holes, each about one idea.

  A hole is an outline, some things standing in it, and what the ground
  does. The ball moves in steps of under a unit, so it can never slip
  through a wall, and a hole plays the same way every time: the moving
  parts run off the clock, not off chance.
*/
export type P = [number, number];
export type Hole = {
  name: string;
  par: number;
  out: P[];
  tee: P;
  cup: P;
  blocks?: P[][];
  sand?: [x: number, y: number, r: number][];
  water?: [x: number, y: number, w: number, h: number][];
  slope?: [x: number, y: number, w: number, h: number, ax: number, ay: number][];
  /** a block that slides back and forth */
  slide?: { x: number; y: number; w: number; h: number; dx: number; dy: number; every: number }[];
  /** four arms turning */
  mill?: { x: number; y: number; r: number; every: number }[];
  bump?: [x: number, y: number, r: number][];
  /** goes in at one and out at the other, keeping its speed */
  pipe?: { from: P; to: P; dir: number }[];
};
export const W = 240;
export const H = 320;
export const R = 4;
export const CUP = 7;
export const LIMIT = 9;
const box = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export const HOLES: Hole[] = [
  { name: "Straight Up", par: 2, out: box(80, 30, 80, 260), tee: [120, 264], cup: [120, 64], bump: [[120, 160, 9]] },
  { name: "The Elbow", par: 2, out: [[30, 30], [210, 30], [210, 110], [110, 110], [110, 290], [30, 290]], tee: [70, 262], cup: [184, 70], blocks: [[[30, 30], [66, 30], [30, 66]]] },
  { name: "Beach", par: 3, out: box(40, 30, 160, 260), tee: [120, 264], cup: [120, 58], sand: [[88, 130, 30], [152, 130, 30], [120, 196, 24]], blocks: [box(96, 84, 48, 10)] },
  { name: "Drawbridge", par: 3, out: box(40, 30, 160, 260), tee: [80, 262], cup: [160, 60], water: [[40, 140, 60, 44], [140, 140, 60, 44]], slide: [{ x: 100, y: 110, w: 22, h: 9, dx: 18, dy: 0, every: 200 }] },
  { name: "Sidehill", par: 3, out: [[30, 30], [210, 30], [210, 290], [140, 290], [140, 220], [30, 220]], tee: [176, 264], cup: [60, 62], slope: [[30, 100, 180, 90, 0.026, 0.012]], blocks: [box(88, 96, 10, 60)] },
  { name: "Pinball", par: 3, out: [[50, 60], [80, 30], [160, 30], [190, 60], [190, 290], [50, 290]], tee: [120, 266], cup: [120, 56], bump: [[90, 110, 12], [150, 110, 12], [120, 150, 12], [80, 196, 11], [160, 196, 11]] },
  { name: "Mailbox", par: 3, out: box(30, 30, 180, 260), tee: [70, 262], cup: [176, 66], blocks: [box(30, 150, 180, 12), box(112, 162, 10, 74)], pipe: [{ from: [176, 246], to: [58, 128], dir: -0.9 }], sand: [[120, 84, 18]] },
  { name: "Windmill", par: 3, out: box(50, 30, 140, 260), tee: [120, 264], cup: [120, 58], blocks: [box(50, 142, 52, 34), box(138, 142, 52, 34)], mill: [{ x: 120, y: 192, r: 30, every: 260 }] },
  { name: "The Long Way", par: 4, out: [[24, 24], [216, 24], [216, 296], [24, 296]], tee: [48, 270], cup: [120, 160], blocks: [box(72, 72, 10, 224), box(82, 72, 86, 10), box(158, 82, 10, 150), box(112, 204, 46, 10)], water: [[84, 256, 40, 38]], sand: [[190, 60, 20]], slope: [[24, 90, 48, 90, 0, 0.02]], slide: [{ x: 172, y: 150, w: 18, h: 9, dx: 24, dy: 0, every: 220 }] },
];

export type Say = { is: "putt" | "wall" | "bump" | "sand" | "splash" | "cup" | "pipe" | "limit" | "done"; x: number; y: number };
type Seg = [number, number, number, number];
const segs = (p: P[]): Seg[] => p.map((a, i) => [a[0], a[1], p[(i + 1) % p.length][0], p[(i + 1) % p.length][1]]);
export const slideAt = (s: NonNullable<Hole["slide"]>[number], t: number): [number, number] => { const k = (1 - Math.cos((t / s.every) * 6.283)) / 2; return [s.x + s.dx * k, s.y + s.dy * k]; };
export const millAt = (m: NonNullable<Hole["mill"]>[number], t: number) => (t / m.every) * 6.283;

export class Golf {
  n = 0;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  strokes = 0;
  card: number[] = [];
  t = 0;
  /** the pause between holes, counting down */
  rest = 0;
  done = false;
  says: Say[] = [];
  private from: P = [0, 0];
  private fixed: Seg[] = [];
  private piped = 0;

  constructor(n = 0) {
    this.n = n;
    this.set();
  }
  get hole() {
    return HOLES[this.n];
  }
  get total() {
    return this.card.reduce((a, b) => a + b, 0) + (this.rest || this.done ? 0 : this.strokes);
  }
  get still() {
    return !this.vx && !this.vy && !this.rest && !this.done;
  }
  private set() {
    const h = this.hole;
    [this.x, this.y] = h.tee;
    this.vx = this.vy = 0;
    this.strokes = 0;
    this.t = 0;
    this.fixed = [...segs(h.out), ...(h.blocks ?? []).flatMap(segs)];
  }
  /** power from 0 to 1 */
  hit(angle: number, power: number) {
    if (!this.still || power < 0.03) return false;
    this.from = [this.x, this.y];
    const v = 0.5 + Math.min(1, power) * 5.9;
    this.vx = Math.cos(angle) * v;
    this.vy = Math.sin(angle) * v;
    this.strokes++;
    this.says.push({ is: "putt", x: this.x, y: this.y });
    return true;
  }
  step() {
    if (this.done) return;
    this.t++;
    if (this.piped) this.piped--;
    if (this.rest) {
      if (--this.rest === 0) {
        if (this.n === HOLES.length - 1) { this.done = true; this.says.push({ is: "done", x: 0, y: 0 }); } else { this.n++; this.set(); }
      }
      return;
    }
    const h = this.hole;
    const moving = this.arms();
    const inSand = h.sand?.some(([x, y, r]) => Math.hypot(this.x - x, this.y - y) < r);
    if (this.vx || this.vy) {
      const f = inSand ? 0.9 : 0.981;
      this.vx *= f;
      this.vy *= f;
      for (const [x, y, w, hh, ax, ay] of h.slope ?? []) if (this.x > x && this.x < x + w && this.y > y && this.y < y + hh) { this.vx += ax; this.vy += ay; }
      const v = Math.hypot(this.vx, this.vy);
      const rolling = h.slope?.some(([x, y, w, hh]) => this.x > x && this.x < x + w && this.y > y && this.y < y + hh);
      if (v < (rolling ? 0.03 : 0.06)) this.vx = this.vy = 0;
    }
    const n = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vy) / 0.8));
    for (let i = 0; i < n; i++) {
      this.x += this.vx / n;
      this.y += this.vy / n;
      for (const s of this.fixed) this.bounce(s, 0.78);
      for (const s of moving) this.bounce(s, 0.8);
      for (const [x, y, r] of h.bump ?? []) {
        const dx = this.x - x;
        const dy = this.y - y;
        const d = Math.hypot(dx, dy) || 1;
        if (d >= r + R) continue;
        this.x = x + (dx / d) * (r + R);
        this.y = y + (dy / d) * (r + R);
        const into = (this.vx * dx + this.vy * dy) / d;
        if (into < 0) { this.vx -= 1.95 * into * (dx / d); this.vy -= 1.95 * into * (dy / d); this.says.push({ is: "bump", x, y }); }
      }
      const d = Math.hypot(this.x - h.cup[0], this.y - h.cup[1]);
      const v = Math.hypot(this.vx, this.vy);
      if (d < CUP && v < 3.1 - d * 0.18) return this.finish("cup");
      if (d < CUP + 2 && v < 1.6 && d > 0.1) { this.vx += ((h.cup[0] - this.x) / d) * 0.03; this.vy += ((h.cup[1] - this.y) / d) * 0.03; }
      if (!this.piped) for (const p of h.pipe ?? []) if (Math.hypot(this.x - p.from[0], this.y - p.from[1]) < 8 && v < 6) {
        const out = Math.max(1.7, v * 0.8);
        [this.x, this.y] = p.to;
        this.vx = Math.cos(p.dir) * out;
        this.vy = Math.sin(p.dir) * out;
        this.piped = 30;
        this.says.push({ is: "pipe", x: this.x, y: this.y });
        return;
      }
      if (h.water?.some(([x, y, w, hh]) => this.x > x && this.x < x + w && this.y > y && this.y < y + hh)) {
        this.says.push({ is: "splash", x: this.x, y: this.y });
        [this.x, this.y] = this.from;
        this.vx = this.vy = 0;
        this.strokes++;
        if (this.strokes >= LIMIT) this.finish("limit");
        return;
      }
    }
    if (!this.vx && !this.vy && this.strokes >= LIMIT) this.finish("limit");
  }
  private finish(is: "cup" | "limit") {
    this.strokes = Math.min(LIMIT, this.strokes);
    [this.x, this.y] = is === "cup" ? this.hole.cup : [this.x, this.y];
    this.vx = this.vy = 0;
    this.card.push(this.strokes);
    this.rest = 110;
    this.says.push({ is, x: this.x, y: this.y });
  }
  /** the parts that move, where they are now */
  private arms(): Seg[] {
    const h = this.hole;
    const out: Seg[] = [];
    for (const s of h.slide ?? []) { const [x, y] = slideAt(s, this.t); out.push(...segs(box(x, y, s.w, s.h))); }
    for (const m of h.mill ?? []) for (let i = 0; i < 4; i++) { const a = millAt(m, this.t) + (i * Math.PI) / 2; out.push([m.x + Math.cos(a) * 5, m.y + Math.sin(a) * 5, m.x + Math.cos(a) * m.r, m.y + Math.sin(a) * m.r]); }
    return out;
  }
  private bounce([ax, ay, bx, by]: Seg, keep: number) {
    const ex = bx - ax;
    const ey = by - ay;
    const u = Math.max(0, Math.min(1, ((this.x - ax) * ex + (this.y - ay) * ey) / (ex * ex + ey * ey || 1)));
    const dx = this.x - (ax + ex * u);
    const dy = this.y - (ay + ey * u);
    const d = Math.hypot(dx, dy) || 0.001;
    if (d >= R) return;
    const nx = dx / d;
    const ny = dy / d;
    this.x += nx * (R - d);
    this.y += ny * (R - d);
    const into = this.vx * nx + this.vy * ny;
    if (into < 0) {
      this.vx -= (1 + keep) * into * nx;
      this.vy -= (1 + keep) * into * ny;
      if (into < -0.4) this.says.push({ is: "wall", x: this.x, y: this.y });
    }
  }
}
