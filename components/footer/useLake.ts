"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { saving, steady } from "@/lib/ahead";
import { india } from "./clock";
import type { Lake } from "./lake";

const load = steady(() => import("./lake"));

/** the hour the plain picture was taken at, and the live one starts from */
export const DAWN = 6.5;

/*
  Brings the lake to life when somebody is about to see it, and rests it
  whenever they can't. The footer waits stuck behind the page, so it is "on
  screen" all along; what tells is the marker in front of it in the flow (see
  AnimationBudget).

  When it is uncovered the day runs on from dawn to the hour it is in India,
  and from then on it keeps to that, until somebody picks an hour of their own.
*/
export default function useLake(root: RefObject<HTMLElement | null>) {
  const [hour, setHour] = useState(DAWN);
  const [own, setOwn] = useState(false);
  /* nothing yet; near, so the plain picture is wanted; the live one is on show;
     or there will be no live one, and the plain one it is */
  const [state, setState] = useState<"" | "near" | "live" | "plain">("");
  const made = useRef<Lake | null>(null);
  const at = useRef(DAWN);
  const run = useRef(0);
  const mine = useRef(false);

  const show = useCallback((to: number, cut = true) => {
    at.current = to;
    setHour(to);
    made.current?.hour(to, cut);
  }, []);

  /* from the hour on show to another, by way of all those between */
  const travel = useCallback((to: number, seconds: number) => {
    cancelAnimationFrame(run.current);
    const from = at.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return show(to);
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const f = Math.min(1, (now - began) / 1000 / seconds);
      show(f < 1 ? from + (to - from) * (1 - (1 - f) ** 3) : to % 24);
      run.current = f < 1 ? requestAnimationFrame(step) : 0;
    };
    run.current = requestAnimationFrame(step);
  }, [show]);

  const pick = useCallback((to: number) => {
    cancelAnimationFrame(run.current);
    run.current = 0;
    mine.current = true;
    setOwn(true);
    show(((to % 24) + 24) % 24, false);
  }, [show]);

  const back = useCallback(() => {
    mine.current = false;
    setOwn(false);
    /* the short way round */
    const now = india();
    const gap = ((((now - at.current) % 24) + 36) % 24) - 12;
    travel(at.current + gap, 0.6 + Math.abs(gap) * 0.09);
  }, [travel]);

  useEffect(() => {
    const el = root.current;
    const cv = el?.querySelector("canvas");
    if (!el || !cv) return;
    const mark = [el.previousElementSibling, el.parentElement?.previousElementSibling].find((e) => e?.hasAttribute("data-anim-anchor")) ?? el;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false;
    let seen = false;

    const ahead = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        ahead.disconnect();
        setState("near");
        void load().then((m) => {
          if (gone) return;
          made.current = m.lake(cv, {
            small: window.innerWidth < 760,
            thin: saving(),
            still,
            font: getComputedStyle(el).fontFamily,
            hour: at.current,
            words: () => {
              const all = cv.getBoundingClientRect();
              const links = el.querySelector("nav")!.getBoundingClientRect();
              const last = el.querySelector(".lakeFooter__sign a")!.getBoundingClientRect().right;
              const top = el.querySelector(".lakeFooter__clock")!.getBoundingClientRect().top;
              return { top: Math.min(top, links.top) - all.top, right: links.right - all.left, bottom: links.bottom - all.top, last: last - all.left };
            },
            onReady: () => setState("live"),
            onEnd: () => setState("plain"),
          });
          if (made.current) made.current.see(seen);
          else setState("plain");
        });
      },
      { rootMargin: "99999px 0px 120% 0px" }
    );
    const here = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        made.current?.see(seen);
      },
      /* all the way up: on a short screen the marker is above the top edge
         by the time the footer fills it */
      { rootMargin: "99999px 0px 40px 0px" }
    );
    /* a third of it is out: the day begins */
    const out = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        out.disconnect();
        const now = india();
        if (!mine.current) travel(now > DAWN ? now : now + 24, 1.4 + (((now - DAWN + 24) % 24) / 24) * 1.8);
      },
      { rootMargin: "99999px 0px -30% 0px" }
    );
    for (const io of [ahead, here, out]) io.observe(mark);

    const tick = window.setInterval(() => {
      if (seen && !mine.current && !run.current && at.current !== DAWN) show(india());
    }, 5000);
    return () => {
      gone = true;
      for (const io of [ahead, here, out]) io.disconnect();
      window.clearInterval(tick);
      cancelAnimationFrame(run.current);
      made.current?.end();
      made.current = null;
    };
  }, [root, show, travel]);

  return { hour, own, state, pick, back, lake: made };
}
