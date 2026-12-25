/*
  Undercity: six floors of forgotten railway, one step at a time.

  Nothing moves until you do. Everything down there gives itself away a turn
  early: the brute winds up, the archer draws, the Conductor marks the tiles
  a train is about to cross. So a fight is won by where you are standing.
  Each stairway offers a choice of three things to carry down.
*/
export const N = 27;
export const FLOORS = 6;
export type P = { x: number; y: number };
export type Kind = "rat" | "bat" | "ghoul" | "archer" | "brute" | "boss";
export type Foe = P & { id: number; k: Kind; hp: number; max: number; hit: number; awake: boolean; wind: number; fx: number; fy: number; at: number; dir: P };
export type Item = P & { k: "potion" | "bomb" | "gold" | "chest" };
export type Boon = "heart" | "blade" | "plate" | "leech" | "thorns" | "swift" | "bombs" | "potions";
export type Say = { is: "step" | "hit" | "crit" | "hurt" | "kill" | "coin" | "drink" | "bomb" | "stairs" | "boon" | "wind" | "door" | "block" | "die" | "won"; x: number; y: number; n?: number; k?: string };
export const BOONS: Record<Boon, [name: string, does: string]> = {
  heart: ["Iron Lunch", "6 more health, and heal"],
  blade: ["Rail Spike", "Hit for 1 more"],
  plate: ["Conductor's Coat", "Take 1 less, never under 1"],
  leech: ["Red Ticket", "Heal 1 for each kill"],
  thorns: ["Broken Glass", "Whatever hits you is hurt for 1"],
  swift: ["Night Shoes", "Every fifth step is free"],
  bombs: ["Signal Flares", "2 bombs"],
  potions: ["Flask", "2 potions"],
};
const STATS: Record<Kind, [hp: number, hurt: number, gold: number]> = { rat: [2, 1, 10], bat: [2, 1, 15], ghoul: [6, 2, 25], archer: [3, 2, 35], brute: [9, 5, 60], boss: [58, 4, 1000] };
const AROUND: P[] = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

export class Undercity {
  floor = 1;
  /** 0 rock, 1 ground, 2 track, 3 stairs */
  map = new Uint8Array(N * N);
  known = new Uint8Array(N * N);
  lit = new Uint8Array(N * N);
  foes: Foe[] = [];
  items: Item[] = [];
  marks: P[] = [];
  x = 0;
  y = 0;
  fx = 0;
  fy = 0;
  face: 1 | -1 = 1;
  hp = 12;
  max = 12;
  hurt = 2;
  coat = 0;
  potions = 1;
  bombs = 1;
  leech = 0;
  thorns = 0;
  swift = 0;
  gold = 0;
  kills = 0;
  turn = 0;
  steps = 0;
  offer: Boon[] | null = null;
  over = false;
  won = false;
  why = "";
  says: Say[] = [];
  private down = false;
  private ids = 0;
  private rnd: () => number;

  constructor(rnd: () => number) {
    this.rnd = rnd;
    this.dig();
  }
  get score() {
    return this.gold + (this.floor - 1) * 150 + (this.won ? 500 + this.hp * 10 : 0);
  }
  tile(x: number, y: number) {
    return x < 0 || y < 0 || x >= N || y >= N ? 0 : this.map[y * N + x];
  }
  foeAt(x: number, y: number) {
    return this.foes.find((f) => f.x === x && f.y === y);
  }
  get boss() {
    return this.foes.find((f) => f.k === "boss") ?? null;
  }
  private int(a: number, b: number) {
    return a + Math.floor(this.rnd() * (b - a + 1));
  }

  /* ── a floor ── */

  private dig() {
    this.map.fill(0);
    this.known.fill(0);
    this.foes = [];
    this.items = [];
    this.marks = [];
    const rooms: { x: number; y: number; w: number; h: number }[] = [];
    if (this.floor === FLOORS) rooms.push({ x: 11, y: 21, w: 5, h: 4 }, { x: 6, y: 5, w: 15, h: 11 });
    else
      for (let i = 0; i < 120 && rooms.length < 6 + Math.floor(this.floor / 2); i++) {
        const r = { w: this.int(4, 7), h: this.int(4, 6), x: 0, y: 0 };
        r.x = this.int(1, N - r.w - 2);
        r.y = this.int(1, N - r.h - 2);
        if (!rooms.some((o) => r.x < o.x + o.w + 1 && o.x < r.x + r.w + 1 && r.y < o.y + o.h + 1 && o.y < r.y + r.h + 1)) rooms.push(r);
      }
    const set = (x: number, y: number, v: number) => { if (!this.map[y * N + x]) this.map[y * N + x] = v; };
    const mid = (r: (typeof rooms)[number]) => ({ x: r.x + (r.w >> 1), y: r.y + (r.h >> 1) });
    for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) set(x, y, 1);
    const join = (a: P, b: P) => {
      let { x, y } = a;
      const flat = this.rnd() < 0.5;
      const go = (h: boolean) => { while (h ? x !== b.x : y !== b.y) { if (h) x += Math.sign(b.x - x); else y += Math.sign(b.y - y); set(x, y, 2); } };
      go(flat);
      go(!flat);
    };
    for (let i = 1; i < rooms.length; i++) join(mid(rooms[i - 1]), mid(rooms[i]));
    if (rooms.length > 4) join(mid(rooms[0]), mid(rooms[rooms.length - 1 - this.int(1, 2)]));

    ({ x: this.x, y: this.y } = mid(rooms[0]));
    this.fx = this.x;
    this.fy = this.y;
    const far = [...rooms.slice(1)].sort((a, b) => this.steps2(mid(b)) - this.steps2(mid(a)))[0];
    if (this.floor < FLOORS) { const s = mid(far); this.map[s.y * N + s.x] = 3; }
    const free = (r: (typeof rooms)[number]): P | null => {
      for (let i = 0; i < 40; i++) {
        const p = { x: this.int(r.x, r.x + r.w - 1), y: this.int(r.y, r.y + r.h - 1) };
        if (this.tile(p.x, p.y) === 1 && !this.foeAt(p.x, p.y) && !this.items.some((o) => o.x === p.x && o.y === p.y) && (p.x !== this.x || p.y !== this.y)) return p;
      }
      return null;
    };
    const pool: Kind[] = [["rat", "rat", "bat"], ["rat", "bat", "ghoul"], ["bat", "ghoul", "archer"], ["ghoul", "archer", "rat"], ["ghoul", "archer", "brute"], []][this.floor - 1] as Kind[];
    for (const r of rooms.slice(1)) {
      if (!pool.length) break;
      const n = this.int(1, 2) + (this.floor > 1 ? 1 : 0);
      for (let i = 0; i < n; i++) { const p = free(r); if (p) this.add(pool[this.int(0, pool.length - 1)], p); }
    }
    const lay = (k: Item["k"], n: number) => { for (let i = 0; i < n; i++) { const p = free(rooms[this.int(this.floor === FLOORS ? 0 : 1, rooms.length - 1)]); if (p) this.items.push({ ...p, k }); } };
    lay("gold", this.floor === FLOORS ? 0 : 4);
    lay("potion", this.floor === FLOORS ? 2 : this.floor % 2 ? 1 : 2);
    if (this.floor % 2 === 0) lay("bomb", 1);
    if (this.floor === 2 || this.floor === 4) lay("chest", 1);
    if (this.floor === FLOORS) this.add("boss", { x: 13, y: 8 });
    this.look();
  }
  private steps2(p: P) {
    return this.field([{ x: this.x, y: this.y }])[p.y * N + p.x];
  }
  add(k: Kind, p: P) {
    const hp = STATS[k][0];
    const f: Foe = { ...p, id: this.ids++, k, hp, max: hp, hit: STATS[k][1], awake: k === "boss", wind: 0, fx: p.x, fy: p.y, at: 0, dir: { x: 0, y: 0 } };
    this.foes.push(f);
    return f;
  }
  /** how many steps every tile is from any of these */
  field(from: P[], round = false): Float32Array {
    const d = new Float32Array(N * N).fill(Infinity);
    let edge = from.map((p) => p.y * N + p.x);
    edge.forEach((i) => (d[i] = 0));
    for (let n = 1; edge.length; n++) {
      const more: number[] = [];
      for (const i of edge) for (const a of AROUND) {
        const x = (i % N) + a.x;
        const y = Math.floor(i / N) + a.y;
        const j = y * N + x;
        if (this.tile(x, y) && d[j] === Infinity && !(round && this.lit[j] && this.foeAt(x, y))) { d[j] = n; more.push(j); }
      }
      edge = more;
    }
    return d;
  }
  sees(ax: number, ay: number, bx: number, by: number) {
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let i = 1; i < n; i++) if (!this.tile(Math.round(ax + ((bx - ax) * i) / n), Math.round(ay + ((by - ay) * i) / n))) return false;
    return true;
  }
  private look() {
    this.lit.fill(0);
    const r = this.floor === FLOORS ? 13 : 7;
    for (let y = this.y - r; y <= this.y + r; y++) for (let x = this.x - r; x <= this.x + r; x++) {
      if (x < 0 || y < 0 || x >= N || y >= N || Math.hypot(x - this.x, y - this.y) > r + 0.4 || !this.sees(this.x, this.y, x, y)) continue;
      this.lit[y * N + x] = this.known[y * N + x] = 1;
    }
    for (const f of this.foes) if (!f.awake && this.lit[f.y * N + f.x]) { f.awake = true; f.at = 1; }
  }
  /** the next step towards a place already seen; null if there is no way */
  route(to: P): P | null {
    /* round anyone in view, or through them when there is no other way */
    let d = this.field([to], true);
    if (AROUND.every((a) => !(d[(this.y + a.y) * N + this.x + a.x] < Infinity))) d = this.field([to]);
    if (this.foeAt(to.x, to.y) && Math.abs(to.x - this.x) + Math.abs(to.y - this.y) === 1) return to;
    let best: P | null = null;
    let low = d[this.y * N + this.x];
    if (low === Infinity) low = 1e9;
    for (const a of AROUND) { const p = { x: this.x + a.x, y: this.y + a.y }; const v = this.tile(p.x, p.y) ? d[p.y * N + p.x] : Infinity; if (v < low) { low = v; best = p; } }
    return best;
  }

  /* ── your turn ── */

  private get idle() {
    return this.over || this.won || !!this.offer;
  }
  move(dx: number, dy: number) {
    this.says = [];
    if (this.idle) return false;
    if (dx) this.face = dx > 0 ? 1 : -1;
    const x = this.x + dx;
    const y = this.y + dy;
    this.fx = this.x;
    this.fy = this.y;
    const f = this.foeAt(x, y);
    if (f) {
      const crit = this.rnd() < 0.12;
      this.strike(f, this.hurt * (crit ? 2 : 1), crit);
      return this.after();
    }
    if (!this.tile(x, y)) return false;
    this.x = x;
    this.y = y;
    this.steps++;
    this.says.push({ is: "step", x, y });
    this.pick();
    if (this.tile(x, y) === 3) {
      this.says.push({ is: "stairs", x, y });
      this.down = true;
      this.propose();
      return true;
    }
    if (this.offer) return true;
    if (this.swift && this.steps % 5 === 0) { this.look(); return true; }
    return this.after();
  }
  wait() {
    this.says = [];
    if (this.idle) return false;
    this.fx = this.x;
    this.fy = this.y;
    return this.after();
  }
  drink() {
    this.says = [];
    if (this.idle || !this.potions || this.hp >= this.max) return false;
    this.potions--;
    const n = Math.min(this.max - this.hp, 7);
    this.hp += n;
    this.says.push({ is: "drink", x: this.x, y: this.y, n });
    return this.after();
  }
  /** everything within two tiles, whichever way it is facing */
  throwBomb() {
    this.says = [];
    if (this.idle || !this.bombs) return false;
    this.bombs--;
    this.says.push({ is: "bomb", x: this.x, y: this.y });
    for (const f of [...this.foes]) if (Math.max(Math.abs(f.x - this.x), Math.abs(f.y - this.y)) <= 2) this.strike(f, 6, false);
    return this.after();
  }
  private pick() {
    const i = this.items.findIndex((o) => o.x === this.x && o.y === this.y);
    if (i < 0) return;
    const [o] = this.items.splice(i, 1);
    if (o.k === "potion") this.potions++;
    if (o.k === "bomb") this.bombs++;
    if (o.k === "gold") this.gold += 20;
    this.says.push({ is: "coin", x: o.x, y: o.y, k: o.k });
    if (o.k === "chest") this.propose();
  }
  private propose() {
    const all = (Object.keys(BOONS) as Boon[]).filter((b) => (b !== "swift" || !this.swift) && (b !== "plate" || this.coat < 2) && (b !== "leech" || this.leech < 2));
    this.offer = [];
    while (this.offer.length < 3) this.offer.push(all.splice(this.int(0, all.length - 1), 1)[0]);
  }
  take(b: Boon) {
    this.says = [];
    if (!this.offer?.includes(b)) return;
    this.offer = null;
    if (b === "heart") { this.max += 6; this.hp = Math.min(this.max, this.hp + 9); }
    if (b === "blade") this.hurt++;
    if (b === "plate") this.coat++;
    if (b === "leech") this.leech++;
    if (b === "thorns") this.thorns++;
    if (b === "swift") this.swift++;
    if (b === "bombs") this.bombs += 2;
    if (b === "potions") this.potions += 2;
    this.says.push({ is: "boon", x: this.x, y: this.y, k: b });
    if (this.down) {
      this.down = false;
      this.floor++;
      this.hp = Math.min(this.max, this.hp + 2);
      this.dig();
    }
  }
  private strike(f: Foe, n: number, crit: boolean) {
    f.hp -= n;
    f.awake = true;
    this.says.push({ is: crit ? "crit" : "hit", x: f.x, y: f.y, n });
    if (f.hp > 0) return;
    this.foes.splice(this.foes.indexOf(f), 1);
    this.kills++;
    this.gold += STATS[f.k][2];
    this.hp = Math.min(this.max, this.hp + this.leech);
    this.says.push({ is: "kill", x: f.x, y: f.y, k: f.k });
    if (f.k === "boss") { this.won = true; this.marks = []; this.says.push({ is: "won", x: f.x, y: f.y }); }
  }

  /* ── theirs ── */

  private after() {
    if (!this.won) this.theirs();
    this.look();
    return true;
  }
  private bite(f: Foe | null, n: number, why: string) {
    const d = Math.max(1, n - this.coat);
    this.hp -= d;
    this.says.push({ is: "hurt", x: this.x, y: this.y, n: d });
    if (f && this.thorns) this.strike(f, this.thorns, false);
    if (this.hp <= 0 && !this.over && !this.won) {
      this.hp = 0;
      this.over = true;
      this.why = why;
      this.says.push({ is: "die", x: this.x, y: this.y });
    }
  }
  private theirs() {
    this.turn++;
    const d = this.field([{ x: this.x, y: this.y }]);
    for (const f of [...this.foes]) {
      f.fx = f.x;
      f.fy = f.y;
      if (!f.awake || this.over || !this.foes.includes(f)) continue;
      /* a turn to notice you first */
      if (f.at > 0) { f.at--; continue; }
      const near = Math.abs(f.x - this.x) + Math.abs(f.y - this.y) === 1;
      const step = (away = false) => {
        let best: P | null = null;
        let v = d[f.y * N + f.x] * (away ? -1 : 1);
        for (const a of AROUND) {
          const p = { x: f.x + a.x, y: f.y + a.y };
          if (!this.tile(p.x, p.y) || this.foeAt(p.x, p.y) || (p.x === this.x && p.y === this.y)) continue;
          const u = d[p.y * N + p.x] * (away ? -1 : 1);
          if (u < v) { v = u; best = p; }
        }
        if (best) { f.x = best.x; f.y = best.y; }
      };
      if (f.k === "rat" || f.k === "ghoul") {
        if (near) this.bite(f, f.hit, f.k === "rat" ? "a rat" : "a ghoul");
        else if (f.k === "rat" || this.turn % 3) step();
      } else if (f.k === "bat") {
        if (near && this.rnd() < 0.7) this.bite(f, f.hit, "a bat");
        else if (this.rnd() < 0.5) step();
        else { const a = AROUND[this.int(0, 3)]; if (this.tile(f.x + a.x, f.y + a.y) && !this.foeAt(f.x + a.x, f.y + a.y) && !(f.x + a.x === this.x && f.y + a.y === this.y)) { f.x += a.x; f.y += a.y; } }
      } else if (f.k === "archer") {
        const line = (f.x === this.x || f.y === this.y) && Math.abs(f.x - this.x) + Math.abs(f.y - this.y) <= 6 && this.sees(f.x, f.y, this.x, this.y);
        if (f.wind) {
          f.wind = 0;
          /* the arrow goes where it was aimed, not where you went */
          for (let i = 1; i <= 6; i++) { const x = f.x + f.dir.x * i; const y = f.y + f.dir.y * i; if (!this.tile(x, y)) break; if (x === this.x && y === this.y) { this.bite(null, f.hit, "an arrow"); break; } }
        } else if (line) { f.wind = 1; f.dir = { x: Math.sign(this.x - f.x), y: Math.sign(this.y - f.y) }; this.says.push({ is: "wind", x: f.x, y: f.y }); }
        else step(near);
      } else if (f.k === "brute") {
        if (f.wind) {
          f.wind = 0;
          if (f.x + f.dir.x === this.x && f.y + f.dir.y === this.y) this.bite(f, f.hit, "a brute");
          else f.at = 1;
        } else if (near) { f.wind = 1; f.dir = { x: this.x - f.x, y: this.y - f.y }; this.says.push({ is: "wind", x: f.x, y: f.y }); }
        else if (this.turn % 2) step();
      } else this.conduct(f, near, step);
    }
  }
  private conduct(f: Foe, near: boolean, step: (away?: boolean) => void) {
    if (this.marks.length) {
      if (this.marks.some((m) => m.x === this.x && m.y === this.y)) this.bite(null, f.hit + 1, "the last train");
      this.says.push({ is: "bomb", x: -1, y: -1 });
      this.marks = [];
      return;
    }
    const angry = f.hp < f.max / 2;
    if (this.turn % (angry ? 4 : 5) === 0) {
      /* the line you are on, and when it is angry the one across it too */
      const row = this.rnd() < 0.5;
      const lay = (h: boolean) => { for (let i = 0; i < N; i++) { const p = h ? { x: i, y: this.y } : { x: this.x, y: i }; if (this.tile(p.x, p.y) && (p.x !== f.x || p.y !== f.y)) this.marks.push(p); } };
      lay(row);
      if (angry) lay(!row);
      this.says.push({ is: "wind", x: f.x, y: f.y });
    } else if (this.turn % 11 === 0 && this.foes.length < 4) {
      for (const a of AROUND) { const p = { x: f.x + a.x, y: f.y + a.y }; if (this.tile(p.x, p.y) && !this.foeAt(p.x, p.y) && !(p.x === this.x && p.y === this.y)) { this.add("rat", p).awake = true; this.says.push({ is: "door", x: p.x, y: p.y }); break; } }
    } else if (near) { if (this.turn % 2) this.bite(f, f.hit - 1, "the Conductor"); }
    else if (this.turn % 3) step();
  }
}
