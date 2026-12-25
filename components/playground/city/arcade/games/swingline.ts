/*
  Swingline: one button, one web, a whole city to cross.

  Hold and a line catches the best hook ahead; let go and you keep whatever
  speed the swing gave you. The rope is a real pendulum: a line taken at the
  bottom of a fall is slow, one let go on the way up is fast. A storm comes
  up the street behind and it does not get tired.
*/
export const FLOOR = 300;
const G = 0.17;
const REACH = 176;

export type Hook = { x: number; y: number; id: number };
export type Coin = { x: number; y: number; got: boolean };
export type Drone = { x: number; y: number; y0: number; r: number; p: number; dead: boolean };
export type Vent = { x: number; w: number };
export type Say = { is: "attach" | "release" | "perfect" | "coin" | "drone" | "vent" | "skim" | "over"; x: number; y: number; n?: number };

export class Swingline {
  x = 40;
  y = 110;
  vx = 2.6;
  vy = -1.4;
  rope: { x: number; y: number; len: number } | null = null;
  hooks: Hook[] = [];
  coins: Coin[] = [];
  drones: Drone[] = [];
  vents: Vent[] = [];
  storm = -260;
  far = 40;
  coinsGot = 0;
  bonus = 0;
  streak = 0;
  stun = 0;
  over = false;
  why: "street" | "storm" | null = null;
  t = 0;
  says: Say[] = [];
  private edge = 60;
  private ids = 0;
  private rnd: () => number;

  constructor(rnd: () => number) {
    this.rnd = rnd;
    this.grow();
  }
  get metres() {
    return Math.max(0, Math.floor((this.far - 40) / 12));
  }
  get score() {
    return this.metres + this.coinsGot * 10 + this.bonus;
  }
  /** 0 at the start, 1 once it is as hard as it gets */
  get hard() {
    return Math.min(1, this.edge / 16000);
  }

  private grow() {
    while (this.edge < this.x + 900) {
      const gap = 74 + this.rnd() * (34 + this.hard * 34);
      const y = 44 + this.rnd() * (62 + this.hard * 26);
      this.edge += gap;
      this.hooks.push({ x: this.edge, y, id: this.ids++ });
      const r = this.rnd();
      if (r < 0.42) {
        /* a smile of coins where a good swing would go */
        const n = 5;
        for (let i = 0; i < n; i++) { const a = ((i / (n - 1)) * 1.5 + 0.8); this.coins.push({ x: this.edge - Math.cos(a) * 92, y: y + Math.sin(a) * 92 + 10, got: false }); }
      } else if (r < 0.42 + 0.1 + this.hard * 0.24 && this.edge > 900) {
        const dy = 120 + this.rnd() * 90;
        this.drones.push({ x: this.edge + 40, y: dy, y0: dy, r: 10, p: this.rnd() * 6, dead: false });
      } else if (r > 0.86) this.vents.push({ x: this.edge - 10, w: 54 });
    }
    const back = this.x - 420;
    this.hooks = this.hooks.filter((h) => h.x > back);
    this.coins = this.coins.filter((c) => c.x > back);
    this.drones = this.drones.filter((d) => d.x > back);
    this.vents = this.vents.filter((v) => v.x + v.w > back);
  }

  /** the hook a line would go to now */
  aim(): Hook | null {
    let best: Hook | null = null;
    let top = -Infinity;
    for (const h of this.hooks) {
      const dx = h.x - this.x;
      const dy = this.y - h.y;
      const d = Math.hypot(dx, dy);
      if (d > REACH || dy < 14 || dx < -6) continue;
      const s = -Math.abs(dx - 64 - this.vx * 6) - Math.abs(d - 104) * 0.4;
      if (s > top) { top = s; best = h; }
    }
    return best;
  }

  step(hold: boolean) {
    this.says = [];
    if (this.over) return;
    this.t++;
    if (this.stun) this.stun--;
    if (hold && !this.rope && !this.stun) {
      const h = this.aim();
      if (h) {
        this.rope = { x: h.x, y: h.y, len: Math.hypot(h.x - this.x, h.y - this.y) };
        this.says.push({ is: "attach", x: h.x, y: h.y });
      }
    }
    if (!hold && this.rope) this.release();

    this.vy += G;
    const vent = this.vents.some((v) => this.x > v.x && this.x < v.x + v.w && this.y > 120);
    if (vent) {
      this.vy -= 0.62;
      if (this.t % 12 === 0) this.says.push({ is: "vent", x: this.x, y: this.y });
    }
    this.vx *= 0.9985;
    this.vy *= 0.999;
    const v = Math.hypot(this.vx, this.vy);
    if (v > 9) { this.vx *= 9 / v; this.vy *= 9 / v; }
    this.x += this.vx;
    this.y += this.vy;

    const r = this.rope;
    if (r) {
      /* pull in a little: this is what turns a swing into speed */
      r.len = Math.max(48, r.len - 0.34);
      const dx = this.x - r.x;
      const dy = this.y - r.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > r.len) {
        const nx = dx / d;
        const ny = dy / d;
        this.x = r.x + nx * r.len;
        this.y = r.y + ny * r.len;
        const out = this.vx * nx + this.vy * ny;
        if (out > 0) { this.vx -= out * nx; this.vy -= out * ny; }
        /* kicking the legs on the way through */
        if (ny > 0.3 && this.vx > 0) { this.vx += ny * 0.05; this.vy -= nx * 0.05; }
      }
      /* never all the way round */
      if (this.y < r.y - 6) this.release();
    }
    if (this.y < -30) { this.y = -30; this.vy = Math.max(0, this.vy); }

    for (const c of this.coins) if (!c.got && Math.hypot(c.x - this.x, c.y - this.y) < 19) {
      c.got = true;
      this.coinsGot++;
      this.says.push({ is: "coin", x: c.x, y: c.y });
    }
    for (const d of this.drones) {
      d.y = d.y0 + Math.sin(this.t * 0.04 + d.p) * 22;
      if (d.dead || Math.hypot(d.x - this.x, d.y - this.y) > d.r + 9) continue;
      d.dead = true;
      if (this.vy > 1.6 && this.y < d.y && !this.rope) {
        /* landing on one from above is allowed, and rather good */
        this.vy = -4.6;
        this.vx += 0.7;
        this.bonus += 25;
        this.says.push({ is: "perfect", x: d.x, y: d.y, n: 25 });
      } else {
        this.rope = null;
        this.stun = 26;
        this.vx *= 0.45;
        this.vy = -1.5;
        this.streak = 0;
        this.says.push({ is: "drone", x: d.x, y: d.y });
      }
    }
    this.far = Math.max(this.far, this.x);
    this.storm = Math.max(this.storm + 1.5 + this.hard * 1.75, this.x - 430);
    if (this.y > FLOOR - 9) this.end("street");
    else if (this.storm > this.x - 6) this.end("storm");
    this.grow();
  }
  private release() {
    const r = this.rope!;
    this.rope = null;
    const a = Math.atan2(this.vy, this.vx);
    /* forwards and upwards, past the hook: that is the one to look for */
    if (this.x > r.x && a < -0.32 && a > -1.15 && this.vx > 1.8) {
      this.streak++;
      const n = 5 * Math.min(10, this.streak);
      this.vx *= 1.1;
      this.vy = this.vy * 1.06 - 0.35;
      this.bonus += n;
      this.says.push({ is: "perfect", x: this.x, y: this.y, n });
    } else {
      this.streak = 0;
      this.says.push({ is: "release", x: this.x, y: this.y });
    }
  }
  private end(why: "street" | "storm") {
    this.over = true;
    this.why = why;
    this.rope = null;
    this.says.push({ is: "over", x: this.x, y: this.y });
  }
}
