"use client";

import { useEffect, useRef } from "react";

/*
  A portrait in dots of ink: the darker the picture, the bigger the dot. Under
  the mouse the dots part, and turn violet. It is drawn once and left alone;
  only while a mouse is moving over it is it drawn again.
*/
const INK = "#241f33";
const LIT = "#7c4ddb";

export default function DotPortrait({ src, label }: { src: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const pen = cv?.getContext("2d");
    if (!cv || !pen) return;
    let gone = false;
    let raf = 0;
    let dots = new Float32Array(0);
    let w = 0;
    let h = 0;
    let gap = 6;
    let x = 0;
    let y = 0;
    let toX = 0;
    let toY = 0;
    let pull = 0;
    let over = false;
    const img = new Image();

    const lay = () => {
      w = cv.clientWidth;
      h = cv.clientHeight;
      if (!w || !h || !img.width) return;
      const k = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * k;
      cv.height = h * k;
      pen.setTransform(k, 0, 0, k, 0, 0);
      gap = Math.max(4.6, w / 92);
      /* one point of a small copy for every dot, in rows that are staggered */
      const c = Math.ceil(w / gap);
      const r = Math.ceil(h / (gap * 0.87));
      const small = document.createElement("canvas");
      small.width = c * 2;
      small.height = r;
      const p = small.getContext("2d", { willReadFrequently: true })!;
      const fit = Math.max(w / img.width, h / img.height);
      const sw = w / fit;
      const sh = h / fit;
      p.drawImage(img, (img.width - sw) / 2, img.height - sh, sw, sh, 0, 0, c * 2, r);
      const d = p.getImageData(0, 0, c * 2, r).data;
      const out: number[] = [];
      for (let j = 0; j < r; j++) {
        for (let i = 0; i < c; i++) {
          const q = (j * c * 2 + i * 2 + (j % 2)) * 4;
          const a = d[q + 3] / 255;
          if (a < 0.3) continue;
          const light = (0.2126 * d[q] + 0.7152 * d[q + 1] + 0.0722 * d[q + 2]) / 255;
          if (light > 0.93) continue;
          /* it thins out into the mist at its foot */
          const foot = Math.min(1, (1 - j / r) / 0.2);
          const size = Math.sqrt(Math.max(0, 1.02 - light ** 0.8)) * a * foot;
          if (size > 0.12) out.push((i + 0.25 + (j % 2) * 0.5) * gap, (j + 0.5) * gap * 0.87, size * gap * 0.60);
        }
      }
      dots = Float32Array.from(out);
      draw();
    };

    const draw = () => {
      pen.clearRect(0, 0, w, h);
      const reach = Math.min(w, h) * 0.26;
      const near = new Path2D();
      const rest = new Path2D();
      for (let i = 0; i < dots.length; i += 3) {
        let px = dots[i];
        let py = dots[i + 1];
        let s = dots[i + 2];
        let path = rest;
        if (pull > 0.01) {
          const dx = px - x;
          const dy = py - y;
          const d = Math.hypot(dx, dy);
          if (d < reach) {
            const k = (1 - d / reach) ** 2 * pull;
            px += (dx / (d || 1)) * k * gap * 3.4;
            py += (dy / (d || 1)) * k * gap * 3.4;
            s *= 1 + k * 0.5;
            if (k > 0.1) path = near;
          }
        }
        path.moveTo(px + s, py);
        path.arc(px, py, s, 0, 6.2832);
      }
      pen.fillStyle = INK;
      pen.fill(rest);
      pen.fillStyle = LIT;
      pen.fill(near);
    };

    const step = () => {
      raf = 0;
      x += (toX - x) * 0.22;
      y += (toY - y) * 0.22;
      pull += ((over ? 1 : 0) - pull) * 0.12;
      if (!over && pull < 0.01) pull = 0;
      draw();
      if (over ? Math.abs(toX - x) + Math.abs(toY - y) + (1 - pull) * 20 > 0.3 : pull > 0) raf = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = cv.getBoundingClientRect();
      toX = e.clientX - r.left;
      toY = e.clientY - r.top;
      if (!over && pull === 0) { x = toX; y = toY; }
      over = true;
      if (!raf) raf = requestAnimationFrame(step);
    };
    const leave = () => { over = false; if (!raf) raf = requestAnimationFrame(step); };

    const ro = new ResizeObserver(lay);
    img.src = src;
    img.decode().then(() => { if (!gone) ro.observe(cv); }).catch(() => {});
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) {
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerleave", leave);
    }
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerleave", leave);
    };
  }, [src]);

  return <canvas ref={ref} role="img" aria-label={label} />;
}
