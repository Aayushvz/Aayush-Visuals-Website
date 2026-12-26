import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { pacer, quietShaders } from "@/lib/three/warm";

/*
  The Statement panel's tool logos as solid objects: each logo's own SVG
  shapes, extruded with a soft bevel and lit like a studio render, every
  piece keeping its brand colour.

  One WebGL renderer draws all of them. Each tile holds an ordinary 2D
  canvas and the finished picture is copied into it, so four logos cost one
  graphics context and one shader instead of four of each.
*/

/* the marks, as plain SVG (same drawings as the flat fallbacks in
   Statement.tsx) */
const SVGS: Record<string, string> = {
  figma: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36">
    <path d="M12 0H6a6 6 0 0 0 0 12h6V0Z" fill="#F24E1E"/>
    <path d="M12 0h6a6 6 0 0 1 0 12h-6V0Z" fill="#FF7262"/>
    <path d="M12 12H6a6 6 0 0 0 0 12h6V12Z" fill="#A259FF"/>
    <path d="M18 24a6 6 0 1 0 0-12h-6v6a6 6 0 0 0 6 6Z" fill="#1ABCFE"/>
    <path d="M12 24H6a6 6 0 1 0 6 6v-6Z" fill="#0ACF83"/></svg>`,
  framer: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="M4 0h16v8h-8ZM4 8h8l8 8H4ZM4 16h8v8Z" fill="#F2EDE6"/></svg>`,
  claude: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g fill="#D97757">
    <rect x="10.8" y="1" width="2.4" height="22" rx="1.2"/>
    <rect x="10.8" y="1" width="2.4" height="22" rx="1.2" transform="rotate(45 12 12)"/>
    <rect x="10.8" y="1" width="2.4" height="22" rx="1.2" transform="rotate(90 12 12)"/>
    <rect x="10.8" y="1" width="2.4" height="22" rx="1.2" transform="rotate(135 12 12)"/></g></svg>`,
  vector: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="M14.65 3H22v14.7L14.65 3z" fill="#FF2200"/>
    <path d="M9.35 3H2v14.7L9.35 3z" fill="#FA0F00"/>
    <path d="M12 8.7L19.7 21H15.4L12 15.6L8.6 21H4.3L12 8.7z" fill="#ED1C24"/></svg>`,
};

/* resting turn per logo (x, y), so they don't all face the same way */
const POSE: Record<string, [number, number]> = {
  figma: [0.22, -0.55],
  framer: [0.18, 0.5],
  claude: [0.3, -0.4],
  vector: [0.2, 0.5],
};

/* thickness and bevel, as a share of the logo's largest side */
const DEPTH = 0.13;
const BEVEL = 0.025;

type Part = { geo: THREE.ExtrudeGeometry; color: string };

/* a few ms at a time: it happens while someone is scrolling towards it */
async function build(svg: string): Promise<Part[]> {
  const turn = pacer(4);
  const data = new SVGLoader().parse(svg);
  /* sample every shape, flipping y (SVG is y-down) */
  const flat: { pts: THREE.Vector2[]; holes: THREE.Vector2[][]; color: string }[] = [];
  await turn();
  data.paths.forEach((path) => {
    const fill = (path.userData?.style as { fill?: string } | undefined)?.fill;
    if (!fill || fill === "none") return;
    path.toShapes().forEach((shape) => {
      const flip = (v: THREE.Vector2) => new THREE.Vector2(v.x, -v.y);
      flat.push({
        pts: shape.getPoints(36).map(flip),
        holes: shape.holes.map((h) => h.getPoints(36).map(flip)),
        color: fill,
      });
    });
  });
  const box = new THREE.Box2();
  flat.forEach((f) => f.pts.forEach((p) => box.expandByPoint(p)));
  const size = box.getSize(new THREE.Vector2());
  const centre = box.getCenter(new THREE.Vector2());
  const max = Math.max(size.x, size.y) || 1;

  const parts: Part[] = [];
  for (const [i, f] of flat.entries()) {
    await turn();
    const shape = new THREE.Shape(f.pts);
    f.holes.forEach((h) => shape.holes.push(new THREE.Path(h)));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: max * DEPTH,
      bevelEnabled: true,
      bevelThickness: max * BEVEL,
      bevelSize: max * BEVEL * 0.8,
      bevelSegments: 5,
      curveSegments: 24,
    });
    /* centred and normalised to a unit-sized logo; overlapping pieces (the
       Claude bars) are nudged apart in z so their faces never flicker */
    geo.translate(-centre.x, -centre.y, -(max * DEPTH) / 2 + i * max * 0.002);
    geo.scale(1 / max, 1 / max, 1 / max);
    geo.computeVertexNormals();
    parts.push({ geo, color: f.color });
  }
  return parts;
}


type Model = { group: THREE.Group; scene: THREE.Scene };
type Tile = { canvas: HTMLCanvasElement; model: Model; id: string; phase: number; still: boolean; visible: boolean; drawn: boolean; w: number; h: number; onReady?: () => void };

class LogoStudio {
  private r: THREE.WebGLRenderer;
  private cam = new THREE.PerspectiveCamera(30, 1, 0.1, 10);
  private tiles = new Set<Tile>();
  private raf = 0;
  private start = performance.now();
  private ready: Promise<unknown> | null = null;
  private warm = false;
  private w = 0;
  private h = 0;

  /* made for one size to begin with. Changing it later has to wait for the
     graphics process, which by then is busy with the page */
  constructor(px: number) {
    this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    this.r.toneMapping = THREE.NoToneMapping;
    this.r.setSize(px, px, false);
    quietShaders(this.r);
    this.cam.position.z = 2.7;
  }

  async model(id: string): Promise<Model> {
    const scene = new THREE.Scene();
    const group = new THREE.Group();
    for (const p of await build(SVGS[id])) {
      group.add(new THREE.Mesh(p.geo, new THREE.MeshPhysicalMaterial({ color: p.color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 })));
    }
    const key = new THREE.DirectionalLight("#ffffff", 1.9);
    key.position.set(2.2, 3, 4);
    const fill = new THREE.DirectionalLight("#c9d4ff", 0.45);
    fill.position.set(-3, -1.5, 2);
    scene.add(group, key, fill, new THREE.HemisphereLight("#ffffff", "#2a2a33", 0.9));
    return { group, scene };
  }

  add(canvas: HTMLCanvasElement, model: Model, id: string, phase: number, still: boolean, onReady?: () => void) {
    const t: Tile = { canvas, model, id, phase, still, visible: false, drawn: false, w: 0, h: 0, onReady };
    this.tiles.add(t);
    /* every logo is the same material, so the first one's shader is all of them */
    this.ready ??= this.r.compileAsync(t.model.scene, this.cam).catch(() => {}).then(() => {
      this.warm = true;
      this.wake();
    });
    const size = new ResizeObserver(() => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      t.w = Math.round(canvas.offsetWidth * d);
      t.h = Math.round(canvas.offsetHeight * d);
      t.drawn = false;
      this.wake();
    });
    size.observe(canvas);
    return {
      show: (v: boolean) => {
        t.visible = v;
        this.wake();
      },
      remove: () => {
        size.disconnect();
        this.tiles.delete(t);
        t.model.group.children.forEach((m) => {
          const mesh = m as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
          mesh.geometry.dispose();
          mesh.material.dispose();
        });
        if (!this.tiles.size) this.dispose();
      },
    };
  }

  private wake() {
    if (!this.raf && this.warm) this.raf = requestAnimationFrame(this.tick);
  }

  private tick = () => {
    this.raf = 0;
    const time = (performance.now() - this.start) / 1000;
    let again = false;
    for (const t of this.tiles) {
      if (!t.w || !t.h || (t.drawn && (!t.visible || t.still))) continue;
      this.draw(t, time);
      if (t.visible && !t.still) again = true;
    }
    if (again) this.wake();
  };

  private draw(t: Tile, time: number) {
    const [bx, by] = POSE[t.id] ?? [0.2, 0.4];
    const g = t.model.group;
    if (t.still) g.rotation.set(bx, by, 0);
    else {
      const k = time + t.phase;
      g.rotation.set(bx + Math.sin(k * 0.42) * 0.09, by + Math.sin(k * 0.55) * 0.3, Math.sin(k * 0.33) * 0.04);
      g.position.y = Math.sin(k * 0.8) * 0.035;
    }
    const el = this.r.domElement;
    /* resizing throws the drawing buffer away, so it only ever grows, and a
       smaller logo is drawn in the corner of it */
    if (el.width < t.w || el.height < t.h) this.r.setSize(Math.max(el.width, t.w), Math.max(el.height, t.h), false);
    if (t.w !== this.w || t.h !== this.h) {
      this.w = t.w;
      this.h = t.h;
      this.r.setViewport(0, 0, t.w, t.h);
      this.cam.aspect = t.w / t.h;
      this.cam.updateProjectionMatrix();
    }
    this.r.render(t.model.scene, this.cam);
    if (t.canvas.width !== t.w || t.canvas.height !== t.h) {
      t.canvas.width = t.w;
      t.canvas.height = t.h;
    }
    const c = t.canvas.getContext("2d");
    if (!c) return;
    c.globalCompositeOperation = "copy";
    c.drawImage(el, 0, el.height - t.h, t.w, t.h, 0, 0, t.w, t.h);
    if (!t.drawn) {
      t.drawn = true;
      t.onReady?.();
    }
  }

  private dispose() {
    cancelAnimationFrame(this.raf);
    this.r.dispose();
    this.r.forceContextLoss();
    if (studio === this) studio = null;
  }
}

let studio: LogoStudio | null = null;
export const logoStudio = (px: number) => (studio ??= new LogoStudio(px));
