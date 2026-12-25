"use client";

import { useEffect, useRef } from "react";
import LogoMark from "@/components/LogoMark";
import { MILESTONES } from "../story";
import { along, flight, restAt, swing, type Swing } from "./flight";
import { flow } from "@/lib/flow";
import { skyColours } from "./colours";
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

export default function JourneyPacks() {
  const wallRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const holdRef = useRef<HTMLDivElement>(null);
  /* which pack is being read, for the sky */
  const reading = useRef(0);
  /* and how fast they are going past */
  const wind = useRef(0);
  const packs = useRef<(HTMLLIElement | null)[]>([]);

  /* the sky, and the cloud under each pack: one is drawn, off the page, and
     copied to every pack that can be seen, so they are always the colour of
     the sky at that moment */
  useEffect(() => {
    const hold = holdRef.current;
    if (!skyRef.current || !hold) return;
    const share = (c: number[]) => c.map((v) => v / 255);
    const uniforms = () => ({
      wall: share(COLOURS(reading.current, 0)),
      paint: share(COLOURS(reading.current, 1)),
      at: reading.current,
      end: MILESTONES.length - 1,
      wind: wind.current,
    });
    const stopSky = flow(skyRef.current, SKY, { res: 1600, image: "/about/journey/sky.webp", uniforms });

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

    const read = () => {
      const r = hold.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      goal = along(run > 0 ? -r.top / run : 0, n);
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
      reading.current = at;
      const c = css(COLOURS(at, 0));
      if (c === shown) return;
      shown = c;
      if (wallRef.current) wallRef.current.style.backgroundColor = c;
      if (dotRef.current) dotRef.current.style.color = css(COLOURS(at, 1));
    };

    const draw = () => {
      wind.current = wide.matches ? v : 0;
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
        window.scrollTo({ top: window.scrollY + r.top + restAt(i, n) * (r.height - window.innerHeight), behavior: "smooth" });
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
    <div className="packs" ref={holdRef} style={{ "--count": MILESTONES.length } as React.CSSProperties}>
      <div className="packs__wall" ref={wallRef} aria-hidden>
        <canvas className="packs__sky" ref={skyRef} />
      </div>
      <div className="packs__stage">
        <h2 className="abActTitle packs__title">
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
        <span className="packs__fog" aria-hidden />
      </div>
    </div>
  );
}
