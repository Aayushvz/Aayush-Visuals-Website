/*
  Draws the climb: one canvas, one loop, no React.

  The page tells it how far it has been scrolled; it follows, works out where
  the camera is (path.ts) and what hour it is (hours.ts), and draws the parts
  of the world (layers.ts) back to front. It only runs while it can be seen,
  and at half speed while nothing but the mist is moving.
*/
import { light, type Light } from "./hours";
import { LAYERS, LEVEL, type Layer } from "./layers";
import { KEYS, follow, hours, path } from "./path";
import { JOIN, LAND, MIST, NAME, PLACE, SKY } from "./shaders";

const ART = "/about/climb/";
const shotAt = path(KEYS);

type Program = { use: () => void; f: (n: string, ...v: number[]) => void; v3: (n: string, v: number[]) => void; i: (n: string, v: number) => void };
type Look = { wide: number; tall: number };

export type Climb = {
  /* how far down the climb the page is, in screens; `cut` goes there at once */
  scroll: (at: number, cut?: boolean) => void;
  /* the pointer, from -1 to 1 across the screen */
  lean: (x: number) => void;
  see: (on: boolean) => void;
  stop: () => void;
};

type Options = {
  /* the half-size pictures, and a smaller canvas */
  small: boolean;
  font: string;
  /* the land alone, on nothing: how scripts/climb-art/poster.mjs takes the
     picture that stands in until this is running */
  bare?: boolean;
  onReady: () => void;
  onLost: () => void;
};

export function climb(cv: HTMLCanvasElement, { small, font, bare = false, onReady, onLost }: Options): Climb | null {
  const gl = cv.getContext("webgl2", { alpha: bare, preserveDrawingBuffer: bare, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const program = (frag: string, vert = PLACE): Program | null => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (process.env.NODE_ENV !== "production") console.error(gl.getProgramInfoLog(p), gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)));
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
  const sky = program(SKY);
  const name = program(NAME);
  const land = program(LAND);
  const mist = program(MIST);
  const join = program(JOIN);
  if (!sky || !name || !land || !mist || !join) return null;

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

  /* ---- soft noise that repeats, for the mist and the high cloud ---- */
  const noise = texture(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, clouds(256));
  gl.generateMipmap(gl.TEXTURE_2D);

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
    const up = Math.ceil(m.actualBoundingBoxAscent);
    const down = Math.ceil(m.actualBoundingBoxDescent);
    c.width = Math.ceil(m.actualBoundingBoxRight + m.actualBoundingBoxLeft) + pad * 2;
    c.height = up + down + pad * 2;
    set();
    pen.fillStyle = "#fff";
    pen.fillText("aayush", pad + m.actualBoundingBoxLeft, pad + up);
    gl.bindTexture(gl.TEXTURE_2D, word.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    word.wide = c.width / size;
    word.tall = c.height / size;
    word.line = (pad + up) / size;
  };
  write();

  /* ---- the parts of the land ---- */
  const pics = new Map<string, { tex: WebGLTexture; since: number }>();
  let gone = false;
  const frame = gl.createFramebuffer();
  const bring = async (l: Layer) => {
    /* the small kind of file first, then the one every browser reads */
    for (const kind of ["avif", "webp"]) {
      try {
        const res = await fetch(`${ART}${l.src}${small ? "-s" : ""}.${kind}`);
        if (!res.ok) throw new Error(String(res.status));
        return await createImageBitmap(await res.blob());
      } catch {
        if (gone) return null;
        if (kind === "webp") return null;
        await new Promise((r) => setTimeout(r, 300));
      }
    }
    return null;
  };
  const queue: { l: Layer; pic: ImageBitmap }[] = [];
  /* one in a frame: sending a picture over takes a moment */
  const unpack = ({ l, pic }: { l: Layer; pic: ImageBitmap }) => {
    const w = pic.width;
    const h = pic.height / 4;
    const raw = texture(gl.CLAMP_TO_EDGE, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, pic);
    pic.close();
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
    pics.set(l.id, { tex, since: time });
  };

  /* ---- the size of the canvas ---- */
  const most = small ? 1.2e6 : 2.1e6;
  let share = 1;
  const screen: Look = { wide: 1, tall: 1 };
  const size = () => {
    screen.wide = Math.max(1, cv.clientWidth);
    screen.tall = Math.max(1, cv.clientHeight);
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(most / (screen.wide * screen.tall))) * share;
    cv.width = Math.round(screen.wide * k);
    cv.height = Math.round(screen.tall * k);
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

  const draw = () => {
    const s = shotAt(at);
    const l = light(...hours(KEYS, at));
    /* how far the night has gone out of it: 0 at sunrise, 1 once it is morning */
    const day = Math.max(0, Math.min(1, at / 1.75));
    const a = screen.wide / screen.tall;
    /* on an upright screen the great peak stands in the middle */
    const turn = a < 1.25 ? -0.36 * Math.min(1, (1.25 - a) / 0.6) : 0;
    const wake01 = 1 - (1 - dawn) ** 3;
    const camX = s.x + sway * 0.012;
    /* the pictures are 2.4 screens' heights wide: a wider screen comes closer */
    const fit = Math.max(1, a / 2.39);
    const see = (x: number, y: number, z: number, own = fit) => {
      const d = Math.max(0.02, z - s.z);
      return { x: 0.5 + (turn + ((x * z - camX) / d) * own) / a, y: LEVEL + (((y - LEVEL) * z + s.y) / d) * own, k: (z / d) * own };
    };

    gl.viewport(0, 0, cv.width, cv.height);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.activeTexture(gl.TEXTURE0);

    const sunX = 0.5 + (turn * 0.6 + 0.10) / a;
    const sunY = 0.635 - (s.sun + 0.05 * wake01) * 1.15;
    const glow = 1 - day * 0.55;
    gl.clearColor(0, 0, 0, 0);
    if (bare) gl.clear(gl.COLOR_BUFFER_BIT);
    dress(sky, l);
    sky.i("noise", 1);
    sky.f("sun", sunX, sunY);
    sky.f("level", 0.64);
    sky.f("glow", glow);
    if (!bare) put(sky, 0.5, 0, 1, 1);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    if (s.name < 1 && !bare) {
      const em = Math.min((0.76 * a) / word.wide, 0.56) * (a < 1.25 ? 1.12 : 1);
      const line = (a < 1.25 ? 0.325 : 0.505) - s.name * 0.62;
      const k = 1 + s.name * 0.16;
      dress(name, l);
      name.i("pic", 0);
      name.i("noise", 1);
      name.f("sun", sunX, sunY);
      name.f("fade", 1 - Math.max(0, s.name - 0.7) / 0.3);
      gl.bindTexture(gl.TEXTURE_2D, word.tex);
      put(name, 0.5, line - word.line * em * k, (word.wide * em * k) / a, word.tall * em * k);
    }

    for (const part of LAYERS) {
      const d = part.z - s.z;
      if (d > 0.03) {
        const pic = pics.get(part.id);
        const x = part.edge ? part.edge * (a / 2 - part.x * Math.min(1, a / 1.6) + (1 - wake01) * 0.16) - turn : part.x;
        const p = see(x, part.y, part.z, part.edge ? 1 : fit);
        const w = (part.wide * p.k) / a;
        const h = part.tall * p.k;
        /* what is about to go past the lens thins out rather than hitting it */
        const close = Math.min(1, Math.max(0, (d - 0.05) / 0.16));
        const old = part.edge && wake01 < 1 ? wake01 : pic ? Math.min(1, (time - pic.since) / 0.45) : 0;
        if (pic && p.x - w / 2 < 1 && p.x + w / 2 > 0 && p.y < 1 && close > 0) {
          dress(land, l);
          land.i("pic", 0);
          land.f("far", Math.min(0.96, 1 - Math.exp(-d * 0.085) + day * 0.42 * (1 - Math.exp(-d * 0.55))));
          land.f("foot", part.edge ? 0.1 : 0.34 + day * 0.24);
          land.f("fade", close * old);
          gl.bindTexture(gl.TEXTURE_2D, pic.tex);
          put(land, p.x, p.y, w, h);
          if (old < 1) dirty = true;
        }
      }
      if (part.mist && d > 0.1) {
        const m = see(0, part.mistAt!, part.z * 0.86);
        dress(mist, l);
        mist.i("noise", 1);
        mist.f("near", Math.min(3, Math.max(0.7, 2.4 / Math.max(0.3, d))));
        mist.f("seed", part.z);
        mist.f("full", 0);
        mist.f("thick", Math.min(0.94, (part.mist + (1 - wake01) * 0.45 + s.veil * 0.4) * Math.min(1, d / 0.5)));
        const h = 0.26 + 0.05 * m.k + (1 - wake01) * 0.10;
        put(mist, 0.5, m.y - h * 0.62, 1, h);
      }
    }

    /* the morning mist that fills the valley, in the page's own cream */
    if (s.veil > 0) {
      const y = 1 - s.veil * 0.92;
      dress(mist, l);
      mist.i("noise", 1);
      mist.f("near", 1.5);
      mist.f("seed", 0.37);
      mist.f("full", 1);
      mist.f("thick", Math.min(1, s.veil * 2.2));
      put(mist, 0.5, y, 1, 1.02 - y);
    }
  };

  /* ---- the loop ---- */
  let raf = 0;
  let last = 0;
  let seen = false;
  let skip = false;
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
    if (queue.length) {
      unpack(queue.shift()!);
      dirty = true;
      if (!queue.length && !ready && pics.size === LAYERS.length) {
        for (const p of pics.values()) p.since = -9;
        time = 0;
        draw();
        ready = true;
        onReady();
      }
      return;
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

  for (const l of LAYERS) {
    void bring(l).then((pic) => {
      if (gone) return pic?.close();
      /* one that never came is left out; the mist lies where it would be */
      if (!pic) return;
      queue.push({ l, pic });
      queue.sort((a, b) => LAYERS.indexOf(a.l) - LAYERS.indexOf(b.l));
      wake();
    });
  }

  return {
    scroll: (to, cut) => {
      goal = to;
      if (cut || !ready) { at = to; speed = 0; }
      wake();
    },
    lean: (x) => { swayTo = x; },
    see: (on) => { seen = on; wake(); },
    stop: () => {
      gone = true;
      wake();
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
      cv.removeEventListener("webglcontextlost", lost);
      queue.forEach((q) => q.pic.close());
      pics.forEach((p) => gl.deleteTexture(p.tex));
      gl.deleteTexture(noise);
      gl.deleteTexture(word.tex);
      gl.deleteFramebuffer(frame);
    },
  };
}

/* soft noise, five sizes of it on top of each other, that repeats at the edges */
function clouds(n: number) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sum = new Float32Array(n * n);
  for (let o = 0, cells = 4, amp = 1; o < 5; o++, cells *= 2, amp *= 0.52) {
    const v = Float32Array.from({ length: cells * cells }, rnd);
    for (let y = 0; y < n; y++) {
      const fy = (y / n) * cells;
      const iy = Math.floor(fy);
      const ty = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * cells;
        const ix = Math.floor(fx);
        const tx = (fx - ix) ** 2 * (3 - 2 * (fx - ix));
        const g = (a: number, b: number) => v[((iy + b) % cells) * cells + ((ix + a) % cells)];
        sum[y * n + x] += amp * ((g(0, 0) * (1 - tx) + g(1, 0) * tx) * (1 - ty) + (g(0, 1) * (1 - tx) + g(1, 1) * tx) * ty);
      }
    }
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of sum) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return Uint8Array.from(sum, (v) => ((v - lo) / (hi - lo)) * 255);
}
