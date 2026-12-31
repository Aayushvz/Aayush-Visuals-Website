"use client";

import { useEffect } from "react";

/*
  Animation budget — the single biggest scroll-cost saver on this site.

  The page runs ~28 infinite CSS animations (aurora curtains, starfield
  twinkles, drifting gradients, the logo marquee, the footer sea scene,
  floating portraits/tiles...). Without this, every one of them keeps
  ticking while you're reading a completely different section, so the
  compositor is doing full-page animation work on every frame no matter
  where you are. That's what makes scrolling feel heavy.

  This marks any section that isn't near the viewport with `anim-idle`,
  and CSS pauses the animations inside it (see `.anim-idle` in
  globals.css). Nothing is removed or restyled — `animation-play-state`
  just freezes them mid-keyframe and they resume on the way back in, so
  there is zero visual difference for anything the user can actually see.

  On the homepage the mark can land on a section React has not brought to life
  yet, which it would report as a mismatch with the server's page. Those
  sections carry suppressHydrationWarning for that one reason.

  The 300px rootMargin means work restarts slightly before a section
  scrolls into view, so nothing ever pops in mid-freeze.
*/
export default function AnimationBudget() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          e.target.classList.toggle("anim-idle", !e.isIntersecting);
        }
      },
      { rootMargin: "300px 0px" }
    );

    /*
      Sticky footers. The homepage and About footers are position: sticky
      at the bottom of the screen, hidden behind the opaque page until the
      very end - so geometrically they are "on screen" from the first frame,
      the observer above never idles them, and their night-sky twinkle
      (box-shadow), glow drift (background-position) and flame
      (drop-shadow) kept repainting behind the page for the whole visit.

      Each such footer is preceded by a zero-height marker where it falls in
      flow ([data-anim-anchor]). The footer is idled until that marker comes
      onto the screen, which is the moment it starts being uncovered. Its
      seventy animations would otherwise cost every frame of the contact
      section, where nobody can see one of them.
    */
    const anchorIo = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const wrap = e.target.nextElementSibling;
          if (wrap) wrap.classList.toggle("anim-idle", !e.isIntersecting);
        }
      },
      /* all the way up: on a short screen the marker ends up above the top
         edge, with the footer in full view */
      { rootMargin: "99999px 0px 24px 0px" }
    );

    /* re-scan after route changes: sections are swapped by the App Router
       without this component unmounting. Debounced — re-observing is
       idempotent, so this only needs to settle eventually, and it must
       never turn into per-mutation work of its own. */
    const scan = () => {
      document
        .querySelectorAll("section, footer, [data-anim-scope]")
        .forEach((el) => io.observe(el));
      document.querySelectorAll("[data-anim-anchor]").forEach((el) => anchorIo.observe(el));
    };
    scan();

    let pending = 0;
    const mo = new MutationObserver(() => {
      if (pending) return;
      pending = window.setTimeout(() => {
        pending = 0;
        scan();
      }, 250);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      anchorIo.disconnect();
      mo.disconnect();
      if (pending) window.clearTimeout(pending);
    };
  }, []);

  return null;
}
