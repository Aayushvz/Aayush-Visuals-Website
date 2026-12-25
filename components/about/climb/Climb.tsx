"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { saving } from "@/lib/ahead";
import { viewH } from "@/lib/viewport";
import type { Climb as Engine } from "./engine";
import "./climb.css";

/*
  The climb: one picture that stays behind while the sections go by.

  The first frame is ordinary HTML (a painted sky, the name, and the land as
  a picture over it), so it is there before any script. The engine then draws
  the same thing, alive, over it. Without WebGL, or for anyone who asked for
  less motion or less data, the first frame simply stays.
*/
export default function Climb({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = root.current;
    const cv = canvas.current;
    if (!box || !cv) return;
    if (saving()) { box.classList.add("climb--still"); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let engine: Engine | null = null;
    let gone = false;
    let top = 0;
    const measure = () => { top = box.getBoundingClientRect().top + window.scrollY; };
    const place = () => (window.scrollY - top) / viewH();
    let was = place();
    const scroll = () => {
      const at = place();
      engine?.scroll(at, Math.abs(at - was) > 1.5);
      was = at;
      /* the navbar is clear over the sunrise, and as on any cream page over
         the morning mist */
      const tone = at < 0.95 ? "glass" : "mist";
      if (view.current && view.current.dataset.surface !== tone) view.current.dataset.surface = tone;
    };
    const resize = () => { measure(); scroll(); };
    const lean = (e: PointerEvent) => { if (e.pointerType === "mouse") engine?.lean((e.clientX / window.innerWidth) * 2 - 1); };
    const io = new IntersectionObserver(([e]) => engine?.see(e.isIntersecting));

    void Promise.all([import("./engine"), document.fonts.ready]).then(([{ climb }]) => {
      if (gone) return;
      engine = climb(cv, {
        small: window.matchMedia("(max-width: 820px), (pointer: coarse)").matches,
        font: getComputedStyle(box).fontFamily,
        onReady: () => box.classList.add("climb--live"),
        onLost: () => box.classList.remove("climb--live"),
      });
      if (!engine) box.classList.add("climb--still");
      measure();
      engine?.scroll(place(), true);
      io.observe(box);
    }).catch(() => { /* the first frame is still there */ });

    measure();
    const ro = new ResizeObserver(resize);
    ro.observe(document.body);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pointermove", lean, { passive: true });
    return () => {
      gone = true;
      box.classList.remove("climb--live");
      engine?.stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", lean);
    };
  }, []);

  return (
    <div className="climb" ref={root}>
      <div className="climb__view" ref={view} data-surface="glass" aria-hidden>
        <div className="climb__first">
          <span className="climb__name">aayush</span>
          <picture>
            <source media="(max-aspect-ratio: 5/4)" srcSet="/about/climb/first-tall.webp" />
            <img className="climb__land" src="/about/climb/first-wide.webp" alt="" fetchPriority="high" decoding="async" />
          </picture>
        </div>
        <canvas className="climb__canvas" ref={canvas} />
      </div>
      <div className="climb__acts">{children}</div>
    </div>
  );
}
