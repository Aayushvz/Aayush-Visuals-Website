import * as THREE from "three";
import { breathe, pacer } from "@/lib/three/warm";

/*
  Lettering, put on each box the way that box would really carry it:
  cast metal, gold foil, stencilled spray, pad print and enamel. The
  words are drawn with the site's own faces; the relief that catches the
  light comes from the same drawing.
*/

const W = 1024;

/** next/font hashes its family names, so read them off the page */
function family(cssVar: string, fallback: string) {
  for (const el of [document.documentElement, document.body]) {
    const v = getComputedStyle(el).getPropertyValue(cssVar).trim();
    if (v) return v;
  }
  return fallback;
}

export interface Label {
  /** white artwork in rgb, coverage in alpha */
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  aspect: number;
}

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

async function build(h: number, draw: Draw, relief: number, soften: number): Promise<Label> {
  /* one label a frame: someone is usually scrolling while these are made */
  await breathe();
  const c = document.createElement("canvas");
  c.width = W;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  draw(ctx, W, h);
  const src = ctx.getImageData(0, 0, W, h);
  const turn = pacer();

  /* relief from a softened copy of the artwork */
  const b = document.createElement("canvas");
  b.width = W;
  b.height = h;
  const bx = b.getContext("2d", { willReadFrequently: true })!;
  bx.filter = `blur(${soften}px)`;
  bx.drawImage(c, 0, 0);
  const hs = bx.getImageData(0, 0, W, h).data;
  const out = bx.createImageData(W, h);
  const px = out.data;
  const s = relief / 255;
  for (let y = 0; y < h; y++) {
    if (y % 16 === 0) await turn();
    const up = (y > 0 ? -W : 0) * 4 + 3;
    const down = (y < h - 1 ? W : 0) * 4 + 3;
    for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4;
      const nx = (hs[k + (x > 0 ? -1 : 3)] - hs[k + (x < W - 1 ? 7 : 3)]) * s;
      const ny = (hs[k + down] - hs[k + up]) * s;
      const l = 127 / Math.sqrt(nx * nx + ny * ny + 1);
      px[k] = nx * l + 128;
      px[k + 1] = ny * l + 128;
      px[k + 2] = l + 128;
      px[k + 3] = 255;
    }
  }
  await turn();
  bx.filter = "none";
  bx.putImageData(out, 0, 0);

  /* colour bleed: keep rgb white under the transparent parts so the
     filtered edge never picks up a dark fringe */
  for (let i = 0; i < src.data.length; i += 4) src.data[i] = src.data[i + 1] = src.data[i + 2] = 255;
  const map = new THREE.DataTexture(
    new Uint8Array(src.data.buffer.slice(0)),
    W,
    h,
    THREE.RGBAFormat
  ) as unknown as THREE.CanvasTexture;
  map.flipY = true;
  const normal = new THREE.CanvasTexture(b);
  for (const t of [map, normal]) {
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, normal, aspect: W / h };
}

/** centred, letterspaced text; returns the drawn width */
function spaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  baseline: number,
  gap: number,
  each?: (ch: string, x: number, w: number) => void
) {
  const ws = [...text].map((ch) => ctx.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
  let x = cx - total / 2;
  [...text].forEach((ch, i) => {
    ctx.fillText(ch, x, baseline);
    each?.(ch, x, ws[i]);
    x += ws[i] + gap;
  });
  return total;
}

/** knock small holes and thin spots into dried ink or foil */
function age(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < amount; i++) {
    ctx.globalAlpha = 0.25 + r() * 0.6;
    ctx.beginPath();
    ctx.ellipse(r() * w, r() * h, 0.5 + r() * 2.2, 0.4 + r() * 1.3, r() * 3, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

export async function makeLabels() {
  const archivo = family("--font-archivo", "Archivo, sans-serif");
  const serif = family("--font-serif", "Georgia, serif");
  const sans = family("--font-primary", "system-ui, sans-serif");
  try {
    await Promise.all([
      document.fonts.load(`800 120px ${archivo}`),
      document.fonts.load(`400 120px ${serif}`),
      document.fonts.load(`700 120px ${sans}`),
    ]);
  } catch {
    /* system faces will do */
  }

  const music = await build(
    200,
    (c, w, h) => {
      c.font = `800 expanded 116px ${archivo}`;
      spaced(c, "MUSIC", w / 2, h * 0.7, 34);
    },
    5,
    2.4
  );

  const books = await build(
    180,
    (c, w, h) => {
      c.font = `400 128px ${serif}`;
      spaced(c, "BOOKS", w / 2, h * 0.73, 40);
      age(c, w, h, 260, 77);
    },
    -2.4,
    1.6
  );

  /* two fine rules and a heavier one, tooled across the spine */
  const rules = await build(
    64,
    (c, w, h) => {
      void h;
      c.fillRect(0, 10, w, 5);
      c.fillRect(0, 26, w, 13);
      c.fillRect(0, 50, w, 5);
      age(c, w, 64, 120, 31);
    },
    -2,
    1.2
  );

  const movies = await build(
    240,
    (c, w, h) => {
      c.font = `800 condensed 204px ${archivo}`;
      const cuts: [number, number][] = [];
      spaced(c, "MOVIES", w / 2, h * 0.8, 24, (ch, x, cw) => {
        /* bridges, where a cut stencil has to hold its own middle */
        if ("OS".includes(ch)) cuts.push([x + cw / 2 - 5, 10]);
        if (ch === "E") cuts.push([x + cw * 0.46, 9]);
        if ("MV".includes(ch)) cuts.push([x + cw / 2 - 4, 8]);
      });
      cuts.forEach(([x, cw]) => c.clearRect(x, 0, cw, h));
      age(c, w, h, 900, 13);
      /* a breath of overspray past the edge of the card */
      let s = 99;
      const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 500; i++) {
        c.globalAlpha = r() * 0.3;
        c.fillRect(w * 0.08 + r() * w * 0.84, h * 0.08 + r() * h * 0.84, 1.6, 1.6);
      }
      c.globalAlpha = 1;
    },
    1.2,
    1.4
  );

  const games = await build(
    200,
    (c, w, h) => {
      c.font = `700 150px ${sans}`;
      c.save();
      c.transform(1, 0, -0.16, 1, 26, 0);
      spaced(c, "GAMES", w / 2, h * 0.76, 10);
      c.restore();
    },
    2.4,
    1.8
  );

  const playground = await build(
    140,
    (c, w, h) => {
      c.font = `700 112px ${sans}`;
      spaced(c, "PLAYGROUND", w / 2, h * 0.78, 13);
    },
    2,
    1.6
  );

  return { music, books, rules, movies, games, playground };
}

export type Labels = Awaited<ReturnType<typeof makeLabels>>;
