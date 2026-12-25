/*
  Webline: a snake whose tail is a web.

  Running into your own web does not end the run, it closes a loop, and
  everything caught inside is yours at once. So the game is not to stay out
  of your own way but to draw a ring round as many bugs as you can before a
  wasp flies through the thread and cuts it.
*/
export type Dir = 0 | 1 | 2 | 3; // up right down left
export type Cell = { x: number; y: number };
export type Bug = Cell & { kind: "fly" | "moth" | "wasp"; id: number; dx: number; dy: number; wait: number; px: number; py: number; moved: number };
export type Say =
  | { is: "eat"; x: number; y: number; n: number }
  | { is: "trap"; cells: Cell[]; bugs: Bug[]; n: number }
  | { is: "cut"; at: Cell; lost: Cell[] }
  | { is: "hurt" | "level" | "dew" | "over" };

export const W = 22;
export const H = 24;
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

/* branches in the way, one arrangement per level, repeating */
const BRANCHES: [number, number, number, number][][] = [
  [],
  [[5, 6, 5, 1], [12, 17, 5, 1]],
  [[7, 7, 1, 4], [14, 13, 1, 4]],
  [[4, 5, 4, 1], [14, 5, 4, 1], [4, 18, 4, 1], [14, 18, 4, 1]],
  [[10, 4, 2, 4], [10, 16, 2, 4], [3, 11, 4, 2], [15, 11, 4, 2]],
  [[6, 5, 1, 5], [15, 5, 1, 5], [6, 14, 1, 5], [15, 14, 1, 5]],
];

export class Webline {
  body: Cell[] = [];
  dir: Dir = 1;
  turns: Dir[] = [];
  long = 5;
  bugs: Bug[] = [];
  dew: (Cell & { t: number }) | null = null;
  walls = new Set<number>();
  score = 0;
  lives = 3;
  level = 1;
  caught = 0;
  frozen = 0;
  /** steps of being let off after a knock */
  safe = 60;
  t = 0;
  tick = 0;
  over = false;
  says: Say[] = [];
  private ids = 0;
  private rnd: () => number;

  constructor(rnd: () => number) {
    this.rnd = rnd;
    this.board();
  }
  get need() {
    return 8 + this.level * 2;
  }
  /** steps between moves: quicker as the levels go by */
  get pace() {
    return Math.max(5, 9 - Math.floor((this.level - 1) / 2));
  }
  static key = (x: number, y: number) => y * W + x;

  private board() {
    this.walls.clear();
    for (const [x, y, w, h] of BRANCHES[(this.level - 1) % BRANCHES.length])
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.walls.add(Webline.key(x + i, y + j));
    this.bugs = [];
    this.caught = 0;
    this.dew = null;
    this.home();
    while (this.bugs.length < 6) this.hatch(this.rnd() < 0.2 ? "moth" : "fly");
    for (let i = 0; i < Math.min(5, this.level); i++) this.hatch("wasp");
  }
  private home() {
    const y = H >> 1;
    this.body = [];
    for (let i = 0; i < 4; i++) this.body.push({ x: 4 - i, y });
    this.long = Math.max(5, Math.floor(this.long * 0.7));
    this.dir = 1;
    this.turns = [];
    this.safe = 90;
  }
  open(x: number, y: number) {
    return x >= 0 && y >= 0 && x < W && y < H && !this.walls.has(Webline.key(x, y));
  }
  private spot(far: number): Cell {
    const h = this.body[0];
    for (let i = 0; i < 300; i++) {
      const c = { x: Math.floor(this.rnd() * W), y: Math.floor(this.rnd() * H) };
      if (this.open(c.x, c.y) && Math.abs(c.x - h.x) + Math.abs(c.y - h.y) > far && !this.body.some((b) => b.x === c.x && b.y === c.y) && !this.bugs.some((b) => b.x === c.x && b.y === c.y)) return c;
    }
    return { x: W - 1, y: 0 };
  }
  hatch(kind: Bug["kind"], at = this.spot(kind === "wasp" ? 9 : 3)) {
    const d = Math.floor(this.rnd() * 4);
    this.bugs.push({ ...at, px: at.x, py: at.y, moved: 0, kind, id: this.ids++, dx: DX[d], dy: DY[d], wait: Math.floor(this.rnd() * 30) });
  }

  turn(d: Dir) {
    const last = this.turns[this.turns.length - 1] ?? this.dir;
    /* two turns can be queued, so a quick corner is never dropped */
    if (d === last || (d + 2) % 4 === last || this.turns.length > 1) return;
    this.turns.push(d);
  }

  step() {
    this.says = [];
    if (this.over) return;
    this.t++;
    if (this.safe) this.safe--;
    if (this.frozen) this.frozen--;
    this.fly();
    if (++this.tick >= this.pace) {
      this.tick = 0;
      this.crawl();
    }
    if (this.dew && --this.dew.t <= 0) this.dew = null;
    if (!this.dew && this.level > 1 && this.t % 900 === 0) this.dew = { ...this.spot(5), t: 480 };
    if (!this.over && this.caught >= this.need) {
      this.level++;
      this.score += 100;
      this.says.push({ is: "level" });
      this.board();
    }
  }

  private hurt() {
    this.lives--;
    this.says.push({ is: "hurt" });
    if (this.lives <= 0) {
      this.over = true;
      this.says.push({ is: "over" });
    } else this.home();
  }

  private crawl() {
    if (this.turns.length) this.dir = this.turns.shift()!;
    const h = this.body[0];
    const n = { x: h.x + DX[this.dir], y: h.y + DY[this.dir] };
    if (!this.open(n.x, n.y)) return this.hurt();
    const at = this.body.findIndex((b, i) => i < this.body.length - 1 && b.x === n.x && b.y === n.y);
    this.body.unshift(n);
    if (at > 0) this.close(at + 1);
    while (this.body.length > this.long) this.body.pop();
    this.eat(n);
  }

  /** the thread meets itself: take whatever is inside the ring */
  private close(at: number) {
    const ring = this.body.slice(0, at + 1);
    const wall = new Set(ring.map((c) => Webline.key(c.x, c.y)));
    /* pour in from outside; what stays dry is inside */
    const wet = new Set<number>();
    const todo: Cell[] = [{ x: -1, y: -1 }];
    while (todo.length) {
      const c = todo.pop()!;
      const k = (c.y + 1) * (W + 2) + c.x + 1;
      if (c.x < -1 || c.y < -1 || c.x > W || c.y > H || wet.has(k) || (c.x >= 0 && c.y >= 0 && c.x < W && c.y < H && wall.has(Webline.key(c.x, c.y)))) continue;
      wet.add(k);
      for (let d = 0; d < 4; d++) todo.push({ x: c.x + DX[d], y: c.y + DY[d] });
    }
    const cells: Cell[] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!wet.has((y + 1) * (W + 2) + x + 1)) cells.push({ x, y });
    const inside = new Set(cells.map((c) => Webline.key(c.x, c.y)));
    const got = this.bugs.filter((b) => inside.has(Webline.key(b.x, b.y)));
    this.bugs = this.bugs.filter((b) => !got.includes(b));
    const n = got.length ? got.length * got.length * 20 + got.filter((b) => b.kind === "wasp").length * 80 : 0;
    this.score += n;
    for (const b of got) this.gain(b);
    this.says.push({ is: "trap", cells, bugs: got, n });
    /* the ring is spent; only a little thread is left behind the spider */
    this.body = [this.body[0], ...this.body.slice(1, 4)];
    this.long = Math.max(6, this.long - Math.floor(ring.length * 0.4));
  }
  private gain(b: Bug) {
    if (b.kind === "wasp") {
      if (this.bugs.filter((x) => x.kind === "wasp").length < Math.min(5, this.level) - 1 || this.level < 3) return;
      this.hatch("wasp");
      return;
    }
    this.caught++;
    this.long += b.kind === "moth" ? 4 : 2;
    this.hatch(this.rnd() < 0.2 ? "moth" : "fly");
  }
  private eat(n: Cell) {
    if (this.dew && this.dew.x === n.x && this.dew.y === n.y) {
      this.dew = null;
      this.frozen = 360;
      this.score += 30;
      this.says.push({ is: "dew" });
    }
    const i = this.bugs.findIndex((b) => b.x === n.x && b.y === n.y);
    if (i < 0) return;
    const b = this.bugs[i];
    if (b.kind === "wasp") {
      if (!this.safe && !this.frozen) this.hurt();
      return;
    }
    this.bugs.splice(i, 1);
    const pts = b.kind === "moth" ? 30 : 10;
    this.score += pts;
    this.says.push({ is: "eat", x: b.x, y: b.y, n: pts });
    this.gain(b);
  }

  private fly() {
    const h = this.body[0];
    for (const b of this.bugs) {
      if (b.kind === "wasp" && this.frozen) continue;
      if (b.wait-- > 0) continue;
      b.wait = b.kind === "wasp" ? Math.max(9, 17 - this.level) : b.kind === "moth" ? 13 : 34;
      if (b.kind === "wasp" && this.rnd() < 0.3) {
        /* drawn towards the spider, but only loosely */
        if (this.rnd() < 0.5) { b.dx = Math.sign(h.x - b.x) || 1; b.dy = 0; } else { b.dy = Math.sign(h.y - b.y) || 1; b.dx = 0; }
      } else if (this.rnd() < (b.kind === "wasp" ? 0.12 : 0.4)) {
        const d = Math.floor(this.rnd() * 4);
        b.dx = DX[d];
        b.dy = DY[d];
      }
      let x = b.x + b.dx;
      let y = b.y + b.dy;
      const on = this.body.findIndex((c) => c.x === x && c.y === y);
      const shut = !this.open(x, y) || this.bugs.some((o) => o !== b && o.x === x && o.y === y);
      if (shut || (b.kind !== "wasp" && on >= 0)) {
        b.dx *= -1;
        b.dy *= -1;
        x = b.x;
        y = b.y;
      } else if (b.kind === "wasp" && on >= 0 && !this.safe) {
        if (on === 0) { this.hurt(); return; }
        const lost = this.body.splice(on);
        this.long = Math.max(5, this.body.length + 1);
        this.says.push({ is: "cut", at: { x, y }, lost });
      }
      b.px = b.x;
      b.py = b.y;
      b.x = x;
      b.y = y;
      b.moved = this.t;
    }
  }
}
