/*
  How words come and go on the climb: up from a little below as the camera
  comes to rest, the title first and then each block after it. They go where
  they stand, before the page takes them along: so they never travel over
  whatever stands above them, and one is gone before the next one comes.
*/
import type { Span } from "./path.ts";

const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/* how much of it can be seen, and how many pixels under its place it is */
export function word(at: number, [from, to]: Span, order: number): [number, number] {
  const come = ease((at - from + 0.2 - Math.min(order, 4) * 0.035) / 0.2);
  const go = ease((at - to + 0.15 - Math.min(order, 4) * 0.008) / 0.11);
  return [come * (1 - go), (1 - come) * 48 - go * 14];
}

export type Stop = { span: Span; words: HTMLElement[]; was: string };

/* A stop is a tall block with its words standing still in it, or on a small
   screen simply passing: either way, from where to where on the page it can
   be read. `y` is how far down the page the climb starts, h the screen. */
export function stopsIn(box: HTMLElement, y: number, h: number): (Stop & { act: string })[] {
  return [...box.querySelectorAll<HTMLElement>("[data-stop]")].map((el) => {
    const inner = el.firstElementChild as HTMLElement;
    const outer = el.getBoundingClientRect();
    const css = getComputedStyle(inner);
    const pad = parseFloat(getComputedStyle(el).paddingTop) || 0;
    const top = outer.top + window.scrollY - y;
    const tall = inner.offsetHeight;
    const pinned = css.position === "sticky";
    const stands = pinned ? parseFloat(css.top) || 0 : h * 0.6;
    const from = (top + pad - stands) / h;
    const to = pinned ? (top + outer.height - tall - stands) / h : (top + pad + tall - h * 0.2) / h;
    return { act: el.dataset.stop!, span: [from, Math.max(from + 0.05, to)], words: [...inner.querySelectorAll<HTMLElement>("[data-word]")], was: "" };
  });
}

export function say(stops: Stop[], at: number) {
  for (const s of stops) {
    /* most of them are nowhere near */
    const off = at < s.span[0] - 0.3 ? "before" : at > s.span[1] + 0.3 ? "after" : at > s.span[0] + 0.2 && at < s.span[1] - 0.16 ? "still" : "";
    if (off && off === s.was) continue;
    s.was = off;
    const near = !off || off === "still";
    s.words.forEach((el, i) => {
      /* a layer of its own only while it is about to be used */
      el.style.willChange = near ? "transform, opacity" : "auto";
      const [k, down] = word(at, s.span, i);
      el.style.opacity = k.toFixed(3);
      el.style.transform = Math.abs(down) > 0.05 && k > 0 ? `translate3d(0, ${down.toFixed(1)}px, 0)` : "";
      /* clear rather than hidden: screen readers still read it, and the Tab
         key still finds the links in it (Climb.tsx then goes there) */
      el.style.pointerEvents = k > 0.5 ? "" : "none";
    });
  }
}
