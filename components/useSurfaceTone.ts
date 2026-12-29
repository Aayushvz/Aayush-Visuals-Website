"use client";

import { useEffect, useState, type RefObject } from "react";

/*
  Reports whether the page surface beneath a fixed element is dark or
  light, so floating chrome (navbar pills) can restyle itself per
  section while scrolling. A surface marked data-surface="glass" (the 3D
  hero) reports "glass": the pills go clear there instead of covering it. Samples the element stack under the pill's
  centre each scroll frame and picks the first opaque background color.
*/
/*
  Full-screen chrome painted temporarily OVER the page: the preloader, a route
  transition. Not what the pill is sitting on, and reading one is how the bar
  ends up dark on a cream page - the preloader's purple panel is the topmost
  thing at mount, so the first sample takes its tone and keeps it until
  something scrolls. The settle pass below does not outlast it.

  Identified structurally rather than by name: an overlay is anchored to a
  `fixed` ancestor covering the viewport. Real backdrops do not match - the
  hero covers the viewport but is `sticky`, and the sections are in flow.
*/
function isOverlay(el: Element): boolean {
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
    if (getComputedStyle(n).position !== "fixed") continue;
    const b = n.getBoundingClientRect();
    if (b.width >= window.innerWidth * 0.98 && b.height >= window.innerHeight * 0.98) {
      return true;
    }
  }
  return false;
}

type Tone = "dark" | "light" | "glass";

/* what each page opens on, so the bar is right in the HTML and does not turn
   from dark to light as the page wakes up */
function opening(path: string): Tone {
  if (path === "/" || path === "/about" || path === "/playground") return "glass";
  return path === "/work" || path.startsWith("/work/") || path === "/hire" ? "light" : "dark";
}

export default function useSurfaceTone(ref: RefObject<HTMLElement | null>, path: string) {
  const [tone, setTone] = useState<Tone>(() => opening(path));

  useEffect(() => {
    let raf = 0;
    let lastY = Number.NaN;

    const sample = (force = false) => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      /* elementsFromPoint is a hit test and getComputedStyle resolves
         style — both force synchronous layout/recalc, so doing this on
         every scroll frame was a per-frame stall. The tone only flips at
         section boundaries (hundreds of px apart), so sampling once per
         ~16px of travel is indistinguishable and much cheaper. Mount,
         resize and the post-transition settle pass force=true, since
         those can change the tone without any scrolling at all. */
      const y0 = window.scrollY;
      if (!force && Math.abs(y0 - lastY) < 16) return;

      const rect = el.getBoundingClientRect();
      /* the desktop bar on a phone, or the other way round: nobody sees it */
      if (!rect.width) return;
      lastY = y0;
      const x = Math.min(window.innerWidth - 1, Math.max(1, rect.left + rect.width / 2));
      const y = Math.min(window.innerHeight - 1, Math.max(1, rect.top + rect.height / 2));

      for (const under of document.elementsFromPoint(x, y)) {
        if (el.contains(under)) continue;
        /* asked first, as a page may itself be fixed and fill the screen
           (the title of the experiments page) */
        if (under.closest('[data-surface="glass"]')) {
          setTone("glass");
          return;
        }
        if (isOverlay(under)) continue;
        const style = getComputedStyle(under);
        /* SVG shapes (e.g. the brush-stroke section edges) paint via fill,
           not background-color */
        const paint =
          under instanceof SVGElement && !(under instanceof SVGSVGElement)
            ? style.fill
            : style.backgroundColor;
        const m = paint.match(/rgba?\(([^)]+)\)/);
        if (!m) continue;
        const parts = m[1].split(",").map(parseFloat);
        const alpha = parts.length > 3 ? parts[3] : 1;
        if (alpha < 0.4) continue;
        const lum = (0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2]) / 255;
        setTone(lum < 0.5 ? "dark" : "light");
        return;
      }
    };

    /* even so, on a quick scroll every frame has travelled 16px. A look
       every 90ms is as good to the eye and leaves the frames between alone */
    let wait: ReturnType<typeof setTimeout> | undefined;
    const queue = () => {
      if (wait !== undefined) return;
      wait = setTimeout(() => {
        wait = undefined;
        if (!raf) raf = requestAnimationFrame(() => sample());
      }, 90);
    };
    const queueForced = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => sample(true));
    };

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queueForced, { passive: true });
    /* first paint + after the page-enter transition settles */
    sample(true);
    const settle = setTimeout(() => sample(true), 600);

    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queueForced);
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      clearTimeout(wait);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  return tone;
}
