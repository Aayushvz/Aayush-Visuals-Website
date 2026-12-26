"use client";

import { useEffect, type RefObject } from "react";
import { steady } from "@/lib/ahead";
import type { Night } from "./night";

const load = steady(() => import("./night"));

/*
  Brings the footer's night to life when somebody is about to see it, and
  stops it whenever they can't. The footer waits stuck behind most pages, so
  it is "on screen" all along; what tells is the marker that stands in front
  of it in the flow (see AnimationBudget). Until then, and on a machine that
  can't draw it, the still sky, sea and flame underneath are what there is.
*/
export default function useNight(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const before = el.parentElement?.previousElementSibling;
    const mark = before?.hasAttribute("data-anim-anchor") ? before : el;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false;
    let seen = false;
    let made: Night | null = null;

    const ahead = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        ahead.disconnect();
        void load().then((m) => {
          if (gone) return;
          made = m.night(el, still);
          made?.run(seen);
        });
      },
      { rootMargin: "99999px 0px 120% 0px" }
    );
    const here = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        made?.run(seen);
      },
      /* all the way up: on a short screen the marker is above the top edge
         by the time the footer fills it */
      { rootMargin: "99999px 0px 40px 0px" }
    );
    ahead.observe(mark);
    here.observe(mark);
    return () => {
      gone = true;
      ahead.disconnect();
      here.disconnect();
      made?.end();
    };
  }, [ref]);
}
