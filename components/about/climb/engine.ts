/*
  Draws the climb: one canvas, one loop, no React.

  The page tells it how far it has been scrolled; it follows, works out where
  the camera is (path.ts) and what hour it is (hours.ts), and draws the parts
  of the world (layers.ts) back to front. It only runs while it can be seen,
  and at half speed while nothing but the mist is moving.
*/
import { light, type Light } from "./hours";
import { LAYERS, LEVEL, SUMMIT, TRAIL } from "./layers";
import { MARKS, follow, hours, keysFor, leaves, liftOut, path, type Marks, type Shot } from "./path";
import { RIDGE } from "./ridge";
import { FEET, FEET_AT, FLAG, FLOOR, JOIN, LAND, LAY, MIST, NAME, PLACE, SCARF, SEA, SKY, TENT } from "./shaders";
import { clouds } from "./noise";
import { strips, type Cut } from "./strips";
import { CAMPS } from "./camps";

const ART = "/about/climb/";
/* the far cloud and peaks are the journey's own */
const CLOUD = "/about/journey/sky-peaks.webp";
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const TINTS = CAMPS.map((c) => ({ tent: rgb(c.tent), cloth: rgb(c.flag?.cloth ?? "#000000") }));
/* the background of the projects, which come after the climb (--hero-bg) */
const OPENING = [...new Set(LAYERS.map((l) => l.src))];
/* the rock at sunrise and sunset, and as it is in full daylight */
const ROSE = [0.86, 0.6, 0.6];
const STONE = [0.72, 0.62, 0.56];
const NIGHT = rgb("#1a1a1a");
const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

type Program = { use: () => void; f: (n: string, ...v: number[]) => void; v3: (n: string, v: number[]) => void; i: (n: string, v: number) => void };
type Look = { wide: number; tall: number };

export type Climb = {
  /* how far down the climb the page is, in screens; `cut` goes there at once */
  scroll: (at: number, cut?: boolean) => void;
  /* where things are on the page, whenever that has been measured */
  marks: (m: Marks) => void;
  /* fetch the pictures of what comes next */
  load: (what: "ledge" | "trail" | "summit") => void;
  /* the pointer, from -1 to 1 across the screen */
  lean: (x: number) => void;
  see: (on: boolean) => void;
  stop: () => void;
};

type Options = {
  /* the half-size pictures for the opening, and a smaller canvas */
  small: boolean;
  font: string;
  /* the land alone, on nothing: how scripts/climb-art/first.mjs takes the
     picture that stands in until this is running */
  bare?: boolean;
  onReady: () => void;
  /* before every frame, with where the climb is: whatever else moves with it */
  onFrame?: (at: number) => void;
  onLost: () => void;
};

export function climb(cv: HTMLCanvasElement, { small, font, bare = false, onReady, onFrame, onLost }: Options): Climb | null {
  const gl = cv.getContext("webgl2", { alpha: bare, preserveDrawingBuffer: bare, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;

  /* One thing a frame: a picture sent over or a program taken into use. The
     driver puts programs together on the side, and nobody waits for it: a job
     that is not ready lets the next one go first. */
  const jobs: { rank: number; when: () => boolean; go: () => void }[] = [];
  let rank = 0;
  const soon = (order: number, go: () => void, when = () => true) => {
    jobs.push({ rank: order, when, go });
    jobs.sort((a, b) => a.rank - b.rank);
    wake();
  };
  const aside = gl.getExtension("KHR_parallel_shader_compile");

  const program = (frag: string, keep: (p: Program | null) => void, vert = PLACE) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    soon(rank++, () => keep(taken(p)), () => !aside || gl.getProgramParameter(p, aside.COMPLETION_STATUS_KHR));
  };
  const taken = (p: WebGLProgram): Program | null => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (process.env.NODE_ENV !== "production") console.error(gl.getProgramInfoLog(p) + (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(" "));
      return null;
    }
    const at = new Map<string, WebGLUniformLocation | null>();
    const where = (n: string) => {
      if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n));
      return at.get(n)!;
    };
    return {
      use: () => gl.useProgram(p),
      f: (n, ...v) => (v.length === 1 ? gl.uniform1f(where(n), v[0]) : v.length === 2 ? gl.uniform2f(where(n), v[0], v[1]) : gl.uniform4f(where(n), v[0], v[1], v[2], v[3])),
      v3: (n, v) => gl.uniform3f(where(n), v[0], v[1], v[2]),
      i: (n, v) => gl.uniform1i(where(n), v),
    };
  };
  /* what the opening needs; without any one of them there is no climb */
  let missing = 6;
  const first = (frag: string) => {
    const it = {} as Program;
    program(frag, (p) => {
      if (!p) { gone = true; wake(); return onLost(); }
      Object.assign(it, p);
      missing--;
    });
    return it;
  };
  let gone = false;
  let raf = 0;
  let last = 0;
  let seen = false;
  const join = first(JOIN);
  const sky = first(SKY);
  const name = first(NAME);
  const land = first(LAND);
  const mist = first(MIST);
  const sheet = first(LAY);
  /* what only the later sections need is put together when they are near */
  const later = { tent: null, flag: null, feet: null, sea: null, scarf: null, floor: null } as Record<"tent" | "flag" | "feet" | "sea" | "scarf" | "floor", Program | null>;

  const plain = gl.createVertexArray();
  gl.bindVertexArray(plain);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  /* ---- what is done away from the page (unpack.worker.ts), or on it where
     that cannot be ---- */
  let helper: Worker | null = null;
  const waiting = new Map<number, (got: unknown) => void>();
  try {
    helper = new Worker(new URL("./unpack.worker.ts", import.meta.url));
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

  const texture = (wrap: number, min: number) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  };

  /* ---- soft noise that repeats, for the mist and the high cloud ---- */
  const noise = texture(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR);
  missing++;
  void away<Uint8Array>({ noise: 256 }).then((got) => {
    if (gone) return;
    soon(rank++, () => {
      gl.bindTexture(gl.TEXTURE_2D, noise);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, got ?? clouds(256));
      gl.generateMipmap(gl.TEXTURE_2D);
      missing--;
    });
  });

  /* ---- the name, as the page would set it ---- */
  const word = { tex: texture(gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR), wide: 0, tall: 0, line: 0 };
  const write = () => {
    const c = document.createElement("canvas");
    const pen = c.getContext("2d")!;
    const size = small ? 300 : 560;
    const set = () => {
      pen.font = `500 ${size}px ${font}`;
      if ("letterSpacing" in pen) pen.letterSpacing = `${-0.055 * size}px`;
    };
    set();
    const m = pen.measureText("aayush");
    const pad = Math.ceil(size * 0.06);
    const up = Math.ceil(Math.max(m.actualBoundingBoxAscent, size * 0.8));
    const down = Math.ceil(m.actualBoundingBoxDescent);
    c.width = Math.ceil(m.actualBoundingBoxRight + m.actualBoundingBoxLeft) + pad * 2;
    c.height = up + down + pad * 2;
    set();
    pen.fillStyle = "#fff";
    pen.fillText("aayush", pad + m.actualBoundingBoxLeft, pad + up);
    /* and what the page is, small, on the shoulder of it (as .climb__about) */
    pen.font = `500 ${size * 0.2}px ${font}`;
    if ("letterSpacing" in pen) pen.letterSpacing = `${-0.045 * size * 0.2}px`;
    pen.fillText("about", pad + m.actualBoundingBoxLeft + size * 0.03, pad + up - size * 0.63);
    gl.bindTexture(gl.TEXTURE_2D, word.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    word.wide = c.width / size;
    word.tall = c.height / size;
    word.line = (pad + up) / size;
  };
  write();

  /* ---- the parts of the land ---- */
  const pics = new Map<string, { tex: WebGLTexture; since: number; wide: number; tall: number }>();
  const frame = gl.createFramebuffer();
  const early = (window as Window & { __climb?: Record<string, Promise<Response>> }).__climb;
  const bring = async (urls: string[]): Promise<Cut | null> => {
    for (const url of urls) {
      try {
        /* the page may have asked for it already, before any of this was here */
        const res = await (early?.[url] ?? fetch(url));
        if (early) delete early[url];
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        return (await away<Cut>({ blob })) ?? (await strips(blob));
      } catch {
        if (gone) return null;
        await new Promise((r) => setTimeout(r, 300));
      }
    }
    return null;
  };
  /* one grey picture over to the card, a strip a frame, and then `done` */
  const over = (order: number, pic: Cut, tex: WebGLTexture, done: () => void, when = () => true) => {
    pic.parts.forEach((part, i) => soon(order, () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (!i) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, pic.wide, pic.tall);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, pic.at[i], pic.wide, part.height, gl.RED, gl.UNSIGNED_BYTE, part);
      part.close();
    }));
    soon(order, done, when);
  };
  const drop = (pic: Cut | null) => pic?.parts.forEach((p) => p.close());
  const unpack = (id: string, { wide: w, tall }: Cut, raw: WebGLTexture) => {
    const h = Math.floor(tall / 4);
    const tex = texture(gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, raw);
    join.use();
    join.f("rect", 0.5, 0, 1, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteTexture(raw);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    pics.set(id, { tex, since: time, wide: w, tall: h });
  };
  /* the small kind of file first, then the one every browser reads */
  const fetchPart = (src: string, half = small) => {
    const order = rank++;
    return bring(["avif", "webp"].map((kind) => `${ART}${src}${half ? "-s" : ""}.${kind}`)).then((pic) => {
      if (gone) return drop(pic);
      /* one that never came is left out; the mist lies where it would be */
      if (!pic) return;
      const raw = texture(gl.CLAMP_TO_EDGE, gl.NEAREST);
      over(order, pic, raw, () => unpack(src, pic, raw), () => !!join.use);
    });
  };
  /* a picture that is one grey picture, kept as it is */
  const grey = (id: string, pic: TexImageSource, wrap: number, w: number, h: number) => {
    const tex = texture(wrap, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, pic);
    gl.generateMipmap(gl.TEXTURE_2D);
    pics.set(id, { tex, since: time, wide: w, tall: h });
  };

  /* ---- the footprints ---- */
  let steps = 0;
  const trodden: number[] = [];
  let walk: WebGLVertexArrayObject | null = null;
  const tread = () => {
    const w = RIDGE.way;
    const out: number[] = [];
    let n = 0;
    const best = CAMPS.map(() => Infinity);
    for (let i = 0; i + 3 < w.length; i += 2) {
      const [x0, y0, x1, y1] = [w[i], w[i + 1], w[i + 2], w[i + 3]];
      const turn = Math.atan2(y1 - y0, x1 - x0);
      for (let q = 0; q < 4; q++) {
        const f = q / 4;
        const [x, y] = [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
        const foot = n % 2 ? 1 : -1;
        out.push(x - Math.sin(turn) * foot * 0.0030, y + Math.cos(turn) * foot * 0.0026, turn, n);
        RIDGE.camps.forEach(([a, b], k) => { const d = Math.hypot(a - x, b - y); if (d < best[k]) { best[k] = d; trodden[k] = n; } });
        n++;
      }
    }
    steps = n;
    walk = gl.createVertexArray();
    gl.bindVertexArray(walk);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(plain);
  };

  /* ---- what the later sections are made of ---- */
  const asked = new Set<string>();
  /* the clouds of the journey, which are also those of the ledge, the trail and the summit */
  const clouds_ = () => {
    program(SEA, (p) => { later.sea = p; });
    const order = rank++;
    void bring([CLOUD]).then((pic) => {
      if (!pic || gone) return drop(pic);
      /* as in the journey: no smaller copies, or its rows would run into each other */
      const tex = texture(gl.CLAMP_TO_EDGE, gl.LINEAR);
      over(order, pic, tex, () => { pics.set("cloud", { tex, since: time, wide: pic.wide, tall: pic.tall }); });
    });
  };
  const load = (what: "ledge" | "trail" | "summit") => {
    if (asked.has(what) || gone) return;
    asked.add(what);
    if (what === "ledge") return clouds_();
    if (what === "trail") {
      program(TENT, (p) => { later.tent = p; });
      program(FLAG, (p) => { later.flag = p; });
      program(FEET, (p) => { later.feet = p; tread(); }, FEET_AT);
      TRAIL.forEach((src) => void fetchPart(src, false));
      const order = rank++;
      void bring([`${ART}logos.webp`]).then((pic) => {
        if (!pic || gone) return drop(pic);
        soon(order, () => {
          /* the companies' marks, and in the empty first row the name of the
             one that has none, set in type */
          const c = document.createElement("canvas");
          c.width = pic.wide;
          c.height = pic.tall;
          const pen = c.getContext("2d")!;
          pic.parts.forEach((part, i) => pen.drawImage(part, 0, pic.at[i]));
          drop(pic);
          const row = c.height / 6;
          const plainName = CAMPS.find((camp) => camp.flag?.row === 0)?.name;
          if (plainName) {
            pen.fillStyle = "#fff";
            pen.textAlign = "center";
            pen.textBaseline = "middle";
            pen.font = `500 ${row * 0.27}px ${font}`;
            pen.fillText(plainName, c.width / 2, row / 2, c.width * 0.8);
          }
          grey("logos", c, gl.CLAMP_TO_EDGE, c.width, c.height);
        });
      });
    } else {
      program(SCARF, (p) => { later.scarf = p; });
      program(FLOOR, (p) => { later.floor = p; });
      SUMMIT.forEach((src) => void fetchPart(src, false));
    }
  };

  /* ---- the size of the canvas ---- */
  /* What is soft (the sky, the clouds, the big sheets of mist) is the most
     work by far, and has less in it than the canvas can show. So it is drawn
     smaller, on sheets of its own, and laid between the sharp things. */
  const SOFT = small ? 0.56 : 0.7;
  const sheets: WebGLTexture[] = [];
  const lay = gl.createFramebuffer();
  const most = small ? 1.2e6 : 2.1e6;
  let share = 1;
  const screen: Look = { wide: 1, tall: 1 };
  const size = () => {
    screen.wide = Math.max(1, cv.clientWidth);
    screen.tall = Math.max(1, cv.clientHeight);
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(most / (screen.wide * screen.tall))) * share;
    cv.width = Math.round(screen.wide * k);
    cv.height = Math.round(screen.tall * k);
    sheets.forEach((one) => gl.deleteTexture(one));
    sheets.length = 0;
    dirty = true;
    wake();
  };

  /* ---- drawing ---- */
  let time = 0;
  let at = 0;
  let speed = 0;
  let goal = 0;
  let sway = 0;
  let swayTo = 0;
  let dirty = true;
  let ready = false;
  let dawn = 0;
  /* how much of the trail's picture is there yet: until all of it is, the
     mist stays shut */
  let clear = 0;
  let marks = MARKS;
  let keys = keysFor(marks);
  let shotAt = path(keys);

  /* What this frame is made of, back to front. Everything soft that comes in a
     row goes on one sheet; the sheets are drawn first, and then the frame. */
  let plan: { soft: boolean; go: () => void }[] = [];
  const soft = (go: () => void) => { plan.push({ soft: true, go }); };
  const hard = (go: () => void) => { plan.push({ soft: false, go }); };
  const show = () => {
    const wide = Math.max(1, Math.round(cv.width * SOFT));
    const tall = Math.max(1, Math.round(cv.height * SOFT));
    const main: (() => void)[] = [];
    let n = 0;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.activeTexture(gl.TEXTURE0);
    gl.clearColor(0, 0, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (let i = 0; i < plan.length; ) {
      if (!plan[i].soft) { main.push(plan[i++].go); continue; }
      const id = n++;
      if (!sheets[id]) {
        sheets[id] = texture(gl.CLAMP_TO_EDGE, gl.LINEAR);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, wide, tall);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, lay);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheets[id], 0);
      gl.viewport(0, 0, wide, tall);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      while (i < plan.length && plan[i].soft) plan[i++].go();
      main.push(() => {
        /* the first has nothing behind it to be mixed with */
        if (!id && !bare) gl.disable(gl.BLEND);
        sheet.use();
        sheet.i("pic", 0);
        gl.bindTexture(gl.TEXTURE_2D, sheets[id]);
        put(sheet, 0.5, 0, 1, 1);
        if (!id && !bare) gl.enable(gl.BLEND);
      });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    for (const go of main) go();
    plan = [];
  };

  const put = (p: Program, x: number, y: number, w: number, h: number) => {
    p.f("rect", x, y, w, h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const dress = (p: Program, l: Light) => {
    p.use();
    for (const k of ["top", "low", "air", "lit", "shade"] as const) p.v3(k, l[k]);
    p.f("screen", screen.wide, screen.tall);
    p.f("time", time);
  };

  /* the mist, or the cloud, over all or part of the screen */
  const fog = (l: Light, y: number, thick: number, near: number, flat: number, seed = 0.37) => {
    /* nothing can be seen through this, so nothing behind it needs drawing */
    if (flat >= 1 && y <= 0) plan = [];
    soft(() => fog_(l, y, thick, near, flat, seed));
  };
  const fog_ = (l: Light, y: number, thick: number, near: number, flat: number, seed: number) => {
    dress(mist, l);
    mist.i("noise", 1);
    mist.f("near", near);
    mist.f("seed", seed);
    mist.f("full", 1);
    mist.f("thick", thick);
    mist.f("flat_", flat);
    put(mist, 0.5, y, 1, 1.02 - y);
  };
  const picture = (l: Light, tex: WebGLTexture, far: number, foot: number, fade: number, deep = 0, cap = 0, stone = ROSE) => {
    dress(land, l);
    land.i("pic", 0);
    land.f("far", far);
    land.f("foot", foot);
    land.f("fade", fade);
    land.f("deep", deep);
    land.f("cap", cap);
    land.v3("stone", stone);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };
  const sincePut = (id: string) => {
    const p = pics.get(id);
    if (!p) return 0;
    const f = Math.min(1, (time - p.since) / 0.45);
    if (f < 1) dirty = true;
    return f;
  };
  const heaven = (l: Light, sun: [number, number], level: number, glow: number, disc: number, stars = 0) => soft(() => {
    dress(sky, l);
    sky.i("noise", 1);
    sky.f("sun", ...sun);
    sky.f("level", level);
    sky.f("glow", glow);
    sky.f("disc", disc);
    sky.f("stars", stars);
    if (!bare) put(sky, 0.5, 0, 1, 1);
  });
  /* the sea of cloud, or the half of it that is behind (0) or in front (1);
     from how far down the screen, as there is none of it above that */
  const bank = (l: Light, front: number, lift: number, slide: number, sun: [number, number], fade = 1, from = 0, gold = l.lit) => {
    const sea = later.sea;
    const cloud = pics.get("cloud");
    if (!sea || !cloud || fade <= 0) return;
    const shown = fade * sincePut("cloud");
    soft(() => {
      sea.use();
      sea.v3("wall", l.air);
      sea.v3("paint", l.shade);
      sea.v3("gold", gold);
      sea.f("screen", screen.wide, screen.tall);
      /* it has to be the very same cloud as in the journey, so the same clock */
      sea.f("t", performance.now() / 1000);
      sea.i("pic", 0);
      sea.f("slide", slide);
      sea.f("lift", lift);
      sea.f("front", front);
      sea.f("fade", shown);
      sea.f("sun", (sun[0] * screen.wide) / screen.tall, 1 - sun[1]);
      gl.bindTexture(gl.TEXTURE_2D, cloud.tex);
      put(sea, 0.5, from, 1, 1 - from);
    });
  };
  /* the clouds that rise past the lens where it closes, and sink away under it
     where it opens again: nobody is to look at a plain colour for long */
  const crest = (l: Light, shut: number) => {
    if (shut > 0.28) bank(l, 2, (shut - 0.3) * 2.35 - 0.95, 3.1, [0.3, 0.1]);
  };
  const draw = () => {
    const s = shotAt(at);
    const l = light(...hours(keys, at));
    if (at > marks.cover[1] - 1.05) summit(s, l);
    else if (at > leaves(marks)) trail(s, l);
    else valley(s, l);
    show();
  };

  /* ---- midday: the ridge, the path on it and the camps ---- */
  const trail = (s: Shot, l: Light) => {
    const a = screen.wide / screen.tall;
    const tall = a < 1;
    /* a height on the ridge is at rest here on the screen */
    const rest = tall ? 0.40 : 0.67;
    const k = tall ? Math.min(1, 0.52 + a * 0.48) : 1;
    /* on a wide screen the ridge keeps to the right and leaves the sky to the
       words; on an upright one the camp is in the middle */
    const left = tall
      ? a * 0.44 - s.side * k + sway * 0.004
      : Math.max(0.45 * a - 0.36, a - RIDGE.wide + 0.02) - (s.side - 0.83) * 0.14 + sway * 0.007;
    const X = (x: number) => (left + x * k) / a;
    const Y = (up: number) => rest - (up - s.rise) * k;
    const sunk = s.rise * 0.036;

    heaven(l, [0.06, 0.635 - (s.sun + 0.05) * 1.15], Math.min(1.2, 0.80 + sunk), 0.25, 0.052);
    /* the sea of cloud we came up through, further down at every camp */
    const under = -0.30 - sunk * 1.5;
    bank(l, 0, under, 1.4 + sway * 0.02, [0.06, 0.2], 1, 0.3, [0.99, 0.985, 0.975]);
    const third = RIDGE.tall / 3;
    let have = 1;
    for (let i = 0; i < 3; i++) {
      const pic = pics.get(`trail-${i + 1}`);
      have = Math.min(have, pic ? 1 : 0);
      const y = Y((i + 1) * third);
      if (!pic || y > 1 || y + third * k < 0) continue;
      hard(() => {
        picture(l, pic.tex, 0.02, 0, 1, 0.34, i === 2 ? 1 : 0, STONE);
        put(land, X(RIDGE.wide / 2), y, (RIDGE.wide * k) / a, third * k);
      });
    }
    if (clear < have) { clear = Math.min(1, clear + step_ / 0.7); dirty = true; }

    const feet = later.feet;
    if (feet && walk) hard(() => {
      /* how far we have come: from camp to camp with the height */
      let i = 0;
      while (i < 5 && s.rise > RIDGE.camps[i + 1][1]) i++;
      const [lo, hi] = [RIDGE.camps[i][1], RIDGE.camps[i + 1][1]];
      const f = Math.max(-1, Math.min(1, (s.rise - lo) / (hi - lo)));
      const walked = trodden[i] + f * (trodden[i + 1] - trodden[i]);
      feet.use();
      feet.v3("shade", l.shade);
      feet.v3("lit", l.lit);
      feet.f("place", X(0), Y(0), k / a, k);
      feet.f("walked", Math.min(steps, walked));
      feet.f("dot_", Math.max(3, (0.0098 * k * cv.height)));
      gl.bindVertexArray(walk);
      const from = Math.max(0, Math.floor(trodden[Math.max(0, i - 1)] ?? 0));
      gl.drawArrays(gl.POINTS, from, Math.max(0, Math.min(steps, Math.ceil(walked) + 1) - from));
      gl.bindVertexArray(plain);
    });

    const cloth = pics.get("logos");
    const tent = pics.get("tent");
    hard(() => CAMPS.forEach((camp, i) => {
      const [across, up] = RIDGE.camps[i];
      const foot = Y(up);
      if (foot < -0.1 || foot > 1.6) return;
      /* the tent on the inner side, its flag beside it in the wind */
      if (tent && later.tent) {
        dress(later.tent, l);
        later.tent.i("pic", 0);
        later.tent.v3("tint", TINTS[i].tent);
        later.tent.f("fade", 1);
        gl.bindTexture(gl.TEXTURE_2D, tent.tex);
        const h = 0.122 * k;
        put(later.tent, X(across - 0.085), foot - h + 0.016 * k, (h * (tent.wide / tent.tall)) / a, h);
      }
      if (later.flag && cloth) {
        const f = later.flag;
        dress(f, l);
        f.i("pic", 0);
        f.v3("tint", TINTS[i].cloth);
        f.f("fade", 1);
        f.f("own", i);
        f.f("row", camp.flag?.row ?? 0);
        f.f("cloth", camp.flag ? 0.262 : 0, 0.147);
        gl.bindTexture(gl.TEXTURE_2D, cloth.tex);
        const x = X(across + 0.055 + 0.15);
        /* first what it throws on the snow, then the thing itself */
        f.f("thrown", 1);
        put(f, X(across + 0.055 + 0.13), foot + 0.014 * k, (0.26 * k) / a, 0.085 * k);
        f.f("thrown", 0);
        put(f, x, foot + 0.022 * k - 0.46 * k, (0.40 * k) / a, 0.46 * k);
      }
    }));

    /* on an upright screen the words come up over a bank of bright mist */
    if (tall) {
      const pale = { ...l, air: l.air.map((v) => v * 0.35 + 0.65), lit: [1, 1, 1] };
      fog(pale, 0.20, 0.97 * (1 - ease((s.cloud - 0.24) / 0.4)), 1.5, 0, 0.2);
      fog(pale, 0.50, 1 - ease((s.cloud - 0.24) / 0.4), 1.5, 0, 0.6);
    }
    /* the mist we climb out of, or that waits for the pictures */
    const shut = Math.max(s.veil, (1 - clear) * 1.2);
    if (shut > 0) {
      const y = 1 - shut * 0.96;
      fog(l, y - 0.12, Math.min(1, shut * 3), 1.6, ease((shut - 0.95) / 0.2));
      crest(l, shut);
    }
    /* and the cloud coming down */
    if (s.cloud > 0) {
      soft(() => {
        dress(mist, l);
        mist.i("noise", 1);
        mist.f("near", 1.5);
        mist.f("seed", 0.8);
        mist.f("full", 1);
        mist.f("thick", Math.min(0.8, s.cloud * 2.4));
        mist.f("flat_", 0);
        /* the same sheet, hung upside down */
        const h = s.cloud * 1.2 + s.cloud ** 4 * 1.2;
        mist.f("rect", 0.5, h - 0.02, 1, -h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      /* and the sea of cloud coming up to meet it, until there is nothing else:
         the journey begins inside of it, and climbs out on top */
      const all = ease((s.cloud - 0.6) / 0.2);
      if (all > 0) fog(l, -0.4, all, 1.5, all);
      const up = (s.cloud - 0.24) / 0.76;
      if (up > 0) bank(l, 2, -0.95 + up * 2.3, CAMPS.length, [0.3, 0.1]);
    }
  };

  /* ---- evening: above the clouds, on the top ---- */
  const summit = (s: Shot, l: Light) => {
    const a = screen.wide / screen.tall;
    const tall = a < 1;
    const left = marks.cover[1] - at;
    const lift = liftOut(left);
    const sunX = 0.5 + s.sunx * (tall ? 0.8 : 1) + sway * 0.001;
    const sunY = 0.635 - (s.sun + 0.05) * 1.15;
    const night = s.night;

    heaven(l, [sunX, sunY], 0.72, 0.75 * (1 - night * 0.8), 0.0755, ease((night - 0.25) / 0.6));
    if (s.cloud > 0) { fog(l, -0.1, 1, 1.5, 1); return; }
    bank(l, 0, lift, CAMPS.length, [sunX, sunY]);
    const rock = pics.get("summit");
    if (rock && s.top > 0) {
      const h = tall ? 0.72 : 0.80;
      const w = h * (rock.wide / rock.tall);
      const y = (tall ? 0.335 : 0.265) + (1 - s.top) * 0.95;
      const mid = (tall ? 0.56 : 0.645) - ((900 / 1700 - 0.5) * w) / a + (sway * 0.004) / a;
      const came = sincePut("summit");
      hard(() => {
        picture(l, rock.tex, 0.04, 0.06, came, 0.30 * (1 - night));
        put(land, mid, y, w / a, h);
      });
      /* and somebody on it (scripts/climb-art/person.py): a metre of them is
         this much of the screen, and the picture is 1.92 by 1.08 metres */
      const him = pics.get("person");
      const him_ = sincePut("person");
      if (him) hard(() => {
        const m = 0.121;
        const x = mid + (((900 - 850) / 900) * h) / a;
        const foot = y + ((283 + 4) / 900) * h;
        picture(l, him.tex, 0.05, 0.05, him_);
        put(land, x + (0.02 * m) / a, foot - 1.86 * m, (1.08 * m) / a, 1.92 * m);
        if (later.scarf) {
          /* round the neck, its ends blowing to the right */
          dress(later.scarf, l);
          later.scarf.v3("tint", [0.92, 0.25, 0.14]);
          later.scarf.f("fade", him_);
          put(later.scarf, x + (0.20 * m) / a, foot - 1.605 * m, (0.60 * m) / a, 0.20 * m);
        }
      });
    }
    bank(l, 1, lift, CAMPS.length, [sunX, sunY]);
    /* night, from below, down to the colour of the page that follows */
    const floor = later.floor;
    if (floor && night > 0) soft(() => {
      floor.use();
      floor.v3("ink", NIGHT);
      floor.f("from", 1.25 - night * 0.95);
      floor.f("to", 1.75 - night * 0.95);
      put(floor, 0.5, 0, 1, 1);
    });
  };

  /* ---- sunrise and morning: the valley, and the mist in it ---- */
  const valley = (s: Shot, l: Light) => {
    /* how far the night has gone out of it: 0 at sunrise, 1 once it is morning */
    const day = Math.max(0, Math.min(1, at / 1.75));
    const a = screen.wide / screen.tall;
    /* on an upright screen the great peak stands in the middle */
    const turn = a < 1.25 ? -0.36 * Math.min(1, (1.25 - a) / 0.6) : 0;
    /* while there are words over them the mountains are fainter still */
    const away = ease((s.z - 0.62) / 0.36) * 0.42;
    const wake01 = 1 - (1 - dawn) ** 3;
    const camX = s.x + sway * 0.012;
    /* the pictures are 2.4 screens' heights wide: a wider screen comes closer */
    const fit = Math.max(1, a / 2.39);
    const see = (x: number, y: number, z: number, own = fit, from = 0) => {
      const d = Math.max(0.02, z - s.z);
      const w = z - from;
      return { x: 0.5 + (turn + ((x * w - (from ? 0 : camX)) / d) * own) / a, y: LEVEL + (((y - LEVEL) * w + (from ? 0 : s.y)) / d) * own, k: (w / d) * own };
    };

    const sunX = 0.5 + (turn * 0.6 + s.sunx) / a;
    const sunY = 0.635 - (s.sun + 0.05 * wake01) * 1.15;
    const glow = 1 - day * 0.55;
    heaven(l, [sunX, sunY], 0.64, glow * (1 - away * 0.5), 0.052);

    if (s.name < 1 && !bare) hard(() => {
      /* on a telephone on its side the menu takes a fifth of the screen */
      const low = a > 1.25 && cv.clientHeight < 521;
      const em = Math.min((0.76 * a) / word.wide, low ? 0.41 : 0.56) * (a < 1.25 ? 1.12 : 1);
      const line = (a < 1.25 ? 0.325 : low ? 0.555 : 0.505) - s.name * 0.62;
      const k = 1 + s.name * 0.16;
      dress(name, l);
      name.i("pic", 0);
      name.i("noise", 1);
      name.f("sun", sunX, sunY);
      name.f("fade", 1 - Math.max(0, s.name - 0.7) / 0.3);
      gl.bindTexture(gl.TEXTURE_2D, word.tex);
      put(name, 0.5, line - word.line * em * k, (word.wide * em * k) / a, word.tall * em * k);
    });

    const part_ = (part: (typeof LAYERS)[number]) => {
      const d = part.z - s.z;
      if (d > 0.03) {
        const pic = pics.get(part.src);
        const x = part.edge ? part.edge * (a / 2 - part.x * Math.min(1, a / 1.6) + (1 - wake01) * 0.16) - turn : part.x;
        const p = see(x, part.y, part.z, part.edge ? 1 : fit, part.from);
        const w = (part.wide * p.k) / a;
        const h = part.tall * p.k;
        /* what is about to go past the lens thins out rather than hitting it */
        const close = Math.min(1, Math.max(0, (d - 0.05) / 0.16));
        const old = part.edge && wake01 < 1 ? wake01 : pic ? Math.min(1, (time - pic.since) / 0.45) : 0;
        if (pic && p.x - w / 2 < 1 && p.x + w / 2 > 0 && p.y < 1 && close > 0) {
          const come = part.over ? ease((s.z - part.from! + 0.12) / 0.2) : 1;
          hard(() => {
            picture(l, pic.tex, part.over ? 0.40 : Math.min(0.96, 1 - Math.exp(-d * 0.085) + day * 0.42 * (1 - Math.exp(-d * 0.55))) * (1 - away) + away * 0.86, part.over ? 0.95 : part.edge ? 0.1 : 0.34 + day * 0.24, close * old * come);
            put(land, p.x, p.y, w, h);
          });
          if (old < 1) dirty = true;
        }
      }
      if (part.mist && d > 0.1) {
        const m = see(0, part.mistAt!, part.z * 0.86);
        hard(() => {
          dress(mist, l);
          mist.i("noise", 1);
          mist.f("near", Math.min(3, Math.max(0.7, 2.4 / Math.max(0.3, d))));
          mist.f("seed", part.z);
          mist.f("full", 0);
          mist.f("flat_", 0);
          mist.f("thick", Math.min(0.94, (part.mist! + (1 - wake01) * 0.45 + s.veil * 0.4) * Math.min(1, d / 0.5)));
          const h = 0.26 + 0.05 * m.k + (1 - wake01) * 0.10;
          put(mist, 0.5, m.y - h * 0.62, 1, h);
        });
      }
    };
    for (const part of LAYERS) if (!part.over) part_(part);
    /* the clouds come up into the valley, and we are over them */
    const lift = -1.5 + s.sea * 1.25;
    const shows = ease(s.sea / 0.35);
    bank(l, 0, lift, at * 0.5, [sunX, sunY], shows);

    bank(l, 1, lift, at * 0.5, [sunX, sunY], shows);
    /* the mist that closes over it before the camera leaves */
    if (s.veil > 0) {
      const y = 1 - s.veil * 0.92;
      fog(l, y, Math.min(1, s.veil * 2.2), 1.5, ease((s.veil - 1) / 0.18));
    }
    if (s.z > 0.85) for (const part of LAYERS) if (part.over) part_(part);
    /* and it closes over those too before the camera leaves */
    if (s.veil > 0.9) fog(l, -0.2, ease((s.veil - 0.9) / 0.2), 1.5, ease((s.veil - 1) / 0.18));
    if (s.veil > 0.3) crest(l, s.veil);
  };

  /* ---- the loop ---- */
  let skip = false;
  let step_ = 0;
  let late = 0;
  let calm = 0;
  let grown = false;

  const step = (now: number) => {
    raf = requestAnimationFrame(step);
    const gap = last ? (now - last) / 1000 : 0.016;
    last = now;
    const dt = Math.min(0.1, gap);
    const moving = Math.abs(goal - at) > 0.00004 || Math.abs(speed) > 0.0004 || Math.abs(swayTo - sway) > 0.002;
    time += dt;
    step_ = dt;
    /* what is waiting to be done: as much as there is time for, but one thing
       at the least, and no more than that while somebody is scrolling */
    const began = performance.now();
    let did = false;
    do {
      const next = jobs.findIndex((j) => j.when());
      if (next < 0) break;
      jobs.splice(next, 1)[0].go();
      did = true;
    } while ((!moving || !ready) && performance.now() - began < 5);
    if (did) {
      dirty = true;
      if (!ready) {
        if (missing || !OPENING.every((src) => pics.has(src))) return;
        for (const p of pics.values()) p.since = -9;
        time = 0;
        draw();
        ready = true;
        onReady();
        return;
      }
    }
    if (!ready) return;
    if (dawn < 1 && !bare) { dawn = Math.min(1, dawn + dt / 1.6); dirty = true; }
    if (moving) {
      [at, speed] = follow(at, speed, goal, dt);
      sway += (swayTo - sway) * (1 - Math.exp(-dt * 3));
    } else if (!dirty) {
      /* only the mist is moving: every other frame will do */
      skip = !skip;
      if (skip) return;
    }
    dirty = false;
    onFrame?.(at);
    draw();

    /* a machine that cannot keep up gets a smaller picture */
    if (moving && gap < 0.2) {
      late = gap > 0.0215 ? late + 1 : Math.max(0, late - 0.34);
      calm = gap > 0.0215 ? 0 : calm + gap;
      if (late >= 10 && share > 0.5) { share *= 0.84; late = 0; calm = 0; size(); }
      else if (calm > 5 && share < 1 && !grown) { grown = true; share = Math.min(1, share / 0.84); size(); }
    }
  };
  function wake() {
    const run = seen && !document.hidden && !gone;
    if (run && !raf) { last = 0; raf = requestAnimationFrame(step); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  const lost = (e: Event) => { e.preventDefault(); gone = true; wake(); onLost(); };
  cv.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", wake);
  const ro = new ResizeObserver(size);
  ro.observe(cv);
  size();

  for (const src of OPENING) void fetchPart(src);

  return {
    scroll: (to, cut) => {
      goal = to;
      if (cut || !ready) { at = to; speed = 0; }
      wake();
    },
    marks: (m) => {
      marks = m;
      keys = keysFor(m);
      shotAt = path(keys);
      dirty = true;
    },
    load,
    lean: (x) => { swayTo = x; },
    see: (on) => { seen = on; wake(); },
    stop: () => {
      gone = true;
      wake();
      helper?.terminate();
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
      cv.removeEventListener("webglcontextlost", lost);
      jobs.length = 0;
      pics.forEach((p) => gl.deleteTexture(p.tex));
      gl.deleteTexture(noise);
      sheets.forEach((one) => gl.deleteTexture(one));
      gl.deleteTexture(word.tex);
      gl.deleteFramebuffer(frame);
    },
  };
}
