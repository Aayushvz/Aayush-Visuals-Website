/*
  Skyward: a climb through the clouds, with something enormous every fifth wave.

  Waves are written as short scripts: who comes, from where, and how they
  move. Bosses have a few attacks each and take turns through them. Being hit
  costs power before it costs a ship, and a bomb is always worth saving.
*/
export const W = 240;
export const H = 320;

export type Foe = { k: "dart" | "weave" | "tank" | "ring" | "boss"; x: number; y: number; hp: number; max: number; t: number; x0: number; side: number; hit: number; r: number; form: number };
export type Shot = { x: number; y: number; vx: number; vy: number; r: number; c: number };
export type Drop = { x: number; y: number; k: "power" | "shield" | "bomb" | "star" };
export type Say = { is: "shoot" | "hit" | "boom" | "bossHit" | "bossDown" | "drop" | "hurt" | "down" | "bomb" | "wave" | "boss" | "over" | "power"; x: number; y: number; n?: number; k?: string };

type Line = [at: number, k: Foe["k"], x: number, side?: number];
const row = (at: number, k: Foe["k"], xs: number[], gap = 0): Line[] => xs.map((x, i) => [at + i * gap, k, x, i % 2 ? -1 : 1]);
const WAVES: Line[][] = [
  [...row(0, "dart", [60, 120, 180], 14), ...row(150, "dart", [40, 90, 150, 200], 10), ...row(300, "weave", [70, 170], 20)],
  [...row(0, "weave", [120, 120, 120, 120, 120], 16), ...row(200, "dart", [30, 210, 60, 180], 12), ...row(330, "tank", [120])],
  [...row(0, "dart", [30, 60, 90, 120, 150, 180, 210], 7), ...row(170, "ring", [70, 170]), ...row(330, "weave", [60, 180, 60, 180], 18)],
  [...row(0, "tank", [70, 170]), ...row(160, "weave", [120, 120, 120, 120, 120, 120], 13), ...row(330, "ring", [120]), ...row(360, "dart", [40, 200, 80, 160], 10)],
];

export class Skyward {
  x = W / 2;
  y = H - 46;
  power = 1;
  shield = 0;
  bombs = 2;
  lives = 3;
  safe = 90;
  cool = 0;
  wave = 0;
  wt = 0;
  score = 0;
  chain = 0;
  over = false;
  t = 0;
  /** the flash after a bomb */
  flash = 0;
  foes: Foe[] = [];
  mine: Shot[] = [];
  theirs: Shot[] = [];
  drops: Drop[] = [];
  says: Say[] = [];
  private rnd: () => number;
  private line: Line[] = [];

  constructor(rnd: () => number) {
    this.rnd = rnd;
    this.next();
  }
  get boss() {
    return this.foes.find((f) => f.k === "boss") ?? null;
  }
  private get hard() {
    return 1 + (this.wave - 1) * 0.075;
  }
  private next() {
    this.wave++;
    this.wt = -70;
    if (this.wave % 5 === 0) {
      this.line = [[0, "boss", W / 2]];
      this.says.push({ is: "boss", x: W / 2, y: 60 });
    } else {
      const n = (this.wave - 1 - Math.floor(this.wave / 5)) % WAVES.length;
      this.line = WAVES[n].map((l) => [...l] as Line);
      /* later rounds bring friends */
      for (let i = 0; i < Math.floor(this.wave / 6); i++) this.line.push([80 + i * 70, i % 2 ? "ring" : "tank", 50 + this.rnd() * 140, 1]);
      this.says.push({ is: "wave", x: 0, y: 0 });
    }
  }

  step(mx: number, my: number, fire: boolean, bomb: boolean) {
    this.says = [];
    if (this.over) return;
    this.t++;
    if (this.safe) this.safe--;
    if (this.flash) this.flash--;
    this.x = Math.max(9, Math.min(W - 9, this.x + mx));
    this.y = Math.max(40, Math.min(H - 14, this.y + my));
    if (this.cool) this.cool--;
    if (fire && !this.cool) this.shoot();
    if (bomb) this.bomb();

    this.wt++;
    for (const l of this.line) if (l[0] === this.wt) this.come(l);
    this.line = this.line.filter((l) => l[0] > this.wt);

    for (const f of this.foes) this.act(f);
    for (const s of this.mine) {
      s.x += s.vx;
      s.y += s.vy;
      const f = this.foes.find((o) => o.hp > 0 && Math.hypot(o.x - s.x, (o.y - s.y) * (o.k === "boss" ? 1.5 : 1)) < o.r + s.r);
      if (f) { s.y = -99; this.hurtFoe(f, 1); }
    }
    this.mine = this.mine.filter((s) => s.y > -10 && s.x > -9 && s.x < W + 9);
    for (const s of this.theirs) { s.x += s.vx; s.y += s.vy; }
    this.theirs = this.theirs.filter((s) => s.y < H + 10 && s.y > -20 && s.x > -12 && s.x < W + 12);
    this.foes = this.foes.filter((f) => f.hp > 0 && f.y < H + 30 && (f.k === "boss" || f.x > -60 && f.x < W + 60));
    for (const d of this.drops) {
      d.y += 0.9;
      const l = Math.hypot(d.x - this.x, d.y - this.y);
      if (l < 44) { d.x += (this.x - d.x) * 0.09; d.y += (this.y - d.y) * 0.09; }
      if (l < 14) { this.take(d); d.y = 9999; }
    }
    this.drops = this.drops.filter((d) => d.y < H + 10);

    if (!this.safe) {
      const s = this.theirs.find((o) => Math.hypot(o.x - this.x, o.y - this.y) < o.r + 2.6);
      const f = this.foes.find((o) => Math.hypot(o.x - this.x, o.y - this.y) < o.r + 4);
      if (s || f) { if (s) s.y = 9999; this.knock(); }
    }
    if (!this.line.length && !this.foes.length && this.wt > 0 && !this.over) this.next();
  }

  private shoot() {
    this.cool = 7;
    const add = (dx: number, vx: number) => this.mine.push({ x: this.x + dx, y: this.y - 10, vx, vy: -7, r: 2, c: 0 });
    if (this.power === 1) add(0, 0);
    else { add(-4, 0); add(4, 0); }
    if (this.power >= 3) { add(-7, -1.1); add(7, 1.1); }
    if (this.power >= 4) { add(-9, -2.2); add(9, 2.2); }
    this.says.push({ is: "shoot", x: this.x, y: this.y });
  }
  private bomb() {
    if (!this.bombs) return;
    this.bombs--;
    this.flash = 40;
    this.safe = Math.max(this.safe, 70);
    this.theirs = [];
    this.says.push({ is: "bomb", x: this.x, y: this.y });
    for (const f of this.foes) this.hurtFoe(f, 26);
  }
  private knock() {
    if (this.shield) {
      this.shield--;
      this.safe = 60;
      return void this.says.push({ is: "hurt", x: this.x, y: this.y });
    }
    if (this.power > 2) {
      this.power -= 1;
      this.safe = 80;
      return void this.says.push({ is: "hurt", x: this.x, y: this.y });
    }
    this.lives--;
    this.chain = 0;
    this.says.push({ is: "down", x: this.x, y: this.y });
    if (this.lives <= 0) {
      this.over = true;
      this.says.push({ is: "over", x: 0, y: 0 });
      return;
    }
    this.power = Math.max(1, this.power - 1);
    this.bombs = Math.max(this.bombs, 1);
    this.safe = 150;
    this.theirs = [];
  }
  private take(d: Drop) {
    if (d.k === "star") this.score += 50;
    else {
      this.score += 20;
      if (d.k === "power") this.power = Math.min(4, this.power + 1);
      if (d.k === "shield") this.shield = Math.min(2, this.shield + 1);
      if (d.k === "bomb") this.bombs = Math.min(4, this.bombs + 1);
    }
    this.says.push({ is: d.k === "star" ? "drop" : "power", x: d.x, y: d.y, k: d.k });
  }
  private come([, k, x, side = 1]: Line) {
    const hp = Math.ceil({ dart: 1, weave: 2, tank: 9, ring: 7, boss: 150 + this.wave * 14 }[k] * (k === "boss" ? 1 : this.hard));
    this.foes.push({ k, x, y: k === "boss" ? -50 : -16, hp, max: hp, t: 0, x0: x, side, hit: 0, r: { dart: 7, weave: 8, tank: 14, ring: 11, boss: 34 }[k], form: (this.wave / 5 - 1) % 3 });
  }
  private fireAt(x: number, y: number, v: number, off = 0, r = 3, c = 1) {
    const a = Math.atan2(this.y - y, this.x - x) + off;
    this.theirs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, c });
  }
  private burst(x: number, y: number, n: number, v: number, turn: number, c = 2) {
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283;
      this.theirs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3, c });
    }
  }
  private act(f: Foe) {
    f.t++;
    if (f.hit) f.hit--;
    const v = Math.min(2.5, 1.35 * this.hard);
    if (f.k === "dart") {
      f.y += f.y < 70 ? 1.9 : 2.6;
      if (f.t < 90) f.x += Math.sign(this.x - f.x) * 0.55;
      if (f.t === 34 && this.rnd() < 0.5) this.fireAt(f.x, f.y, v);
    } else if (f.k === "weave") {
      f.y += 1.15;
      f.x = f.x0 + Math.sin(f.t * 0.045 + f.side) * 62;
      if (f.t % 74 === 40) this.fireAt(f.x, f.y, v);
    } else if (f.k === "tank") {
      f.y += f.y < 74 ? 1 : f.t > 700 ? 1 : 0;
      f.x += Math.sin(f.t * 0.02) * 0.5;
      if (f.t % 96 > 70 && f.t % 8 === 0) for (const o of [-0.24, 0, 0.24]) this.fireAt(f.x, f.y + 8, v, o);
    } else if (f.k === "ring") {
      f.y += f.y < 92 ? 1 : f.t > 600 ? 1 : 0;
      if (f.t % 100 === 60) this.burst(f.x, f.y, 10, v * 0.85, f.t * 0.03);
    } else {
      if (f.y < 66) { f.y += 0.9; return; }
      const u = f.t - 130;
      const low = f.hp < f.max * 0.4;
      f.x = W / 2 + Math.sin(u * 0.012) * 66;
      const turn = Math.floor(u / 260) % 3;
      const p = u % 260;
      if (u < 0 || p > 205) return;
      if (turn === (f.form + 0) % 3) { if (p % (low ? 5 : 7) === 0) { this.burst(f.x, f.y + 10, 3, v, u * 0.071); if (low) this.burst(f.x, f.y + 10, 3, v, -u * 0.071, 3); } }
      else if (turn === (f.form + 1) % 3) { if (p % (low ? 34 : 46) === 0) for (let i = -3; i <= 3; i++) this.fireAt(f.x, f.y + 14, v * 1.15, i * 0.19, 3, 3); }
      else {
        if (p % 52 === 0) this.burst(f.x, f.y, low ? 20 : 15, v * 0.9, p * 0.1);
        if (p % 70 === 20 && this.foes.length < 6) for (const s of [-1, 1]) this.come([0, "dart", f.x + s * 40, s]);
      }
    }
  }
  private hurtFoe(f: Foe, n: number) {
    f.hp -= n;
    f.hit = 4;
    if (f.hp > 0) return void this.says.push({ is: f.k === "boss" ? "bossHit" : "hit", x: f.x, y: f.y });
    this.chain++;
    const pts = { dart: 20, weave: 30, tank: 120, ring: 100, boss: 2000 }[f.k] * Math.min(5, 1 + Math.floor(this.chain / 12));
    this.score += pts;
    if (f.k === "boss") {
      this.theirs = [];
      this.says.push({ is: "bossDown", x: f.x, y: f.y, n: pts });
      for (const [i, k] of (["power", "bomb", "shield"] as const).entries()) this.drops.push({ x: f.x - 30 + i * 30, y: f.y, k });
      return;
    }
    this.says.push({ is: "boom", x: f.x, y: f.y, n: pts });
    const r = this.rnd();
    if (f.k === "tank" || f.k === "ring") this.drops.push({ x: f.x, y: f.y, k: r < 0.55 ? "power" : r < 0.8 ? "shield" : "bomb" });
    else if (r < 0.05) this.drops.push({ x: f.x, y: f.y, k: "power" });
    else if (r < 0.3) this.drops.push({ x: f.x, y: f.y, k: "star" });
  }
}
