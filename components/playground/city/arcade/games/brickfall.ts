/*
  Brickfall: ten walls, each built by hand, and things that fall out of them.

  The ball moves in short steps, never further than half a brick, so it can
  never pass through one. Everything that breaks adds to a chain that only
  the paddle resets, so keeping the ball up in the wall is worth the risk.
*/
export const W = 240;
export const H = 300;
export const BW = 20;
export const BH = 10;
export const COLS = 12;
const TOP = 34;
const PY = H - 20;
const R = 3;

/* . nothing, 1-5 a colour, # two hits, @ three hits, X steel, * bomb */
export const WALLS: string[][] = [
  ["............", "111111111111", "222222222222", "333*3333*333", "444444444444", "555555555555"],
  [".....11.....", "....1111....", "...222222...", "..22*22*22..", ".3333333333.", "333#3333#333", "44.44..44.44"],
  ["1.2.3.4.5.1.", "1.2.3.4.5.1.", "#.#.#.#.#.#.", "1.2.3.4.5.1.", "1.2*3.4*5.1.", "X..X..X..X.."],
  ["55........55", "5555....5555", ".555####555.", "..5#*##*#5..", "...######...", "....4444....", ".....44....."],
  ["XX.111111.XX", "X..1*22*1..X", "...122221...", "...133331...", "X..1####1..X", "XX.111111.XX"],
  ["1#1#1#1#1#1#", "............", "22*22222*222", "............", "3#3#3#3#3#3#", "............", "4444*44*4444"],
  ["..11....11..", ".1331..1331.", "133*31133*31", "133333333331", ".1333333331.", "..13333331..", "...133331...", "....1331....", ".....11....."],
  ["@..........@", "@.44444444.@", "@.4*4444*4.@", "@.44@@@@44.@", "@.44444444.@", "@..........@", "XX..XXXX..XX"],
  ["555555555555", "5..........5", "5.22222222.5", "5.2......2.5", "5.2.@**@.2.5", "5.2......2.5", "5.22222222.5", "5..........5", "55555..55555"],
  ["@#@#@#@#@#@#", "1*1*1**1*1*1", "X.X.X..X.X.X", "222222222222", "#4#4#4#4#4#4", "3333*33*3333", "..X..XX..X.."],
];

export type Kind = "wide" | "multi" | "laser" | "slow" | "catch" | "life";
const KINDS: Kind[] = ["wide", "multi", "laser", "slow", "catch", "multi", "wide", "laser"];
export type Brick = { x: number; y: number; c: string; hits: number; steel: boolean; bomb: boolean };
export type Ball = { x: number; y: number; vx: number; vy: number; stuck: number | null };
export type Say = { is: "brick" | "hit" | "steel" | "bomb" | "paddle" | "wall" | "power" | "lose" | "clear" | "over" | "won" | "shoot" | "drop"; x: number; y: number; c?: string; n?: number; k?: Kind };

const len = (b: Ball) => Math.hypot(b.vx, b.vy);

export class Brickfall {
  bricks: Brick[] = [];
  balls: Ball[] = [];
  drops: { x: number; y: number; k: Kind }[] = [];
  shots: { x: number; y: number }[] = [];
  px = W / 2;
  /** half the paddle */
  half = 21;
  wide = 0;
  laser = 0;
  slow = 0;
  grab = 0;
  lives = 3;
  level = 0;
  score = 0;
  chain = 0;
  over = false;
  won = false;
  t = 0;
  hot = 0;
  says: Say[] = [];
  private rnd: () => number;

  constructor(rnd: () => number) {
    this.rnd = rnd;
    this.build();
  }
  get speed() {
    return Math.min(4.3, 2.55 + this.level * 0.13 + Math.min(0.6, this.hot / 5000)) * (this.slow ? 0.66 : 1);
  }
  private build() {
    this.bricks = [];
    WALLS[this.level].forEach((row, j) => [...row].forEach((c, i) => {
      if (c === ".") return;
      this.bricks.push({ x: i * BW, y: TOP + j * BH, c, hits: c === "#" ? 2 : c === "@" ? 3 : 1, steel: c === "X", bomb: c === "*" });
    }));
    this.serve();
  }
  private serve() {
    this.balls = [{ x: this.px, y: PY - R, vx: 0, vy: 0, stuck: 6 }];
    this.drops = [];
    this.shots = [];
    this.wide = this.laser = this.slow = this.grab = 0;
    this.chain = 0;
    this.hot = 0;
  }
  launch() {
    let any = false;
    for (const b of this.balls) if (b.stuck !== null) {
      const a = (b.stuck / this.half) * 1.05;
      b.vx = Math.sin(a) * this.speed;
      b.vy = -Math.cos(a) * this.speed;
      b.stuck = null;
      any = true;
    }
    return any;
  }

  /** x: where the middle of the paddle should be */
  step(x: number, fire: boolean) {
    this.says = [];
    if (this.over || this.won) return;
    this.t++;
    this.hot++;
    for (const k of ["wide", "laser", "slow", "grab"] as const) if (this[k]) this[k]--;
    const want = this.wide ? 33 : 21;
    this.half += Math.sign(want - this.half) * Math.min(1, Math.abs(want - this.half));
    this.px = Math.max(this.half, Math.min(W - this.half, x));

    if (fire && !this.launch() && this.laser && this.t % 9 === 0 && this.shots.length < 12) {
      for (const s of [-1, 1]) this.shots.push({ x: this.px + s * (this.half - 4), y: PY - 4 });
      this.says.push({ is: "shoot", x: this.px, y: PY });
    }
    for (const s of this.shots) {
      s.y -= 6;
      const b = this.at(s.x, s.y);
      if (b) { this.strike(b); s.y = -99; }
    }
    this.shots = this.shots.filter((s) => s.y > 0);

    for (const b of this.balls) this.move(b);
    this.balls = this.balls.filter((b) => b.y < H + 12);

    for (const d of this.drops) {
      d.y += 1.25;
      if (d.y > PY - 5 && d.y < PY + 9 && Math.abs(d.x - this.px) < this.half + 9) { this.take(d.k); d.y = 9999; }
    }
    this.drops = this.drops.filter((d) => d.y < H + 10);

    if (!this.bricks.some((b) => !b.steel)) {
      this.score += 250;
      this.says.push({ is: "clear", x: W / 2, y: H / 2 });
      if (++this.level >= WALLS.length) {
        this.level = WALLS.length - 1;
        this.score += this.lives * 500;
        this.won = true;
        this.says.push({ is: "won", x: 0, y: 0 });
      } else this.build();
    } else if (!this.balls.length) {
      this.lives--;
      this.says.push({ is: "lose", x: this.px, y: PY });
      if (this.lives <= 0) { this.over = true; this.says.push({ is: "over", x: 0, y: 0 }); } else this.serve();
    }
  }

  private at(x: number, y: number) {
    return this.bricks.find((b) => x >= b.x && x <= b.x + BW && y >= b.y && y <= b.y + BH);
  }
  private move(b: Ball) {
    if (b.stuck !== null) {
      b.x = this.px + b.stuck;
      b.y = PY - R;
      return;
    }
    const v = this.speed;
    const l = len(b) || 1;
    b.vx *= v / l;
    b.vy *= v / l;
    /* never so flat that it takes a minute to come back */
    if (Math.abs(b.vy) < v * 0.2) { b.vy = (b.vy < 0 ? -1 : 1) * v * 0.2; b.vx = Math.sign(b.vx || 1) * Math.sqrt(v * v - b.vy * b.vy); }
    const n = Math.ceil(v / 2);
    for (let i = 0; i < n; i++) {
      b.x += b.vx / n;
      const side = this.touch(b);
      if (b.x < R || b.x > W - R) { b.x = Math.max(R, Math.min(W - R, b.x)); b.vx *= -1; this.says.push({ is: "wall", x: b.x, y: b.y }); }
      else if (side) { b.x -= b.vx / n; b.vx *= -1; this.strike(side); }
      b.y += b.vy / n;
      const face = this.touch(b);
      if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); this.says.push({ is: "wall", x: b.x, y: b.y }); }
      else if (face) { b.y -= b.vy / n; b.vy *= -1; this.strike(face); }
      if (b.vy > 0 && b.y > PY - R && b.y < PY + 5 && Math.abs(b.x - this.px) <= this.half + R) {
        const o = Math.max(-1, Math.min(1, (b.x - this.px) / this.half));
        const a = o * 1.08;
        b.y = PY - R;
        b.vx = Math.sin(a) * v;
        b.vy = -Math.cos(a) * v;
        this.chain = 0;
        if (this.grab) b.stuck = b.x - this.px;
        this.says.push({ is: "paddle", x: b.x, y: b.y });
      }
    }
  }
  private touch(b: Ball) {
    return this.bricks.find((k) => b.x + R > k.x && b.x - R < k.x + BW && b.y + R > k.y && b.y - R < k.y + BH);
  }
  private strike(b: Brick, blast = false) {
    const x = b.x + BW / 2;
    const y = b.y + BH / 2;
    if (b.steel && !blast) return void this.says.push({ is: "steel", x, y });
    if (--b.hits > 0 && !blast) return void this.says.push({ is: "hit", x, y, c: b.c });
    const i = this.bricks.indexOf(b);
    if (i < 0) return;
    this.bricks.splice(i, 1);
    this.chain++;
    const n = 10 * Math.min(8, 1 + Math.floor(this.chain / 4));
    this.score += n;
    this.says.push({ is: b.bomb ? "bomb" : "brick", x, y, c: b.c, n });
    if (b.bomb) for (const o of [...this.bricks]) if (Math.abs(o.x - b.x) <= BW * 1.1 && Math.abs(o.y - b.y) <= BH * 1.1) this.strike(o, true);
    if (!b.steel && this.rnd() < 0.13 && this.drops.length < 4) {
      const k = this.rnd() < 0.05 ? "life" : KINDS[Math.floor(this.rnd() * KINDS.length)];
      this.drops.push({ x, y, k });
      this.says.push({ is: "drop", x, y });
    }
  }
  take(k: Kind) {
    this.score += 20;
    this.says.push({ is: "power", x: this.px, y: PY - 14, k });
    if (k === "wide") this.wide = 1100;
    else if (k === "laser") this.laser = 700;
    else if (k === "slow") this.slow = 600;
    else if (k === "catch") this.grab = 900;
    else if (k === "life") this.lives = Math.min(5, this.lives + 1);
    else {
      const add: Ball[] = [];
      for (const b of this.balls) if (b.stuck === null && this.balls.length + add.length < 9) for (const s of [-0.42, 0.42]) add.push({ ...b, vx: b.vx * Math.cos(s) - b.vy * Math.sin(s), vy: b.vx * Math.sin(s) + b.vy * Math.cos(s) });
      this.balls.push(...add);
    }
  }
}
