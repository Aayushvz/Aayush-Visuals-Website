"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { lockScroll } from "@/lib/scrollLock";
import { markOutline } from "@/components/test/zhu/markGeometry";
import { SEEN_KEY, SILENT_ROUTES, type Show, type Sides } from "@/lib/ascii/shared";

/*
  Full-screen entrance preloader, mounted once in the root layout so it runs
  on every fresh document load and never on in-app navigation.

  One small word in the middle: "Aayush", said in a run of scripts (Hindi,
  Japanese, Korean, Tamil, Bengali, Russian, Chinese), landing back
  on the Latin; then the slash-and-dot logo, flat, and the sheet lifts away.
  On the homepage it waits (briefly) for the 3D hero to report its lit scene
  is up ("zh:ready") before lifting, so it never opens onto a blank canvas.

  That is for the first page someone opens. Reloading, or landing on another
  page in the same tab, only shows the logo and the ASCII sides for a moment:
  nobody needs the introduction twice.

  Two looks, to compare (?ldr=dark / ?ldr=light, light by default):
    light - white paper; the words and the logo in the colours of the ASCII
            sides (amber, coral, pink, violet, blue, teal), opening out word
            by word until the last name and the logo have all of them
    dark  - deep indigo, lilac-white words, a white logo

  The light look has ASCII sides: bright characters that roll in from the
  edges and clear out again just before the lift. Two versions to compare,
  ?ascii=tide / scripts (or ?ascii=off), at /test/loader.

  An inline script plays all of that while the page is still being parsed and
  this component is still on its way (lib/ascii/inline.ts; timings in
  lib/ascii/shared.ts). What is left to do here is the ending: once the run is
  over and the page is up, clear the sides and lift the sheet.

  Everything else that moves is opacity and transform on WAAPI, so it runs on the
  compositor while the page underneath is still hydrating.

  Contract with the rest of the site: scroll is locked while it shows; when
  the page is revealed it sets window.__preloaderDone and dispatches
  "preloader:done", which the heroes wait on. An 8s failsafe guarantees the
  site never stays locked behind it.
*/

/* "Aayush" around the world, ending where it started */
const NAMES = [
  "aayush",
  "आयुष",
  "アーユシュ",
  "아유시",
  "ஆயுஷ்",
  "আয়ুষ",
  "Аюш",
  "阿尤什",
  "aayush",
];

/* timing, ms. The hero gets this long past the run, and past the page being
   up, to report ready before we open */
const READY_GRACE = 1500;
/* the ASCII sides start clearing this long before the sheet moves; the lift
   eases in slowly, so they are gone by the time it is really travelling */
const SIDES_LEAD = 180;
const LIFT = 600;
const REDUCED_HOLD = 700;
const REDUCED_FADE = 300;

const EASE_INOUT = "cubic-bezier(0.76, 0, 0.24, 1)";

/* the slash-and-dot, flat, from the same measured outline as the 3D mark */
function Mark({ className, gradient }: { className?: string; gradient: boolean }) {
  const { bar, dot } = markOutline();
  const pts = bar.map(([x, y]) => `${x.toFixed(4)},${(-y).toFixed(4)}`).join(" ");
  const fill = gradient ? "url(#ldr-mark-grad)" : "currentColor";
  return (
    <svg className={className} viewBox="-0.66 -0.52 1.32 1.04" aria-hidden focusable="false">
      {gradient && (
        <defs>
          {/* the last word's gradient, same colours and slant (globals.css) */}
          <linearGradient id="ldr-mark-grad" x1="-0.6" y1="-0.1" x2="0.6" y2="0.1" gradientUnits="userSpaceOnUse">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <stop key={n} offset={(n - 1) / 5} style={{ stopColor: `var(--ldr-${n})` }} />
            ))}
          </linearGradient>
        </defs>
      )}
      <polygon points={pts} fill={fill} />
      <circle cx={dot.cx} cy={-dot.cy} r={dot.r} fill={fill} />
    </svg>
  );
}

export default function Preloader() {
  const pathname = usePathname();
  const [done, setDone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  /* the look: light unless ?ldr=dark (read once, client side) */
  const [light, setLight] = useState(true);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("ldr") === "dark") setLight(false);
  }, []);

  /* frozen at mount: this belongs to the document load, not the route */
  const [silent] = useState(() =>
    SILENT_ROUTES.some((r) => pathname === r || pathname?.startsWith(`${r}/`)),
  );

  useEffect(() => {
    if (silent) return;
    const root = rootRef.current;
    if (!root) return;

    const W = window as Window & { __preloaderDone?: boolean; __zhReady?: boolean; __ldrSides?: Sides; __ldrShow?: Show };
    const unlockScroll = lockScroll();
    const timers: number[] = [];
    let sheet: Animation | null = null;
    /* already running, unless this visit does not have them */
    const sides = W.__ldrSides;
    let announced = false;
    let finished = false;

    /* the page is being revealed: the heroes start their intros now */
    const announce = () => {
      if (announced) return;
      announced = true;
      /* marked once it has actually been seen, not when it starts: in dev the
         effect runs twice, and the second run would skip the first visit */
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* storage blocked */
      }
      W.__preloaderDone = true;
      window.dispatchEvent(new Event("preloader:done"));
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      sides?.stop();
      announce();
      unlockScroll();
      setDone(true);
    };
    /* the site must never stay locked behind this overlay */
    timers.push(window.setTimeout(finish, 8000));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      root.classList.add("ldr--static");
      let again = false;
      try {
        again = sessionStorage.getItem(SEEN_KEY) === "1";
      } catch {
        /* storage blocked: treat it as a first visit */
      }
      /* the name has been up since the first paint, and that counts */
      const up = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? performance.now();
      const left = again ? 0 : Math.max(0, up + REDUCED_HOLD - performance.now());
      timers.push(
        window.setTimeout(() => {
          announce();
          root.classList.add("ldr--fade");
        }, left),
        window.setTimeout(finish, left + REDUCED_FADE),
      );
      return () => {
        timers.forEach(clearTimeout);
        unlockScroll();
      };
    }

    /* the sheet lifts away */
    const lift = () => {
      if (finished) return;
      announce();
      /* the page is theirs from here; no need to wait for the sheet to land */
      unlockScroll();
      root.style.pointerEvents = "none";
      sheet = root.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], {
        duration: LIFT,
        easing: EASE_INOUT,
        fill: "forwards",
      });
      sheet.onfinish = finish;
      /* a background tab can stall the animation clock; the timer can't be */
      timers.push(window.setTimeout(finish, LIFT + 60));
    };

    /* the sides clear first, and the sheet follows them out */
    const leave = () => {
      if (!sides) return lift();
      sides.exit();
      timers.push(window.setTimeout(lift, SIDES_LEAD));
    };

    /* on the homepage, lift only once the 3D hero is lit (or after a grace) */
    const liftWhenReady = () => {
      if (!document.querySelector(".zh-frame") || W.__zhReady) return leave();
      let gone = false;
      const go = () => {
        window.removeEventListener("zh:ready", go);
        if (gone) return;
        gone = true;
        leave();
      };
      window.addEventListener("zh:ready", go);
      timers.push(window.setTimeout(go, READY_GRACE));
    };

    /* The run is usually long over. A background tab never starts it at all,
       so don't wait on it for ever */
    let begun = false;
    const begin = () => {
      if (begun || finished) return;
      begun = true;
      liftWhenReady();
    };
    (W.__ldrShow?.end ?? Promise.resolve()).then(begin);
    timers.push(window.setTimeout(begin, 2600));

    /* the sides are left running: they were started once, by the page, and
       only finish() ends them */
    return () => {
      finished = true;
      timers.forEach(clearTimeout);
      sheet?.cancel();
      unlockScroll();
    };
  }, [silent]);

  if (silent || done) return null;

  return (
    <div ref={rootRef} className={`preloader ldr ldr--${light ? "light" : "dark"}`} aria-hidden role="presentation">
      {/* written as raw HTML so that React leaves the canvases alone: they are
          drawn on and handed to a worker before hydration gets here */}
      <div className="ldr__sides" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '<canvas class="ldr__ascii"></canvas><canvas class="ldr__ascii"></canvas>' }} />
      <div className="ldr__stage">
        {NAMES.map((n, i) => (
          <span
            key={i}
            className="ldr__name"
            /* 0 -> 1 along the run: how much of the gradient this word shows */
            style={{ "--t": (i / (NAMES.length - 1)).toFixed(3) } as React.CSSProperties}
          >
            {n}
          </span>
        ))}
        <div className="ldr__mark">
          <Mark gradient={light} />
        </div>
      </div>
    </div>
  );
}
