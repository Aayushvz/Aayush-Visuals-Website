import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { pacer } from "@/lib/three/warm";
import { makeLabels, type Label, type Labels } from "./labels";
import * as T from "./textures";

/*
  Five boxes, each built the way that kind of box is really made.

    music       a record case: pebbled vinyl over ply, nickel corners
    books       a clothbound volume lying down, spine out, foil lettered
    movies      a fibre film-shipping case with webbing straps
    games       a moulded ABS case, two shells and a parting line
    playground  a steel tool chest in red enamel, one long drawer

  Units: about 1 = 13cm. Every box stands on y = 0 with its front at +z.
*/

export interface Box {
  group: THREE.Group;
  w: number;
  h: number;
  d: number;
  /** what this box can see above and below it, for occlusion */
  occ: Occluders;
}

export interface Occluders {
  uAbove: { value: THREE.Matrix4 };
  uAboveBox: { value: THREE.Vector4 }; // half w, half d, underside y, strength
  uBelow: { value: THREE.Matrix4 };
  uBelowBox: { value: THREE.Vector4 }; // half w, half d, top y, strength
}

const makeOcc = (): Occluders => ({
  uAbove: { value: new THREE.Matrix4() },
  uAboveBox: { value: new THREE.Vector4(1, 1, 99, 0) },
  uBelow: { value: new THREE.Matrix4() },
  uBelowBox: { value: new THREE.Vector4(1, 1, -99, 0) },
});

/* ── geometry ──────────────────────────────────────────────────── */

const geoCache = new Map<string, THREE.BufferGeometry>();

/** rounded box whose uvs are in world units, so textures never stretch */
function rbox(w: number, h: number, d: number, r: number, seg = 3) {
  const key = [w, h, d, r, seg].join();
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const per = p.count / 6;
  for (let i = 0; i < p.count; i++) {
    const s = Math.floor(i / per);
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    if (s < 2) uv.setXY(i, s === 0 ? -z : z, y);
    else if (s < 4) uv.setXY(i, x, s === 2 ? -z : z);
    else uv.setXY(i, s === 4 ? x : -x, y);
  }
  geoCache.set(key, g);
  return g;
}

function plane(w: number, h: number) {
  return new THREE.PlaneGeometry(w, h);
}

/* ── materials ─────────────────────────────────────────────────── */

interface Finish {
  occ: Occluders;
  /** what shows where the edges have been handled */
  wear?: { color: string; amount: number; map: THREE.Texture };
}

/*
  Two things a stock material will not do: darken where another box
  presses against it, and show the wear a real edge collects. Both are a
  few lines spliced into three's own shader, so everything else about
  the material stays physically based.
*/
function finish<M extends THREE.MeshStandardMaterial>(m: M, f: Finish): M {
  const wear = f.wear;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, f.occ);
    if (wear) {
      sh.uniforms.uWearMap = { value: wear.map };
      sh.uniforms.uWearColor = { value: new THREE.Color(wear.color) };
      sh.uniforms.uWearAmt = { value: wear.amount };
    }
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;\nvarying vec3 vON;\nvarying vec3 vOP;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvON = objectNormal;\nvOP = transformed;"
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWP; varying vec3 vON; varying vec3 vOP;
        uniform mat4 uAbove, uBelow; uniform vec4 uAboveBox, uBelowBox;
        ${wear ? "uniform sampler2D uWearMap; uniform vec3 uWearColor; uniform float uWearAmt;" : ""}
        float rectD(vec2 p, vec2 h){ vec2 q = abs(p) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
        float stackAO(){
          float o = 1.0;
          float ga = uAboveBox.z - vWP.y;
          if (ga > -0.02) {
            vec3 a = (uAbove * vec4(vWP, 1.0)).xyz;
            float d = max(rectD(a.xz, uAboveBox.xy), 0.0);
            o *= 1.0 - uAboveBox.w * exp(-d * 7.0) * exp(-max(ga, 0.0) * 9.0);
          }
          float gb = vWP.y - uBelowBox.z;
          if (gb > -0.02) {
            vec3 b = (uBelow * vec4(vWP, 1.0)).xyz;
            float d = max(rectD(b.xz, uBelowBox.xy), 0.0);
            o *= 1.0 - uBelowBox.w * exp(-d * 5.0) * exp(-max(gb, 0.0) * 13.0);
          }
          return o;
        }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        ${
          wear
            ? `{
          vec3 an = abs(normalize(vON));
          float edge = 1.0 - smoothstep(0.86, 0.995, max(an.x, max(an.y, an.z)));
          vec4 wm = texture2D(uWearMap, vec2(vOP.x * 0.62 + vOP.z * 0.47, vOP.y * 0.9 + vOP.z * 0.53));
          float k = clamp(edge * smoothstep(0.35, 0.85, wm.r * 0.6 + wm.g * 0.5) * uWearAmt, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uWearColor, k);
        }`
            : ""
        }`
      )
      .replace(
        "#include <aomap_fragment>",
        `#include <aomap_fragment>
        float sAO = stackAO();
        reflectedLight.indirectDiffuse *= sAO;
        reflectedLight.indirectSpecular *= sAO;
        reflectedLight.directDiffuse *= mix(1.0, sAO, 0.6);
        reflectedLight.directSpecular *= mix(1.0, sAO, 0.6);`
      );
  };
  m.customProgramCacheKey = () => (wear ? "stack-wear" : "stack");
  return m;
}

export interface Kit {
  labels: Labels;
  tolex: T.Surface;
  cloth: T.Surface;
  fibre: T.Surface;
  abs: T.Surface;
  enamel: T.Surface;
  web: T.Surface;
  pages: T.Surface;
  handling: THREE.Texture;
}

export async function makeKit(): Promise<Kit> {
  const [labels, t] = await Promise.all([makeLabels(), T.allSurfaces()]);
  return {
    labels,
    tolex: t.tolex,
    cloth: t.bookcloth,
    fibre: t.fibreboard,
    abs: t.moulded,
    enamel: t.enamel,
    web: t.webbing,
    pages: t.pageEdges,
    handling: t.handling,
  };
}
type StdOpts = THREE.MeshStandardMaterialParameters;

const surf = (s: T.Surface, color: string, normal: number, extra: StdOpts = {}): StdOpts => ({
  color,
  map: s.tone,
  normalMap: s.normal,
  normalScale: new THREE.Vector2(normal, normal),
  roughnessMap: s.rough,
  roughness: 1,
  ...extra,
});

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}

/** lettering as a skin a hair above the surface */
function decal(l: Label, width: number, occ: Occluders, p: StdOpts & { clearcoat?: number }) {
  const m = finish(
    new THREE.MeshPhysicalMaterial({
      map: l.map,
      normalMap: l.normal,
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      ...p,
    }),
    { occ }
  );
  const o = new THREE.Mesh(plane(width, width / l.aspect), m);
  o.receiveShadow = true;
  o.renderOrder = 2;
  return o;
}

const nickel = (occ: Occluders, rough = 0.26, color = "#cfccc6") =>
  finish(new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 1.3 }), { occ });

/** a shallow domed rivet */
const rivetGeo = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
function rivet(m: THREE.Material, r: number, x: number, y: number, z: number, face: "z" | "y" | "x" | "-x") {
  const o = mesh(rivetGeo, m, x, y, z);
  o.scale.set(r, r * 0.45, r);
  if (face === "z") o.rotation.x = Math.PI / 2;
  if (face === "x") o.rotation.z = -Math.PI / 2;
  if (face === "-x") o.rotation.z = Math.PI / 2;
  o.castShadow = false;
  return o;
}

/* A box is hundreds of small parts, and it is made while someone scrolls
   towards it. Each `yield` is a place where the making may be put down for a
   frame (makeBoxes) */
type Making = Generator<void, Box>;

/* ── 0 · MUSIC ─────────────────────────────────────────────────── */
function* music(k: Kit): Making {
  const [w, h, d] = [3.02, 0.72, 1.8];
  const occ = makeOcc();
  const g = new THREE.Group();
  const vinyl = finish(new THREE.MeshStandardMaterial(surf(k.tolex, "#26262a", 0.85, { roughness: 0.72 })), {
    occ,
    wear: { color: "#4a4744", amount: 0.5, map: k.handling },
  });
  const metal = nickel(occ, 0.3);
  const metalDark = nickel(occ, 0.42, "#8f8c88");
  const seam = 0.47;

  yield;
  g.add(mesh(rbox(w, seam, d, 0.055), vinyl, 0, seam / 2, 0));
  yield;
  g.add(mesh(rbox(w, h - seam, d, 0.055), vinyl, 0, (h + seam) / 2, 0));
  /* the aluminium valance where lid meets body */
  yield;
  g.add(mesh(rbox(w + 0.022, 0.034, d + 0.022, 0.008, 2), metal, 0, seam - 0.004, 0));
  yield;
  g.add(mesh(rbox(w + 0.026, 0.006, d + 0.026, 0.002, 1), metalDark, 0, seam - 0.002, 0));

  /* pressed corners, three rivets each */
  const c = 0.19;
  const o = 0.012;
  yield;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (const sy of [0, 1]) {
        const x = sx * (w / 2 - c / 2 + o);
        const z = sz * (d / 2 - c / 2 + o);
        const y = sy ? h - c / 2 + o : c / 2 - o * 0.3;
        g.add(mesh(rbox(c, c, c, 0.066, 5), metal, x, y, z));
        g.add(rivet(metalDark, 0.014, x - sx * 0.052, y + (sy ? -0.05 : 0.05), sz * (d / 2 + o), sz > 0 ? "z" : "y"));
        if (sy) g.add(rivet(metalDark, 0.014, x - sx * 0.052, h + o, z - sz * 0.052, "y"));
        g.add(rivet(metalDark, 0.014, sx * (w / 2 + o), y + (sy ? -0.05 : 0.05), z - sz * 0.052, sx > 0 ? "x" : "-x"));
      }

  /* two draw latches across the seam */
  yield;
  for (const x of [-0.98, 0.98]) {
    const l = new THREE.Group();
    l.position.set(x, seam, d / 2);
    l.add(mesh(rbox(0.26, 0.15, 0.02, 0.012), metal, 0, -0.1, 0.012));
    l.add(mesh(rbox(0.2, 0.085, 0.02, 0.012), metal, 0, 0.078, 0.012));
    l.add(mesh(rbox(0.15, 0.2, 0.03, 0.014), metal, 0, -0.052, 0.034));
    l.add(mesh(rbox(0.11, 0.034, 0.042, 0.012), metalDark, 0, 0.06, 0.03));
    l.add(mesh(rbox(0.09, 0.022, 0.02, 0.01), metalDark, 0, -0.135, 0.052));
    for (const s of [-1, 1]) l.add(rivet(metalDark, 0.012, s * 0.1, -0.1, 0.023, "z"));
    g.add(l);
  }

  /* a moulded strap handle on the lid */
  const rubber = finish(new THREE.MeshStandardMaterial({ color: "#1b1b1d", roughness: 0.62 }), { occ });
  const pts = [
    [-0.46, 0.03],
    [-0.4, 0.075],
    [-0.27, 0.115],
    [0, 0.128],
    [0.27, 0.115],
    [0.4, 0.075],
    [0.46, 0.03],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const path = new THREE.CatmullRomCurve3(pts);
  const s = new THREE.Shape();
  const [hw, hh] = [0.028, 0.088];
  s.moveTo(-hw + 0.02, -hh);
  s.lineTo(hw - 0.02, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + 0.02);
  s.lineTo(hw, hh - 0.02);
  s.quadraticCurveTo(hw, hh, hw - 0.02, hh);
  s.lineTo(-hw + 0.02, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - 0.02);
  s.lineTo(-hw, -hh + 0.02);
  s.quadraticCurveTo(-hw, -hh, -hw + 0.02, -hh);
  const strap = mesh(new THREE.ExtrudeGeometry(s, { steps: 40, extrudePath: path, curveSegments: 6 }), rubber, 0, h, 0);
  yield;
  g.add(strap);
  yield;
  for (const x of [-0.5, 0.5]) {
    g.add(mesh(rbox(0.2, 0.05, 0.23, 0.02), metal, x, h + 0.02, 0));
    for (const z of [-0.07, 0.07]) g.add(rivet(metalDark, 0.016, x + Math.sign(x) * 0.055, h + 0.045, z, "y"));
  }

  const t = decal(k.labels.music, 1.24, occ, { color: "#f6f3ec", metalness: 1, roughness: 0.3, normalScale: new THREE.Vector2(1.3, 1.3), envMapIntensity: 1.7 });
  t.position.set(0, seam / 2 - 0.004, d / 2 + 0.003);
  yield;
  g.add(t);
  return { group: g, w, h, d, occ };
}

/* ── 1 · BOOKS ─────────────────────────────────────────────────── */

/** a patch of the rounded spine: x across, t from tail to head */
function spinePatch(w: number, h: number, bulge: number, t0: number, t1: number, unitUV: boolean) {
  const g = new THREE.PlaneGeometry(w, 1, 1, 28);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const t = t0 + (p.getY(i) + 0.5) * (t1 - t0);
    const z = bulge * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.62);
    p.setXYZ(i, p.getX(i), t * h, z);
    if (unitUV) uv.setXY(i, p.getX(i), t * h + z * 0.6);
  }
  g.computeVertexNormals();
  return g;
}

function* books(k: Kit): Making {
  const [w, h, d] = [2.94, 0.64, 1.84];
  const occ = makeOcc();
  const g = new THREE.Group();
  const wear = { color: "#6f8a76", amount: 0.75, map: k.handling };
  const cloth = finish(new THREE.MeshStandardMaterial(surf(k.cloth, "#28503f", 0.75)), { occ, wear });
  const clothSpine = finish(new THREE.MeshStandardMaterial(surf(k.cloth, "#28503f", 0.75, { side: THREE.DoubleSide })), { occ });
  const paper = finish(new THREE.MeshStandardMaterial(surf(k.pages, "#f3e8d0", 0.9)), { occ });
  const b = 0.062; // board thickness

  yield;
  g.add(mesh(rbox(w, b, d - 0.08, 0.02), cloth, 0, b / 2, -0.04));
  yield;
  g.add(mesh(rbox(w, b, d - 0.08, 0.02), cloth, 0, h - b / 2, -0.04));
  /* the block sits back from the boards on three sides */
  yield;
  g.add(mesh(rbox(w - 0.12, h - b * 2, d - 0.14, 0.012, 2), paper, 0, h / 2, -0.01));

  /* spine: cloth over a hollow back, standing a little proud of the joint */
  const spine = mesh(spinePatch(w, h, 0.085, 0, 1, true), clothSpine, 0, 0, d / 2 - 0.085);
  yield;
  g.add(spine);
  const capShape = new THREE.Shape();
  yield;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const z = 0.085 * Math.pow(Math.sin(Math.PI * t), 0.62);
    if (i === 0) capShape.moveTo(z, t * h);
    else capShape.lineTo(z, t * h);
  }
  capShape.lineTo(-0.03, h);
  capShape.lineTo(-0.03, 0);
  const cap = new THREE.ShapeGeometry(capShape);
  yield;
  for (const sx of [-1, 1]) {
    const c = mesh(cap, clothSpine, sx * (w / 2), 0, d / 2 - 0.085);
    c.rotation.y = -Math.PI / 2;
    g.add(c);
  }
  /* head and tail bands, striped silk in green and cream */
  const band = finish(new THREE.MeshStandardMaterial({ color: "#c9b48a", roughness: 0.9 }), { occ });
  yield;
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.03, h - b * 2 - 0.04, 0.05, 0.014), band, sx * (w / 2 - 0.05), h / 2, d / 2 - 0.115));

  /* foil: thin rules near each end, the title between them */
  const foil: StdOpts = { color: "#f0c56a", metalness: 1, roughness: 0.34, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 1.7 };
  const wrap = (l: Label, cx: number, across: number, t0: number, t1: number, turn: boolean) => {
    const m = decal(l, 1, occ, foil);
    const geo = spinePatch(across, h, 0.088, t0, t1, false);
    if (turn) {
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
    }
    m.geometry = geo;
    m.position.set(cx, 0, d / 2 - 0.0845);
    g.add(m);
  };
  const tw = 1.86;
  const th = tw / k.labels.books.aspect / h;
  wrap(k.labels.books, 0, tw, 0.5 - th / 2, 0.5 + th / 2, false);
  yield;
  for (const x of [-1.24, 1.24]) wrap(k.labels.rules, x, 0.062, 0.03, 0.97, true);
  yield;
  for (const x of [-1.02, 1.02]) wrap(k.labels.rules, x, 0.03, 0.03, 0.97, true);

  /* the ribbon marker, hanging out of the tail */
  const silk = finish(new THREE.MeshStandardMaterial({ color: "#8f1f26", roughness: 0.55, side: THREE.DoubleSide }), { occ });
  const rb = new THREE.PlaneGeometry(0.1, 1, 1, 18);
  const rp = rb.attributes.position;
  yield;
  for (let i = 0; i < rp.count; i++) {
    const t = 0.5 - rp.getY(i);
    const a = Math.min(1, t * 2.4);
    const fall = Math.max(0, t - 0.36);
    rp.setXYZ(i, w / 2 - 0.16 + a * 0.19 + Math.sin(t * 5) * 0.012, h * 0.42 - fall * 0.52 + (fall ? 0 : 0), 0.3 + rp.getX(i) + t * 0.05);
  }
  rb.computeVertexNormals();
  yield;
  g.add(mesh(rb, silk));
  return { group: g, w, h, d, occ };
}

/* ── 2 · MOVIES ────────────────────────────────────────────────── */
function* movies(k: Kit): Making {
  const [w, h, d] = [3.14, 0.7, 1.88];
  const occ = makeOcc();
  const g = new THREE.Group();
  const wear = { color: "#cf9a72", amount: 0.95, map: k.handling };
  const board = finish(new THREE.MeshStandardMaterial(surf(k.fibre, "#9c4d2c", 0.5, { roughness: 0.82 })), { occ, wear });
  const boardLow = finish(new THREE.MeshStandardMaterial(surf(k.fibre, "#84401f", 0.5, { roughness: 0.86 })), { occ, wear });
  const tin = nickel(occ, 0.46, "#a9a49b");
  const tinDark = nickel(occ, 0.5, "#7b766e");
  const lid = 0.52;

  /* a telescoping case: the lid slides down over the base */
  yield;
  g.add(mesh(rbox(w - 0.05, h - 0.1, d - 0.05, 0.03), boardLow, 0, (h - 0.1) / 2, 0));
  yield;
  g.add(mesh(rbox(w, lid, d, 0.034), board, 0, h - lid / 2, 0));

  /* tinplate corners folded over the lid */
  const c = 0.24;
  yield;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = sx * (w / 2 - c / 2 + 0.008);
      const z = sz * (d / 2 - c / 2 + 0.008);
      g.add(mesh(rbox(c, c, c, 0.036, 4), tin, x, h - c / 2 + 0.008, z));
      const f = sz * (d / 2 + 0.008);
      if (sz > 0) {
        g.add(rivet(tinDark, 0.016, x - sx * 0.07, h - 0.17, f, "z"));
        g.add(rivet(tinDark, 0.016, x + sx * 0.055, h - 0.17, f, "z"));
        g.add(rivet(tinDark, 0.016, x - sx * 0.07, h - 0.06, f, "z"));
      }
      g.add(rivet(tinDark, 0.016, x - sx * 0.07, h + 0.008, z - sz * 0.07, "y"));
      g.add(rivet(tinDark, 0.016, sx * (w / 2 + 0.008), h - 0.17, z - sz * 0.07, sx > 0 ? "x" : "-x"));
    }

  /* two webbing straps, right round the case, each with a roller buckle */
  const web = finish(new THREE.MeshStandardMaterial(surf(k.web, "#c2b08a", 1)), { occ });
  const sw = 0.17;
  const t = 0.02;
  yield;
  for (const sx of [-1, 1]) {
    const x = sx * 0.98;
    g.add(mesh(rbox(sw, h + t * 1.6, t, 0.007, 2), web, x, h / 2, d / 2 + t / 2));
    g.add(mesh(rbox(sw, h + t * 1.6, t, 0.007, 2), web, x, h / 2, -d / 2 - t / 2));
    g.add(mesh(rbox(sw, t, d + t * 2, 0.007, 2), web, x, h + t / 2, 0));
    const b = new THREE.Group();
    b.position.set(x, h * 0.5, d / 2 + t);
    const bw = 0.25;
    const bh = 0.19;
    for (const y of [-1, 1]) b.add(mesh(rbox(bw, 0.03, 0.034, 0.014), tin, 0, (y * bh) / 2, 0.014));
    for (const q of [-1, 1]) b.add(mesh(rbox(0.028, bh + 0.03, 0.034, 0.014), tin, (q * bw) / 2, 0, 0.014));
    b.add(mesh(rbox(0.02, bh * 0.98, 0.018, 0.008), tinDark, 0, 0.004, 0.034));
    /* the free end, tucked through and lying over the front */
    b.add(mesh(rbox(sw * 0.98, 0.25, t, 0.007, 2), web, 0, -0.13, 0.011));
    b.add(mesh(rbox(sw + 0.03, 0.045, t * 1.6, 0.01, 2), web, 0, -0.16, 0.02));
    g.add(b);
  }

  const l = decal(k.labels.movies, 1.5, occ, { color: "#efe6d6", roughness: 0.92, normalScale: new THREE.Vector2(0.5, 0.5) });
  l.position.set(0, h - lid / 2 - 0.006, d / 2 + 0.003);
  yield;
  g.add(l);
  return { group: g, w, h, d, occ };
}

/* ── 3 · GAMES ─────────────────────────────────────────────────── */
function* games(k: Kit): Making {
  const [w, h, d] = [3.2, 0.64, 1.92];
  const occ = makeOcc();
  const g = new THREE.Group();
  const plastic = finish(new THREE.MeshStandardMaterial(surf(k.abs, "#234aa6", 0.2, { roughness: 0.5 })), {
    occ,
    wear: { color: "#6b88cc", amount: 0.3, map: k.handling },
  });
  const deep = finish(new THREE.MeshStandardMaterial(surf(k.abs, "#17357e", 0.2, { roughness: 0.6 })), { occ });
  const gap = finish(new THREE.MeshStandardMaterial({ color: "#0a1838", roughness: 0.9 }), { occ });
  const split = 0.3;

  yield;
  g.add(mesh(rbox(w, split, d, 0.05, 4), plastic, 0, split / 2, 0));
  yield;
  g.add(mesh(rbox(w, h - split - 0.014, d, 0.05, 4), plastic, 0, (h + split + 0.014) / 2, 0));
  /* a tongue closes the joint to a hairline: the shells roll in to it,
     they do not stand apart */
  yield;
  g.add(mesh(rbox(w - 0.022, 0.13, d - 0.022, 0.07, 4), deep, 0, split + 0.007, 0));
  yield;
  g.add(mesh(rbox(w - 0.016, 0.01, d - 0.016, 0.004, 1), gap, 0, split + 0.007, 0));

  /* a recessed bay for the name, like the label well on a cartridge */
  const bay = 1.5;
  const bx = -0.62;
  yield;
  g.add(mesh(rbox(bay, 0.4, 0.02, 0.05, 4), plastic, bx, h / 2, d / 2 - 0.001));
  yield;
  g.add(mesh(rbox(bay - 0.06, 0.34, 0.012, 0.04, 4), deep, bx, h / 2, d / 2 + 0.0045));

  /* thumb ribs */
  yield;
  for (let i = 0; i < 9; i++) g.add(mesh(rbox(0.042, 0.42, 0.05, 0.02, 3), plastic, 0.72 + i * 0.086, h / 2, d / 2 + 0.004));

  /* a cartridge slot in each side, with its dust door */
  yield;
  for (const sx of [-1, 1]) {
    g.add(mesh(rbox(0.012, 0.2, 1.06, 0.006, 2), plastic, sx * (w / 2 + 0.001), h / 2 + 0.0, 0));
    g.add(mesh(rbox(0.012, 0.13, 0.98, 0.006, 2), gap, sx * (w / 2 + 0.004), h / 2, 0));
    g.add(mesh(rbox(0.012, 0.105, 0.95, 0.006, 2), deep, sx * (w / 2 + 0.0055), h / 2 + 0.006, 0));
  }

  const l = decal(k.labels.games, 1.12, occ, { color: "#f4f2ea", roughness: 0.55, normalScale: new THREE.Vector2(0.7, 0.7) });
  l.position.set(bx, h / 2, d / 2 + 0.0135);
  yield;
  g.add(l);
  return { group: g, w, h, d, occ };
}

/* ── 4 · PLAYGROUND ────────────────────────────────────────────── */
function* playground(k: Kit): Making {
  const [w, h, d] = [3.36, 0.8, 1.98];
  const occ = makeOcc();
  const g = new THREE.Group();
  const paint = (color: string) =>
    finish(
      new THREE.MeshPhysicalMaterial({
        ...surf(k.enamel, color, 0.14, { roughness: 0.62 }),
        clearcoat: 0.85,
        clearcoatRoughness: 0.2,
        clearcoatNormalMap: k.enamel.normal,
        clearcoatNormalScale: new THREE.Vector2(0.13, 0.13),
      }),
      { occ, wear: { color: "#5b2320", amount: 0.55, map: k.handling } }
    );
  const red = paint("#a81a1a");
  const redFace = paint("#b01c1b");
  const alu = nickel(occ, 0.34, "#d6d4cf");
  const steel = nickel(occ, 0.28);
  const dark = finish(new THREE.MeshStandardMaterial({ color: "#161414", roughness: 0.75 }), { occ });

  yield;
  g.add(mesh(rbox(w - 0.1, 0.07, d - 0.1, 0.02), dark, 0, 0.035, 0)); // rubber foot
  yield;
  g.add(mesh(rbox(w, h - 0.05, d, 0.05, 4), red, 0, (h + 0.05) / 2, 0));

  /* the drawer: a dark reveal, then its front standing in it */
  const dw = 3.12;
  const dh = 0.54;
  const dy = 0.4;
  yield;
  g.add(mesh(rbox(dw + 0.03, dh + 0.03, 0.014, 0.012, 2), dark, 0, dy, d / 2 - 0.001));
  yield;
  g.add(mesh(rbox(dw, dh, 0.05, 0.016), redFace, 0, dy, d / 2 + 0.01));
  /* full-width extruded pull along the top of the drawer */
  const pullY = dy + dh / 2 - 0.045;
  yield;
  g.add(mesh(rbox(dw, 0.085, 0.045, 0.01), alu, 0, pullY, d / 2 + 0.045));
  yield;
  g.add(mesh(rbox(dw, 0.02, 0.085, 0.009), alu, 0, pullY + 0.034, d / 2 + 0.055));
  yield;
  g.add(mesh(rbox(dw - 0.02, 0.008, 0.05, 0.003, 1), dark, 0, pullY - 0.02, d / 2 + 0.046));

  /* tubular key lock */
  const lock = new THREE.Group();
  lock.position.set(1.32, dy - 0.055, d / 2 + 0.035);
  const cyl = (r: number, t: number, m: THREE.Material, z: number) => {
    const c = mesh(new THREE.CylinderGeometry(r, r, t, 36), m, 0, 0, z);
    c.rotation.x = Math.PI / 2;
    return c;
  };
  lock.add(cyl(0.062, 0.022, steel, 0.008), cyl(0.044, 0.02, alu, 0.014), cyl(0.026, 0.012, dark, 0.02), cyl(0.014, 0.014, steel, 0.021));
  yield;
  g.add(lock);

  /* chrome drop handles on both ends */
  yield;
  for (const sx of [-1, 1]) {
    for (const z of [-0.4, 0.4]) {
      g.add(mesh(rbox(0.03, 0.16, 0.13, 0.014), steel, sx * (w / 2 + 0.012), 0.5, z));
      g.add(rivet(alu, 0.018, sx * (w / 2 + 0.027), 0.54, z, sx > 0 ? "x" : "-x"));
    }
    const bar = new THREE.CatmullRomCurve3(
      [
        [0.03, 0.47, -0.4],
        [0.06, 0.4, -0.39],
        [0.07, 0.355, -0.33],
        [0.07, 0.35, 0],
        [0.07, 0.355, 0.33],
        [0.06, 0.4, 0.39],
        [0.03, 0.47, 0.4],
      ].map(([x, y, z]) => new THREE.Vector3(sx * (w / 2 + x), y, z))
    );
    g.add(mesh(new THREE.TubeGeometry(bar, 48, 0.026, 12), steel));
  }

  const l = decal(k.labels.playground, 1.72, occ, { color: "#fbf7ef", roughness: 0.3, clearcoat: 0.6, normalScale: new THREE.Vector2(0.5, 0.5) });
  l.position.set(-0.56, dy - 0.055, d / 2 + 0.0375);
  yield;
  g.add(l);
  return { group: g, w, h, d, occ };
}

/** top of the stack first, matching the overlay order */
export async function makeBoxes(k: Kit): Promise<Box[]> {
  const out: Box[] = [];
  const turn = pacer(4);
  for (const make of [music, books, movies, games, playground]) {
    const making = make(k);
    let step = making.next();
    while (!step.done) {
      await turn();
      step = making.next();
    }
    out.push(step.value);
  }
  return out;
}
