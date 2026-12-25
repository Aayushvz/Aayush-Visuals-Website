"use client";

import { useEffect, useRef, useState } from "react";
import { CLEAR, SLOTS, countAt, layout, nextAt, pose, type Layout } from "./deck";

/*
  The deck itself: a glass holder, and six cards that slide out of it, swing over
  to their places and settle.

  Two things decide how many cards are out. Scrolling through the pinned
  section deals them one at a time, and pressing the holder deals or collects
  the lot. Either way a card is only ever told "out" or "home"; it then
  travels there on its own spring, so it can be turned round at any point on
  the way and never jumps. The page is not re-rendered while anything moves,
  and nothing runs at all while everything is lying still.
*/

/* the grainy ones are half the size as avif */
const CARDS: { slug: string; title: string; avif?: boolean }[] = [
  { slug: "product-design", title: "Product Design" },
  { slug: "ui-ux-design", title: "UI/UX Design", avif: true },
  { slug: "design-systems", title: "Design Systems" },
  { slug: "brand-identity", title: "Brand Identity", avif: true },
  { slug: "creative-development", title: "Creative Development" },
  { slug: "motion-design", title: "Motion Design", avif: true },
];

const PULL = 6.2; // how quickly a card makes its journey
const GAP = 85; // ms between one card setting off and the next
const PEEK = 0.09; // how far the next card creeps up before it goes

type Moving = {
  /* t: the journey, 0 home and 1 out. v is its speed */
  t: number; v: number; goal: number;
  /* where a hand has moved it to from its place, and how it is moving */
  ox: number; oy: number; vx: number; vy: number;
  /* where the hand is now, while it is held */
  hx: number; hy: number; held: boolean; grip: number;
  z: number;
};

export default function SkillDeck({
  stageRef, sectionRef, still, onCount,
}: {
  stageRef: React.RefObject<HTMLDivElement | null>;
  sectionRef: React.RefObject<HTMLElement | null>;
  /** reduced motion: everything is out and nothing travels */
  still: boolean;
  onCount: (n: number) => void;
}) {
  const holderRef = useRef<HTMLButtonElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const press = useRef<() => void>(() => {});
  const [allOut, setAllOut] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const section = sectionRef.current;
    const holder = holderRef.current;
    if (!stage || !section || !holder) return;
    const cards = cardRefs.current.filter((c): c is HTMLElement => !!c);
    const total = SLOTS.length;
    const shades = cards.map((c) => c.firstElementChild as HTMLElement);
    const glass = [...stage.querySelectorAll<HTMLElement>(".glass, .glassEdge")];
    const wrote: string[] = [];
    /* where the section is on the page, measured when that changes shape */
    const box = { top: 0, height: 0 };

    let l: Layout = layout(1440, 860, 720);
    let size = { w: 1440, h: 860 };
    const m: Moving[] = SLOTS.map(() => ({
      t: still ? 1 : 0, v: 0, goal: still ? 1 : 0,
      ox: 0, oy: 0, vx: 0, vy: 0, hx: 0, hy: 0, held: false, grip: 0, z: 0,
    }));
    let count = still ? total : 0; // how many should be out
    let sent = count; // how many have been sent on their way
    let sentAt = 0;
    let next = 0; // how close scrolling is to letting the next one go
    let hover = false;
    let forced = 0; // until when a press overrules the scroll position
    let top = 40;
    let raf = 0;
    let before = 0;
    let kick = 0; // the holder gives a little as a card comes and goes
    let kickV = 0;

    const draw = () => {
      cards.forEach((el, i) => {
        const c = m[i];
        const p = pose(i, c.t, l);
        const free = Math.min(1, Math.max(0, (c.t - CLEAR) / (1 - CLEAR)));
        const up = Math.max(p.up, c.grip);
        const x = p.x + c.ox * free;
        const y = p.y + c.oy * free + (p.inside ? kick : 0);
        const tilt = Math.max(-9, Math.min(9, c.vx * 0.007)) * c.grip;
        const to = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${(p.r + tilt).toFixed(3)}deg) scale(${(1 + 0.06 * up).toFixed(4)})`;
        const z = String(p.inside ? (SLOTS[i].rear ? 5 - (i - 2) : 9 - i) : 20 + c.z);
        /* most of them are lying still */
        const all = `${to}${z}${up.toFixed(3)}`;
        if (all === wrote[i]) return;
        wrote[i] = all;
        el.style.transform = to;
        el.style.zIndex = z;
        shades[i].style.opacity = up.toFixed(3);
      });
      const give = `translate3d(${l.holder.x}px, ${(l.holder.foot + kick).toFixed(2)}px, 0)`;
      if (give === wrote[total]) return;
      wrote[total] = give;
      holder.style.transform = give;
      const kicked = kick ? `translate3d(0, ${kick.toFixed(2)}px, 0)` : "";
      glass.forEach((g) => { g.style.transform = kicked; });
    };

    const step = (now: number) => {
      raf = 0;
      const dt = Math.min(0.032, (now - (before || now - 16)) / 1000);
      before = now;
      let busy = false;

      /* let them go one after another, never all at once */
      if (sent !== count) {
        busy = true;
        if (now - sentAt >= GAP) {
          const out = count > sent;
          const i = out ? sent : sent - 1;
          sent += out ? 1 : -1;
          sentAt = now;
          m[i].goal = out ? 1 : 0;
          if (out) m[i].z = ++top;
          kickV += out ? -46 : 60;
        }
      }
      m.forEach((c, i) => {
        if (c.goal !== 1) c.goal = i === sent && sent === count ? Math.max(next, hover ? 0.75 : 0) * PEEK : 0;
        /* a critically damped spring, taken in small steps */
        for (let k = 0; k < 4; k++) {
          const h = dt / 4;
          c.v += (PULL * PULL * (c.goal - c.t) - 2 * PULL * c.v) * h;
          c.t += c.v * h;
        }
        if (c.held) {
          const px = c.ox;
          const py = c.oy;
          const f = 1 - Math.exp(-24 * dt);
          c.ox += (c.hx - c.ox) * f;
          c.oy += (c.hy - c.oy) * f;
          if (dt > 0) {
            c.vx += ((c.ox - px) / dt - c.vx) * 0.35;
            c.vy += ((c.oy - py) / dt - c.vy) * 0.35;
          }
        } else if (c.goal !== 1) {
          const f = Math.exp(-6 * dt);
          c.ox *= f; c.oy *= f; c.vx = 0; c.vy = 0;
        } else if (c.ox || c.oy || c.vx || c.vy) {
          /* thrown: slides on a little and stops, inside the stage */
          const f = Math.exp(-5.5 * dt);
          c.vx *= f; c.vy *= f;
          c.ox += c.vx * dt; c.oy += c.vy * dt;
          const s = l.spots[i];
          const mx = l.card / 2 + 8;
          const my = l.card * 0.314 + 8;
          const bx = Math.min(size.w - mx, Math.max(mx, s.x + c.ox)) - s.x;
          const by = Math.min(size.h - my, Math.max(my, s.y + c.oy)) - s.y;
          if (bx !== c.ox) { c.ox += (bx - c.ox) * Math.min(1, 16 * dt); c.vx *= 0.7; }
          if (by !== c.oy) { c.oy += (by - c.oy) * Math.min(1, 16 * dt); c.vy *= 0.7; }
          if (Math.hypot(c.vx, c.vy) < 4 && Math.abs(bx - c.ox) + Math.abs(by - c.oy) < 0.3) c.vx = c.vy = 0;
          else busy = true;
        }
        const grip = c.held ? 1 : 0;
        c.grip += (grip - c.grip) * (1 - Math.exp(-13 * dt));
        if (Math.abs(c.grip - grip) < 0.004) c.grip = grip;
        if (Math.abs(c.goal - c.t) < 0.0004 && Math.abs(c.v) < 0.002) { c.t = c.goal; c.v = 0; } else busy = true;
        if (c.held || c.grip !== grip) busy = true;
      });
      kickV += (-320 * kick - 22 * kickV) * dt;
      kick += kickV * dt;
      if (Math.abs(kick) < 0.03 && Math.abs(kickV) < 0.6) kick = kickV = 0;
      else busy = true;

      draw();
      if (busy) raf = requestAnimationFrame(step);
      else before = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(step); };

    const setCount = (n: number) => {
      if (n === count) return;
      count = n;
      onCount(n);
      setAllOut(n === total);
      wake();
    };

    const measure = () => {
      const r = stage.getBoundingClientRect();
      const whole = section.getBoundingClientRect();
      box.top = whole.top + window.scrollY;
      box.height = whole.height;
      const title = section.querySelector<HTMLElement>(".capabilities__footerTitle");
      if (!r.width || !r.height) return;
      size = { w: stage.clientWidth, h: stage.clientHeight };
      l = layout(size.w, size.h, title ? title.getBoundingClientRect().top - r.top : size.h * 0.84);
      stage.style.setProperty("--cw", `${l.card.toFixed(2)}px`);
      stage.style.setProperty("--hx", `${l.holder.x.toFixed(2)}px`);
      stage.style.setProperty("--hy", `${l.holder.foot.toFixed(2)}px`);
      stage.classList.add("is-set");
      draw();
    };

    /* where the page is inside the section, in hundredths of a screen */
    const read = () => {
      if (still) return;
      const top = box.top - window.scrollY;
      if (top + box.height < 0 || top > window.innerHeight) return;
      const pos = (-top / (size.h || window.innerHeight)) * 100;
      if (performance.now() > forced) setCount(countAt(pos, count));
      const n = nextAt(pos, count);
      if (Math.abs(n - next) > 0.01) { next = n; wake(); }
    };

    press.current = () => {
      if (still) return;
      const out = count < total;
      setCount(out ? total : 0);
      /* the page moves along with it, so that the next bit of scrolling
         carries on from here: to where all six are out, or back to the top */
      forced = performance.now() + 1100;
      const at = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: at + stage.clientHeight * (out ? 2 : 0), behavior: "smooth" });
      window.setTimeout(read, 1150);
    };

    /* ---- moving a card by hand (a mouse only: on a phone the cards cover
       the page, and a finger on one has to keep scrolling) ---- */
    const drop: (() => void)[] = [];
    if (!still && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      cards.forEach((el, i) => {
        const c = m[i];
        let sx = 0;
        let sy = 0;
        const down = (e: PointerEvent) => {
          if (e.button || c.goal !== 1 || c.t < 0.9) return;
          sx = e.clientX - c.ox;
          sy = e.clientY - c.oy;
          c.hx = c.ox; c.hy = c.oy; c.held = true;
          c.z = ++top;
          el.setPointerCapture(e.pointerId);
          wake();
        };
        const move = (e: PointerEvent) => {
          if (!c.held) return;
          c.hx = e.clientX - sx;
          c.hy = e.clientY - sy;
        };
        const up = () => { c.held = false; wake(); };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        drop.push(() => {
          el.removeEventListener("pointerdown", down);
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", up);
          el.removeEventListener("pointercancel", up);
        });
      });
      const over = () => { hover = true; wake(); };
      const off = () => { hover = false; wake(); };
      holder.addEventListener("pointerenter", over);
      holder.addEventListener("pointerleave", off);
      drop.push(() => {
        holder.removeEventListener("pointerenter", over);
        holder.removeEventListener("pointerleave", off);
      });
    }

    measure();
    read();
    onCount(count);
    setAllOut(count === total);
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    ro.observe(document.body);
    document.fonts?.ready.then(measure);
    window.addEventListener("scroll", read, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", read);
      drop.forEach((f) => f());
    };
  }, [stageRef, sectionRef, still, onCount]);

  return (
    <>
      <span className="glass glass--back" aria-hidden />
      <span className="glassEdge glassEdge--back" aria-hidden />
      <span className="glass glass--rear" aria-hidden />
      <span className="glassEdge glassEdge--rear" aria-hidden />
      <span className="glass glass--front" aria-hidden />
      <span className="glassEdge glassEdge--front" aria-hidden />
      {CARDS.map((c, i) => (
        <article key={c.slug} className="skillCard" ref={(el) => { cardRefs.current[i] = el; }}>
          <i className="skillCard__shade" aria-hidden />
          <picture>
            {c.avif && <source srcSet={`/skills/${c.slug}.avif`} type="image/avif" />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/skills/${c.slug}.webp`} alt={c.title} width={1000} height={628} loading="lazy" decoding="async" draggable={false} />
          </picture>
        </article>
      ))}
      <button
        type="button"
        ref={holderRef}
        className="holder__press"
        aria-label={allOut ? "Put the skill cards away" : "Take the skill cards out"}
        disabled={still}
        onClick={() => press.current()}
      />
    </>
  );
}
