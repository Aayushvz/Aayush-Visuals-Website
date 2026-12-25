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
  front of it. Each rides a flying cloud. They come in one by one out of the
  distance as the page scrolls, stop to be read, and leave past you. On a
  screen too low for that, or for anyone who wants less movement, they stand
  one under the other.
*/

const FLYING = "(min-height: 560px) and (prefers-reduced-motion: no-preference)";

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
  /* how high the clouds lie: over the screen on the way in, sinking on the way out */
  const lift = useRef(0);
  const packs = useRef<(HTMLLIElement | null)[]>([]);
  /* which of them can be seen, where they fly */
  const shows = useRef<boolean[] | null>(null);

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
    });
    const stopSky = flow(skyRef.current, SKY, { res: 1600, image: "/about/journey/sky-peaks.webp", uniforms });

    /* on a small screen a little less of it, as every pack keeps a copy */
    const less = window.matchMedia("(max-width: 820px), (pointer: coarse)").matches ? 0.75 : 1;
    const [w, h] = NIMBUS_SIZE.map((v) => v * less);
    const master = document.createElement("canvas");
    const halves = packs.current.map((el) => [...(el?.querySelectorAll<HTMLCanvasElement>(".pack__cloud") ?? [])]);
    halves.flat().forEach((c) => { c.width = w; c.height = h; });
    const pens = halves.map((two) => two.map((c) => c.getContext("2d")));
    const stopNimbus = flow(master, NIMBUS, {
      size: [w, h * 2],
      alpha: true,
      watch: hold,
      /* it turns over at a pixel or two a second */
      fps: 20,
      image: "/about/journey/nimbus.webp",
      uniforms,
      drawn: () => {
        halves.forEach((two, i) => {
          const el = packs.current[i];
          if (!el) return;
          if (shows.current) {
            if (!shows.current[i]) return;
          } else {
            const r = el.getBoundingClientRect();
            if (r.bottom < -200 || r.top > window.innerHeight + 60) return;
          }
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
    const clouds = els.map((e) => [...e.querySelectorAll<HTMLElement>(".pack__cloud")]);
    const n = els.length;
    const flying = window.matchMedia(FLYING);
    const s: Swing[] = els.map(() => ({ a: 0, w: 0 }));

    let raf = 0;
    let before = 0;
    let unit = 1;
    let tall = 1;
    let drift = 0;
    let reach = 1;
    let wide = 1;
    let goal = 0;
    let x = 0;
    let v = 0;
    /* the sky follows the packs, a little later: it goes a long way round from
       one colour to the next, and in no more time than a pack takes it flashes */
    let tone = 0;
    let first = true;
    let lastY = window.scrollY;
    let lastV = 0;

    /* before the first pack there is a way in, and after the last a way out;
       both in screens. In between, the packs. */
    /* measured when the page changes shape, and never while it scrolls */
    const box = { top: 0, height: 0 };
    const rect = () => {
      const top = box.top - window.scrollY;
      return { top, bottom: top + box.height, height: box.height };
    };
    const run = (r: { height: number }) => r.height - viewH() * (1 + LEAD + TAIL);
    const read = () => {
      const r = rect();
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
      const r = rect();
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
      const r = rect();
      return r.bottom > -200 && r.top < window.innerHeight + 200;
    };

    /* everything behind takes the colour of whichever pack is being read */
    let shown = "";
    let mids: number[] = [];
    const paintBehind = () => {
      let at = tone;
      if (!flying.matches && mids.length) {
        const y = window.innerHeight * 0.55 - rect().top;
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
      /* behind the drawn sky nobody sees it, and it is a whole screen to paint */
      if (wallRef.current && skyRef.current?.style.opacity !== "1") wallRef.current.style.backgroundColor = c;
      if (dotRef.current) dotRef.current.style.color = css(COLOURS(at, 1));
    };

    /* only what has changed is written */
    const wrote = new Map<HTMLElement, string>();
    const move = (el: HTMLElement, to: string) => {
      if (wrote.get(el) === to) return;
      wrote.set(el, to);
      el.style.transform = to;
    };
    const seen = els.map(() => true);
    const show = (i: number, on: boolean) => {
      if (seen[i] === on) return;
      seen[i] = on;
      els[i].classList.toggle("pack--away", !on);
    };

    const draw = () => {
      seam();
      paintBehind();
      els.forEach((el, i) => {
        const off = i - x;
        if (flying.matches) {
          const f = flight(off);
          /* with its cloud, and with room to spare, so that a pack is ready
             before it shows */
          show(i, Math.abs(f.x * unit) - unit * reach * f.s < wide * 0.75);
          if (!seen[i]) return;
          move(el, `translate3d(${(f.x * unit).toFixed(2)}px, ${(f.y * tall).toFixed(2)}px, 0) scale(${f.s.toFixed(4)}) rotate(${f.lean.toFixed(3)}deg)`);
          move(hung[i], `rotate(${s[i].a.toFixed(3)}deg) rotateY(${f.turn.toFixed(2)}deg)`);
          /* the cloud goes off ahead of its pack, clear of the words on the next */
          const ahead = (Math.max(-1, Math.min(0, off)) * drift * unit).toFixed(1);
          for (const c of clouds[i]) move(c, `translate3d(${ahead}px, 0, 0)`);
        } else {
          move(hung[i], `rotate(${s[i].a.toFixed(3)}deg)`);
        }
        /* the figure stands in front of its card, so it shifts against it */
        const f = figs[i];
        if (f) move(f, `translate3d(${(Math.max(-1, Math.min(1, flying.matches ? off : 0)) * -20 - s[i].a * 1.6).toFixed(2)}px, 0, 0)`);
      });
    };

    const step = (now: number) => {
      raf = 0;
      const dt = Math.min(0.034, (now - (before || now - 16)) / 1000);
      before = now;
      let busy = false;
      /* nobody is here any more: straight to where it was going, and done */
      if (!near()) {
        x = tone = goal;
        v = 0;
        s.forEach((p) => { p.a = p.w = 0; });
        before = 0;
        return draw();
      }
      if (flying.matches) {
        const was = v;
        for (let q = 0; q < 3; q++) {
          const h = dt / 3;
          v += (110 * (goal - x) - 21 * v) * h;
          x += v * h;
        }
        if (Math.abs(goal - x) < 0.0003 && Math.abs(v) < 0.001) { x = goal; v = 0; } else busy = true;
        tone += (x - tone) * (1 - Math.exp(-dt / 0.3));
        if (Math.abs(x - tone) < 0.0005) tone = x; else busy = true;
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
      if (flying.matches) read();
      wake();
    };
    const measure = () => {
      const r = hold.getBoundingClientRect();
      box.top = r.top + window.scrollY;
      box.height = r.height;
      wide = window.innerWidth;
      wrote.clear();
      shows.current = flying.matches ? seen : null;
      if (flying.matches) {
        unit = els[0].offsetWidth;
        tall = els[0].offsetHeight;
        drift = tall > unit ? 0.5 : 0.24;
        /* half of the cloud's width, in packs (journey.css) */
        reach = tall > unit ? 1.12 : 0.8;
        read();
        if (first || !near()) { x = tone = goal; v = 0; }
        first = false;
      } else {
        els.forEach((e, i) => { e.style.transform = ""; show(i, true); });
        clouds.flat().forEach((c) => { c.style.transform = ""; });
        const top = r.top;
        mids = els.map((e) => { const r = e.getBoundingClientRect(); return r.top - top + r.height / 2; });
      }
      draw();
    };

    /* a pack can be given a push, and one at the side can be brought over */
    const click = (e: MouseEvent) => {
      const i = els.findIndex((el) => el.contains(e.target as Node));
      if (i < 0) return;
      if (flying.matches && Math.abs(i - x) > 0.4) {
        const r = rect();
        window.scrollTo({ top: box.top + LEAD * viewH() + restAt(i, n) * run(r), behavior: "smooth" });
        return;
      }
      if (window.getSelection()?.toString()) return;
      const r = els[i].getBoundingClientRect();
      s[i].w += (e.clientX - r.left - r.width / 2) / r.width > 0 ? -22 : 22;
      wake();
    };

    /* their pictures are fetched and unpacked well before the first comes in */
    const ahead = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ahead.disconnect();
      hold.querySelectorAll("img").forEach((pic) => { pic.loading = "eager"; pic.decode().catch(() => {}); });
    }, { rootMargin: "250% 0px" });
    ahead.observe(hold);

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(hold);
    /* or anything above it, which moves it */
    ro.observe(document.body);
    flying.addEventListener("change", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    hold.addEventListener("click", click);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ahead.disconnect();
      flying.removeEventListener("change", measure);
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
              style={{ "--i": i, zIndex: MILESTONES.length - i, "--paint": m.paint, "--ink": m.ink } as React.CSSProperties}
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
                    <p className="pack__brief">{m.brief}</p>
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
