/*
  Night Lines: draw the metro, then keep it running.

  Every platform fills with people who want a shape, not a name: anyone at a
  circle who wants a square will take any route that ends at a square,
  changing trains if they must. Lines are drawn and redrawn at any time.
  When one platform has been too full for too long, the night is over.
*/
export type Shape = 0 | 1 | 2 | 3 | 4; // circle triangle square diamond star
export type Stop = { id: number; x: number; y: number; k: Shape; wait: Shape[]; full: number; born: number };
export type Line = { stops: number[]; loop: boolean };
export type Train = { line: number; /** which gap between stops, and how far across it */ i: number; u: number; dir: 1 | -1; rest: number; riders: Shape[]; cars: number; x: number; y: number; a: number };
export type Gift = "line" | "train" | "car";
export type Say = { is: "stop" | "ride" | "home" | "crowd" | "gift" | "over"; x: number; y: number };

export const DAY = 60 * 36;
export const ROOM = 6;
export const PATIENCE = 60 * 40;
const SEATS = 6;
const DWELL = 34;
const SPEED = 1.05;

export class Metro {
  stops: Stop[] = [];
  lines: (Line | null)[] = [null, null, null];
  trains: Train[] = [];
  spare = 3;
  /** carriages waiting to be put on */
  home = 0;
  t = 0;
  gift: Gift[] | null = null;
  over = false;
  at: Stop | null = null;
  says: Say[] = [];
  readonly w: number;
  readonly h: number;
  private rnd: () => number;
  private maps = new Map<Shape, number[]>();
  private stale = true;
  private due = 0;

  constructor(w: number, h: number, rnd: () => number) {
    this.w = w;
    this.h = h;
    this.rnd = rnd;
    for (const k of [0, 1, 2] as Shape[]) this.found(k);
  }
  get day() {
    return Math.floor(this.t / DAY) + 1;
  }

  private found(k?: Shape) {
    const near = this.stops.length < 4 ? 0.3 : Math.min(0.94, 0.36 + this.stops.length * 0.05);
    for (let i = 0; i < 400; i++) {
      const x = this.w / 2 + (this.rnd() - 0.5) * (this.w - 44) * near * 1.06;
      const y = this.h / 2 + (this.rnd() - 0.5) * (this.h - 44) * near * 1.06;
      if (x < 22 || y < 22 || x > this.w - 22 || y > this.h - 22) continue;
      if (this.stops.some((s) => Math.hypot(s.x - x, s.y - y) < (i < 200 ? 46 : 34))) continue;
      const r = this.rnd();
      const kind = k ?? (r < 0.46 ? 0 : r < 0.72 ? 1 : r < 0.86 ? 2 : this.stops.some((s) => s.k === 3) && r > 0.93 ? 4 : 3);
      const s: Stop = { id: this.stops.length, x, y, k: kind as Shape, wait: [], full: 0, born: this.t };
      this.stops.push(s);
      this.stale = true;
      this.says.push({ is: "stop", x, y });
      return;
    }
  }

  /* ── drawing lines ── */

  private changed() {
    this.stale = true;
  }
  /** start a new line between two stops; false if there is none left to use */
  draw(a: number, b: number) {
    const i = this.lines.findIndex((l) => l === null);
    if (i < 0 || a === b) return -1;
    this.lines[i] = { stops: [a, b], loop: false };
    if (this.spare) { this.spare--; this.place(i); }
    this.changed();
    return i;
  }
  private place(line: number) {
    this.trains.push({ line, i: 0, u: 0, dir: 1, rest: 10, riders: [], cars: 1, x: 0, y: 0, a: 0 });
    this.steer(this.trains[this.trains.length - 1]);
  }
  /** carry a line on from one of its ends; joining the ends makes a loop */
  extend(i: number, end: "head" | "tail", to: number) {
    const l = this.lines[i];
    if (!l || l.loop) return false;
    const last = end === "tail" ? l.stops[l.stops.length - 1] : l.stops[0];
    const other = end === "tail" ? l.stops[0] : l.stops[l.stops.length - 1];
    if (to === last) return false;
    if (to === other && l.stops.length > 2) l.loop = true;
    else if (l.stops.includes(to)) return false;
    else if (end === "tail") l.stops.push(to);
    else {
      l.stops.unshift(to);
      for (const t of this.trains) if (t.line === i) t.i++;
    }
    this.changed();
    return true;
  }
  /** pull a stop into the middle of a line */
  insert(i: number, gap: number, to: number) {
    const l = this.lines[i];
    if (!l || l.stops.includes(to)) return false;
    l.stops.splice(gap + 1, 0, to);
    for (const t of this.trains) if (t.line === i && t.i > gap) t.i++;
    this.changed();
    return true;
  }
  /** take the last stop off an end */
  trim(i: number, end: "head" | "tail") {
    const l = this.lines[i];
    if (!l) return;
    if (l.loop) l.loop = false;
    else if (l.stops.length <= 2) return this.clear(i);
    else if (end === "tail") l.stops.pop();
    else {
      l.stops.shift();
      for (const t of this.trains) if (t.line === i) t.i--;
    }
    this.fix(i);
  }
  clear(i: number) {
    if (!this.lines[i]) return;
    this.lines[i] = null;
    for (const t of this.trains.filter((o) => o.line === i)) {
      this.spare++;
      this.home += t.cars - 1;
      /* nobody is lost: they get off at the nearest platform */
      const s = [...this.stops].sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
      s.wait.push(...t.riders);
    }
    this.trains = this.trains.filter((o) => o.line !== i);
    this.changed();
  }
  private fix(i: number) {
    const l = this.lines[i]!;
    const gaps = l.stops.length - (l.loop ? 0 : 1);
    for (const t of this.trains) if (t.line === i && (t.i >= gaps || t.i < 0)) { t.i = Math.max(0, Math.min(gaps - 1, t.i)); t.u = t.dir > 0 ? 0 : 1; }
    this.changed();
  }
  choose(g: Gift) {
    if (!this.gift?.includes(g)) return;
    this.gift = null;
    if (g === "line") { this.lines.push(null); this.spare++; }
    if (g === "train") {
      const busy = this.lines.map((l, i) => (l ? l.stops.reduce((n, s) => n + this.stops[s].wait.length, 0) / this.trains.filter((t) => t.line === i).length : -1));
      const i = busy.indexOf(Math.max(...busy));
      if (busy[i] >= 0) this.place(i); else this.spare++;
    }
    if (g === "car") {
      const t = [...this.trains].sort((a, b) => a.cars - b.cars || b.riders.length - a.riders.length)[0];
      if (t) t.cars++; else this.home++;
    }
  }

  /* ── who goes where ── */

  /** for each shape, how many rides away every stop is from one of them */
  private routes() {
    if (!this.stale) return;
    this.stale = false;
    this.maps.clear();
    const next: Set<number>[] = this.stops.map(() => new Set());
    for (const l of this.lines) if (l) for (let i = 0; i < l.stops.length - (l.loop ? 0 : 1); i++) {
      const a = l.stops[i];
      const b = l.stops[(i + 1) % l.stops.length];
      next[a].add(b);
      next[b].add(a);
    }
    for (const k of [0, 1, 2, 3, 4] as Shape[]) {
      const d = this.stops.map((s) => (s.k === k ? 0 : Infinity));
      let edge = this.stops.filter((s) => s.k === k).map((s) => s.id);
      for (let n = 1; edge.length; n++) {
        const more: number[] = [];
        for (const a of edge) for (const b of next[a]) if (d[b] === Infinity) { d[b] = n; more.push(b); }
        edge = more;
      }
      this.maps.set(k, d);
    }
  }
  /** the stops a train still has ahead of it before it turns round */
  private ahead(t: Train, from: number): number[] {
    const l = this.lines[t.line]!;
    const n = l.stops.length;
    const out: number[] = [];
    for (let k = 1; k < n; k++) {
      const j = from + k * t.dir;
      if (l.loop) out.push(l.stops[((j % n) + n) % n]);
      else if (j >= 0 && j < n) out.push(l.stops[j]);
    }
    return out;
  }
  private call(t: Train, j: number) {
    const l = this.lines[t.line]!;
    const s = this.stops[l.stops[j]];
    this.routes();
    const on = this.ahead(t, j);
    const best = (k: Shape) => Math.min(Infinity, ...on.map((o) => this.maps.get(k)![o]));
    const stay: Shape[] = [];
    for (const k of t.riders) {
      const here = this.maps.get(k)![s.id];
      if (here === 0) { this.score++; this.says.push({ is: "home", x: s.x, y: s.y }); }
      else if (here < best(k)) s.wait.push(k);
      else stay.push(k);
    }
    t.riders = stay;
    const left: Shape[] = [];
    for (const k of s.wait) {
      if (t.riders.length < t.cars * SEATS && best(k) < this.maps.get(k)![s.id]) t.riders.push(k);
      else left.push(k);
    }
    if (left.length < s.wait.length) this.says.push({ is: "ride", x: s.x, y: s.y });
    s.wait = left;
  }
  score = 0;

  private steer(t: Train) {
    const l = this.lines[t.line]!;
    const a = this.stops[l.stops[t.i]];
    const b = this.stops[l.stops[(t.i + 1) % l.stops.length]];
    t.x = a.x + (b.x - a.x) * t.u;
    t.y = a.y + (b.y - a.y) * t.u;
    t.a = Math.atan2((b.y - a.y) * t.dir, (b.x - a.x) * t.dir);
    return Math.hypot(b.x - a.x, b.y - a.y);
  }
  private run(t: Train) {
    const l = this.lines[t.line]!;
    const n = l.stops.length;
    if (t.rest > 0) {
      /* doors open until the last moment, so nobody is left on the step */
      if (--t.rest === 0 && (t.u <= 0 || t.u >= 1)) this.call(t, t.u <= 0 ? t.i : (t.i + 1) % n);
      this.steer(t);
      return;
    }
    const d = this.steer(t);
    /* slow into a platform and out of it */
    const e = Math.min(t.u, 1 - t.u) * d;
    t.u += (t.dir * SPEED * Math.min(1, 0.35 + e / 16)) / d;
    if (t.u < 1 && t.u > 0) return;
    const j = t.dir > 0 ? (t.i + 1) % n : t.i;
    if (l.loop) { t.i = (t.i + t.dir + n) % n; t.u = t.dir > 0 ? 0 : 1; }
    else if (j === 0 || j === n - 1) { t.dir = j === 0 ? 1 : -1; t.i = j === 0 ? 0 : n - 2; t.u = j === 0 ? 0 : 1; }
    else { t.i += t.dir; t.u = t.dir > 0 ? 0 : 1; }
    t.rest = DWELL;
    this.call(t, j);
  }

  step() {
    this.says = [];
    if (this.over || this.gift) return;
    this.t++;
    if (this.t % DAY === 0) {
      const all: Gift[] = this.lines.length < 6 ? ["line", "train", "car"] : ["train", "car"];
      const skip = all.length > 2 ? Math.floor(this.rnd() * 3) : -1;
      this.gift = all.filter((_, i) => i !== skip);
      this.says.push({ is: "gift", x: 0, y: 0 });
      return;
    }
    if (this.t === 420 || this.t === 1000 || (this.t % 1260 === 0 && this.stops.length < 20)) this.found(this.t === 420 ? 0 : undefined);
    /* people a second: a trickle on the first day, a flood by the tenth */
    this.due += this.t > 200 ? (0.42 + (this.day - 1) * 0.4 + (this.day - 1) ** 2 * 0.035) / 60 : 0;
    if (this.due >= 1) {
      this.due--;
      const s = this.stops[Math.floor(this.rnd() * this.stops.length)];
      const kinds = [...new Set(this.stops.map((o) => o.k))].filter((k) => k !== s.k);
      if (kinds.length) s.wait.push(kinds[Math.floor(this.rnd() * kinds.length)]);
    }
    for (const t of this.trains) this.run(t);
    for (const s of this.stops) {
      if (s.wait.length > ROOM) {
        if (!s.full) this.says.push({ is: "crowd", x: s.x, y: s.y });
        s.full++;
        if (s.full >= PATIENCE) {
          this.over = true;
          this.at = s;
          this.says.push({ is: "over", x: s.x, y: s.y });
        }
      } else s.full = Math.max(0, s.full - 2);
    }
  }
}
