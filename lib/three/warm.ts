import * as THREE from "three";

/*
  Getting a WebGL scene ready without stopping the page.

  Asking the driver to compile a shader is instant; asking for anything
  back from it before it is finished blocks until it is. three.js asks
  straight away on a program's first draw, so a scene's first frame can
  hold the main thread for a second or more, and it does it in the middle
  of someone's scroll. compileAsync() solves that for ordinary materials.
  Two programs it never sees are covered here: the one that filters
  reflections, which is by far the slowest to link, and the shadow pass.
*/

/**
  Release builds don't read shader logs back; that read alone blocks. And
  three looks up the sharpest filtering when the first texture goes up, which
  waits for everything the driver has been given by then; asked while it is
  still idle, it is free.
*/
export function quietShaders(r: THREE.WebGLRenderer) {
  r.capabilities.getMaxAnisotropy();
  if (process.env.NODE_ENV === "production") r.debug.checkShaderErrors = false;
}

/** a chance for the page to draw; still moves on in a tab that isn't */
export const breathe = () =>
  new Promise<void>((done) => {
    const t = setTimeout(done, 60);
    requestAnimationFrame(() => {
      clearTimeout(t);
      setTimeout(done, 0);
    });
  });

/** for long loops: `await turn()` in them lets the page draw every few ms */
export function pacer(budget = 5) {
  let from = performance.now();
  return () => {
    if (performance.now() - from < budget) return undefined;
    return breathe().then(() => {
      from = performance.now();
    });
  };
}

/**
  Compile these materials as they will be used when drawing to a target.
  The geometry matters: three builds a different program for one without
  normals, so pass one with the same attributes as the real thing.
*/
export async function compileOffscreen(r: THREE.WebGLRenderer, materials: THREE.Material[], geometry?: THREE.BufferGeometry) {
  const scene = new THREE.Scene();
  const g = geometry ?? new THREE.PlaneGeometry();
  for (const m of materials) scene.add(new THREE.Mesh(g, m));
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const before = r.getRenderTarget();
  try {
    r.setRenderTarget(rt);
    const p = r.compileAsync(scene, new THREE.OrthographicCamera());
    r.setRenderTarget(before);
    await p;
  } finally {
    r.setRenderTarget(before);
    rt.dispose();
    if (!geometry) g.dispose();
  }
}

/* the parts of PMREMGenerator that have to exist before they can compile */
interface Inside {
  _setSize(n: number): void;
  _allocateTargets(): THREE.WebGLRenderTarget;
  _ggxMaterial: THREE.Material | null;
  _blurMaterial: THREE.Material | null;
  _cubemapMaterial: THREE.Material | null;
  _lodMeshes: THREE.Mesh[];
}

/**
  A reflection filter whose shaders are already linked for maps of this
  size. Say what it will be used for: "cube" filters a cube map, "scene"
  photographs a scene of plain unlit panels first. If three moves these
  internals the warm-up is skipped and the first use is merely slow again.
*/
export async function warmPMREM(r: THREE.WebGLRenderer, size: number, from: "cube" | "scene") {
  const pm = new THREE.PMREMGenerator(r);
  const panels = [THREE.BackSide, THREE.DoubleSide].map((side) => new THREE.MeshBasicMaterial({ side }));
  try {
    const p = pm as unknown as Inside;
    p._setSize(size);
    p._allocateTargets().dispose();
    if (from === "cube") pm.compileCubemapShader();
    const mats = [p._ggxMaterial, from === "cube" ? p._cubemapMaterial : p._blurMaterial].filter((m): m is THREE.Material => !!m);
    const jobs = [compileOffscreen(r, mats, p._lodMeshes[0].geometry)];
    if (from === "scene") jobs.push(compileOffscreen(r, panels));
    await Promise.all(jobs);
  } catch {
    /* see above */
  }
  return pm;
}
