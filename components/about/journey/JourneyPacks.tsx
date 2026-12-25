"use client";

import { useEffect, useRef } from "react";
import LogoMark from "@/components/LogoMark";
import { MILESTONES } from "../story";
import { along, flight, restAt, swing, type Swing } from "./flight";
import { flow } from "@/lib/flow";
import { viewH } from "@/lib/viewport";
import { skyColours } from "./colours";
import { LEAD, TAIL, liftIn, liftOut } from "../climb/path";
import { NIMBUS, NIMBUS_SIZE, SKY } from "./sky";
import "./journey.css";

/*
  The journey, as a set of collectibles.

  It all started because he wanted new skins and characters for his games, so
  every year is one: a printed card with that year's character sealed in the
  front of it. Each rides a flying cloud. On a large screen they come in one
  by one out of the distance as the page scrolls, stop to be read, and leave
  past you; anywhere smaller they float one under the other.
*/

const WIDE = "(min-width: 1080px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)";

const css = (c: number[]) => `rgb(${c.map(Math.round).join(" ")})`;
const COLOURS = skyColours(MILESTONES);
const last = MILESTONES.length - 1;
const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

export default function JourneyPacks() {
  const wallRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const fogRef = useRef<HTMLSpanElement>(null);
  const holdRef = useRef<HTMLDivElement>(null);
  /* which pack is being read, for the sky */
  const reading = useRef(0);
  /* and how fast they are going past */
  const wind = useRef(0);
  /* how high the clouds lie: over the screen on the way in, sinking on the way out */
  const lift = useRef(0);
  const packs = useRef<(HTMLLIElement | null)[]>([]);

  /* the sky, and the cloud under each pack: one is drawn, off the page, and
     copied to every pack that can be seen, so they are always the colour of
     the sky at that moment */
  useEffect(() => {
    const hold = holdRef.current;
    if (!skyRef.current || !hold) return;
    const share = (c: number[]) => c.map((v) => v / 255);
    const uniforms = () => ({
      /* the summit is drawn over these same clouds, so both keep one clock */
      t: performance.now() / 1000,
      lift: lift.current,
      wall: share(COLOURS(reading.current, 0)),
      paint: share(COLOURS(reading.current, 1)),
      at: reading.current,
      end: last,
      wind: wind.current,
    });
    const stopSky = flow(skyRef.current, SKY, { res: 1600, image: "/about/journey/sky-peaks.webp", uniforms });

    const [w, h] = NIMBUS_SIZE;
    const master = document.createElement("canvas");
    const halves = packs.current.map((el) => [...(el?.querySelectorAll<HTMLCanvasElement>(".pack__cloud") ?? [])]);
    const pens = halves.map((two) => two.map((c) => c.getContext("2d")));
    const stopNimbus = flow(master, NIMBUS, {
      size: [w, h * 2],
      alpha: true,
      watch: hold,
      image: "/about/journey/nimbus.webp",
      uniforms,
      drawn: () => {
        halves.forEach((two, i) => {
          const el = packs.current[i];
          if (!el || el.style.visibility === "hidden") return;
          const r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > window.innerHeight + 60) return;
          two.forEach((_, k) => {
            const pen = pens[i][k];
            if (!pen) return;
            pen.clearRect(0, 0, w, h);
            pen.drawImage(master, 0, k * h, w, h, 0, 0, w, h);
          });
        });
      },
    });
    return () => { stopSky(); stopNimbus(); };
  }, []);

  useEffect(() => {
    const hold = holdRef.current;
    if (!hold || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = packs.current.filter((e): e is HTMLLIElement => !!e);
    const hung = els.map((e) => e.querySelector<HTMLElement>(".pack__hung")!);
    const figs = els.map((e) => e.querySelector<HTMLElement>(".pack__figure"));
    const n = els.length;
    const wide = window.matchMedia(WIDE);
    const s: Swing[] = els.map(() => ({ a: 0, w: 0 }));

    let raf = 0;
    let before = 0;
    let unit = 1;
    let tall = 1;
    let goal = 0;
    let x = 0;
    let v = 0;
    let first = true;
    let lastY = window.scrollY;
    let lastV = 0;

    /* before the first pack there is a way in, and after the last a way out;
       both in screens. In between, the packs. */
    const run = (r: DOMRect) => r.height - viewH() * (1 + LEAD + TAIL);
    const read = () => {
      const r = hold.getBoundingClientRect();
      const h = viewH();
      const came = -r.top / h;
      const left = r.bottom / h - 1;
      const way = run(r);
      goal = along(way > 0 ? (-r.top - LEAD * h) / way : 0, n);
      if (came < LEAD) goal = -1.9 * (1 - ease((came - LEAD * 0.42) / (LEAD * 0.58)));
      else if (left < TAIL) goal = last + 1.5 * ease((TAIL - left) / 0.42);
    };
    /* the sky comes in out of the flat colour of the cloud, and gives way to
       the evening the climb has got ready behind it */
    const climb = hold.closest(".climb");
    let shownAt = "";
    const seam = () => {
      const r = hold.getBoundingClientRect();
      const h = viewH();
      const came = -r.top / h;
      const left = r.bottom / h - 1;
      lift.current = left < TAIL ? liftOut(left) : liftIn(came);
      const live = !!climb?.classList.contains("climb--live");
      const sky = live ? ease((came + 0.02) / 0.24) * ease((left - 0.08) / 0.4) : 1;
      const word = live ? ease((came - LEAD * 0.45) / 0.26) * ease((left - TAIL + 0.3) / 0.26) : 1;
      const now = `${sky.toFixed(3)} ${word.toFixed(3)}`;
      if (now === shownAt) return;
      shownAt = now;
      const wall = wallRef.current;
      if (wall) { wall.style.opacity = sky.toFixed(3); wall.style.visibility = sky > 0 ? "" : "hidden"; }
      const title = titleRef.current;
      if (title) { title.style.opacity = word.toFixed(3); title.style.transform = word < 1 && came < LEAD ? `translate3d(0, ${((1 - word) * 48).toFixed(1)}px, 0)` : ""; }
      if (fogRef.current) fogRef.current.style.opacity = word.toFixed(3);
    };
    const near = () => {
      const r = hold.getBoundingClientRect();
      return r.bottom > -200 && r.top < window.innerHeight + 200;
    };

    /* everything behind takes the colour of whichever pack is being read */
    let shown = "";
    let mids: number[] = [];
    const paintBehind = () => {
      let at = x;
      if (!wide.matches && mids.length) {
        const y = window.innerHeight * 0.55 - hold.getBoundingClientRect().top;
        let k = 0;
        while (k < n - 2 && y > mids[k + 1]) k++;
        const f = Math.max(0, Math.min(1, (y - mids[k]) / (mids[k + 1] - mids[k])));
        const e = Math.max(0, Math.min(1, (f - 0.3) / 0.4));
        at = k + e * e * (3 - 2 * e);
      }
      at = Math.max(0, Math.min(last, at));
      reading.current = at;
      const c = css(COLOURS(at, 0));
      if (c === shown) return;
      shown = c;
      if (wallRef.current) wallRef.current.style.backgroundColor = c;
      if (dotRef.current) dotRef.current.style.color = css(COLOURS(at, 1));
    };

    const draw = () => {
      wind.current = wide.matches ? v : 0;
      seam();
      paintBehind();
      els.forEach((el, i) => {
        const off = i - x;
        if (wide.matches) {
          const seen = off > -1.35 && off < 2.4;
          el.style.visibility = seen ? "" : "hidden";
          if (!seen) return;
          const f = flight(off);
          el.style.zIndex = String(20 - Math.round(off * 4));
          el.style.transform = `translate3d(${(f.x * unit).toFixed(2)}px, ${(f.y * tall).toFixed(2)}px, 0) scale(${f.s.toFixed(4)}) rotate(${f.lean.toFixed(3)}deg)`;
          hung[i].style.transform = `rotate(${s[i].a.toFixed(3)}deg) rotateY(${f.turn.toFixed(2)}deg)`;
        } else {
          hung[i].style.transform = `rotate(${s[i].a.toFixed(3)}deg)`;
        }
        /* the figure stands in front of its card, so it shifts against it */
        const f = figs[i];
        if (f) f.style.transform = `translate3d(${(Math.max(-1, Math.min(1, wide.matches ? off : 0)) * -20 - s[i].a * 1.6).toFixed(2)}px, 0, 0)`;
      });
    };

    const step = (now: number) => {
      raf = 0;
      const dt = Math.min(0.034, (now - (before || now - 16)) / 1000);
      before = now;
      let busy = false;
      if (wide.matches) {
        const was = v;
        for (let q = 0; q < 3; q++) {
          const h = dt / 3;
          v += (110 * (goal - x) - 21 * v) * h;
          x += v * h;
        }
        if (Math.abs(goal - x) < 0.0003 && Math.abs(v) < 0.001) { x = goal; v = 0; } else busy = true;
        const pull = dt ? ((v - was) / dt) * -7 : 0;
        s.forEach((p, i) => { if (Math.abs(i - x) < 2.4) busy = swing(p, pull, dt, i) || busy; else p.a = p.w = 0; });
      } else {
        const y = window.scrollY;
        const speed = dt ? (y - lastY) / dt : 0;
        const pull = dt ? Math.max(-140, Math.min(140, ((speed - lastV) / dt) * 0.0035)) : 0;
        lastY = y;
        if (Math.abs(speed) > 2 || Math.abs(lastV) > 2) busy = true;
        lastV = speed;
        s.forEach((p, i) => { busy = swing(p, i % 2 ? pull : -pull, dt, i) || busy; });
      }
      draw();
      if (busy) raf = requestAnimationFrame(step);
      else before = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(step); };

    const onScroll = () => {
      if (!near()) return;
      if (wide.matches) read();
      wake();
    };
    const measure = () => {
      if (wide.matches) {
        unit = els[0].offsetWidth;
        tall = els[0].offsetHeight;
        read();
        if (first || !near()) { x = goal; v = 0; }
        first = false;
      } else {
        els.forEach((e) => { e.style.transform = ""; e.style.visibility = ""; });
        const top = hold.getBoundingClientRect().top;
        mids = els.map((e) => { const r = e.getBoundingClientRect(); return r.top - top + r.height / 2; });
      }
      draw();
    };

    /* a pack can be given a push, and one at the side can be brought over */
    const click = (e: MouseEvent) => {
      const i = els.findIndex((el) => el.contains(e.target as Node));
      if (i < 0) return;
      if (wide.matches && Math.abs(i - x) > 0.4) {
        const r = hold.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + r.top + LEAD * viewH() + restAt(i, n) * run(r), behavior: "smooth" });
        return;
      }
      if (window.getSelection()?.toString()) return;
      const r = els[i].getBoundingClientRect();
      s[i].w += (e.clientX - r.left - r.width / 2) / r.width > 0 ? -22 : 22;
      wake();
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(hold);
    wide.addEventListener("change", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    hold.addEventListener("click", click);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      wide.removeEventListener("change", measure);
      window.removeEventListener("scroll", onScroll);
      hold.removeEventListener("click", click);
    };
  }, []);

  return (
    <div className="packs" ref={holdRef} style={{ "--count": MILESTONES.length, "--lead": LEAD, "--tail": TAIL } as React.CSSProperties}>
      <div className="packs__wall" ref={wallRef} aria-hidden>
        <canvas className="packs__sky" ref={skyRef} />
      </div>
      <div className="packs__stage">
        <h2 className="abActTitle packs__title" ref={titleRef}>
          Journey<span className="abActTitle__dot" ref={dotRef}>.</span>
        </h2>
        <ol className="packs__list">
          {MILESTONES.map((m, i) => (
            <li
              key={m.year}
              className="pack"
              ref={(el) => { packs.current[i] = el; }}
              style={{ "--i": i, "--paint": m.paint, "--ink": m.ink } as React.CSSProperties}
            >
              <div className="pack__hung">
                <canvas className="pack__cloud pack__cloud--back" width={NIMBUS_SIZE[0]} height={NIMBUS_SIZE[1]} aria-hidden />
                <div className="pack__card">
                  <span className="pack__dots" aria-hidden />
                  <div className="pack__text">
                    <LogoMark className="pack__mark" />
                    <span className="pack__year">{m.year}</span>
                    <h3 className="pack__title">{m.title}</h3>
                    <p className="pack__copy">{m.copy}</p>
                  </div>
                  <div className="pack__bubble">
                    {/* eslint-disable @next/next/no-img-element */}
                    <img className="pack__back" src={`/about/journey/${m.art}.webp`} alt={m.alt} width={620} height={720} loading="lazy" decoding="async" draggable={false} />
                    {m.figure && (
                      <img className="pack__figure" src={`/about/journey/${m.art}-figure.webp`} alt="" width={620} height={720} loading="lazy" decoding="async" draggable={false} />
                    )}
                    <img className="pack__plastic" src="/about/journey/bubble.webp" alt="" width={680} height={780} loading="lazy" decoding="async" draggable={false} />
                    {/* eslint-enable @next/next/no-img-element */}
                  </div>
                </div>
                <canvas className="pack__cloud pack__cloud--front" width={NIMBUS_SIZE[0]} height={NIMBUS_SIZE[1]} aria-hidden />
              </div>
            </li>
          ))}
        </ol>
        <span className="packs__fog" ref={fogRef} aria-hidden />
      </div>
    </div>
  );
}
