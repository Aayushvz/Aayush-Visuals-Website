import * as THREE from "three";
import * as S from "./surfaces";

/* The surfaces as textures. See surfaces.ts for how each one is made. */

export interface Surface {
  normal: THREE.DataTexture;
  /** g = roughness multiplier, matching three's convention */
  rough: THREE.DataTexture;
  /** greyscale tone, multiplied into the base colour */
  tone: THREE.DataTexture;
}

function toTex(data: Uint8Array<ArrayBuffer>, w: number, h: number, tile: number, srgb = false) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.repeat.set(1 / tile, 1 / tile);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const asSurface = (r: S.Raw): Surface => ({
  normal: toTex(r.maps[0], r.size, r.size, r.tile),
  rough: toTex(r.maps[1], r.size, r.size, r.tile),
  tone: toTex(r.maps[2], r.size, r.size, r.tile, true),
});

const MAKE = {
  tolex: S.tolex,
  bookcloth: S.bookcloth,
  fibreboard: S.fibreboard,
  moulded: S.moulded,
  enamel: S.enamel,
  webbing: S.webbing,
  pageEdges: S.pageEdges,
  handling: S.handling,
};
export type SurfaceName = keyof typeof MAKE;
const NAMES = Object.keys(MAKE) as SurfaceName[];

/** all of them, off the main thread where there is one to be off */
export async function allSurfaces() {
  const raw = {} as Record<SurfaceName, S.Raw>;
  try {
    const w = new Worker(new URL("./surfaces.worker.ts", import.meta.url));
    await new Promise<void>((done, fail) => {
      let left = NAMES.length;
      w.onmessage = (e: MessageEvent<{ name: SurfaceName; raw: S.Raw }>) => {
        raw[e.data.name] = e.data.raw;
        if (--left === 0) done();
      };
      w.onerror = fail;
      w.postMessage(NAMES);
    }).finally(() => w.terminate());
  } catch {
    /* no workers here: one per task, so at least no single long freeze */
    for (const n of NAMES) {
      raw[n] ??= MAKE[n]();
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  const { handling, ...rest } = raw;
  const out = {} as Record<Exclude<SurfaceName, "handling">, Surface>;
  for (const n of Object.keys(rest) as (keyof typeof rest)[]) out[n] = asSurface(rest[n]);
  return { ...out, handling: toTex(handling.maps[0], handling.size, handling.size, 1) };
}

/* one at a time, for the offline renders in scripts/stage-objects */
export const tolex = () => asSurface(S.tolex());
export const bookcloth = () => asSurface(S.bookcloth());
export const fibreboard = () => asSurface(S.fibreboard());
export const moulded = () => asSurface(S.moulded());
export const enamel = () => asSurface(S.enamel());
export const webbing = () => asSurface(S.webbing());
export const pageEdges = () => asSurface(S.pageEdges());
