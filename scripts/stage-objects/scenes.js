import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as S from "/components/curiosity-stack/stack3d/textures.ts";

/* All lengths in centimetres. x right, y up, z toward the viewer; for
   things lying on a table y runs away from you and z is up off it. */

const R = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.setClearColor(0, 0);

/* ── the room the shiny parts reflect ─────────────────────────── */
function room() {
  const s = new THREE.Scene();
  const b = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), b("#e9e2d8", 0.45)));
  const card = (w, h, k, p, c = "#fff8ee") => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), b(c, k));
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  card(13, 9, 7, [-9, 13, 11]);
  card(3, 16, 4, [16, 2, 8], "#eef3ff");
  card(14, 3, 0.02, [2, -13, 12], "#000");
  card(3, 14, 0.02, [7, 6, 16], "#000");
  const pm = new THREE.PMREMGenerator(R);
  return pm.fromScene(s, 0.02).texture;
}
const ENV = room();

/* ── progressive area lighting ────────────────────────────────── */
function halton(i, b) {
  let f = 1, r = 0;
  while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); }
  return r;
}
/*
  frame: { w, h } world size of the picture, { cx, cy } its centre,
  el: camera elevation in degrees (90 = straight on to z)
*/
async function render(scene, frame, pxPerUnit, opt = {}) {
  const N = opt.samples ?? 320;
  const W = Math.round(frame.w * pxPerUnit), H = Math.round(frame.h * pxPerUnit);
  const cam = new THREE.OrthographicCamera(-frame.w / 2, frame.w / 2, frame.h / 2, -frame.h / 2, 0.1, 400);
  const el = ((opt.el ?? 90) * Math.PI) / 180;
  const c = new THREE.Vector3(frame.cx ?? 0, frame.cy ?? 0, frame.cz ?? 0);
  cam.up.set(0, 1, 0);
  cam.position.set(c.x, c.y - Math.cos(el) * 150, c.z + Math.sin(el) * 150);
  cam.lookAt(c);
  cam.updateMatrixWorld();
  R.setPixelRatio(1);
  R.setSize(W, H, false);
  scene.environment = ENV;
  scene.environmentIntensity = 1;
  const span = opt.span ?? Math.max(frame.w, frame.h) * 0.62;
  const L = new THREE.DirectionalLight("#fff", 1);
  L.castShadow = true;
  L.shadow.mapSize.set(2048, 2048);
  L.shadow.bias = -0.0006;
  L.shadow.normalBias = opt.normalBias ?? 0.02;
  Object.assign(L.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 260 });
  L.target.position.copy(c);
  scene.add(L, L.target);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0 });
  const acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
  const quad = (frag, u, blend) => {
    const m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, ...blend,
      vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: frag });
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m));
    s.children[0].frustumCulled = false;
    return s;
  };
  const add = quad("uniform sampler2D t; uniform float k; varying vec2 vU; void main(){ gl_FragColor = texture2D(t, vU) * k; }",
    { t: { value: rt.texture }, k: { value: 1 / N } },
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const flat = new THREE.Camera();
  R.autoClear = false;
  R.setRenderTarget(acc);
  R.clear();
  const key = new THREE.Vector3(...(opt.key ?? [-0.62, 0.95, 1.15])).normalize();
  const t1 = new THREE.Vector3().crossVectors(key, new THREE.Vector3(0, 0, 1)).normalize();
  const t2 = new THREE.Vector3().crossVectors(key, t1);
  const share = opt.keyShare ?? 0.52;
  for (let i = 0; i < N; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3), k = halton(i + 1, 5);
    const d = new THREE.Vector3();
    if (k < share) {
      /* the softbox */
      const r = Math.sqrt(a) * (opt.soft ?? 0.3), th = b * Math.PI * 2;
      d.copy(key).addScaledVector(t1, Math.cos(th) * r).addScaledVector(t2, Math.sin(th) * r).normalize();
      L.color.set("#fff5e8");
      L.intensity = (opt.keyPower ?? 2.3) / share;
    } else {
      /* the room, from every direction */
      const r = Math.sqrt(a), th = b * Math.PI * 2;
      d.set(Math.cos(th) * r, Math.sin(th) * r, Math.sqrt(Math.max(0.0025, 1 - a)));
      L.color.set("#f3f2f4");
      L.intensity = (opt.fill ?? 1.15) / (1 - share);
      /* cosine sampling already accounts for n.l on a flat surface */
      L.intensity /= Math.max(0.12, d.z) * 1.0;
      L.intensity = Math.min(L.intensity, 9);
    }
    L.position.copy(c).addScaledVector(d, 120);
    L.updateMatrixWorld();
    L.shadow.needsUpdate = true;
    /* antialias by nudging the picture a fraction of a pixel */
    cam.setViewOffset(W, H, halton(i + 1, 7) - 0.5, halton(i + 1, 11) - 0.5, W, H);
    R.setRenderTarget(rt);
    R.clear();
    R.render(scene, cam);
    add.children[0].material.uniforms.k.value = 1 / N;
    R.setRenderTarget(acc);
    R.render(add, flat);
    if (i % 40 === 39) await new Promise((r) => setTimeout(r, 0));
  }
  const fin = quad(
    `uniform sampler2D t; uniform float e; uniform vec2 f; varying vec2 vU;
     float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
     void main(){ vec4 c = texture2D(t, vU); vec3 x = c.a > .0001 ? c.rgb / c.a * e : vec3(0.);
       x = max(vec3(0.), x - .016) * 1.03;
       float m = max(x.r, max(x.g, x.b)); x /= 1. + max(0., m - .8) * .95;
       x = mix(x * 12.92, 1.055 * pow(max(x, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, x));
       x += (h(gl_FragCoord.xy) - .5) / 200.;
       vec2 q = min(vU, 1. - vU) / f; float k = smoothstep(0., 1., min(q.x, 1.)) * smoothstep(0., 1., min(q.y, 1.));
       /* only the ground shadow is part-transparent; let it die before the edge */
       float a = c.a > .97 ? c.a : c.a * k;
       gl_FragColor = vec4(clamp(x, 0., 1.) * a, a); }`,
    { t: { value: acc.texture }, e: { value: opt.exposure ?? 1 }, f: { value: new THREE.Vector2(...(opt.feather ?? [0.001, 0.001])) } },
    { blending: THREE.NoBlending, premultipliedAlpha: true });
  R.setRenderTarget(null);
  R.clear();
  R.render(fin, flat);
  const url = R.domElement.toDataURL("image/png");
  scene.remove(L, L.target);
  rt.dispose();
  acc.dispose();
  return url;
}

/* ── helpers ──────────────────────────────────────────────────── */
const tex = (s, tile) => {
  for (const t of [s.normal, s.rough, s.tone]) { t.repeat.set(1 / tile, 1 / tile); t.needsUpdate = true; }
  return s;
};
const mat = (s, color, n, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, map: s.tone, normalMap: s.normal, normalScale: new THREE.Vector2(n, n), roughnessMap: s.rough, roughness: 1, envMapIntensity: 0.35, ...extra });
const metal = (color = "#d2d0cb", r = 0.25) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r, envMapIntensity: 1.15 });
/* grain only, for clean mouldings: no blotches to repeat across them */
const grain = (s, color, n, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, normalMap: s.normal, normalScale: new THREE.Vector2(n, n), roughness: 0.6, envMapIntensity: 0.35, ...extra });
const plain = (color, r = 0.5, e = 0.4) => new THREE.MeshStandardMaterial({ color, roughness: r, envMapIntensity: e });
const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const rbox = (w, h, d, r, s = 5) => {
  const g = new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.001, h / 2.001, d / 2.001));
  const p = g.attributes.position, uv = g.attributes.uv, per = p.count / 6;
  for (let i = 0; i < p.count; i++) {
    const f = Math.floor(i / per);
    if (f < 2) uv.setXY(i, p.getY(i), p.getZ(i));
    else if (f < 4) uv.setXY(i, p.getX(i), p.getZ(i));
    else uv.setXY(i, p.getX(i), p.getY(i));
  }
  return g;
};
/** rectangle with its own radius at each corner: tl, tr, br, bl */
function rrect(w, h, [tl, tr, br, bl], hole = false) {
  const s = hole ? new THREE.Path() : new THREE.Shape();
  const x = w / 2, y = h / 2;
  s.moveTo(-x + tl, y);
  s.lineTo(x - tr, y); s.absarc(x - tr, y - tr, tr, Math.PI / 2, 0, true);
  s.lineTo(x, -y + br); s.absarc(x - br, -y + br, br, 0, -Math.PI / 2, true);
  s.lineTo(-x + bl, -y); s.absarc(-x + bl, -y + bl, bl, -Math.PI / 2, -Math.PI, true);
  s.lineTo(-x, y - tl); s.absarc(-x + tl, y - tl, tl, Math.PI, Math.PI / 2, true);
  return s;
}
const at = (path, dx, dy, rot = 0) => {
  const c = Math.cos(rot), s = Math.sin(rot);
  const q = path.getPoints(24).map((p) => new THREE.Vector2(p.x * c - p.y * s + dx, p.x * s + p.y * c + dy));
  /* outlines run clockwise here, so holes must run the other way */
  return new THREE.Path(THREE.ShapeUtils.area(q) < 0 ? q.reverse() : q);
};
const plate = (shape, depth, bevel, m, z = 0, seg = 6) =>
  mesh(new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 32 }), m, 0, 0, z + bevel);
const ground = (o = 0.3, z = 0) => {
  const g = mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ color: "#4a3323", opacity: o }), 0, 0, z);
  g.castShadow = false;
  return g;
};
const cylZ = (r, h, m, x, y, z, seg = 96, r2 = r) => {
  const o = mesh(new THREE.CylinderGeometry(r2, r, h, seg), m, x, y, z + h / 2);
  o.rotation.x = Math.PI / 2;
  return o;
};
/** a turned profile standing on z */
const lathe = (pts, m, x, y, z, seg = 128) => {
  const o = mesh(new THREE.LatheGeometry([...pts].reverse().map(([r, h]) => new THREE.Vector2(r, h)), seg), m, x, y, z);
  o.rotation.x = Math.PI / 2;
  return o;
};

/* walnut, sawn along x. Growth rings seen as cathedrals and straight
   grain, broken up by pores that run with it. */
function walnut(wcm, hcm, seed = 1, dark = 1, figure = 1) {
  const W = 2048, H = Math.max(64, Math.round((2048 * hcm) / wcm));
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const b = document.createElement("canvas"); b.width = W; b.height = H;
  const g = c.getContext("2d"), k = b.getContext("2d");
  const I = g.createImageData(W, H), J = k.createImageData(W, H);
  const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return n - Math.floor(n); };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi), d = hash(xi + 1, yi), e = hash(xi, yi + 1), f = hash(xi + 1, yi + 1); return a + (d - a) * fx + (e - a) * fy + (a - d - e + f) * fx * fy; };
  const fb = (x, y, o) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += vn(x, y) * a; t += a; a *= 0.5; x = x * 2.03 + 11; y = y * 2.03 + 7; } return s / t; };
  const ramp = [[40, 25, 16], [68, 43, 27], [98, 66, 42], [128, 91, 60]].map((q) => q.map((v) => v * dark));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = (x / W) * wcm, Y = (y / H) * hcm;
    const bow = fb(X * 0.035, Y * 0.16, 3) * 9 * figure + fb(X * 0.012 + 40, Y * 0.05, 2) * 7;
    const r = Y * 0.55 + bow;
    let v = r - Math.floor(r);
    v = Math.pow(v, 1.6) * (1 - Math.pow(v, 14));
    const fine = fb(X * 0.5, Y * 13, 3);
    let t = 0.3 + v * 0.42 + (fine - 0.5) * 0.5 + (fb(X * 0.06, Y * 0.3, 3) - 0.5) * 0.4;
    const pore = vn(X * 1.5, Y * 34) * vn(X * 0.8 + 9, Y * 21 + 4);
    const po = pore > 0.52 ? Math.min(1, (pore - 0.52) * 6) : 0;
    t = Math.max(0, Math.min(0.999, t));
    const s = t * 3, i = Math.floor(s), f = s - i, q = (y * W + x) * 4;
    for (let z = 0; z < 3; z++) I.data[q + z] = (ramp[i][z] + (ramp[Math.min(3, i + 1)][z] - ramp[i][z]) * f) * (1 - po * 0.45);
    I.data[q + 3] = 255;
    const h = 150 + (fine - 0.5) * 70 - po * 110;
    J.data[q] = J.data[q + 1] = J.data[q + 2] = h; J.data[q + 3] = 255;
  }
  g.putImageData(I, 0, 0); k.putImageData(J, 0, 0);
  const t = [c, b].map((q) => { const o = new THREE.CanvasTexture(q); o.wrapS = o.wrapT = THREE.MirroredRepeatWrapping; o.anisotropy = 16; o.repeat.set(1 / wcm, 1 / hcm); o.offset.set(0.5, 0.5); return o; });
  t[0].colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhysicalMaterial({ map: t[0], bumpMap: t[1], bumpScale: 0.6, roughness: 0.5, envMapIntensity: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.45 });
}

/* ── the deck ─────────────────────────────────────────────────── */
export const DECK = { el: 52, w: 52, h: 38.5, plinthTop: 5.3, spindle: [-5.4, 0.3], pivot: [15, 10.4] };

/* a pressed record. The grooves are thousands of circular mirrors, so
   the lamp shows up as wedges that stay put while the record turns. */
function vinyl() {
  const n = 2048, c = document.createElement("canvas"); c.width = c.height = n;
  const g = c.getContext("2d"), I = g.createImageData(n, n);
  const radial = new Float32Array(n); let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) radial[i] = rnd();
  const bands = [0.43, 0.535, 0.655, 0.76, 0.865];
  const wedge = (a, c0, w) => { let d = Math.abs(((a - c0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return Math.exp(-(d * d) / (w * w)); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x - n / 2 + 0.5) / (n / 2), dy = (y - n / 2 + 0.5) / (n / 2), r = Math.hypot(dx, dy), q = (y * n + x) * 4;
    if (r > 1) continue;
    const a = Math.atan2(-dy, dx), i = Math.min(n - 1, Math.floor(r * n * 0.5));
    const gr = radial[i] * 0.6 + radial[Math.floor(i / 3)] * 0.4;
    const loud = 0.75 + 0.25 * Math.sin(r * 47) * Math.sin(r * 131 + 2);
    let hi = 0;
    for (const [c0, w, k] of [[2.15, 0.2, 1], [2.15, 0.5, 0.32], [2.15 - Math.PI, 0.17, 0.62], [2.15 - Math.PI, 0.46, 0.2], [0.35, 0.16, 0.24], [0.35 - Math.PI, 0.16, 0.2]]) hi += wedge(a, c0, w) * k;
    let v = 30 + hi * (74 + 80 * (gr - 0.35)) * loud + gr * 8;
    let gap = 0; for (const b of bands) gap = Math.max(gap, 1 - Math.min(1, Math.abs(r - b) / 0.0042));
    v = v * (1 - gap * 0.6) + gap * (34 + hi * 120) * 0.5;
    if (r < 0.375) v = 32 + hi * 58;                        // run-out
    if (r > 0.972) v = 34 + hi * 90 * (1 - (r - 0.972) * 22); // lead-in bead
    I.data[q] = v * 1.02; I.data[q + 1] = v; I.data[q + 2] = v * 0.99; I.data[q + 3] = 255;
  }
  g.putImageData(I, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}

async function deck() {
  const s = new THREE.Scene();
  s.add(ground(0.36));
  const wood = walnut(46, 36, 3);
  const rubber = plain("#141414", 0.9, 0.2);
  for (const x of [-18, 18]) for (const y of [-14, 13]) s.add(cylZ(2.2, 0.9, rubber, x, y, 0));
  s.add(mesh(rbox(44, 35, 4.4, 0.75, 8), wood, 0, 0, 0.8 + 2.2));
  const top = 5.2;
  const [px, py] = DECK.spindle;
  /* a machined well, then the platter standing in it */
  const alu = metal("#d9d8d5", 0.3), dark = plain("#0c0c0d", 0.8, 0.2);
  s.add(cylZ(15.55, 0.03, dark, px, py, top));
  s.add(lathe([[0, 1.5], [15.05, 1.5], [15.2, 1.44], [15.26, 1.3], [15.26, 0.98], [15.05, 0.9], [15.05, 0.82], [15.26, 0.74], [15.26, 0.35], [15.1, 0.2], [15.1, 0]], alu, px, py, top, 220));
  s.add(cylZ(14.95, 0.12, plain("#151515", 0.95, 0.15), px, py, top + 1.5));
  const rec = new THREE.Mesh(new THREE.CircleGeometry(14.7, 256), new THREE.MeshBasicMaterial({ map: vinyl() }));
  rec.position.set(px, py, top + 1.76);
  s.add(rec);
  s.add(cylZ(14.7, 0.13, plain("#0c0c0c", 0.35, 0.5), px, py, top + 1.62));
  /* tonearm mount */
  const [ax, ay] = DECK.pivot;
  const black = plain("#1b1b1d", 0.42, 0.6), steel = metal("#c9c8c5", 0.22);
  s.add(lathe([[0, 0.35], [3.15, 0.35], [3.35, 0.25], [3.4, 0]], black, ax, ay, top));
  s.add(lathe([[0, 0.9], [2.25, 0.9], [2.42, 0.78], [2.42, 0.3]], steel, ax, ay, top));
  s.add(lathe([[0, 2.4], [1.35, 2.4], [1.5, 2.25], [1.5, 0.8]], black, ax, ay, top));
  /* arm rest */
  const rest = [ax - 13.2 * Math.sin(0.314), ay - 13.2 * Math.cos(0.314)];
  s.add(cylZ(0.42, 2.1, steel, rest[0], rest[1], top), mesh(rbox(1.5, 0.55, 0.5, 0.15), black, rest[0], rest[1], top + 2.2));
  s.children[s.children.length - 1].rotation.z = -0.314;
  /* the dished seat the volume knob turns in */
  s.add(lathe([[0, 0.02], [2.3, 0.02], [2.45, 0.1], [2.6, 0]], steel, 17.2, -12.6, top));
  s.add(lathe([[0, 1.55], [1.62, 1.55], [1.76, 1.47], [1.82, 1.33], [1.82, 0]], metal("#d6d4d0", 0.3), 17.2, -12.6, top + 0.02));
  const kn = metal("#b9b7b2", 0.35);
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; s.add(cylZ(0.05, 1.15, kn, 17.2 + Math.cos(a) * 1.82, -12.6 + Math.sin(a) * 1.82, top + 0.1, 8)); }
  /* pilot lamp bezel */
  s.add(lathe([[0, 0.06], [0.3, 0.06], [0.42, 0.16], [0.5, 0]], steel, 12.2, -14.4, top));
  return render(s, { w: DECK.w, h: DECK.h, cx: 0, cy: 0, cz: 2.2 }, 34, { el: DECK.el, normalBias: 0.05, exposure: 1.02, feather: [0.07, 0.09] });
}

/* the arm on its own, straight down, pivot 8cm from the top edge */
async function deckArm() {
  const s = new THREE.Scene();
  const steel = metal("#dcdbd8", 0.2), black = plain("#1a1a1c", 0.4, 0.7), dk = metal("#8e8d8a", 0.3);
  const tube = mesh(new THREE.CylinderGeometry(0.36, 0.42, 20.4, 48), steel, 0, -10.2, 0);
  s.add(tube);
  s.add(mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.1, 48), dk, 0, -19.4, 0));
  /* gimbal and counterweight */
  s.add(mesh(rbox(2.3, 2.5, 1.5, 0.35), black, 0, 0, 0));
  const scr = metal("#cfcecb", 0.25);
  for (const x of [-1.18, 1.18]) { const o = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 32), scr, x, 0, 0); o.rotation.z = Math.PI / 2; s.add(o); }
  s.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 32), steel, 0, 3.2, 0));
  for (const [y, h, r] of [[4.2, 1.9, 1.25], [5.5, 0.5, 1.32]]) s.add(mesh(new THREE.CylinderGeometry(r, r, h, 64), y > 5 ? dk : black, 0, y, 0));
  for (let i = 0; i < 6; i++) s.add(mesh(new THREE.TorusGeometry(1.255, 0.03, 8, 64), dk, 0, 3.5 + i * 0.27, 0)), (s.children[s.children.length - 1].rotation.x = Math.PI / 2);
  /* headshell, cocked over by the offset angle */
  const h = new THREE.Group();
  h.position.set(0, -20, 0);
  h.rotation.z = -0.38;
  const sh = new THREE.Shape();
  sh.moveTo(-0.55, 0.3); sh.lineTo(0.55, 0.3); sh.lineTo(0.95, -1); sh.lineTo(0.95, -3.7); sh.quadraticCurveTo(0.95, -4, 0.65, -4); sh.lineTo(-0.65, -4); sh.quadraticCurveTo(-0.95, -4, -0.95, -3.7); sh.lineTo(-0.95, -1); sh.closePath();
  for (const x of [-0.45, 0.45]) sh.holes.push(at(rrect(0.24, 1.5, [0.11, 0.11, 0.11, 0.11], true), x, -2.4));
  h.add(plate(sh, 0.3, 0.06, black, 0.1));
  h.add(mesh(rbox(1.5, 2.3, 0.9, 0.12), plain("#b3401c", 0.45, 0.6), 0, -2.6, -0.45));
  for (const x of [-0.45, 0.45]) h.add(cylZ(0.24, 0.16, scr, x, -2.2, 0.36, 24));
  const lift = mesh(new THREE.TorusGeometry(1.0, 0.08, 10, 40, Math.PI * 0.6), steel, 0.95, -2.1, 0.25);
  lift.rotation.z = -1.75;
  h.add(lift);
  s.add(h);
  return render(s, { w: 8, h: 34, cx: 0, cy: -9 }, 30, { exposure: 1.02, normalBias: 0.03 });
}

/* one repeat of book cloth, flatly lit, to lay over the spines */
async function cloth() {
  const s = new THREE.Scene();
  s.add(mesh(new THREE.PlaneGeometry(12, 12), mat(tex(S.bookcloth(), 2), "#d8d8d8", 1.1, { envMapIntensity: 0.1 })));
  return render(s, { w: 2, h: 2 }, 100, { samples: 120, key: [-1.2, 0.9, 0.7], soft: 0.1, span: 9 });
}

/* ── the handheld ─────────────────────────────────────────────── */
/* measured from the middle of the shell, 9 x 14.8 */
export const GB = {
  w: 9, h: 14.8,
  lens: [0, 3.3, 7.7, 6.4], lcd: [0.1, 3.2, 5.4, 4.86],
  dpad: [-2.55, -2.35], a: [3.02, -1.75], b: [1.42, -2.5],
  sel: [-1.05, -5.05], start: [0.62, -5.05],
};
async function gbBody() {
  const s = new THREE.Scene();
  s.add(ground(0.4));
  const abs = grain(tex(S.moulded(), 2.6), "#bfbcb5", 0.2, { roughness: 0.6, envMapIntensity: 0.4 });
  const T = 2.4;
  const body = rrect(GB.w, GB.h, [0.5, 0.5, 2.1, 0.5]);
  const shell = rrect(GB.w, GB.h, [0.5, 0.5, 2.1, 0.5]);
  const [lx, ly, lw, lh] = GB.lens;
  shell.holes.push(at(rrect(lw + 0.05, lh + 0.05, [0.35, 0.35, 1.25, 0.35], true), lx, ly));
  shell.holes.push(at(new THREE.Path().absarc(0, 0, 1.52, 0, Math.PI * 2, false), ...GB.dpad));
  const tilt = 0.44;
  for (const k of ["a", "b"]) shell.holes.push(at(new THREE.Path().absarc(0, 0, 0.67, 0, Math.PI * 2, false), ...GB[k]));
  for (const k of ["sel", "start"]) shell.holes.push(at(rrect(1.2, 0.42, [0.2, 0.2, 0.2, 0.2], true), ...GB[k], tilt));
  /* speaker slots: too fine to cut with a rounded lip, so drawn as what
     one looks like from here, a dark cut, its lit far lip, its floor */
  for (let i = 0; i < 6; i++) {
    const x = 1.22 + i * 0.47, y = -5.98 + i * 0.23;
    const slot = (w, c, dx, dy, z) => {
      const o = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(at(rrect(w, 1.7, [w / 2 - 0.002, w / 2 - 0.002, w / 2 - 0.002, w / 2 - 0.002]), x + dx, y + dy, -0.46).getPoints()), 12), plain(c, 0.9, 0.12));
      o.position.z = T + z; s.add(o);
    };
    slot(0.17, "#e6e2da", 0.018, -0.016, 0.001);
    slot(0.15, "#26231f", 0, 0, 0.002);
    slot(0.07, "#4d4942", 0.03, -0.01, 0.003);
  }
  s.add(plate(body, 1.5, 0.12, abs, 0));
  s.add(mesh(new THREE.ExtrudeGeometry(shell, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.13, bevelOffset: -0.13, bevelSegments: 8, curveSegments: 48 }), abs, 0, 0, T - 0.62 - 0.16));
  s.add(plate(rrect(GB.w - 0.26, GB.h - 0.26, [0.4, 0.4, 2, 0.4]), 0.5, 0, abs, 1.05));
  /* the floor of the button wells and slots */
  const deep = plain("#3b3833", 0.9, 0.1);
  s.add(plate(rrect(GB.w - 0.4, GB.h - 0.4, [0.3, 0.3, 1.9, 0.3]), 0.1, 0, deep, 1.5));
  s.add(cylZ(1.6, 0.02, plain("#b5b2ab", 0.6, 0.3), ...GB.dpad, T - 0.32));
  /* a shallow slanted cradle round A and B */
  /* the two lines moulded round the top */
  const cut = plain("#8d877b", 0.9, 0.1);
  s.add(mesh(new THREE.PlaneGeometry(GB.w - 0.3, 0.045), cut, 0, GB.h / 2 - 0.62, T + 0.002));
  for (const x of [-3.72, 3.72]) s.add(mesh(new THREE.PlaneGeometry(0.045, 0.5), cut, x, GB.h / 2 - 0.37, T + 0.002));
  /* lens: smoked plastic, printed from behind, window left clear */
  const lens = rrect(lw, lh, [0.32, 0.32, 1.22, 0.32]);
  const glass = (plate(lens, 0.4, 0.05, new THREE.MeshPhysicalMaterial({ color: "#3f414b", roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.32 }), T - 0.36));
  glass.position.set(lx, ly, glass.position.z);
  s.add(glass);
  const [wx, wy, ww, wh] = GB.lcd;
  const z = T + 0.045;
  const ink = (c, w, h, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, envMapIntensity: 0.3 })); m.position.set(x, y, z); m.receiveShadow = true; s.add(m); };
  const top = ly + lh / 2 - 0.34;
  ink("#7a2347", lw - 0.7, 0.055, lx, top);
  ink("#2b2f78", lw - 0.7, 0.055, lx, top - 0.12);
  /* the window itself: dark edge, the panel sits below it */
  ink("#1d1e1c", ww + 0.16, wh + 0.16, wx, wy);
  /* battery lamp */
  s.add(cylZ(0.13, 0.03, plain("#2a0c0a", 0.4), -3.22, 4.1, z - 0.02));
  return render(s, { w: 11.4, h: 17.6, cx: 0, cy: -0.55 }, 78, { samples: 420, normalBias: 0.012, exposure: 1, key: [-0.7, 0.95, 1.0], keyPower: 2.0, fill: 1.0, span: 10.5, feather: [0.09, 0.07] });
}
const buttonScene = (build, frame) => async () => {
  const s = new THREE.Scene();
  build(s);
  return render(s, frame, 78, { normalBias: 0.01, exposure: 1.02, key: [-0.7, 0.95, 1.0] });
};
const gbDpad = buttonScene((s) => {
  const m = grain(tex(S.moulded(), 2), "#1b1c1e", 0.14, { roughness: 0.55, envMapIntensity: 0.6 });
  const a = 0.42, b = 1.26, r = 0.12, sh = new THREE.Shape();
  const pts = [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]];
  pts.forEach(([x, y], i) => {
    const [px, py] = pts[(i + 11) % 12], [nx, ny] = pts[(i + 1) % 12];
    const o = i % 3 === 2 ? 0.05 : r;
    const u = (qx, qy) => { const l = Math.hypot(qx - x, qy - y); return [x + ((qx - x) / l) * o, y + ((qy - y) / l) * o]; };
    const [p, q] = [u(px, py), u(nx, ny)];
    i ? sh.lineTo(...p) : sh.moveTo(...p);
    sh.quadraticCurveTo(x, y, ...q);
  });
  s.add(plate(sh, 0.55, 0.09, m, 0, 8));
  /* the thumb dish and the four ridges */
  const d = plain("#1d1e20", 0.55, 0.6);
  s.add(lathe([[0, -0.06], [0.2, -0.045], [0.34, 0], [0.38, 0.004]], d, 0, 0, 0.552));
  for (let q = 0; q < 4; q++) for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.rotation.z = (q * Math.PI) / 2;
    g.add(mesh(rbox(0.5, 0.055, 0.05, 0.02), m, 0, 0.74 + i * 0.15, 0.555));
    s.add(g);
  }
}, { w: 2.8, h: 2.8 });
const gbButton = buttonScene((s) => {
  const m = new THREE.MeshPhysicalMaterial({ color: "#8a1d49", roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.6 });
  s.add(lathe([[0, 0.4], [0.2, 0.402], [0.4, 0.42], [0.5, 0.425], [0.58, 0.39], [0.625, 0.3], [0.63, 0]], m, 0, 0, 0));
}, { w: 1.4, h: 1.4 });
const gbPill = buttonScene((s) => {
  s.add(plate(rrect(1.12, 0.34, [0.169, 0.169, 0.169, 0.169]), 0.34, 0.12, plain("#7e7f86", 0.6, 0.45), 0, 8));
}, { w: 1.3, h: 0.52 });

/* ── the open book ────────────────────────────────────────────── */
export const BOOK = { w: 31, h: 20.6 };
async function book() {
  const s = new THREE.Scene();
  s.add(ground(0.36));
  const cloth = mat(tex(S.bookcloth(), 3.4), "#3a5a4e", 0.7, { envMapIntensity: 0.25 });
  const P = 14, H = 19.4; // page
  /* boards, lying nearly flat with a hollow at the spine */
  for (const q of [-1, 1]) s.add(mesh(rbox(P + 0.35, H + 0.8, 0.3, 0.1), cloth, q * (P / 2 + 0.5), 0, 0.15));
  s.add(mesh(rbox(1.6, H + 0.8, 0.16, 0.08), cloth, 0, 0, 0.09));
  const profile = (u, k) => 0.34 + k * (2.3 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, 0.42) * 0.93)), 0.9) * (1 - u * 0.42) + 0.75 * Math.pow(u, 0.3) * (1 - u * 0.15));
  const grain = tex(S.fibreboard(), 5);
  const paper = new THREE.MeshStandardMaterial({ color: "#dcd6ca", roughness: 0.96, envMapIntensity: 0.15, normalMap: grain.normal, normalScale: new THREE.Vector2(0.035, 0.035), side: THREE.DoubleSide });
  const edge = (i) => new THREE.MeshStandardMaterial({ color: i % 2 ? "#a99b80" : "#d8ccb4", roughness: 1, envMapIntensity: 0.1, side: THREE.DoubleSide });
  const leaf = (q, k, grow, m, dy = 0) => {
    const g = new THREE.PlaneGeometry(1, H, 140, 1), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5;
      p.setXYZ(i, q * (0.0 + u * (P + grow - 0.35)), p.getY(i) + dy, profile(u, k));
      uv.setXY(i, p.getX(i), p.getY(i));
    }
    g.computeVertexNormals();
    if (q < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 2]] = [ix[i + 2], ix[i]]; g.computeVertexNormals(); }
    return mesh(g, m);
  };
  let r = 5; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (const q of [-1, 1]) {
    for (let i = 0; i < 15; i++) s.add(leaf(q, 0.25 + i * 0.05, 0.62 - i * 0.04 + rnd() * 0.035, edge(i), (rnd() - 0.5) * 0.03));
    s.add(leaf(q, 1, 0, paper));
  }
  /* the ribbon, lying in the gutter and out over the foot */
  const silk = new THREE.MeshStandardMaterial({ color: "#74181d", roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  const rb = new THREE.PlaneGeometry(0.55, 6.2, 6, 60), rp = rb.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const t = 0.5 - rp.getY(i) / 6.2, y = -H / 2 + 4.4 - t * 6.2, x0 = 0.75 + t * 1.5 + Math.sin(t * 3.4) * 0.3;
    const over = Math.max(0, -H / 2 - y);
    const u = Math.min(1, Math.max(0, (x0 + rp.getX(i)) / P));
    rp.setXYZ(i, x0 + rp.getX(i), y, Math.max(0.36, profile(u, 1) + 0.05 - over * over * 1.1 + (over ? Math.sin(over * 3) * 0.06 : 0)));
  }
  rb.computeVertexNormals();
  s.add(mesh(rb, silk));
  return render(s, { w: 33, h: 24, cx: 0, cy: -0.6 }, 46, { normalBias: 0.03, exposure: 1.0, key: [-1.3, 0.75, 1.0], soft: 0.3, keyPower: 1.9, fill: 0.95, span: 21, feather: [0.05, 0.07] });
}

/* ── card stock for the ticket, 20 x 8.6 ──────────────────────── */
export const TICKET = { w: 20, h: 8.6, tear: 15.2 };
async function ticket() {
  const s = new THREE.Scene();
  const { w, h, tear } = TICKET;
  const x0 = tear - w / 2, n = 0.42, r = 0.16;
  const sh = new THREE.Shape();
  let q = 3; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647 - 0.5);
  /* cut on a guillotine, so straight, but torn off a roll at each end */
  const tooth = (x, y1, y2) => { const N = 46; for (let i = 0; i <= N; i++) { const y = y1 + ((y2 - y1) * i) / N; sh.lineTo(x + (i % 2 ? 0.045 : -0.03) + rnd() * 0.035, y); } };
  sh.moveTo(-w / 2 + r, h / 2);
  sh.lineTo(x0 - n, h / 2); sh.absarc(x0, h / 2, n, Math.PI, 0, false);
  sh.lineTo(w / 2, h / 2);
  tooth(w / 2, h / 2, -h / 2);
  sh.lineTo(x0 + n, -h / 2); sh.absarc(x0, -h / 2, n, 0, Math.PI, false);
  sh.lineTo(-w / 2, -h / 2);
  tooth(-w / 2, -h / 2, h / 2);
  /* the perforation is real holes */
  for (let i = 0; i < 19; i++) { const y = -h / 2 + 0.85 + (i * (h - 1.7)) / 18; sh.holes.push(at(new THREE.Path().absarc(0, 0, 0.062, 0, Math.PI * 2, false), x0, y)); }
  const f2 = tex(S.moulded(), 4);
  const m = new THREE.MeshStandardMaterial({ color: "#d3d1cc", roughness: 0.94, envMapIntensity: 0.12, normalMap: f2.normal, normalScale: new THREE.Vector2(0.24, 0.24) });
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 20 });
  const o = mesh(g, m);
  s.add(o);
  return render(s, { w: 20.4, h: 9 }, 76, { normalBias: 0.004, exposure: 1, key: [-1.1, 0.8, 0.6], keyPower: 2.4, fill: 0.95, span: 12, samples: 260 });
}

/* ── a walnut ledge, for the books and for the records ────────── */
export const LEDGE = { w: 78, front: 2.4 };
async function ledge() {
  const s = new THREE.Scene();
  const w = 76;
  const wood = walnut(80, 20, 8, 1.06, 0.25);
  s.add(mesh(rbox(w, 2.4, 14, 0.22, 6), wood, 0, 0, 7));
  const wall = mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ color: "#50382a", opacity: 0.4 }), 0, 0, 0);
  s.add(wall);
  return render(s, { w: 82, h: 21, cx: 0, cy: -6, cz: 7 }, 22, { el: 98, feather: [0.05, 0.25], key: [-0.35, 1.05, 0.8], soft: 0.5, span: 44, normalBias: 0.05, exposure: 1.05 });
}

const ALL = {
  deck, "deck-arm": deckArm, cloth,
  "gb-body": gbBody, "gb-dpad": gbDpad, "gb-button": gbButton, "gb-pill": gbPill,
  book, ticket, ledge,
};
window.bakeNames = Object.keys(ALL);
window.bake = (n) => ALL[n]();
