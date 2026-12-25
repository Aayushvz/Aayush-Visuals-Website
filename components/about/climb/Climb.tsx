"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { saving, whenQuiet } from "@/lib/ahead";
import { viewH } from "@/lib/viewport";
import type { Climb as Engine } from "./engine";
import { EVENING, MARKS, type Marks } from "./path";
import { say, stopsIn } from "./words";
import "./climb.css";

/*
  The climb: one picture that stays behind while the sections go by.

  The first frame is ordinary HTML (a painted sky, the name, and the land as
  a picture over it), so it is there before any script. The engine then draws
  the same thing, alive, over it, and goes on from there.

  The page is laid out for that only once it is known that it can move
  (`climb-on` on the root element, set before the first paint in
  app/about/page.tsx). Without script or WebGL, or for anyone who asked for
  less motion or less data, it is an ordinary page with a still picture to
  each section.
*/
const ON = "climb-on";
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || saving();
const useFirst = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function Climb({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<HTMLDivElement>(null);

  useFirst(() => {
    const html = document.documentElement;
    if (!calm()) html.classList.add(ON);
    return () => html.classList.remove(ON);
  }, []);

  useEffect(() => {
    const box = root.current;
    const cv = canvas.current;
    if (!box || !cv) return;
    /* the navbar is clear over the sunrise and the evening, and as on any pale
       page over the mist and the day between them */
    const over = (clear: boolean) => {
      const tone = clear ? "glass" : "mist";
      if (view.current && view.current.dataset.surface !== tone) view.current.dataset.surface = tone;
    };
    /* standing still, the picture is one screen high and ends in mist */
    const plain = () => over(window.scrollY < viewH() * 0.6);
    if (calm()) {
      plain();
      window.addEventListener("scroll", plain, { passive: true });
      return () => window.removeEventListener("scroll", plain);
    }

    let engine: Engine | null = null;
    let gone = false;
    let top = 0;
    let marks: Marks = MARKS;
    let stops: ReturnType<typeof stopsIn> = [];
    let here = false;
    const place = () => (window.scrollY - top) / viewH();

    /* where everything is: once now, and again only if the page changes shape */
    const measure = () => {
      const h = viewH();
      top = box.getBoundingClientRect().top + window.scrollY;
      stops = stopsIn(box, top, h);
      const of = (act: string) => stops.filter((s) => s.act === act).map((s) => s.span);
      /* the title of the trail stands as long as there are camps, or on an
         upright screen, where they share one place, until the first of them */
      const title = stops.find((s) => s.act === "title");
      const camps = of("camps");
      if (title && camps.length) title.span[1] = window.innerWidth < window.innerHeight ? camps[0][0] - 0.3 : camps[camps.length - 1][1];
      const packs = box.querySelector(".packs")?.getBoundingClientRect();
      const y = packs ? (packs.top + window.scrollY - top) / h : MARKS.cover[0];
      marks = {
        ledge: of("ledge"),
        camps,
        say: of("summit")[0] ?? MARKS.say,
        cover: packs ? [y, y + packs.height / h - 1] : MARKS.cover,
      };
      if (!marks.ledge.length || !marks.camps.length) marks = MARKS;
      engine?.marks(marks);
    };

    let was = place();
    /* the journey has a sky of its own, over all of this */
    const covered = (at: number) => at > marks.cover[0] + 0.34 && at < marks.cover[1] - 0.66;
    const look = () => engine?.see(here && !covered(place()));
    const words = (at: number) => { if (box.classList.contains("climb--live")) say(stops, at); };
    let still = false;
    const scroll = () => {
      if (still) return plain();
      const at = place();
      if (at < -1 || at > marks.cover[1] + EVENING + 1.5) return;
      const jump = Math.abs(at - was) > 1.5;
      engine?.scroll(at, jump);
      was = at;
      look();
      if (jump || covered(at)) words(at);
      if (at > marks.ledge[0][0]) engine?.load("trail");
      if (at > marks.camps[2][0]) engine?.load("summit");
      over(at < 0.95 || at > marks.cover[1] + 0.34);
    };
    const lean = (e: PointerEvent) => { if (e.pointerType === "mouse") engine?.lean((e.clientX / window.innerWidth) * 2 - 1); };
    const io = new IntersectionObserver(([e]) => { here = e.isIntersecting; look(); });

    /* a link reached with the keyboard may be in words that are not out yet */
    const focus = (e: FocusEvent) => {
      const stop = stops.find((s) => s.words.some((w) => w.contains(e.target as Node)));
      if (!stop) return;
      const at = place();
      if (at < stop.span[0] + 0.05 || at > stop.span[1]) window.scrollTo({ top: top + (stop.span[0] + 0.12) * viewH() });
    };

    let quiet = () => {};
    const stay = () => { still = true; document.documentElement.classList.remove(ON); plain(); };
    void Promise.all([import("./engine"), document.fonts.ready]).then(([{ climb }]) => {
      if (gone) return;
      engine = climb(cv, {
        small: window.matchMedia("(max-width: 820px), (pointer: coarse)").matches,
        font: getComputedStyle(box).fontFamily,
        onReady: () => {
          box.classList.add("climb--live");
          say(stops, place());
          engine?.load("ledge");
          quiet = whenQuiet(() => engine?.load("trail"), 1200);
        },
        onFrame: words,
        onLost: () => {
          box.classList.remove("climb--live");
          stops.forEach((s) => s.words.forEach((w) => w.removeAttribute("style")));
          stay();
        },
      });
      if (!engine) return stay();
      measure();
      engine.scroll(place(), true);
      scroll();
      io.observe(box);
    }).catch(stay);

    measure();
    const ro = new ResizeObserver(() => { measure(); scroll(); });
    ro.observe(document.body);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pointermove", lean, { passive: true });
    box.addEventListener("focusin", focus);
    return () => {
      gone = true;
      quiet();
      box.classList.remove("climb--live");
      engine?.stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", lean);
      box.removeEventListener("focusin", focus);
    };
  }, []);

  return (
    <div className="climb" ref={root}>
      <div className="climb__view" ref={view} data-surface="glass" aria-hidden>
        <div className="climb__first">
          <span className="climb__name">aayush<span className="climb__about">about</span></span>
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
