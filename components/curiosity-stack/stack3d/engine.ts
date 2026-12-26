import * as THREE from "three";
import { breathe, compileOffscreen, pacer, quietShaders, warmPMREM } from "@/lib/three/warm";
import { makeBoxes, makeKit, type Box } from "./boxes";

/*
  The stack: a small product-photography set and the physics of five
  heavy boxes resting on each other.

  Frames are only drawn while something is moving. At rest the canvas is
  a still image and costs nothing.
*/

/** how the pile was left, in degrees. Uneven, the way a real one is. */
const LEAN = [13, -7, 4, -11, -3];
const NUDGE = [
  [0.05, 0.02],
  [-0.06, 0.0],
  [0.04, 0.03],
  [-0.03, -0.02],
  [0, 0],
];
const RAD = Math.PI / 180;
/** where the key light hangs */
const LIGHT: [number, number, number] = [-3.6, 9.6, 7.4];

/** a damped spring; `w` how quick, `z` how much it overshoots (1 = none) */
class Spring {
  v = 0;
  to: number;
  constructor(
    public x: number,
    public w = 14,
    public z = 0.8
  ) {
    this.to = x;
  }
  step(dt: number) {
    const a = this.w * this.w * (this.to - this.x) - 2 * this.z * this.w * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
  }
  get still() {
    return Math.abs(this.to - this.x) < 0.0004 && Math.abs(this.v) < 0.002;
  }
  snap() {
    this.x = this.to;
    this.v = 0;
  }
}

interface Body {
  box: Box;
  /** resting height of the underside */
  y0: number;
  base: number;
  spin: Spring; // radians, the user's own turning
  yaw: Spring; // radians, pose
  out: Spring; // along its own front
  lift: Spring;
  tilt: Spring; // nose up / down
}

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  reduced: boolean;
  /** fired when the box under the pointer changes, -1 for none */
  onHover: (i: number) => void;
}

export interface Frame {
  /** size of the layout box the stack is composed in */
  w: number;
  h: number;
  /** how far the canvas spills past it on each side */
  padX: number;
  padTop: number;
  padBottom: number;
}

export class StackEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(16, 1, 1, 80);
  private ray = new THREE.Raycaster();
  private bodies: Body[] = [];
  private proxies: THREE.Mesh[] = [];
  private raf = 0;
  private last = 0;
  private hover = -1;
  private open = -1;
  private held = -1;
  private pan = new Spring(0, 5, 1);
  private pitch = new Spring(0, 5, 1);
  private frame: Frame | null = null;
  private k = 100;
  private dead = false;
  private shown = false;
  private contact!: THREE.Mesh;
  private key!: THREE.DirectionalLight;
  private onHover: (i: number) => void;
  private reduced: boolean;
  private env: THREE.Texture | null = null;
  private floorInv = Array.from({ length: 5 }, () => new THREE.Matrix4());
  private floorRes = new THREE.Vector2(1, 1);
  private floorBox = Array.from({ length: 5 }, () => new THREE.Vector4());

  static async create(o: EngineOptions) {
    const e = new StackEngine(o);
    quietShaders(e.renderer);
    const [kit, pm] = await Promise.all([makeKit(), warmPMREM(e.renderer, 256, "scene")]);
    if (e.dead) return e;
    await breathe();
    e.studio(pm);
    await breathe();
    const boxes = await makeBoxes(kit);
    await breathe();
    if (e.dead) return e;
    e.build(boxes);
    await breathe();
    await e.warm();
    return e;
  }

  private constructor({ canvas, reduced, onHover }: EngineOptions) {
    this.onHover = onHover;
    this.reduced = reduced;
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer = r;
    r.setClearColor(0, 0);
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
  }

  /* ── the set ───────────────────────────────────────────────── */
  private studio(pm: THREE.PMREMGenerator) {
    /* a room for the metal and the enamel to reflect: warm walls, one
       big softbox overhead and to the left, a strip on the right, and a
       black flag so edges have something dark to turn into */
    const room = new THREE.Scene();
    const lit = (c: string, k: number) =>
      new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
    const box = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), [
      lit("#e9e2d8", 0.5),
      lit("#e9e2d8", 0.62),
      lit("#f3eee6", 0.75),
      lit("#cfc3b2", 0.42),
      lit("#f1ece4", 1.05),
      lit("#d9d0c4", 0.34),
    ]);
    box.position.y = 4;
    room.add(box);
    const card = (w: number, h: number, k: number, p: [number, number, number], c = "#fff8ee") => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(c, k));
      m.position.set(...p);
      m.lookAt(0, 1.5, 0);
      room.add(m);
    };
    card(7, 5, 7.5, [-4.5, 8.6, 4.5]);
    card(1.3, 7, 6, [-8.6, 3.4, 3]);
    card(1.1, 6, 5, [8.8, 3.6, 1.5], "#eef3ff");
    card(9, 2.2, 4.2, [0.5, 6.6, 9]);
    card(1.6, 7, 0.02, [5.6, 2.5, 8.8], "#000000");
    card(1.2, 7, 0.02, [-3.6, 2, 9.2], "#000000");
    card(16, 1.1, 0.05, [0, -0.7, 9], "#0c0a08");
    this.env = pm.fromScene(room, 0.03, 0.1, 60).texture;
    pm.dispose();
    room.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      [m.material].flat().forEach((x) => x.dispose());
    });
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.92;

    const key = new THREE.DirectionalLight("#fff4e6", 2.35);
    key.position.set(...LIGHT);
    key.target.position.set(0.3, 1.4, 0);
    key.castShadow = true;
    /* a phone shows the pile at half the size, so half the map is as sharp */
    const map = window.matchMedia("(max-width: 768px)").matches ? 1024 : 2048;
    key.shadow.mapSize.set(map, map);
    key.shadow.radius = 7;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.012;
    const s = key.shadow.camera;
    s.left = -5;
    s.right = 5;
    s.top = 5;
    s.bottom = -5;
    s.near = 2;
    s.far = 24;
    this.key = key;
    this.scene.add(key, key.target);
    const rim = new THREE.DirectionalLight("#dfe8ff", 0.5);
    rim.position.set(7, 4, -3);
    this.scene.add(rim);

    /*
      The floor only exists as the shadow it catches. That shadow is
      worked out from the boxes themselves instead of a shadow map: a
      map's edge is equally soft everywhere, while a real one is crisp
      where the box touches the ground and melts away with height.
    */
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uInv: { value: this.floorInv },
          uBox: { value: this.floorBox },
          uRes: { value: this.floorRes },
          uL: { value: new THREE.Vector3(...LIGHT).sub(new THREE.Vector3(0.3, 1.4, 0)).normalize() },
        },
        vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `
          varying vec3 vW; uniform mat4 uInv[5]; uniform vec4 uBox[5]; uniform vec3 uL; uniform vec2 uRes;
          float rectD(vec2 p, vec2 h){ vec2 q = abs(p) - h; return length(max(q,0.)) + min(max(q.x,q.y),0.); }
          void main(){
            float umbra = 0.; float amb = 0.;
            for (int i = 0; i < 5; i++) {
              if (uBox[i].w <= 0.) continue;
              for (int s = 0; s < 4; s++) {
                float y = uBox[i].z + uBox[i].w * (float(s) + .5) / 4.;
                vec3 p = vW + uL * (y / uL.y);
                float d = rectD((uInv[i] * vec4(p, 1.)).xz, uBox[i].xy);
                float r = .03 + y * .2;
                umbra = max(umbra, (1. - smoothstep(-r, r, d)) * (1. - y * .13));
              }
              /* sky the pile blocks, wide and very soft */
              float d0 = max(rectD((uInv[i] * vec4(vW, 1.)).xz, uBox[i].xy), 0.);
              float y0 = uBox[i].z;
              amb = max(amb, exp(-d0 * 1.5) * exp(-y0 * .8));
            }
            float a = 1. - (1. - umbra * .3) * (1. - amb * .3);
            a *= 1. - smoothstep(2.6, 5., length(vW.xz * vec2(1., 1.25)));
            /* and gone by the edge of the canvas, which would show as a line */
            vec2 e = gl_FragCoord.xy / uRes;
            a *= smoothstep(0., .13, e.y) * smoothstep(0., .16, e.x) * smoothstep(0., .16, 1. - e.x);
            gl_FragColor = vec4(.17, .115, .07, a);
          }`,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.001;
    this.scene.add(floor);

    /* and the occlusion where the bottom box meets it */
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    x.filter = "blur(9px)";
    x.fillStyle = "rgba(0,0,0,.92)";
    x.fillRect(64, 64, 128, 128);
    x.filter = "blur(4px)";
    x.fillRect(62, 62, 132, 132);
    const tex = new THREE.CanvasTexture(c);
    this.contact = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, color: "#2a1c10", transparent: true, opacity: 0.62, depthWrite: false })
    );
    this.contact.rotation.x = -Math.PI / 2;
    this.contact.position.y = 0.001;
    this.scene.add(this.contact);
  }

  private build(boxes: Box[]) {
    let y = 0;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      this.bodies[i] = {
        box: b,
        y0: y,
        base: LEAN[i] * RAD,
        spin: new Spring(0, 11, 0.72),
        yaw: new Spring(0, 9.5, 0.86),
        out: new Spring(0, 11, 0.82),
        lift: new Spring(0, 15, 0.62),
        tilt: new Spring(0, 14, 0.7),
      };
      y += b.h;
      b.group.traverse((o) => {
        if (o.castShadow) (o as THREE.Mesh).customDepthMaterial = this.depth;
      });
      this.scene.add(b.group);
      const p = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d));
      p.position.y = b.h / 2;
      p.visible = false;
      p.userData.i = i;
      b.group.add(p);
      this.proxies.push(p);
    }
    const bottom = boxes[boxes.length - 1];
    this.contact.scale.set(bottom.w * 1.9, bottom.d * 1.9, 1);
    /* held up out of sight until the section is actually looked at */
    if (!this.reduced) for (const b of this.bodies) b.box.group.visible = false;
    else this.shown = true;
    this.contact.visible = this.shown;
    this.wake();
  }

  /*
    Everything the first real frame would have to stop for, done ahead of
    it in small pieces: shaders are compiled in parallel by the driver,
    then textures go up to the GPU one per frame. The visitor is usually
    scrolling while this happens.
  */
  private async warm() {
    const all = new Set<THREE.Texture>();
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) for (const x of [m].flat()) for (const v of Object.values(x)) if (v instanceof THREE.Texture) all.add(v);
    });
    try {
      /* one kind of surface at a time. What makes two kinds is the material,
         whether it takes shadows and what its geometry carries */
      const kinds = new Map<string, THREE.Mesh>();
      this.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        for (const x of [m.material].flat()) kinds.set([x.uuid, m.receiveShadow, Object.keys(m.geometry.attributes)].join(), m);
      });
      const turn = pacer(4);
      const jobs = [compileOffscreen(this.renderer, [this.depth])];
      for (const m of kinds.values()) {
        await turn();
        if (this.dead) return;
        jobs.push(this.renderer.compileAsync(m, this.camera, this.scene).then(() => {}));
      }
      await Promise.all(jobs);
    } catch {
      /* it will compile on first use instead */
    }
    for (const t of all) {
      if (this.dead) return;
      await breathe();
      if (!this.dead) this.renderer.initTexture(t);
    }
    await breathe();
  }

  /** the pile arrives: each box is set down on the one before it */
  /* `settled`: the visitor is already looking at a still of the pile, so
     take its place instead of dropping the boxes in */
  arrive(settled = false) {
    if (this.shown || this.dead) return;
    this.shown = true;
    this.contact.visible = true;
    if (settled) {
      this.bodies.forEach((b) => (b.box.group.visible = true));
      this.renderer.shadowMap.needsUpdate = true;
      this.wake();
      return;
    }
    [...this.bodies].reverse().forEach((b, n) => {
      window.setTimeout(() => {
        if (this.dead) return;
        b.box.group.visible = true;
        b.lift.x = 0.85 + n * 0.05;
        b.lift.v = -2.4;
        b.yaw.x = (n % 2 ? -1 : 1) * 7 * RAD;
        this.wake();
      }, n * 85);
    });
  }

  /* ── framing ───────────────────────────────────────────────── */
  resize(f: Frame) {
    this.frame = f;
    const W = f.w + f.padX * 2;
    const H = f.h + f.padTop + f.padBottom;
    const dpr = Math.min(window.devicePixelRatio || 1, this.sharp);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(W, H, false);
    this.renderer.getDrawingBufferSize(this.floorRes);
    /* the stack is about four units across; let it fill the layout box */
    this.k = f.w / 4.02;
    const D = 24;
    this.camera.aspect = W / H;
    this.camera.fov = (2 * Math.atan(H / (2 * this.k * D))) / RAD;
    this.camera.updateProjectionMatrix();
    this.renderer.shadowMap.needsUpdate = true;
    this.wake();
  }

  private aim() {
    const f = this.frame!;
    const H = f.h + f.padTop + f.padBottom;
    const D = 24;
    const el = 18 * RAD + this.pitch.x;
    const az = this.pan.x;
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    /* put the foot of the stack at 81% of the layout box */
    const originY = f.padTop + f.h * 0.81;
    const dy = (originY - H / 2) / this.k;
    const up = new THREE.Vector3(-Math.sin(az) * Math.sin(el), Math.cos(el), -Math.cos(az) * Math.sin(el));
    const target = up.multiplyScalar(dy);
    this.camera.position.copy(dir.multiplyScalar(D).add(target));
    this.camera.lookAt(target);
  }

  /* ── input ─────────────────────────────────────────────────── */
  pick(nx: number, ny: number) {
    if (!this.bodies.length || !this.shown) return -1;
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const hit = this.ray.intersectObjects(this.proxies, false)[0];
    return hit ? (hit.object.userData.i as number) : -1;
  }

  setHover(i: number) {
    if (i === this.hover) return;
    this.hover = i;
    this.onHover(i);
    this.pose();
  }

  /** where the pointer is over the section, -1..1: the camera leans a touch */
  /** one material for the shadow pass, so it can be compiled ahead of time */
  private depth = new THREE.MeshDepthMaterial({ side: THREE.BackSide });
  private lookX = 0;
  private lookY = 0;
  private round = 0;

  /** 0..1 through the stretch of scroll the section is held for */
  sweep(p: number) {
    if (this.reduced) return;
    this.round = (p - 0.5) * 15 * RAD;
    this.look(this.lookX, this.lookY);
  }

  look(x: number, y: number) {
    if (this.reduced) return;
    this.lookX = x;
    this.lookY = y;
    this.pan.to = x * 2.6 * RAD + this.round;
    this.pitch.to = -y * 1.1 * RAD;
    this.wake();
  }

  press(i: number) {
    this.held = i;
    this.pose();
  }

  release() {
    this.held = -1;
    this.pose();
  }

  /** the knock a click gives the pile, felt less the further away it is */
  knock(i: number) {
    if (this.reduced) return;
    this.bodies.forEach((b, n) => {
      const far = Math.abs(n - i);
      if (n < i) {
        b.lift.v += 0.34 / far;
        b.yaw.v += (n % 2 ? 1 : -1) * (0.34 / far);
      } else if (n === i) b.out.v += 1.1;
    });
    this.wake();
  }

  setOpen(i: number) {
    if (i === this.open) return;
    const was = this.open;
    this.open = i;
    if (was >= 0) this.bodies.forEach((b, n) => n < was && (b.lift.v += 0.16));
    /* an opened box comes round to face you, by the short way */
    if (i >= 0 && this.bodies[i]) {
      const s = this.bodies[i].spin;
      s.to = Math.round(s.to / (Math.PI * 2)) * Math.PI * 2;
    }
    this.pose();
  }

  /** every target follows from what is hovered, held and open */
  private pose() {
    this.bodies.forEach((b, i) => {
      const isOpen = i === this.open;
      const isHeld = i === this.held;
      const isHover = i === this.hover && !isOpen;
      let out = 0;
      let yaw = 0;
      let lift = 0;
      let tilt = 0;
      if (isOpen) {
        out = 0.86;
        yaw = 15 * RAD - b.base;
      } else if (isHover) {
        /* drawn out a hand's width, corner first, as if tugged by one side */
        out = 0.42;
        yaw = (b.base > 0 ? -1 : 1) * 5.5 * RAD;
      }
      if (isHeld) {
        out -= 0.2;
        lift = -0.018;
      }
      /* boxes resting on a held one sink with it */
      if (this.held > i) lift = -0.018;
      /* and the ones resting on a drawn box shift with it a little */
      if (!isOpen && this.hover > i && this.hover !== this.open) {
        const near = 1 / (this.hover - i);
        out += 0.05 * near;
        yaw += (this.bodies[this.hover].base > 0 ? -1 : 1) * 1.1 * near * RAD;
      }
      b.out.to = out;
      b.yaw.to = yaw;
      b.lift.to = lift;
      b.tilt.to = tilt;
      if (this.reduced) [b.out, b.yaw, b.lift, b.tilt].forEach((s) => s.snap());
    });
    this.wake();
  }

  /* ── turning a box by hand ─────────────────────────────────── */
  private turning = -1;
  private riders: number[] = [];
  private from: number[] = [];

  beginTurn(i: number) {
    this.turning = i;
    /* whatever rests on it goes round with it, a beat behind */
    this.riders = [];
    for (let n = 0; n < i; n++) if (n !== this.open) this.riders.push(n);
    this.from = this.bodies.map((b) => b.spin.x);
    for (const n of [i, ...this.riders]) this.bodies[n].spin.to = this.bodies[n].spin.x;
  }

  turn(px: number) {
    const i = this.turning;
    if (i < 0) return;
    const a = (px / 125) * (this.frame ? 480 / this.frame.w : 1);
    const b = this.bodies[i].spin;
    b.to = this.from[i] + a;
    b.w = 40;
    b.z = 1;
    for (const n of this.riders) {
      const s = this.bodies[n].spin;
      s.to = this.from[n] + a;
      s.w = 20 - (i - n) * 2;
      s.z = 0.85;
    }
    this.wake();
  }

  /** let go: momentum carries it to the nearest square-on face */
  endTurn(velocityPx: number) {
    const i = this.turning;
    if (i < 0) return;
    const q = Math.PI / 2;
    const throwBy = Math.max(-2.6, Math.min(2.6, (velocityPx / 125) * 0.24));
    for (const n of [i, ...this.riders]) {
      const s = this.bodies[n].spin;
      s.to = Math.round((s.to + throwBy) / q) * q;
      s.w = 9.5 + n * 0.4;
      s.z = 0.66;
    }
    this.turning = -1;
    this.riders = [];
    this.wake();
  }

  spinBy(i: number, quarter: number) {
    const s = this.bodies[i]?.spin;
    if (!s) return;
    s.w = 9.5;
    s.z = 0.66;
    s.to = (Math.round(s.to / (Math.PI / 2)) + quarter) * (Math.PI / 2);
    if (this.reduced) s.snap();
    this.wake();
  }

  tidy() {
    for (const b of this.bodies) {
      b.spin.x -= Math.round(b.spin.x / (Math.PI * 2)) * Math.PI * 2;
      b.spin.to = 0;
      b.spin.w = 9.5;
      b.spin.z = 0.7;
      if (this.reduced) b.spin.snap();
    }
    this.wake();
  }

  /** the front of box i in layout pixels, for its focus ring */
  bounds(i: number) {
    const b = this.bodies[i];
    const f = this.frame;
    if (!b || !f) return null;
    const v = new THREE.Vector3();
    let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
    const W = f.w + f.padX * 2;
    const H = f.h + f.padTop + f.padBottom;
    for (const x of [-b.box.w / 2, b.box.w / 2])
      for (const y of [0, b.box.h]) {
        v.set(x, y, b.box.d / 2).applyMatrix4(b.box.group.matrixWorld).project(this.camera);
        const px = ((v.x + 1) / 2) * W - f.padX;
        const py = ((1 - v.y) / 2) * H - f.padTop;
        x0 = Math.min(x0, px);
        x1 = Math.max(x1, px);
        y0 = Math.min(y0, py);
        y1 = Math.max(y1, py);
      }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /* ── the loop ──────────────────────────────────────────────── */
  wake() {
    if (!this.raf && !this.dead) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  /*
    A phone that can't draw the pile at full sharpness in time gets it a
    little softer instead of stuttering. Judged on 40 frames in a row
    against the screen's own pace, and it only ever steps down, so the
    picture never flickers between the two.
  */
  private sharp = 2;
  private pace: number[] = [];

  private keepUp(ms: number) {
    this.pace.push(ms);
    if (this.pace.length < 40) return;
    const p = this.pace.sort((a, b) => a - b);
    this.pace = [];
    const usual = p[20];
    const best = p[4];
    const now = Math.min(window.devicePixelRatio || 1, this.sharp);
    if (now > 1.25 && usual > 9 && (usual > 20 || usual > best * 1.6)) {
      this.sharp = Math.max(1.25, now - 0.35);
      if (this.frame) this.resize(this.frame);
    }
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (this.dead || !this.frame || !this.bodies.length) return;
    if (this.last) this.keepUp(now - this.last);
    const dt = this.last ? Math.min((now - this.last) / 1000, 1 / 24) : 1 / 60;
    this.last = now;
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    let moving = false;
    for (const b of this.bodies) {
      const all = [b.spin, b.yaw, b.out, b.lift, b.tilt];
      if (all.every((s) => s.still)) {
        all.forEach((s) => s.snap());
        continue;
      }
      moving = true;
      for (let q = 0; q < n; q++) {
        for (const s of all) s.step(dt / n);
        /* it cannot fall through the box beneath: it lands, and gives back a little */
        if (b.lift.x < -0.02) {
          b.lift.x = -0.02;
          if (b.lift.v < 0) b.lift.v *= -0.22;
        }
      }
    }
    let cam = false;
    for (const s of [this.pan, this.pitch])
      if (!s.still) {
        cam = true;
        for (let q = 0; q < n; q++) s.step(dt / n);
      }
    this.layout();
    if (moving) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    if (moving || cam || this.turning >= 0) this.raf = requestAnimationFrame(this.tick);
    else this.onRest?.();
  };

  onRest: (() => void) | null = null;

  private layout() {
    this.bodies.forEach((b, i) => {
      const g = b.box.group;
      const a = b.base + b.yaw.x + b.spin.x;
      /* slides along where its label faces, not where a turn has left it */
      const s = b.base + b.yaw.x;
      g.rotation.set(b.tilt.x, a, 0);
      g.position.set(NUDGE[i][0] + Math.sin(s) * b.out.x, b.y0 + b.lift.x, NUDGE[i][1] + Math.cos(s) * b.out.x);
      g.updateMatrixWorld(true);
    });
    this.bodies.forEach((b, i) => {
      const up = this.bodies[i - 1];
      const down = this.bodies[i + 1];
      const o = b.box.occ;
      this.floorInv[i].copy(b.box.group.matrixWorld).invert();
      this.floorBox[i].set(b.box.w / 2, b.box.d / 2, b.box.group.position.y, b.box.group.visible ? b.box.h : 0);
      if (up && up.box.group.visible) {
        o.uAbove.value.copy(up.box.group.matrixWorld).invert();
        o.uAboveBox.value.set(up.box.w / 2, up.box.d / 2, up.box.group.position.y, 0.82);
      } else o.uAboveBox.value.w = 0;
      if (down) {
        o.uBelow.value.copy(down.box.group.matrixWorld).invert();
        o.uBelowBox.value.set(down.box.w / 2, down.box.d / 2, down.box.group.position.y + down.box.h, 0.6);
      } else {
        /* the floor */
        o.uBelow.value.identity();
        o.uBelowBox.value.set(40, 40, 0, 0.6);
      }
    });
    const last = this.bodies[this.bodies.length - 1].box.group;
    this.contact.position.set(last.position.x, 0.001, last.position.z);
    this.contact.rotation.z = last.rotation.y;
    this.aim();
  }

  dispose() {
    this.dead = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    const seen = new Set<{ dispose: () => void }>();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of [m.material].flat()) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) seen.add(v);
        seen.add(mat);
      }
      seen.add(m.geometry);
    });
    seen.forEach((x) => x.dispose());
    this.env?.dispose();
    this.depth.dispose();
    this.key.dispose();
    this.renderer.dispose();
  }
}
