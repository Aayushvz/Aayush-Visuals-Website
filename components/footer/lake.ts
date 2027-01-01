/*
  Draws the lake in the footer: one canvas, one loop, no React.

  The pictures are light and shape only (scripts/lake-art/build.py); the hour
  (clock.ts) says what they are lit with and from where. What stands above the
  waterline is drawn on a sheet of its own, and only again when the hour, the
  view or the clouds have moved on. The water shows that sheet twice, the right
  way up and in reflection, and is all there is to draw on most frames.

  It runs only while it can be seen, and at half speed while nobody touches it.
*/
import { clouds } from "../about/climb/noise";
import { strips, type Cut } from "../about/climb/strips";
import { PLACE } from "../about/climb/shaders";
import { look, type Look } from "./clock";
import { FIRE, JOIN, LAND, LAY, MIST, RINGS, SIGN, SKY, TENT, UNDER, WATER } from "./shaders";

const HERE = "/footer/";
const CLIMB = "/about/climb/";

export type Lake = {
  /** the hour to show, from 0 to 24; `cut` shows it at once */
  hour: (to: number, cut?: boolean) => void;
  /** something touched it here, in shares of the canvas */
  touch: (x: number, y: number, how?: number) => void;
  /** the pointer, from -1 to 1 across it */
  lean: (x: number) => void;
  see: (on: boolean) => void;
  end: () => void;
};

type Options = {
  /** a small screen: a smaller canvas, and the bank at half its size */
  small: boolean;
  /** every picture at half its size, for a slow line */
  thin: boolean;
  /** draw when something changes, and not otherwise */
  still: boolean;
  font: string;
  hour: number;
  /** where the words are, in css pixels: where they begin, where the links end, and how far the last lines go */
  words: () => { top: number; right: number; bottom: number; last: number };
  onReady: () => void;
  /** it cannot go on */
  onEnd: () => void;
};

/* where things stand, in heights of the canvas (`a` is how many of those wide it is) */
const plan = (a: number) => {
  const tall = a < 0.95;
  const level = tall ? 0.45 : 0.6;
  /* the pictures are two and a half heights wide; a narrow screen has the peak in its middle */
  const k = tall ? 0.74 : Math.max(1, a / 2.36);
  return { tall, level, k, turn: tall ? -0.245 * 0.74 : 0 };
};

export function lake(cv: HTMLCanvasElement, { small, thin, still, font, hour, words, onReady, onEnd }: Options): Lake | null {
  const gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  let gone = false;
  const fail = () => { if (!gone) { gone = true; onEnd(); } };
  let ready = false;
  let seen = false;
  let raf = 0;
  let last = 0;

  /* One thing a frame: a picture sent over, or a program taken into use */
  const jobs: { when: () => boolean; go: () => void }[] = [];
  const soon = (go: () => void, when = () => true) => { jobs.push({ when, go }); wake(); };
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  let missing = 0;

  type Program = { ready: boolean; use: () => void; f: (n: string, ...v: number[]) => void; i: (n: string, v: number) => void; at: (n: string) => WebGLUniformLocation | null };
  const program = (frag: string): Program => {
    let p: WebGLProgram | null = null;
    missing++;
    soon(() => {
      p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, PLACE], [gl.FRAGMENT_SHADER, frag]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      gl.linkProgram(p);
    });
    const places = new Map<string, WebGLUniformLocation | null>();
    const at = (n: string) => {
      if (!places.has(n)) places.set(n, gl.getUniformLocation(p!, n));
      return places.get(n)!;
    };
    soon(() => {
      if (!p) return;
      if (gl.getProgramParameter(p, gl.LINK_STATUS)) { missing--; it.ready = true; return; }
      if (process.env.NODE_ENV !== "production") console.error((gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(" "), gl.getProgramInfoLog(p));
      fail();
    }, () => !!p && (!aside || gl.getProgramParameter(p, aside.COMPLETION_STATUS_KHR)));
    const it: Program = {
      ready: false,
      at,
      use: () => gl.useProgram(p),
      f: (n, ...v) => (v.length === 1 ? gl.uniform1f(at(n), v[0]) : v.length === 2 ? gl.uniform2f(at(n), v[0], v[1]) : v.length === 3 ? gl.uniform3f(at(n), v[0], v[1], v[2]) : gl.uniform4f(at(n), v[0], v[1], v[2], v[3])),
      i: (n, v) => gl.uniform1i(at(n), v),
    };
    return it;
  };
  const join = program(JOIN);
  const sky = program(SKY);
  const land = program(LAND);
  const mist = program(MIST);
  const sign = program(SIGN);
  const lay = program(LAY);
  const water = program(WATER);
  const under = program(UNDER);
  const tent = program(TENT);
  const fire = program(FIRE);
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const texture = (wrap: number, min: number) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  };
  const put = (p: Program, x: number, y: number, w: number, h: number) => {
    p.f("rect", x, y, w, h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const bind = (unit: number, tex: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };

  /* ---- the pictures, unpacked away from the page where that can be ---- */
  let helper: Worker | null = null;
  const waiting = new Map<number, (got: unknown) => void>();
  try {
    helper = new Worker(new URL("../about/climb/unpack.worker.ts", import.meta.url));
    helper.onmessage = ({ data }: MessageEvent<{ id: number; got: unknown }>) => { waiting.get(data.id)?.(data.got); waiting.delete(data.id); };
    helper.onerror = () => { helper = null; waiting.forEach((done) => done(null)); waiting.clear(); };
  } catch { /* the page does it */ }
  let asks = 0;
  const away = <T,>(ask: { blob?: Blob; noise?: number }) =>
    new Promise<T | null>((done) => {
      if (!helper) return done(null);
      const id = ++asks;
      waiting.set(id, done as (got: unknown) => void);
      helper.postMessage({ id, ...ask });
    });

  const noise = texture(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR);
  missing++;
  void away<Uint8Array>({ noise: 256 }).then((got) => soon(() => {
    bind(0, noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, got ?? clouds(256));
    gl.generateMipmap(gl.TEXTURE_2D);
    missing--;
  }));

  type Pic = { tex: WebGLTexture[]; wide: number; tall: number };
  const pics = new Map<string, Pic>();
  const frame = gl.createFramebuffer();
  const bring = async (base: string): Promise<Cut | null> => {
    for (const kind of ["avif", "webp"]) {
      try {
        const res = await fetch(`${base}.${kind}`);
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        return (await away<Cut>({ blob })) ?? (await strips(blob));
      } catch {
        if (gone) return null;
      }
    }
    return null;
  };
  /* `rows` grey pictures one under the other become pictures of four each */
  const fetchPart = (id: string, base: string, rows: number, needed = true) => {
    if (needed) missing++;
    void bring(base).then((pic) => {
      if (gone || !pic) { pic?.parts.forEach((p) => p.close()); return; }
      const raw = texture(gl.CLAMP_TO_EDGE, gl.NEAREST);
      pic.parts.forEach((part, i) => soon(() => {
        bind(0, raw);
        if (!i) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, pic.wide, pic.tall);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, pic.at[i], pic.wide, part.height, gl.RED, gl.UNSIGNED_BYTE, part);
        part.close();
      }));
      const [w, h] = [pic.wide, Math.floor(pic.tall / rows)];
      const tex: WebGLTexture[] = [];
      const passes = Math.ceil(rows / 4);
      for (let i = 0; i < passes; i++) soon(() => {
        const t = texture(gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR);
        gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.viewport(0, 0, w, h);
        gl.disable(gl.BLEND);
        bind(0, raw);
        join.use();
        join.f("rows", rows);
        join.f("from", i * 4);
        put(join, 0.5, 0, 1, 1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        bind(0, t);
        gl.generateMipmap(gl.TEXTURE_2D);
        tex.push(t);
        if (tex.length < passes) return;
        gl.deleteTexture(raw);
        pics.set(id, { tex, wide: w, tall: h });
        fresh = true;
        if (needed) missing--;
      }, () => join.ready);
    });
  };
  /* ---- the name, set as the page would set it, at the size it is shown ---- */
  const word = { tex: texture(gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR), wide: 1, tall: 1, line: 1, em: 1, px: 0 };
  const PAD = 0.42;
  const write = (px: number, two: boolean) => {
    const c = document.createElement("canvas");
    const pen = c.getContext("2d")!;
    const set = (at: number, colour: string) => {
      pen.font = `700 ${px}px ${font}`;
      if ("letterSpacing" in pen) pen.letterSpacing = `${at * px}px`;
      pen.fillStyle = colour;
      pen.textBaseline = "alphabetic";
    };
    set(-0.05, "");
    const one = pen.measureText("aayush").width;
    set(-0.062, "");
    const other = pen.measureText("visuals").width;
    const pad = Math.ceil(px * PAD);
    const lead = two ? px * 0.84 : 0;
    const wide = two ? Math.max(one, other) : one + px * 0.02 + other;
    c.width = Math.ceil(wide) + pad * 2;
    c.height = Math.ceil(px * 0.76 + lead + px * 0.22) + pad * 2;
    const line = pad + px * 0.76;
    /* on black, so that a half covered pixel is half as red and not half as solid */
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, c.width, c.height);
    pen.globalCompositeOperation = "lighter";
    set(-0.05, "#f00");
    pen.fillText("aayush", pad + (two ? (wide - one) / 2 : 0), line);
    set(-0.062, "#ff0");
    pen.fillText("visuals", pad + (two ? (wide - other) / 2 : one + px * 0.02), line + lead);
    bind(0, word.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    Object.assign(word, { wide: c.width / px, tall: c.height / px, line: (line + lead) / px, px });
  };

  /* ---- sizes ---- */
  const most = small ? 1.1e6 : 1.9e6;
  let share = 1;
  const screen = { wide: 1, tall: 1 };
  /* how large the camp is: as large as the links leave room for, and at most
     as it was drawn. It is .56 of the canvas' height wide, and .27 high */
  let camp = 1;
  let calm = [0, 1];
  let sheet: WebGLTexture | null = null;
  let deep = 1;
  const size = () => {
    screen.wide = Math.max(1, cv.clientWidth);
    screen.tall = Math.max(1, cv.clientHeight);
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(most / (screen.wide * screen.tall))) * share;
    const { top, right, bottom, last } = words();
    calm = [right / screen.wide, top / screen.tall];
    const beside = (screen.wide - right - 12) / 0.56;
    const below = Math.min((screen.wide - last - 6) / 0.56, (screen.tall - bottom - 8) / 0.27);
    camp = Math.max(0.3, Math.min(1, Math.max(beside, below) / screen.tall));
    const [w, h] = [Math.round(screen.wide * k), Math.round(screen.tall * k)];
    dirty = true;
    if (cv.width === w && cv.height === h && sheet) return wake();
    cv.width = w;
    cv.height = h;
    const a = screen.wide / screen.tall;
    const { level, tall } = plan(a);
    deep = Math.round(h * level);
    if (sheet) gl.deleteTexture(sheet);
    sheet = texture(gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, w, deep);
    /* as wide as the page's margins allow */
    word.em = tall ? Math.min(0.235 * a, 0.17) : Math.min(0.1435 * a, 0.27);
    write(Math.round(word.em * h), tall);
    fresh = true;
    wake();
  };

  /* ---- what moves ---- */
  let time = 20;
  let now = hour;
  let goal = hour;
  let sway = 0;
  let swayTo = 0;
  let fresh = true;
  let dirty = true;
  const rings = Array.from({ length: RINGS }, () => ({ x: 0, y: 0, age: 9, how: 0 }));
  let turn = 0;

  const dress = (p: Program, l: Look, level: number) => {
    p.use();
    for (const k of ["top", "low", "air", "lit", "shade"] as const) p.f(k, l[k][0], l[k][1], l[k][2]);
    p.f("screen", screen.wide, screen.tall);
    p.f("time", time);
    p.f("level", level);
  };
  /* one part of the land: the light on it, how far off it is, and the fire if that is near */
  const part = (l: Look, level: number, id: string, far: number, foot: number, glow = [0, 0, 0], dim = 1) => {
    const pic = pics.get(id);
    if (!pic) return null;
    dress(land, l, level);
    land.i("pic", 0);
    land.i("more", 2);
    land.f("from", ...l.from);
    land.f("sun", l.sun);
    land.f("far", far);
    land.f("foot", foot);
    land.f("plain", pic.tex.length > 1 ? 0 : 1);
    land.f("dim", dim);
    land.f("fire", glow[0], glow[1], glow[2]);
    if (pic.tex[1]) bind(2, pic.tex[1]);
    bind(0, pic.tex[0]);
    return pic;
  };
  const fog = (l: Look, level: number, y: number, h: number, thick: number, near: number, seed: number) => {
    dress(mist, l, level);
    mist.i("noise", 1);
    mist.f("thick", thick);
    mist.f("near", near);
    mist.f("seed", seed);
    put(mist, 0.5, y, 1, h);
  };

  const above = (l: Look) => {
    const a = screen.wide / screen.tall;
    const { level, k, turn: aim, tall } = plan(a);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0);
    /* the same places as on the canvas, only that the sheet ends at the waterline */
    gl.viewport(0, deep - cv.height, cv.width, cv.height);
    gl.disable(gl.BLEND);
    dress(sky, l, level);
    sky.i("noise", 1);
    sky.f("ball", l.ball[0], ball(l, level));
    sky.f("sun", l.sun);
    sky.f("moon", l.moon ? 1 : 0);
    sky.f("stars", l.stars);
    sky.f("big", tall ? 0.72 : 1);
    put(sky, 0.5, 0, 1, level + 0.01);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    /* the picture's own horizon is .62 down the screen it was taken on, of which it is .18 to .64 */
    const night = l.stars;
    if (part(l, level, "range", 0.16 + 0.10 * (1 - night), 0.42))
      put(land, 0.5 + (aim - sway * 0.006) / a, level + 0.006 - 0.44 * k, (2.4 * k) / a, 0.46 * k);
    fog(l, level, level - 0.17 * k, 0.21 * k, 0.72, 1.9, 0.2);

    dress(sign, l, level);
    sign.i("pic", 0);
    sign.i("noise", 1);
    sign.f("from", ...l.from);
    sign.f("sun", l.sun);
    sign.f("lamps", l.lamps);
    sign.f("deep", 0.052 / word.wide, -0.020 / word.tall);
    const halo = Math.max(8, word.px * 0.10);
    sign.f("halo", Math.log2(halo));
    sign.f("dab", halo / word.px / word.wide, halo / word.px / word.tall);
    bind(0, word.tex);
    const em = word.em;
    const line = level - (tall ? 0.035 : 0.052);
    put(sign, 0.5 - (sway * 0.010) / a, line - word.line * em, (word.wide * em) / a, word.tall * em);

    const s = tall ? 0.62 : Math.max(0.94, a / 2.32);
    fog(l, level, level - 0.075 * s, 0.085 * s, 0.34 * (1 - 0.4 * night), 0.8, 0.7);
    if (part(l, level, "shore", 0.05, 0.05, [0, 0, 0], 1))
      put(land, 0.5 - (sway * 0.012) / a, level - 0.112 * s + 0.0005, (2.4 * s) / a, 0.12 * s);
    fog(l, level, level - 0.030, 0.045, 0.42 * (1 - 0.5 * night), 0.6, 0.4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    bind(0, sheet!);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  const ball = (l: Look, level: number) => level - 0.01 - l.ball[1] * (level - (l.moon ? 0.2 : 0.17));

  const draw = () => {
    const l = look(now);
    const a = screen.wide / screen.tall;
    const { level } = plan(a);
    bind(1, noise);
    if (fresh) { above(l); fresh = false; }
    gl.viewport(0, 0, cv.width, cv.height);
    gl.disable(gl.BLEND);
    lay.use();
    lay.i("pic", 0);
    bind(0, sheet!);
    put(lay, 0.5, 0, 1, deep / cv.height);

    /* the camp stands on the bank at the right, however wide the screen is */
    const m = camp;
    const burn = 0.5 + 0.5 * Math.sin(time * 5.3) * Math.sin(time * 3.1 + 1) + 0.18 * Math.sin(time * 11.7);
    const right = (x: number) => 1 - (x * m - sway * 0.016 - 0.012) / a;
    const down = (y: number) => 1 - (1 - y) * m;
    const glow = [right(0.204), down(0.892), l.lamps * (0.78 + 0.22 * burn)];

    dress(water, l, level);
    water.i("pic", 0);
    water.i("noise", 1);
    water.f("ball", l.ball[0], ball(l, level));
    water.f("sun", l.sun * (l.moon ? 1.5 : 1));
    water.f("fire", right(0.40), down(0.90), glow[2] * m);
    water.f("calm", calm[0], calm[1]);
    gl.uniform4fv(water.at("rings"), rings.flatMap((r) => [r.x, r.y, r.age, r.age < 4 ? r.how * Math.exp(-r.age * 1.1) * Math.min(1, r.age * 6) : 0]));
    put(water, 0.5, level, 1, 1 - level);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const bank = pics.get("bank");
    if (!bank) return;
    dress(under, l, level);
    under.i("pic", 0);
    bind(0, bank.tex[0]);
    put(under, right(0.45), down(0.7) + 0.008, (0.9 * m) / a, 0.3 * m);
    part(l, level, "bank", 0, 0, glow);
    put(land, right(0.45), down(0.7), (0.9 * m) / a, 0.3 * m);
    const cloth = pics.get("tent");
    if (cloth) {
      dress(tent, l, level);
      tent.i("pic", 0);
      tent.f("tint", 0.96, 0.60, 0.20);
      tent.f("sun", l.sun);
      tent.f("lamps", l.lamps);
      bind(0, cloth.tex[0]);
      const h = 0.150 * m;
      put(tent, right(0.300), down(0.884) - h * 0.87, (h * (cloth.wide / cloth.tall)) / a, h);
    }
    /* somebody who has put the pack down in front of it, looking over the water */
    if (part(l, level, "person", 0, 0, glow, 0.8)) {
      const one = 0.0775 * m;
      put(land, right(0.440), down(0.892) - 1.86 * one, (1.08 * one) / a, 1.92 * one);
    }
    dress(fire, l, level);
    fire.i("noise", 1);
    fire.f("lamps", l.lamps);
    fire.f("burn", burn);
    const f = 0.050 * m;
    put(fire, glow[0], down(0.905) - 0.80 * 2.6 * f, (3.2 * f) / a, 2.6 * f);
  };

  /* ---- the loop ---- */
  let beat = 0;
  let late = 0;
  function step(stamp: number) {
    raf = requestAnimationFrame(step);
    const gap = last ? (stamp - last) / 1000 : 0.016;
    last = stamp;
    const dt = Math.min(0.1, gap);
    if (gone) return stop();
    /* what is waiting: one thing a frame once something is on show, more before that */
    const began = performance.now();
    do {
      const i = jobs.findIndex((j) => j.when());
      if (i < 0) break;
      jobs.splice(i, 1)[0].go();
      dirty = true;
    } while (!ready && performance.now() - began < 4);
    if (!ready) {
      if (missing || !sheet) return;
      ready = true;
      draw();
      onReady();
      return;
    }
    const turning = Math.abs(goal - now) > 0.0004;
    const leaning = Math.abs(swayTo - sway) > 0.002;
    const wet = rings.some((r) => r.age < 3);
    if (turning) { now += (goal - now) * (1 - Math.exp(-dt * (still ? 99 : 9))); if (Math.abs(goal - now) <= 0.0004) now = goal; fresh = true; }
    if (leaning) { sway += (swayTo - sway) * (1 - Math.exp(-dt * 3)); fresh = true; }
    if (still) {
      if (turning || dirty || fresh) { dirty = false; draw(); }
      else if (!jobs.length) stop();
      return;
    }
    time += dt;
    for (const r of rings) r.age += dt;
    beat++;
    if (!turning && !leaning && !wet && !dirty && beat % 2) return;
    /* the clouds and the stars are in no hurry */
    if (beat % 6 === 0) fresh = true;
    dirty = false;
    draw();
    /* a machine that cannot keep up gets a smaller picture */
    if (gap < 0.2) {
      late = gap > 0.0215 ? late + 1 : Math.max(0, late - 0.34);
      if (late >= 12 && share > 0.5) { share *= 0.84; late = 0; size(); }
    }
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function wake() {
    const run = !gone && !document.hidden && (seen || !ready);
    if (run && !raf) { last = 0; raf = requestAnimationFrame(step); }
    if (!run && raf) stop();
  }

  const lost = (e: Event) => { e.preventDefault(); fail(); wake(); };
  cv.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", wake);
  const ro = new ResizeObserver(size);
  void document.fonts.load(`700 80px ${font}`, "aayushvisuals").catch(() => {}).then(() => { if (!gone) { ro.observe(cv); size(); } });

  const s = thin ? "-s" : "";
  fetchPart("range", `${HERE}range${s}`, 6);
  fetchPart("shore", `${HERE}shore${s}`, 6);
  fetchPart("bank", `${HERE}bank${thin || small ? "-s" : ""}`, 6);
  fetchPart("tent", `${CLIMB}tent-s`, 4, false);
  fetchPart("person", `${CLIMB}person-s`, 4, false);

  return {
    hour: (to, cut) => {
      goal = to;
      if (cut) { now = to; fresh = dirty = true; }
      wake();
    },
    touch: (x, y, how = 1) => {
      const a = screen.wide / screen.tall;
      const { level } = plan(a);
      if (still || y < level + 0.01) return;
      const z = 1 / (y - level + 0.03);
      rings[turn++ % RINGS] = { x: (x - 0.5) * a * z, y: 1.6 * z, age: 0, how };
    },
    lean: (x) => { if (!still) swayTo = x; },
    see: (on) => { seen = on; wake(); },
    end: () => {
      gone = true;
      stop();
      helper?.terminate();
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
      cv.removeEventListener("webglcontextlost", lost);
      jobs.length = 0;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
