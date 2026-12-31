"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import PageLink from "@/components/PageLink";
import GlassObject from "./GlassObject";

/*
  The five services, as boards that land on one another. On each, a glass
  object that stands for the service sits half behind a frosted pane, and the
  three projects that prove it share one tray: the one being looked at opens,
  the other two fold to a strip.

  Nothing here asks the browser for a blur. Whatever is seen through frosted
  glass is a second picture, blurred beforehand and laid exactly over the
  first, so scrolling and hovering only ever move finished pictures.
*/

export type Board = {
  title: string;
  text: string;
  color: string;
  glow: [string, string];
  type: "ink" | "white";
  object: string;
  work: { id: string; name: string; src: string; soft: string }[];
};

function One({ board, index }: { board: Board; index: number }) {
  const [open, setOpen] = useState(0);
  const object = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  /* the object turns a little towards the mouse */
  const lean = (e: PointerEvent<HTMLLIElement>) => {
    if (e.pointerType !== "mouse" || raf.current) return;
    const el = e.currentTarget;
    const { clientX, clientY } = e;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const b = el.getBoundingClientRect();
      object.current?.style.setProperty("--px", (((clientX - b.left) / b.width) * 2 - 1).toFixed(2));
      object.current?.style.setProperty("--py", (((clientY - b.top) / b.height) * 2 - 1).toFixed(2));
    });
  };
  const rest = () => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    object.current?.style.setProperty("--px", "0");
    object.current?.style.setProperty("--py", "0");
    setOpen(0);
  };

  return (
    <li
      className={`board board--${board.type}`}
      style={{ "--color": board.color, "--a": board.glow[0], "--b": board.glow[1], "--i": index } as CSSProperties}
      onPointerMove={lean}
      onPointerLeave={rest}
    >
      <div className="board__text">
        <h3>{board.title}</h3>
        <GlassObject name={board.object} ref={object} />
        <p className="hglass">{board.text}</p>
      </div>
      <ul className="tray hglass">
        {board.work.map((w, i) => (
          <li key={w.id} className={i === open ? "is-open" : undefined} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}>
            <PageLink href={`/work/${w.id}`} aria-label={w.name} onFocus={() => setOpen(i)}>
              <img src={w.src} alt="" loading="lazy" decoding="sync" />
              <span className="tray__frost" aria-hidden>
                <img src={w.soft} alt="" decoding="sync" />
                <b>{w.name}</b>
              </span>
              <span className="tray__name hglass" aria-hidden>
                {w.name}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7M8.5 7H17v8.5" />
                </svg>
              </span>
            </PageLink>
          </li>
        ))}
      </ul>
      <span className="board__dim" aria-hidden />
    </li>
  );
}

/* the scroll itself as a clock (Chrome, Edge, Safari 26). Not in TypeScript's
   own list yet. Where it is missing the boards still stack, without stepping back */
type ScrollClock = new (o: { source: Element }) => AnimationTimeline;

export default function Boards({ boards }: { boards: Board[] }) {
  const list = useRef<HTMLUListElement>(null);

  /*
    A board steps back and dims as the next ones land on it.

    Both are handed to the browser once, tied to the scroll position, and run
    on the graphics side from there: no script runs while scrolling and no
    board is ever redrawn. (Done from script, a frame at a time, it redrew
    every board at every new size: 35 frames a second instead of 60.)
  */
  useEffect(() => {
    const ul = list.current;
    const Clock = (window as unknown as { ScrollTimeline?: ScrollClock }).ScrollTimeline;
    if (!ul || !Clock) return;
    const all = [...ul.children] as HTMLElement[];
    const clock = new Clock({ source: document.documentElement });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let running: Animation[] = [];

    const set = () => {
      running.forEach((a) => a.cancel());
      running = [];
      if (calm.matches || getComputedStyle(all[0]).position !== "sticky") return;
      const gap = parseFloat(getComputedStyle(ul).rowGap) || 0;
      const stick = all.map((el) => parseFloat(getComputedStyle(el).top));
      let y = ul.getBoundingClientRect().top + window.scrollY;
      /* where each board would be if it did not stick */
      const tops = all.map((el) => {
        const at = y;
        y += el.offsetHeight + gap;
        return at;
      });
      const n = all.length;
      const end = tops[n - 1] - stick[n - 1];
      all.slice(0, -1).forEach((el, i) => {
        const range = { timeline: clock, rangeStart: `${tops[i + 1] - stick[i] - el.offsetHeight}px`, rangeEnd: `${end}px`, fill: "both" } as KeyframeAnimationOptions;
        const under = n - 1 - i;
        running.push(
          el.animate({ transform: ["scale(1)", `scale(${1 - under * 0.035})`] }, range),
          el.lastElementChild!.animate({ opacity: [0, under * 0.2] }, range),
        );
      });
    };

    set();
    /* anything above that changes height moves the boards */
    const ro = new ResizeObserver(set);
    ro.observe(document.body);
    all.forEach((el) => ro.observe(el));
    calm.addEventListener("change", set);
    return () => {
      ro.disconnect();
      calm.removeEventListener("change", set);
      running.forEach((a) => a.cancel());
    };
  }, []);

  return (
    <ul className="hire__boards" ref={list}>
      {boards.map((b, i) => (
        <One key={b.title} board={b} index={i} />
      ))}
    </ul>
  );
}
