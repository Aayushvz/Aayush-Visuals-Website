/*
  The parts of the footer's night that never repeat: the sky, the sea and the
  fire, all in the flat shapes of the drawing they belong to. Each is a fragment shader on a plain canvas, so there is no picture or
  film to download and nothing for the page to lay out; the browser's graphics
  card draws them.
*/

const NOISE = `precision highp float;
uniform vec2 R; uniform float T, F, S;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
`;

const SEA = `${NOISE}
uniform float X;   /* where the fire stands, in css pixels */
const float HZ = .35;

/* flat shapes with clean edges, a pixel soft */
float cut(float d){ return smoothstep(.75, -.75, d * S); }

/* A few round stars and the odd four-pointed one, each swelling and
   shrinking to its own time */
vec3 stars(vec2 c, float cell, float few, float big){
  vec2 g = c / cell, id = floor(g); float a = h1(id);
  if (a < few) return vec3(0);
  vec2 d = abs((fract(g) - .22 - .56 * vec2(h1(id + 3.1), h1(id + 8.7))) * cell);
  float b = h1(id + 5.3), beat = .5 + .5 * sin(T * (.8 + b * 1.4) + a * 60.);
  float s = mix(.8, big, b * b) * mix(.62, 1.1, beat), l;
  if (b > .74) { vec2 q = sqrt(d); l = cut(q.x + q.y - sqrt(s * 5.)); }
  else l = cut(length(d) - s);
  return mix(vec3(.78, .72, 1.), vec3(1., .94, .80), step(.6, h1(id + 1.7))) * l * mix(.5, 1., beat);
}

/* how high a bank of round clouds stands here */
float bank(float x, float w, float seed){
  float h = 0.;
  for (int i = 0; i < 2; i++) {
    float o = float(i) * .5, g = x / w + o, n = h1(vec2(floor(g), seed + o)), u = (fract(g) - .5) / mix(.42, .5, n);
    h = max(h, sqrt(max(0., 1. - u * u)) * mix(.30, 1., n));
  }
  return h;
}

/* One row of glints: round-ended strokes that lengthen and draw in again as
   the swell passes under them. d is how far down the water the row lies */
float strokes(vec2 c, float d, float row, float dx, float path){
  float open = .30 + d / 95., cell = 150. * open;
  float x = dx + T * (4. + 5. * h1(vec2(row, 1.))) * (mod(row, 2.) * 2. - 1.) * open + row * 71.;
  float g = floor(x / cell), n = h1(vec2(g, row));
  float beat = .5 + .5 * sin(T * (.7 + n * .8) + n * 40.);
  float len = cell * mix(.06, .34, h1(vec2(g, row + 7.))) * smoothstep(.12, .8, beat) * mix(.45, 1., path);
  float wide = mix(.55, 2.1, clamp(d / 220., 0., 1.));
  if (n > .30 + .62 * path || len < wide) return 0.;
  vec2 q = vec2((fract(x / cell) - .5) * cell, c.y);
  q.y += sin(q.x / (26. * open) + n * 6. + T * .8) * 1.5 * open;
  q.x = max(abs(q.x) - len, 0.);
  return cut(length(q) - wide);
}

void main(){
  vec2 c = gl_FragCoord.xy / S; vec2 V = R / S;
  float dx = c.x - V.x * .5, hy = V.y * HZ, y = c.y - hy, wide = min(1., V.x / 1200.);
  vec3 col;
  if (y > 0.) {
    float k = c.y / V.y;
    col = mix(vec3(.125, .050, .260), vec3(.058, .026, .128), smoothstep(.34, .66, k));
    col = mix(col, vec3(.020, .009, .050), smoothstep(.6, 1., k));
    float r = length(vec2(dx, c.y - V.y * .62)) / max(V.x * .56, 320.);
    col += vec3(.545, .36, .965) * .15 * pow(max(0., 1. - r), 1.6);
    float clear = smoothstep(30., 110., y);
    col += (stars(c, 78., .5, 1.3) + stars(c + 31., 158., .25, 2.2)) * clear;
    /* now and then one falls */
    float n = floor(T / 7.), t = fract(T / 7.) * 7.;
    if (t < 1.1) {
      vec2 dir = normalize(vec2(h1(vec2(n, 2.)) > .5 ? 1. : -1., -.52));
      vec2 p0 = vec2(V.x * (.5 - dir.x * (.08 + .3 * h1(vec2(n, 5.)))), V.y * (.8 + .16 * h1(vec2(n, 9.))));
      vec2 q = c - (p0 + dir * 520. * t);
      float al = dot(q, dir), ac = abs(dot(q, vec2(-dir.y, dir.x)));
      col += vec3(.93, .88, 1.) * cut(ac - 1.5 * smoothstep(-150., 0., al)) * step(al, 0.) * step(-150., al) * smoothstep(-150., 0., al) * sin(3.1416 * t / 1.1) * clear;
    }
    /* two banks of cloud low over the water, going past each other */
    float u = V.y * .085;
    col = mix(col, vec3(.150, .066, .305), cut(y - u * (.35 + 1.5 * bank(c.x - T * 3.2, 190. * mix(.6, 1., wide), 3.))) * .85);
    col = mix(col, vec3(.196, .090, .385), cut(y - u * (.10 + .95 * bank(c.x + T * 5.5 + 60., 128. * mix(.6, 1., wide), 8.))) * .85);
  } else {
    float d = -y, k = d / hy;
    /* four flat bands of water, their edges rolling */
    float roll = sin(dx / 170. + T * .5) * 3. + sin(dx / 71. - T * .7) * 1.6, e = d + roll * (.3 + k * 1.7);
    col = vec3(.118, .050, .240);
    col = mix(col, vec3(.090, .037, .188), cut(hy * .10 - e));
    col = mix(col, vec3(.064, .026, .138), cut(hy * .30 - e));
    col = mix(col, vec3(.040, .016, .092), cut(hy * .60 - e));
    /* the lit sky lies on it in one path, and the fire in another */
    float w = (110. + d * 1.1) * mix(.5, 1., wide), path = exp(-dx * dx / (w * w));
    float fx = c.x - X - (30. + d * .4) * wide, fw = (105. + d * .5) * mix(.42, 1., wide), fire = exp(-fx * fx / (fw * fw));
    float lit = 0.;
    /* the row this is in, and its neighbours, as a stroke may lean across */
    float at = log(d / 26. + 1.) * 7.2;
    for (int i = -1; i < 2; i++) {
      float row = floor(at) + float(i); if (row < 0.) continue;
      float rd = (exp((row + .5) / 7.2) - 1.) * 26.;
      lit = max(lit, strokes(vec2(c.x, d - rd), rd, row, dx, max(path, fire)));
    }
    vec3 tone = mix(vec3(.36, .24, .70), vec3(.72, .60, 1.), path);
    tone = mix(tone, vec3(1., .56, .24), smoothstep(.12, .5, fire));
    col = mix(col, tone, lit * mix(.42, .95, max(path, fire)) * (1. - .45 * k));
    col += vec3(1., .40, .10) * fire * .10 * F * (1. - k);
  }
  /* where they meet */
  float line = exp(-dx * dx / (V.x * V.x * .11));
  col = mix(col, vec3(.72, .60, 1.), cut(abs(y) - .9) * (.22 + .7 * line));
  col += (h1(gl_FragCoord.xy + fract(T)) - .5) / 220.;
  gl_FragColor = vec4(col, 1.);
}`;

/* the canvas covers this much of the shore drawing, in its own units */
export const FIRE_BOX = { x: 91, y: 90, w: 240, h: 290 };

const FIRE = `${NOISE}
void main(){
  vec2 p = gl_FragCoord.xy / R * vec2(${FIRE_BOX.w}., ${FIRE_BOX.h}.);
  float u = p.x - 120., v = p.y - 31.;                    /* from the heart of the coals */
  vec3 col = vec3(0); float al = 0.;

  float H = 118. + 14. * F, k = v / H, px = ${FIRE_BOX.w}. / R.x;
  if (k > -.14 && k < 1.4) {
    float up = max(k, 0.);
    /* big, round, lazy turns: a drawn flame, not a filmed one */
    float bend = vn(vec2(u / 60. + 3., v / 58. - T * 1.5)) - .5, lick = vn(vec2(u / 25. + 9., v / 46. - T * 2.1)) - .5;
    float x = u + (vn(vec2(T * .6, 1.)) - .5) * 22. * up * up + bend * 52. * up + lick * 12. * up;
    for (int i = 0; i < 4; i++) {
      float n = float(i), sz = 1. - n * .225, kk = (v + n * 2.) / (H * (1. - n * .19));
      /* round at the foot, drawn to a point */
      float w = 42. * sz * pow(max(0., 1. - kk), .74) * smoothstep(-.16, .24, kk);
      float f = w - abs(x) + lick * 26. * smoothstep(.25, .8, kk) * smoothstep(1.12, .84, kk) - smoothstep(.86, 1.14, kk) * 22.;
      float a = smoothstep(-px, px, f) * step(-.16, kk);
      vec3 c = i == 0 ? vec3(.94, .25, .13) : i == 1 ? vec3(1., .49, .10) : i == 2 ? vec3(1., .77, .22) : vec3(1., .96, .78);
      col = mix(col, c, a); al = max(al, a);
    }
  }
  /* its light in the air round it */
  float r = length(vec2(u, (v - 40.) * .72));
  float halo = exp(-r * r / 3000.) * .34 * F * (1. - al);
  col += vec3(1., .42, .08) * halo; al += halo * .35;
  /* and what it throws up */
  for (int i = 0; i < 9; i++) {
    float n = float(i), life = 2.1 + 1.9 * h1(vec2(n, 1.)), t = T / life + h1(vec2(n, 2.)), age = fract(t), turn = floor(t);
    float s = h1(vec2(n, turn));
    vec2 at = vec2((s - .5) * 34. + sin(age * (4. + 4. * s) + n) * 13. * age + (h1(vec2(turn, n)) - .42) * 62. * age, 24. + 224. * age * (1.1 - .32 * age));
    vec2 d = vec2(u, v) - at;
    float z = mix(2.1, .7, age) * (.6 + .6 * s), g = smoothstep(px, -px, length(d) - z) * smoothstep(0., .08, age) * (1. - age * age);
    vec3 spark = mix(vec3(1., .82, .36), vec3(1., .40, .12), age); col = mix(col, spark, g); al = max(al, g);
  }
  /* never as far as the edge of the canvas */
  vec2 q = min(p, vec2(${FIRE_BOX.w}., ${FIRE_BOX.h}.) - p); float m = smoothstep(0., 24., min(q.x, q.y + 14.));
  gl_FragColor = vec4(col, min(al, 1.)) * m;
}`;

interface Pane {
  draw(t: number, f: number, x: number): void;
  size(w: number, h: number, dpr: number): void;
  done(): boolean;
  end(): void;
}

function pane(canvas: HTMLCanvasElement, frag: string, alpha: boolean): Pane | null {
  const gl = canvas.getContext("webgl", { alpha, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return null;
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}"], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  /* asking whether it has finished must not wait for it to finish */
  const par = gl.getExtension("KHR_parallel_shader_compile");
  let u: Record<string, WebGLUniformLocation | null> | null = null;
  let S = 1;
  const ready = () => {
    if (u) return true;
    if (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(["R", "T", "F", "S", "X"].map((n) => [n, gl.getUniformLocation(p, n)]));
    return true;
  };
  return {
    done: ready,
    size(w, h, dpr) {
      S = dpr;
      const [W, H] = [Math.round(w * dpr), Math.round(h * dpr)];
      if (canvas.width === W && canvas.height === H) return;
      canvas.width = W;
      canvas.height = H;
      gl.viewport(0, 0, W, H);
    },
    draw(t, f, x) {
      if (!ready() || !u || gl.isContextLost()) return;
      gl.uniform2f(u.R, canvas.width, canvas.height);
      gl.uniform1f(u.T, t);
      gl.uniform1f(u.F, f);
      gl.uniform1f(u.S, S);
      gl.uniform1f(u.X, x);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    end() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/* how brightly it burns: restless, with a dip now and then */
const burn = (t: number) =>
  0.86 + 0.07 * Math.sin(t * 5.3) + 0.05 * Math.sin(t * 8.9 + 1.7) + 0.05 * Math.sin(t * 13.7 + 0.6) - 0.1 * Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 2.3 + 1)) ** 2;

export interface Night {
  run(on: boolean): void;
  end(): void;
}

export function night(root: HTMLElement, still: boolean): Night | null {
  const sea = root.querySelector<HTMLCanvasElement>(".seaFooter__sea")!;
  const fire = root.querySelector<HTMLCanvasElement>(".seaFooter__fire")!;
  const shore = root.querySelector<HTMLElement>(".seaFooter__cliffLeft")!;
  const lights = [...root.querySelectorAll<HTMLElement>("[data-lit]")];
  const a = pane(sea, SEA, false);
  const b = a && pane(fire, FIRE, true);
  if (!a || !b) {
    a?.end();
    return null;
  }
  let raf = 0;
  let on = false;
  let shown = false;
  let x = 0;
  /* starts somewhere in the evening, not at its first second */
  let t = 40;
  let last = 0;

  const fit = () => {
    const dpr = window.devicePixelRatio || 1;
    const phone = sea.offsetWidth < 760;
    a.size(sea.offsetWidth, sea.offsetHeight, Math.min(dpr, phone ? 1.5 : 1.25));
    b.size(fire.offsetWidth, fire.offsetHeight, Math.min(dpr, 2));
    x = shore.offsetLeft + (shore.offsetWidth * 211) / 650;
    if (still) paint();
  };
  const paint = () => {
    const f = burn(t);
    a.draw(t, f, x);
    b.draw(t, f, x);
    for (const l of lights) l.style.opacity = f.toFixed(3);
    if (!shown && a.done() && b.done()) {
      shown = true;
      root.classList.add("is-live");
    }
  };
  const tick = (now: number) => {
    raf = on && (!still || !shown) ? requestAnimationFrame(tick) : 0;
    t += still ? 0 : Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    paint();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(sea);
  fit();
  return {
    run(v) {
      on = v;
      last = 0;
      if (on && !raf) raf = requestAnimationFrame(tick);
    },
    end() {
      on = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      a.end();
      b.end();
      root.classList.remove("is-live");
    },
  };
}
