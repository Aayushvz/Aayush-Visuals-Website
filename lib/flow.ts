/*
  A full-bleed moving gradient, drawn by a small shader.

  It is drawn small and stretched, since there is nothing sharp in one, so it
  costs next to nothing. It only runs while its canvas is on screen, and
  stands still for anyone who has asked for less motion. The canvas starts at
  opacity 0 and is shown once something is on it, so whatever is painted
  behind it is what there is without WebGL.
*/

import { saving, whenQuiet } from "./ahead";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

/* shared by the shaders: the size of the canvas, the seconds gone by, a soft
   round light, and folding space over itself, which is what makes it flow */
const HEAD = `
precision highp float;
uniform vec2 size; uniform float t;
float blob(vec2 p, vec2 c, float r){ vec2 d=p-c; return exp(-dot(d,d)/(r*r)); }
vec2 fold(vec2 q){
  q+=.20*vec2(sin(q.y*2.6+t*.50),cos(q.x*2.2-t*.42));
  q+=.13*vec2(sin(q.y*4.1-t*.36+1.7),cos(q.x*3.7+t*.47+.6));
  q+=.07*vec2(sin(q.y*6.3+t*.58+4.),cos(q.x*5.9-t*.40+2.));
  return q;
}
/* a grain too fine to see, which keeps slow gradients from banding */
float grain(){ return (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.; }
`;

export type Uniforms = Record<string, number | readonly number[]>;

/* `watch` is what has to be on screen for it to run, if not the canvas.
   `res` is the most pixels to draw along the longer side: a gradient needs
   very few, anything with an edge in it needs more. `image` is a picture the
   shader can read as `pic`; nothing is shown until it has arrived. */
/* `size` fixes the size of the canvas instead, for one that is only drawn to
   be copied from; `drawn` is called after every frame, while the picture can
   still be copied. `alpha` leaves what is not painted clear. `fps` is for
   what moves so slowly that fewer pictures a second look the same.

   Nothing is made before the page is quiet, or within three screens of it, and
   then it is made on the side: the driver puts the program together and the picture is
   unpacked while the page goes on scrolling. */
type Options = { uniforms?: () => Uniforms; res?: number; image?: string; size?: [number, number]; alpha?: boolean; watch?: Element; drawn?: () => void; fps?: number };

export function flow(cv: HTMLCanvasElement, frag: string, { uniforms, res = 720, image, size: fixed, alpha = false, watch, drawn, fps }: Options = {}) {
  let gl: WebGLRenderingContext;
  let prog: WebGLProgram;
  let gone = false;
  let poll = 0;
  let made = false;

  let begun = false;
  const make = () => {
    if (begun || gone) return;
    begun = true;
    const got = cv.getContext("webgl", { alpha, antialias: false, depth: false, powerPreference: "low-power" });
    const p = got?.createProgram();
    if (!got || !p) return;
    gl = got;
    prog = p;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    const aside = gl.getExtension("KHR_parallel_shader_compile");
    const take = () => {
      if (gone) return;
      if (aside && !gl.getProgramParameter(prog, aside.COMPLETION_STATUS_KHR)) { poll = window.setTimeout(take, 50); return; }
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const corner = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      made = true;
      size();
      wake();
    };
    take();
    if (image) void bring(image).then((pic) => {
      if (!pic || gone) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, pic);
      if ("close" in pic) pic.close();
      for (const [k, v] of [
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      ]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      ready = true;
      paint();
    });
  };

  const at = new Map<string, WebGLUniformLocation | null>();
  const where = (name: string) => {
    if (!at.has(name)) at.set(name, gl.getUniformLocation(prog, name));
    return at.get(name)!;
  };

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0;
  let seen = false;
  let last = 0;
  let painted = 0;
  let t = 8;

  let ready = !image;

  const paint = () => {
    if (!made || !ready) return;
    gl.uniform2f(where("size"), cv.width, cv.height);
    gl.uniform1f(where("t"), t);
    for (const [name, v] of Object.entries(uniforms?.() ?? {})) {
      if (typeof v === "number") gl.uniform1f(where(name), v);
      else gl.uniform3f(where(name), v[0], v[1], v[2]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    cv.style.opacity = "1";
    drawn?.();
  };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    t += Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (fps && now - painted < 1000 / fps - 5) return;
    painted = now;
    paint();
  };
  const wake = () => {
    const run = made && seen && !still.matches && !document.hidden;
    if (run && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const size = () => {
    if (!made) return;
    if (fixed) [cv.width, cv.height] = fixed;
    const k = Math.min(res > 720 ? 1 : 0.5, res / Math.max(1, cv.clientWidth, cv.clientHeight));
    if (!fixed) {
      cv.width = Math.max(2, Math.round(cv.clientWidth * k));
      cv.height = Math.max(2, Math.round(cv.clientHeight * k));
    }
    gl.viewport(0, 0, cv.width, cv.height);
    paint();
  };
  const lost = (e: Event) => { e.preventDefault(); seen = false; wake(); cv.style.opacity = "0"; };

  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); make(); } }, { rootMargin: "300% 0px" });
  near.observe(watch ?? cv);
  /* or as soon as the page has nothing else to do, so that it is not done
     while somebody is scrolling */
  const calm = saving() ? () => {} : whenQuiet(() => { if (!begun) { near.disconnect(); make(); } }, 2600);
  const ro = new ResizeObserver(size);
  if (!fixed) ro.observe(cv);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
  io.observe(watch ?? cv);
  still.addEventListener("change", wake);
  document.addEventListener("visibilitychange", wake);
  cv.addEventListener("webglcontextlost", lost);
  return () => {
    gone = true;
    clearTimeout(poll);
    near.disconnect();
    calm();
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    still.removeEventListener("change", wake);
    document.removeEventListener("visibilitychange", wake);
    cv.removeEventListener("webglcontextlost", lost);
  };
}

/* unpacked away from the page where the browser can do that */
async function bring(url: string): Promise<ImageBitmap | HTMLImageElement | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await createImageBitmap(await res.blob(), { colorSpaceConversion: "none" });
  } catch {
    const pic = new Image();
    pic.src = url;
    return pic.decode().then(() => pic, () => null);
  }
}
