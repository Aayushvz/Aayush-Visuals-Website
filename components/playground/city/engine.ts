/*
  The living part of the city: you, the people, the traffic, the weather.

  React owns the screens round it and hears about changes through onState,
  which only fires when something it shows has actually changed. Nothing in
  the frame loop goes through React.
*/
import {
  FOLK, FRAMES, ITEMS, LANES, LIGHTS, MAP_H, MAP_W, PLACES, POLES, SPAWN, STRINGS, STROLLS, TAPES,
  canStand, districtAt, liftAt, placeAt, surfaceAt, type District, type Place, type Pt, type Surface,
} from "./world.ts";
import { findPath, smoothLine } from "./path.ts";
import { LIFE } from "./life.ts";
import { CityGL, FLIP, SPARK, SWAY } from "./gl.ts";

/** who you are: the wall-crawler, or street clothes and a skateboard */
export type Suit = "spider" | "street";

export type HudState = {
  district: District;
  /** whose ground you are on */
  near: Place | null;
  /** someone close enough to talk to */
  person: number | null;
  riding: boolean;
  day: boolean;
  suit: Suit;
  seen: string[];
  tapes: number[];
};

export type EngineAudio = {
  step(s: Surface, running: boolean): void;
  roll(speed: number): void;
  hop(): void;
  thwip(): void;
  land(): void;
  honk(near: number): void;
  place(d: string, night: number): void;
};

type Opts = {
  canvas: HTMLCanvasElement;
  onState(s: HudState): void;
  /** E, on a place's own ground */
  onOpen(p: Place): void;
  onTape(i: number): void;
  onSay(text: string | null): void;
  onLost(): void;
};

type Vehicle = { lane: number; s: number; v: number; max: number; name: string; len: number; wait: number; x: number; y: number; dir: 0 | 1 | 2; flip: boolean; stop: number };
type Walker = { style: number; path: Pt[]; s: number; way: 1 | -1; v: number; x: number; y: number; d: "d" | "r" | "u"; flip: boolean; pause: number; moving: boolean };
export type Mote = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; age: number; r: number; g: number; b: number; glow: number; size: number; kind: number };

const SAVE = "pg:city";
const GLOW = [[1, 0.79, 0.46], [1, 0.31, 0.66], [0.3, 0.88, 1], [0.4, 1, 0.58], [1, 0.64, 0.24], [1, 0.26, 0.24], [1, 0.97, 0.9], [0.68, 0.42, 1]];
const CARS = ["taxi", "red", "teal", "cream", "van", "bus"];
const LENGTH: Record<string, number> = { bus: 128, van: 72 };
/* eight ways to face, clockwise from right, as sprite name and mirror */
const FACE: [string, boolean][] = [["r", false], ["dr", false], ["d", false], ["dr", true], ["r", true], ["ur", true], ["u", false], ["ur", false]];

/* the lamp colour nearest to a place's own, for what glows there */
const lampFor = ([r, g, b]: number[]) => GLOW.map((c, i) => [Math.hypot(c[0] - r, c[1] - g, c[2] - b), i]).sort((a, z) => a[0] - z[0])[0][1];
const TINT = Object.fromEntries(Object.entries(LIFE).map(([id, l]) => [id, lampFor(l.c)]));

/* where the view wanders behind the title: a loop round the middle of town */
const TOUR = smoothLine([[1440, 1060], [1180, 760], [1420, 470], [1880, 640], [2180, 1040], [1860, 1340], [1500, 1800], [1040, 1720], [760, 1240], [1060, 1080]], true, 120);

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class CityEngine {
  gl: CityGL;
  audio: EngineAudio | null = null;
  paused = false;
  stick = { x: 0, y: 0 };
  /** the run button on a phone, or Shift */
  board = false;
  calm = false;

  hero = { x: SPAWN.x, y: SPAWN.y, vx: 0, vy: 0, face: 2, stride: 0, lift: 0, vz: 0, idle: 0, riding: false };
  private cam = { x: 0, y: 0, ax: 0, ay: 0 };
  private keys = new Set<string>();
  suit: Suit = "spider";
  /** where the web is stuck while leaping */
  private web: { x: number; y: number; z: number } | null = null;
  private night = 1;
  private nightTo = 1;
  private time = 0;
  private raf = 0;
  private last = 0;
  private seen = new Set<string>();
  private tapes = new Set<number>();
  private path: Pt[] = [];
  private goal: { place?: Place; folk?: number } | null = null;
  private stuck = 0;
  private cars: Vehicle[] = [];
  private lanes = LANES.map((l) => ({ loop: l.loop, p: smoothLine(l.p, l.loop, 46) }));
  private walkers: Walker[] = [];
  private motes: Mote[] = [];
  private talking = -1;
  private said: Record<number, number> = {};
  private near: Place | null = null;
  /** how long you have been on ground that is not `near`'s */
  private dwell = 0;
  /** how lit up each place is, 0 to 1 */
  private awake = new Map<Place, number>();
  /** the city on show behind the title, with nobody playing it */
  touring = false;
  private tourAt = 0;
  /** the glide from there down to you */
  private glide: { x: number; y: number; t: number } | null = null;
  /** how much of the screen a panel covers, in css pixels: right is +x, top is -y */
  private dock = { x: 0, y: 0 };
  private room = { x: 0, y: 0 };
  private person: number | null = null;
  private sig = "";
  private iris = 0;
  private irisTo = 1;
  private onDark: (() => void) | null = null;
  private down: { x: number; y: number; t: number } | null = null;
  private ping: { x: number; y: number; t: number } | null = null;
  private off: (() => void)[] = [];
  private stepAcc = 0;
  private dead = false;
  private shadows: { f: number[]; x: number; y: number; base: number; flip: number }[] = [];

  constructor(private o: Opts) {
    this.gl = new CityGL(o.canvas);
    try {
      const s = JSON.parse(localStorage.getItem(SAVE) ?? "{}");
      for (const id of s.seen ?? []) if (PLACES.some((p) => p.id === id)) this.seen.add(id);
      for (const i of s.tapes ?? []) if (TAPES[i]) this.tapes.add(i);
      if (s.suit === "street") this.suit = "street";
      if (s.day) this.night = this.nightTo = 0;
    } catch {
      /* no storage: everything starts fresh */
    }
    this.seedCars();
    this.seedWalkers();
    this.listen();
    const h = this.hero;
    this.cam.x = h.x;
    this.cam.y = h.y;
  }

  /** fetch the pictures; the first frame is drawn when they are all in */
  async load() {
    const get = async (name: string) => {
      const img = new Image();
      img.decoding = "async";
      img.src = `/playground/city/${name}.webp`;
      await img.decode();
      return img;
    };
    const names = ["ground", "ground-info", "sprites", "surfaces"];
    this.pictures = await Promise.all(names.map(get));
    if (this.dead) return;
    this.upload();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.emit();
  }
  private pictures: HTMLImageElement[] = [];
  private upload() {
    ["ground", "info", "sprites", "surfaces"].forEach((n, i) => this.gl.texture(n, this.pictures[i]));
  }

  fit(w: number, h: number) {
    this.gl.resize(w, h, Math.min(3, window.devicePixelRatio || 1));
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.off.forEach((f) => f());
    this.gl.destroy();
  }

  private save() {
    try {
      localStorage.setItem(SAVE, JSON.stringify({ seen: [...this.seen], tapes: [...this.tapes], day: this.nightTo === 0, suit: this.suit }));
    } catch {
      /* it lasts for this visit instead */
    }
  }

  private emit() {
    const d = districtAt(this.hero.x, this.hero.y);
    const day = this.nightTo === 0;
    const sig = [d.id, this.near?.id, this.person, this.hero.riding, day, this.suit, this.seen.size, this.tapes.size].join("|");
    if (sig === this.sig) return;
    this.sig = sig;
    this.o.onState({ district: d, near: this.near, person: this.person, riding: this.hero.riding, day, suit: this.suit, seen: [...this.seen], tapes: [...this.tapes] });
  }

  /* ── input ──────────────────────────────────────────────────────── */

  private listen() {
    const on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void) => {
      window.addEventListener(k, f);
      this.off.push(() => window.removeEventListener(k, f));
    };
    /* letters typed into a box belong to the box */
    const typing = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      return !!t?.closest?.("input, textarea, select, [contenteditable]");
    };
    on("keydown", (e) => {
      if (this.paused || this.touring || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const c = e.code;
      const moves = /^(Arrow(Up|Down|Left|Right)|Key[WASD]|Shift(Left|Right))$/.test(c);
      const button = (e.target as HTMLElement | null)?.closest?.("button, a");
      if (moves) {
        if (c.startsWith("Arrow")) e.preventDefault();
        this.keys.add(c);
        if (!c.startsWith("Shift")) this.stopWalk();
      } else if (c === "Space" && !button) {
        e.preventDefault();
        if (!e.repeat) this.hop();
      } else if (!e.repeat && (c === "KeyE" || (c === "Enter" && !button))) {
        e.preventDefault();
        this.interact();
      }
    });
    on("keyup", (e) => this.keys.delete(e.code));
    on("blur", () => this.release());
    const vis = () => document.hidden && this.release();
    document.addEventListener("visibilitychange", vis);
    this.off.push(() => document.removeEventListener("visibilitychange", vis));

    const cv = this.o.canvas;
    const down = (e: PointerEvent) => {
      this.down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
    };
    const up = (e: PointerEvent) => {
      const d = this.down;
      this.down = null;
      if (!d || this.paused || this.touring || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || performance.now() - d.t > 600) return;
      const r = cv.getBoundingClientRect();
      const k = cv.width / r.width / this.gl.scale;
      this.walkTo(this.cam.ax + (e.clientX - r.left) * k, this.cam.ay + (e.clientY - r.top) * k);
    };
    const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(this.raf); };
    const back = () => {
      try {
        this.gl.setup();
        this.upload();
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.frame);
      } catch {
        this.o.onLost();
      }
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("webglcontextlost", lost);
    cv.addEventListener("webglcontextrestored", back);
    this.off.push(() => {
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("webglcontextlost", lost);
      cv.removeEventListener("webglcontextrestored", back);
    });
  }

  /** let go of everything, so nobody walks off on their own */
  release() {
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
  }
  setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.release();
      this.stopWalk();
      this.audio?.roll(0);
    }
  }
  private stopWalk() {
    this.path = [];
    this.goal = null;
    this.ping = null;
  }

  hop() {
    if (this.hero.lift > 0 || this.paused || this.touring) return;
    const h = this.hero;
    h.lift = 0.01;
    if (this.suit === "street") {
      h.vz = 150;
      this.audio?.hop();
      return;
    }
    /* a web leap: thrown up and forward, hanging on a line for a moment */
    h.vz = 218;
    const a = (h.face * Math.PI) / 4;
    const push = Math.max(230, Math.hypot(h.vx, h.vy));
    if (this.keys.size || this.stick.x || this.stick.y || Math.hypot(h.vx, h.vy) > 20) {
      h.vx = Math.cos(a) * push;
      h.vy = Math.sin(a) * push;
    }
    this.web = { x: h.x + Math.cos(a) * 92, y: h.y + Math.sin(a) * 60, z: 190 };
    this.audio?.thwip();
  }

  interact() {
    if (this.paused || this.touring) return;
    if (this.person !== null) this.talk(this.person);
    else if (this.near) this.o.onOpen(this.near);
  }

  /** hand the city over: the view comes down to wherever you are standing */
  play() {
    if (!this.touring) return;
    this.touring = false;
    this.glide = this.calm ? null : { x: this.cam.x, y: this.cam.y, t: 0 };
    if (this.calm) { this.cam.x = this.hero.x; this.cam.y = this.hero.y; }
    this.sig = "";
    this.emit();
  }
  tour() {
    this.touring = true;
    [this.cam.x, this.cam.y] = TOUR[0];
  }

  /** make room for a panel: the view moves over so you stay in what is left */
  setDock(x: number, y: number) {
    this.dock = { x, y };
  }
  /** would someone at `p` end up behind a panel this wide on the right? */
  behindRight(p: Place, wide: number) {
    const k = this.unit;
    const W = this.gl.view.w - 2;
    const ax = clamp(p.x - W / 2 + (wide * k) / 2, 0, Math.max(0, MAP_W - W));
    return p.area[1] - ax > W - wide * k;
  }
  /** art pixels to one css pixel */
  private get unit() {
    const cv = this.o.canvas;
    return cv.width / (cv.clientWidth || 1) / this.gl.scale;
  }

  private talk(i: number) {
    const f = FOLK[i];
    if (!f.lines.length) return;
    const k = this.said[i] ?? 0;
    this.said[i] = (k + 1) % f.lines.length;
    this.talking = i;
    this.o.onSay(f.lines[k]);
  }

  /** the middle of the picture of a place, so a tap on its walls counts */
  walkTo(x: number, y: number) {
    let place: Place | undefined;
    let folk = FOLK.findIndex((f) => f.lines.length && Math.abs(x - f.x) < 16 && y > f.y - 46 && y < f.y + 6);
    if (folk < 0) {
      const hit = ITEMS.filter((i) => {
        const f = FRAMES[i.name];
        const l = i.x - f[4];
        const t = i.y - f[5];
        return x > l && x < l + f[2] && y > t && y < t + f[3];
      }).sort((a, b) => b.y - a.y)[0];
      place = PLACES.find((p) => Math.hypot(p.x - x, p.y - y) < 30) ??
        (hit && f2(hit.name) ? PLACES.find((p) => Math.abs(p.x - hit.x) < 40 && p.y - hit.y >= 0 && p.y - hit.y < 40) : undefined);
      if (!place && Math.hypot(x - 400, y - 440) < 60) place = PLACES.find((p) => p.id === "pond");
    }
    const to: Pt = place ? [place.x, place.y + 2] : folk >= 0 ? [FOLK[folk].x, FOLK[folk].y + 20] : [x, y];
    if (folk < 0) folk = -1;
    const h = this.hero;
    this.path = findPath(h.x, h.y, to[0], to[1]);
    this.goal = this.path.length ? { place, folk: folk >= 0 ? folk : undefined } : null;
    const end = this.path[this.path.length - 1];
    this.ping = end ? { x: end[0], y: end[1], t: 0 } : null;
    this.stuck = 0;
  }

  /** close the picture to a point, move, and open it again */
  warp(p: { x: number; y: number }) {
    const go = () => {
      const h = this.hero;
      h.x = p.x;
      h.y = p.y + 12;
      if (!canStand(h.x, h.y)) h.y = p.y + 4;
      h.vx = h.vy = 0;
      h.face = 6;
      this.cam.x = h.x;
      this.cam.y = h.y;
      this.irisTo = 1;
      this.stopWalk();
    };
    if (this.calm) return go();
    this.irisTo = 0;
    this.onDark = go;
  }

  setSuit(suit: Suit) {
    if (suit === this.suit) return;
    this.suit = suit;
    const h = this.hero;
    for (let i = 0; i < 18; i++) {
      const a = rnd(0, 6.28);
      this.motes.push({ x: h.x, y: h.y, z: rnd(4, 38), vx: Math.cos(a) * rnd(20, 60), vy: Math.sin(a) * 14, vz: rnd(10, 60), life: rnd(0.3, 0.7), age: 0, r: 1, g: 1, b: 1, glow: 6 * 16 + 9, size: 2, kind: 1 });
    }
    this.save();
    this.emit();
  }

  setDay(day: boolean) {
    this.nightTo = day ? 0 : 1;
    if (this.calm) this.night = this.nightTo;
    this.save();
    this.emit();
  }
  get isDay() {
    return this.nightTo === 0;
  }
  get at() {
    return this.hero;
  }
  /** a tape found: also used by tests of the screens round the game */
  get found() {
    return [...this.tapes];
  }

  /* ── setting out ────────────────────────────────────────────────── */

  private seedCars() {
    this.lanes.forEach((l, i) => {
      const total = l.p.length * 4;
      const n = Math.max(1, Math.round(total / 520));
      for (let k = 0; k < n; k++) {
        const name = CARS[(i * 3 + k * 2) % CARS.length];
        this.cars.push({ lane: i, s: ((k + 0.3 * (i % 3)) / n) * total, v: 0, max: rnd(92, 128) * (name === "bus" ? 0.8 : 1), name, len: LENGTH[name] ?? 66, wait: 0, x: 0, y: 0, dir: 0, flip: false, stop: 0 });
      }
    });
  }
  private seedWalkers() {
    STROLLS.forEach((p, i) => {
      const line = smoothLine(p, false, 12);
      const n = Math.max(2, Math.round((line.length * 4) / 420));
      for (let k = 0; k < n; k++)
        this.walkers.push({ style: (i * 3 + k * 7 + 1) % 10, path: line, s: rnd(0, line.length * 4), way: k % 2 ? 1 : -1, v: rnd(34, 52), x: 0, y: 0, d: "d", flip: false, pause: 0, moving: true });
    });
  }

  /* ── one moment ─────────────────────────────────────────────────── */

  private frame = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    /* behind a full screen there is nothing to see, so nothing is drawn */
    if (this.paused && this.iris === 1 && this.hidden) return;
    this.tick(dt);
    this.render();
  };
  /** true while a game or the map covers the city completely */
  hidden = false;

  tick(dt: number) {
    this.time += dt;
    const step = dt * 0.42;
    this.night = this.night < this.nightTo ? Math.min(this.nightTo, this.night + step) : Math.max(this.nightTo, this.night - step);
    if (this.iris !== this.irisTo) {
      this.iris = this.irisTo > this.iris ? Math.min(1, this.iris + dt * 1.7) : Math.max(0, this.iris - dt * 2.6);
      if (this.iris === 0 && this.onDark) { const f = this.onDark; this.onDark = null; f(); }
    }
    if (!this.paused && !this.touring && !this.onDark) this.moveHero(dt);
    this.moveCars(dt);
    this.moveWalkers(dt);
    this.moveMotes(dt);
    this.look(dt);
    if (!this.paused && !this.touring) this.notice(dt);
    this.wake(dt);
    if (!this.touring) this.audio?.place(districtAt(this.hero.x, this.hero.y).id, this.night);
  }

  private moveHero(dt: number) {
    const h = this.hero;
    const k = this.keys;
    let ix = (k.has("ArrowRight") || k.has("KeyD") ? 1 : 0) - (k.has("ArrowLeft") || k.has("KeyA") ? 1 : 0) + this.stick.x;
    let iy = (k.has("ArrowDown") || k.has("KeyS") ? 1 : 0) - (k.has("ArrowUp") || k.has("KeyW") ? 1 : 0) + this.stick.y;
    let len = Math.hypot(ix, iy);
    if (len > 0.12 && this.path.length) this.stopWalk();

    if (this.path.length) {
      const [tx, ty] = this.path[0];
      const d = Math.hypot(tx - h.x, ty - h.y);
      const last = this.path.length === 1;
      if (d < (last ? 3 : h.riding ? 14 : 8)) {
        this.path.shift();
        if (last) this.arrive();
      } else {
        ix = (tx - h.x) / d;
        iy = (ty - h.y) / d;
        len = last ? clamp(d / 18, 0.3, 1) : 1;
        ix *= len;
        iy *= len;
      }
    }
    if (len > 1) { ix /= len; iy /= len; len = 1; }
    if (len < 0.12) { ix = iy = 0; len = 0; }

    const fast = this.board || k.has("ShiftLeft") || k.has("ShiftRight");
    const wasRiding = h.riding;
    const speed = Math.hypot(h.vx, h.vy);
    /* the board stays under you while it is still rolling */
    h.riding = fast && (len > 0 || speed > 30) || (this.suit === "street" && wasRiding && speed > 150);
    const max = h.riding ? 262 : 118;
    const street = this.suit === "street";
    const grip = h.lift > 0 && !street ? 1.6 : h.riding ? (street ? (len ? 4.2 : 1.9) : 9) : 15;
    const f = 1 - Math.exp(-grip * dt);
    h.vx += (ix * max - h.vx) * f;
    h.vy += (iy * max - h.vy) * f;
    if (!len && Math.hypot(h.vx, h.vy) < 5) h.vx = h.vy = 0;

    /* sideways and up-and-down on their own, so walls are slid along */
    const ox = h.x;
    const oy = h.y;
    const n = Math.max(1, Math.ceil((Math.hypot(h.vx, h.vy) * dt) / 4));
    for (let i = 0; i < n; i++) {
      const nx = h.x + (h.vx * dt) / n;
      const ny = h.y + (h.vy * dt) / n;
      if (this.free(nx, h.y)) h.x = nx;
      else {
        /* nudge round corners rather than catching on them */
        if (!iy && ix) for (const s of [-1, 1]) if (this.free(nx, h.y + s * 7)) { h.y += s * Math.min(1, 60 * dt / n); break; }
        h.vx *= 0.5;
      }
      if (this.free(h.x, ny)) h.y = ny;
      else {
        if (!ix && iy) for (const s of [-1, 1]) if (this.free(h.x + s * 9, ny)) { h.x += s * Math.min(1, 60 * dt / n); break; }
        h.vy *= 0.5;
      }
    }
    const moved = Math.hypot(h.x - ox, h.y - oy);
    if (this.path.length) {
      this.stuck = moved < 20 * dt ? this.stuck + dt : 0;
      if (this.stuck > 1.2) this.stopWalk();
    }

    if (len > 0.12) h.face = (Math.round(Math.atan2(iy, ix) / (Math.PI / 4)) + 8) % 8;
    if (moved > 0.02) h.idle = 0; else h.idle += dt;

    if (h.lift > 0) {
      h.lift += h.vz * dt;
      h.vz -= (street ? 560 : 520) * dt;
      if (h.vz < -40) this.web = null;
      if (h.lift <= 0) {
        h.lift = 0;
        this.web = null;
        this.audio?.land();
        const s = surfaceAt(h.x, h.y);
        for (let i = 0; i < 5; i++) this.dust(h.x, h.y, s);
      }
    } else if (h.riding && street) {
      if (Math.random() < dt * speed * 0.05) this.dust(h.x - h.vx * 0.05, h.y, surfaceAt(h.x, h.y));
    } else if (moved > 0) {
      const before = Math.floor(h.stride * 2);
      h.stride += moved / (h.riding ? 78 : 46);
      if (Math.floor(h.stride * 2) !== before) this.audio?.step(surfaceAt(h.x, h.y), h.riding);
    }
    this.audio?.roll(h.riding && street && h.lift === 0 ? speed / 262 : 0);

    TAPES.forEach(([x, y], i) => {
      if (this.tapes.has(i) || Math.hypot(h.x - x, h.y - y) > 24) return;
      this.tapes.add(i);
      this.save();
      for (let j = 0; j < 26; j++) {
        const a = rnd(0, 6.28);
        this.motes.push({ x, y, z: 14, vx: Math.cos(a) * rnd(20, 80), vy: Math.sin(a) * rnd(14, 50), vz: rnd(30, 110), life: rnd(0.5, 1.1), age: 0, r: 1, g: 0.84, b: 0.4, glow: 15 + 16 * 4, size: 2, kind: 1 });
      }
      this.o.onTape(i);
    });
  }

  private arrive() {
    const g = this.goal;
    this.goal = null;
    this.ping = null;
    this.hero.vx = this.hero.vy = 0;
    if (g?.place) this.hero.face = 6;
    else if (g?.folk !== undefined) { this.hero.face = 6; this.talk(g.folk); }
  }

  private free(x: number, y: number) {
    if (!canStand(x, y)) return false;
    for (const c of this.cars) {
      const hw = c.dir === 0 ? c.len / 2 + 5 : 20;
      const hh = c.dir === 0 ? 14 : c.len / 2 + 2;
      if (Math.abs(x - c.x) < hw && Math.abs(y - (c.y - (c.dir === 0 ? 0 : hh - 14))) < hh) {
        /* already inside, because it rolled up to you: let people out */
        const h = this.hero;
        const inside = Math.abs(h.x - c.x) < hw && Math.abs(h.y - (c.y - (c.dir === 0 ? 0 : hh - 14))) < hh;
        if (!inside) return false;
      }
    }
    return true;
  }

  private moveCars(dt: number) {
    const h = this.hero;
    for (const c of this.cars) {
      const l = this.lanes[c.lane];
      const total = (l.p.length - 1) * 4;
      const at = (s: number) => {
        const t = l.loop ? ((s % total) + total) % total : clamp(s, 0, total);
        const i = Math.min(l.p.length - 2, Math.floor(t / 4));
        const f = t / 4 - i;
        return [l.p[i][0] + (l.p[i + 1][0] - l.p[i][0]) * f, l.p[i][1] + (l.p[i + 1][1] - l.p[i][1]) * f] as Pt;
      };
      let want = c.max;
      /* keep back from whoever is in front on the same lane */
      for (const o of this.cars) {
        if (o === c || o.lane !== c.lane) continue;
        let gap = o.s - c.s;
        if (l.loop) gap = ((gap % total) + total) % total;
        if (gap > 0) want = Math.min(want, Math.max(0, (gap - (o.len + c.len) / 2 - 16) * 1.6));
      }
      /* and from anyone on foot */
      let person = false;
      for (let a = c.len / 2 + 6; a < c.len / 2 + 74; a += 12) {
        const [x, y] = at(c.s + a);
        const near = (px: number, py: number) => Math.abs(px - x) < 24 && Math.abs(py - y) < 22;
        if (near(h.x, h.y)) { person = true; want = Math.min(want, Math.max(0, (a - c.len / 2 - 22) * 1.8)); break; }
        if (this.walkers.some((w) => near(w.x, w.y) && w.moving)) { want = Math.min(want, Math.max(0, (a - c.len / 2 - 22) * 1.8)); break; }
      }
      c.v += clamp(want - c.v, -340 * dt, 70 * dt);
      c.s += c.v * dt;
      if (!l.loop && c.s > total) c.s -= total;
      if (person && c.v < 4 && !this.paused) {
        c.wait += dt;
        if (c.wait > 1.4) { c.wait = -4; this.audio?.honk(clamp(1 - Math.hypot(c.x - h.x, c.y - h.y) / 300, 0, 1)); }
      } else if (c.wait > 0) c.wait = 0;
      else c.wait = Math.min(0, c.wait + dt);
      const [x, y] = at(c.s);
      const [fx, fy] = at(c.s + 5);
      const [bx, by] = at(c.s - 5);
      const dx = fx - bx;
      const dy = fy - by;
      c.x = x;
      c.y = y;
      if (Math.abs(dx) > Math.abs(dy) * 1.1) { c.dir = 0; c.flip = dx < 0; }
      else if (Math.abs(dy) > Math.abs(dx) * 1.1) { c.dir = dy > 0 ? 1 : 2; c.flip = false; }
    }
  }

  private moveWalkers(dt: number) {
    const h = this.hero;
    for (const w of this.walkers) {
      const total = (w.path.length - 1) * 4;
      if (w.pause > 0) { w.pause -= dt; w.moving = false; }
      else {
        w.moving = true;
        if (Math.random() < dt * 0.03) w.pause = rnd(1.5, 4);
        const ahead = Math.hypot(h.x - w.x, h.y - w.y);
        if (ahead < 26 && !this.paused) w.moving = false;
        else w.s += w.v * w.way * dt;
        if (w.s > total) { w.s = total; w.way = -1; }
        if (w.s < 0) { w.s = 0; w.way = 1; }
      }
      const i = Math.min(w.path.length - 2, Math.floor(w.s / 4));
      const f = w.s / 4 - i;
      const [ax, ay] = w.path[i];
      const [bx, by] = w.path[i + 1];
      w.x = ax + (bx - ax) * f;
      /* two lanes on the pavement, so people pass one another */
      w.y = ay + (by - ay) * f + w.way * 6;
      const dx = (bx - ax) * w.way;
      const dy = (by - ay) * w.way;
      if (Math.abs(dx) >= Math.abs(dy)) { w.d = "r"; w.flip = dx < 0; } else { w.d = dy > 0 ? "d" : "u"; w.flip = false; }
    }
  }

  private dust(x: number, y: number, s: Surface) {
    const c = { stone: [0.72, 0.7, 0.66], grass: [0.5, 0.68, 0.36], sand: [0.94, 0.85, 0.64], wood: [0.72, 0.56, 0.4], dirt: [0.76, 0.6, 0.42] }[s];
    this.motes.push({ x: x + rnd(-6, 6), y: y + rnd(-2, 2), z: 1, vx: rnd(-16, 16), vy: rnd(-6, 6), vz: rnd(8, 24), life: rnd(0.25, 0.5), age: 0, r: c[0], g: c[1], b: c[2], glow: -1, size: 2, kind: 1 });
  }

  /** petals, fireflies, sparks and confetti, each only where they belong */
  private moveMotes(dt: number) {
    const v = this.gl.view;
    const { ax, ay } = this.cam;
    if (!this.calm && this.motes.length < 130) {
      const x = ax + rnd(0, v.w);
      const y = ay + rnd(0, v.h);
      const d = x > 0 && y > 0 && x < MAP_W && y < MAP_H ? districtAt(x, y).id : "";
      const add = (m: Partial<Mote>) => this.motes.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 4, age: 0, r: 1, g: 1, b: 1, glow: -1, size: 2, kind: 0, ...m });
      const chance = (r: number) => Math.random() < dt * r;
      if (d === "garden") {
        if (chance(34)) add({ z: rnd(40, 90), vx: rnd(8, 22), vz: rnd(-16, -9), life: rnd(4, 7), r: 1, g: rnd(0.68, 0.84), b: 0.86, kind: 2 });
        if (this.night > 0.6 && chance(18)) add({ z: rnd(8, 34), life: rnd(3, 6), r: 0.86, g: 1, b: 0.5, glow: 3 * 16 + 13, size: 1.5, kind: 3 });
      } else if (d === "festival" && chance(20)) {
        const c = [[1, 0.37, 0.5], [1, 0.72, 0.2], [0.3, 0.78, 0.8], [0.55, 0.4, 0.85]][Math.floor(rnd(0, 4))];
        add({ z: rnd(60, 130), vx: rnd(-6, 10), vz: rnd(-26, -14), life: rnd(3, 5), r: c[0], g: c[1], b: c[2], kind: 2 });
      } else if (d === "seaside" && this.night > 0.6 && y > 2060 && chance(16)) add({ life: rnd(1, 2), r: 0.8, g: 0.95, b: 1, glow: 2 * 16 + 9, size: 1.5, kind: 3 });
      else if ((d === "square" || d === "oldtown") && chance(4)) add({ z: rnd(30, 60), vx: rnd(8, 20), vz: rnd(-14, -8), life: rnd(3, 5), r: 0.93, g: 0.6, b: 0.24, kind: 2 });
    }
    /* a welder's torch by the crane, now and then */
    if (!this.calm && Math.sin(this.time * 0.9) > 0.2 && Math.sin(this.time * 17) > -0.3 && Math.random() < dt * 60)
      this.motes.push({ x: 2574, y: 344, z: 22, vx: rnd(-40, 40), vy: rnd(0, 14), vz: rnd(20, 90), life: rnd(0.2, 0.6), age: 0, r: 1, g: 0.86, b: 0.5, glow: 4 * 16 + 15, size: 1.5, kind: 1 });
    this.motes = this.motes.filter((m) => {
      m.age += dt;
      if (m.kind === 1) m.vz -= 210 * dt;
      if (m.kind === 2) m.x += Math.sin(this.time * 2 + m.life * 9) * 14 * dt;
      if (m.kind === 3) { m.x += Math.sin(this.time * 1.4 + m.life * 7) * 12 * dt; m.z += Math.cos(this.time * 1.1 + m.life * 5) * 6 * dt; }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.z += m.vz * dt;
      if (m.z < 0) { m.z = 0; m.vx *= 0.8; m.vy *= 0.8; m.vz = 0; }
      return m.age < m.life;
    });
  }

  private look(dt: number) {
    const h = this.hero;
    const v = this.gl.view;
    const c = this.cam;
    const f = 1 - Math.exp(-5.5 * dt);
    const lead = h.riding ? 0.34 : 0.16;
    if (this.touring) {
      if (!this.calm) this.tourAt += dt * 26;
      const n = this.tourAt / 4;
      const a = TOUR[Math.floor(n) % TOUR.length];
      const b = TOUR[(Math.floor(n) + 1) % TOUR.length];
      c.x = a[0] + (b[0] - a[0]) * (n % 1);
      c.y = a[1] + (b[1] - a[1]) * (n % 1);
    } else if (this.glide) {
      const g = this.glide;
      g.t = Math.min(1, g.t + dt / 1.7);
      const e = g.t < 0.5 ? 4 * g.t ** 3 : 1 - (2 - 2 * g.t) ** 3 / 2;
      c.x = g.x + (h.x - g.x) * e;
      c.y = g.y + (h.y - 18 - g.y) * e;
      if (g.t === 1) this.glide = null;
    } else {
      c.x += (h.x + h.vx * lead - c.x) * f;
      c.y += (h.y - 18 + h.vy * lead - c.y) * f;
    }
    const k = this.unit;
    const slow = 1 - Math.exp(-4 * dt);
    /* at the top of the map the view may go past the edge, as far as the
       panel hides it */
    const room = this.room;
    room.x += ((this.dock.x * k) / 2 - room.x) * slow;
    room.y += ((this.dock.y * k) / 2 - room.y) * slow;
    const W = v.w - 2;
    const H = v.h - 2;
    const s = this.gl.scale;
    const snap = (n: number) => Math.round(n * s) / s;
    c.ax = snap(W >= MAP_W ? (MAP_W - W) / 2 : clamp(c.x + room.x - W / 2, 0, MAP_W - W));
    c.ay = snap(H >= MAP_H ? (MAP_H - H) / 2 : clamp(c.y + room.y - H / 2, Math.min(0, room.y * 2), MAP_H - H));
  }

  /** a place opens once you have stopped on it, or are plainly staying: riding
      across a corner of one should not throw a panel up */
  private notice(dt: number) {
    const h = this.hero;
    const on = placeAt(h.x, h.y, this.near);
    this.dwell = on === this.near ? 0 : this.dwell + dt;
    if (on !== this.near && (!on || this.dwell > (Math.hypot(h.vx, h.vy) > 170 ? 0.4 : 0.14))) {
      this.near = on;
      this.dwell = 0;
      if (on) {
        if (!this.seen.has(on.id)) { this.seen.add(on.id); this.save(); }
        this.burst(on);
      }
    }
    let who: number | null = null;
    let best = 40;
    FOLK.forEach((f, i) => {
      const d = Math.hypot(f.x - h.x, f.y - h.y);
      if (f.lines.length && d < best) { best = d; who = i; }
    });
    this.person = who;
    if (this.talking >= 0) {
      const f = FOLK[this.talking];
      if (Math.hypot(f.x - h.x, f.y - h.y) > 64) this.hush();
    }
    this.emit();
  }

  /** the welcome, thrown up round the edge of the ground as you step on it */
  private burst(p: Place) {
    if (this.calm) return;
    const [r, g, b] = LIFE[p.id].c;
    const [x0, x1, y0, y1] = p.area;
    for (let i = 0; i < 34; i++) {
      const side = i % 2 ? x0 + 4 : x1 - 4;
      this.motes.push({ x: side, y: rnd(y0 + 6, y1 - 4), z: 2, vx: (i % 2 ? 1 : -1) * rnd(4, 34), vy: rnd(-6, 6), vz: rnd(50, 150), life: rnd(0.6, 1.3), age: 0, r, g, b, glow: TINT[p.id] * 16 + 11, size: 2, kind: 1 });
    }
  }
  private wake(dt: number) {
    if (this.near && !this.awake.has(this.near)) this.awake.set(this.near, 0);
    for (const [p, a] of this.awake) {
      const n = p === this.near ? Math.min(1, a + dt * 2.6) : a - dt * 1.6;
      if (n <= 0) { this.awake.delete(p); continue; }
      this.awake.set(p, n);
      if (this.calm) continue;
      const l = LIFE[p.id];
      if (Math.random() < dt * l.rate * n)
        this.motes.push({ x: rnd(p.area[0] + 6, p.area[1] - 6), y: rnd(p.area[2] + 6, p.area[3] - 4), z: 0, vx: 0, vy: 0, vz: 0, life: 2, age: 0, r: l.c[0], g: l.c[1], b: l.c[2], glow: -1, size: 2, kind: 0, ...l.mote(p, this.time, rnd) });
    }
  }
  hush() {
    this.talking = -1;
    this.o.onSay(null);
  }

  /* ── painting ───────────────────────────────────────────────────── */

  private list: { k: number; f: number[]; x: number; y: number; base: number; a: number; flags: number; turn: number }[] = [];
  private used = 0;
  private put(name: string, x: number, y: number, sort = y, flags = 0, lift = 0, a = 1, turn = 0) {
    const f = FRAMES[name];
    if (!f) return;
    const w = f[2];
    const left = flags & FLIP ? x - (w - f[4]) : x - f[4];
    const top = y - lift - f[5];
    const { ax, ay } = this.cam;
    const v = this.gl.view;
    if (left > ax + v.w || left + w < ax || top > ay + v.h || top + f[3] < ay) return;
    const o = this.list[this.used] ?? (this.list[this.used] = { k: 0, f: [], x: 0, y: 0, base: 0, a: 1, flags: 0, turn: 0 });
    this.used++;
    o.k = sort; o.f = f; o.x = left; o.y = top; o.base = y; o.a = a; o.flags = flags; o.turn = turn;
  }

  render() {
    const g = this.gl;
    const { ax, ay } = this.cam;
    const v = g.view;
    const h = this.hero;
    const t = this.time;
    this.used = 0;
    g.n = 0;
    g.nl = 0;
    this.shadows.length = 0;
    const seen = (x: number, y: number, r: number) => x > ax - r && x < ax + v.w + r && y > ay - r && y < ay + v.h + r;

    for (const i of ITEMS) {
      const f = FRAMES[i.name];
      /* see through a building you have walked behind */
      const tall = f[3] > 74 && !i.sway;
      const behind = tall && h.y < i.sort - 6 && h.y > i.y - f[5] + 26 && h.x > i.x - f[4] + 2 && h.x < i.x - f[4] + f[2] - 2;
      const bob = i.name === "boat" ? Math.sin(t * 1.2 + i.x) * 1.6 : 0;
      this.put(i.name, i.x, i.y, i.sort, i.sway && !this.calm ? SWAY : 0, bob, behind ? 0.36 : 1);
    }

    /* the wheel, its cars hanging straight */
    const wx = 2620;
    const wy = 1090;
    if (seen(wx, wy - 100, 200)) {
      const a = this.calm ? 0 : t * 0.16;
      const rim = FRAMES.wheelrim;
      this.put("wheelrim", wx, wy, wy - 20, 0, 116 + 12 - rim[3] / 2 - (rim[5] - rim[3]), 1, a);
      for (let i = 0; i < 12; i++) {
        const b = -(a + (i * Math.PI) / 6);
        this.put(`gondola${i % 4}`, wx + Math.cos(b) * 84, wy, wy - 10, 0, 116 + 12 + Math.sin(b) * 84 - 24);
      }
      this.put("wheelfront", wx, wy, wy);
    }
    /* and the windmill */
    const s = FRAMES.sails;
    this.put("sails", 690, 1842, 1843, 0, 78 - s[3] / 2 - (s[5] - s[3]), 1, this.calm ? 0.3 : -t * 0.5);

    for (const c of this.cars) {
      const name = `${c.name}${c.dir}`;
      const half = c.dir === 0 ? 15 : c.len / 2;
      this.put(name, c.x, c.y + half, c.y + half, c.flip ? FLIP : 0);
      if (this.night > 0.3 && seen(c.x, c.y, 160)) {
        const [dx, dy] = c.dir === 0 ? [c.flip ? -1 : 1, 0] : [0, c.dir === 1 ? 1 : -1];
        g.lamp(c.x + dx * (c.len / 2 + 34), c.y + dy * (c.len / 2 + 34), 14, 84, 0.9 * this.night, 0.82 * this.night, 0.6 * this.night);
      }
    }
    const people = (name: string, x: number, y: number, flags: number, lift: number) => {
      const up = lift + liftAt(x, y);
      this.put(name, x, y, y + 0.5, flags, up);
      const f = FRAMES[name];
      if (f && seen(x, y, 60)) this.shadows.push({ f, x: flags & FLIP ? x - (f[2] - f[4]) : x - f[4], y: y - f[5], base: y, flip: flags });
    };
    this.walkers.forEach((w, i) => people(`npc${w.style}-${w.d}-${w.moving ? `walk${Math.floor(w.s * 0.17 * w.way + i + 8000) % 8}` : "idle0"}`, w.x, w.y, w.flip ? FLIP : 0, 0));
    FOLK.forEach((f, i) => {
      const close = Math.hypot(f.x - h.x, f.y - h.y) < 70 && f.lines.length;
      let d = ["d", "r", "u", "r"][f.face];
      let flip = f.face === 1;
      if (close) {
        const dx = h.x - f.x;
        const dy = h.y - f.y;
        if (Math.abs(dx) > Math.abs(dy)) { d = "r"; flip = dx < 0; } else { d = dy > 0 ? "d" : "u"; flip = false; }
      }
      const wave = d === "d" && close && this.talking !== i;
      const dance = !f.lines.length ? Math.abs(Math.sin(t * 5 + i)) * 4 : 0;
      people(`npc${f.style}-${d}-${wave ? `wave${Math.floor(t * 5) % 2}` : "idle0"}`, f.x, f.y, flip ? FLIP : 0, dance);
    });

    const [face, flip] = FACE[h.face];
    const speed = Math.hypot(h.vx, h.vy);
    const spider = this.suit === "spider";
    let pose = speed > 12 ? `${spider && h.riding ? "run" : "walk"}${Math.floor(h.stride * 8) % 8}` : `idle${Math.floor(t * 1.6) % 2}`;
    if (h.lift > 0) pose = h.riding && !spider ? "hop" : "leap";
    else if (h.riding && !spider) pose = `ride${speed > 210 ? 1 : 0}`;
    else if (speed <= 12 && face === "d") {
      if (h.idle > 7 && h.idle % 9 < 1.6) pose = `wave${Math.floor(t * 5) % 2}`;
      else if (spider && h.idle > 14 && h.idle % 23 > 15) pose = "crouch";
      else if (t % 3.4 < 0.13) pose = "blink";
    }
    if (!this.touring) people(`${spider ? "spider" : "hero"}-${face}-${pose}`, h.x, h.y, flip ? FLIP : 0, h.lift);

    TAPES.forEach(([x, y], i) => {
      if (this.tapes.has(i)) return;
      const z = 6 + Math.sin(t * 2.6 + i) * 3;
      this.put("tape", x, y, y, Math.floor(t * 1.5 + i) % 2 ? FLIP : 0, z);
      if (seen(x, y, 60)) g.lamp(x, y + 6, 14, 56, 1.1, 0.85, 0.35);
    });

    const L = this.list.slice(0, this.used).sort((a, b) => a.k - b.k);
    for (const p of this.shadows) g.sprite(p.x, p.y, p.f[2], p.f[3], p.f[0], p.f[1], p.base, 1, p.flip);
    const casters = g.n;
    /* a soft patch under every pair of feet, so nobody floats */
    for (const p of this.shadows) g.sprite(p.x + p.f[2] / 2 - 12, p.base - 6, 24, 10, -1, -1, p.base, 0.55, 16, 0, 0, 0, 0, 2, 2);
    const feet = g.n - casters;
    if (this.ping) {
      const p = this.ping;
      p.t += 0.016;
      const r = 7 + Math.sin(p.t * 7) * 2;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.283 + p.t * 2;
        g.sprite(Math.round(p.x + Math.cos(a) * r) - 1, Math.round(p.y + Math.sin(a) * r * 0.6) - 1, 2, 2, 0, 0, p.y, 1, SPARK, 1, 0.94, 0.74, 15);
      }
    }
    for (const p of L) g.sprite(p.x, p.y, p.f[2], p.f[3], p.f[0], p.f[1], p.base, p.a, p.flags, 0, 0, 0, 0, p.f[2], p.f[3], p.turn);

    /* a place you are standing at: its light comes up, and a line of its own
       colour runs round its ground */
    for (const [p, a] of this.awake) {
      const [r, gr, b] = LIFE[p.id].c;
      const [x0, x1, y0, y1] = p.area;
      if (!seen((x0 + x1) / 2, (y0 + y1) / 2, 260)) continue;
      const w = x1 - x0;
      const d = y1 - y0;
      const round = 2 * (w + d);
      const n = Math.round(round / 10);
      const run = this.calm ? 0 : t * 22;
      for (let i = 0; i < n * a; i++) {
        const q = ((i / n) * round + run) % round;
        const [x, y] = q < w ? [x0 + q, y0] : q < w + d ? [x1, y0 + q - w] : q < 2 * w + d ? [x1 - (q - w - d), y1] : [x0, y1 - (q - 2 * w - d)];
        const flat = q < w || (q >= w + d && q < 2 * w + d);
        g.sprite(Math.round(x) - (flat ? 3 : 1), Math.round(y) - (flat ? 1 : 3), flat ? 6 : 2, flat ? 2 : 6, 0, 0, y0 - 40, a, SPARK, r, gr, b, TINT[p.id] * 16 + 10);
      }
      const k = a * (0.35 + 0.65 * this.night) * (this.calm ? 1 : 0.92 + 0.08 * Math.sin(t * 3));
      g.lamp((x0 + x1) / 2, y1 - 6, 30, w * 0.95, r * k, gr * k, b * k);
      g.lamp(p.x, p.y - 4, 44, 96, k * 0.9, k * 0.8, k * 0.62);
    }

    /* strings of bulbs across the festival */
    STRINGS.forEach(([a, b], n) => {
      const [x0, y0] = POLES[a];
      const [x1, y1] = POLES[b];
      if (!seen((x0 + x1) / 2, (y0 + y1) / 2, 200)) return;
      const k = Math.round(Math.hypot(x1 - x0, y1 - y0) / 11);
      for (let i = 0; i <= k; i++) {
        const u = i / k;
        const z = 78 - 22 * 4 * u * (1 - u) + (this.calm ? 0 : Math.sin(t * 1.1 + n + u * 3) * 1.4 * Math.sin(u * 3.14));
        const x = x0 + (x1 - x0) * u;
        const y = y0 + (y1 - y0) * u;
        const c = [4, 1, 2, 3][(i + n) % 4];
        const on = this.calm || Math.sin(t * 3 + i * 1.7 + n) > -0.8;
        g.sprite(x - 1, y - z - 1, 2, 3, 0, 0, y, 1, SPARK, GLOW[c][0], GLOW[c][1], GLOW[c][2], on ? c * 16 + 15 : c * 16 + 5);
        if (this.night > 0.2 && i % 5 === 2) g.lamp(x, y + 2, z - 24, 74, GLOW[c][0] * 0.42 * this.night, GLOW[c][1] * 0.42 * this.night, GLOW[c][2] * 0.42 * this.night);
      }
    });
    /* fountain spray */
    if (!this.calm && seen(1440, 1130, 140))
      for (let i = 0; i < 46; i++) {
        const u = (t * 0.9 + i / 46) % 1;
        const a = i * 2.399;
        const r = u * 19;
        g.sprite(1440 + Math.cos(a) * r - 1, 1117 + Math.sin(a) * r * 0.8 - (66 + 30 * u - 62 * u * u) - 1, 2, 2, 0, 0, 1117 + Math.sin(a) * r, 1, SPARK, 0.8, 0.95, 1, 2 * 16 + 6);
      }
    /* the line of web, sagging a little, from the hand up out of sight */
    if (this.web && h.lift > 0) {
      const w = this.web;
      for (let i = 0; i < 60; i++) {
        const u = i / 60;
        g.sprite(h.x + (w.x - h.x) * u - 0.5, h.y - h.lift - 36 + (w.y - h.y) * u - (w.z - h.lift - 36) * u + Math.sin(u * 3.14) * 6, 1, 4, 0, 0, h.y, 1 - u * 0.7, SPARK, 0.95, 0.98, 1, 6 * 16 + 5);
      }
    }
    for (const m of this.motes) {
      const a = Math.min(1, (m.life - m.age) * 2.5, m.age * 6 + 0.2);
      if (seen(m.x, m.y, 100)) g.sprite(m.x - m.size / 2, m.y - m.z - m.size / 2, m.size, m.size, 0, 0, m.y, a, SPARK, m.r, m.g, m.b, m.glow);
    }
    /* what a door you have not opened yet looks like from across the street */
    for (const p of PLACES) {
      if (this.touring || this.seen.has(p.id) || !seen(p.x, p.y, 60)) continue;
      const z = 54 + Math.round(Math.sin(t * 3 + p.x) * 3);
      for (let r = 0; r < 5; r++) g.sprite(p.x - 5 + r + 0.5, p.y - z + r, 10 - r * 2, 1, 0, 0, p.y, 1, SPARK, 1, 0.92, 0.62, 4 * 16 + 15);
    }

    if (this.night > 0.12) {
      const k = clamp((this.night - 0.12) * 1.6, 0, 1);
      for (const [x, y, z, c, r, s] of LIGHTS) {
        if (!seen(x, y, r * 1.5 + 30)) continue;
        /* one neon tube in the row is tired */
        const f = c === 3 && r === 170 && Math.sin(t * 23) > 0.93 ? 0.5 : 1;
        /* street lamps are the warm ones, and reach furthest */
        const [R, q] = c === 0 ? [r * 1.45, 1.55] : [r * 1.15, 1.3];
        g.lamp(x, y, z, R, GLOW[c][0] * s * k * f * q, GLOW[c][1] * s * k * f * q * (c === 0 ? 0.86 : 1), GLOW[c][2] * s * k * f * q * (c === 0 ? 0.78 : 1));
      }
      g.lamp(h.x, h.y + 10, 30, 78, 0.34 * k, 0.29 * k, 0.24 * k);
      /* the lighthouse, sweeping */
      if (!this.calm) {
        const a = t * 0.5;
        for (let i = 1; i < 6; i++) {
          const x = 104 + Math.cos(a) * i * 70;
          const y = 1880 + Math.abs(Math.sin(a)) * i * 60;
          if (seen(x, y, 90)) g.lamp(x, y, 40, 60 + i * 12, 0.36 * k, 0.32 * k, 0.2 * k);
        }
      }
    }

    const cv = g.canvas;
    g.draw({
      x: ax, y: ay, time: t, night: this.night, shadows: casters, feet, iris: this.iris,
      eye: [((h.x - ax) * g.scale) % cv.width, (h.y - 20 - ay) * g.scale],
    });
  }
}

/** the things in a scene that belong to a door */
const f2 = (name: string) => !/^(lamp|tree|oak|sapling|bench|bin|planter|cone|bush|vending|pole)/.test(name);
