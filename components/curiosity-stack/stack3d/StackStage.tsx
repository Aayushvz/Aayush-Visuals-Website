"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { OverlayType } from "../CuriosityStackStage";
import type { StackEngine } from "./engine";
import "./stack3d.css";
import { viewH } from "@/lib/viewport";
import { steady, whenQuiet } from "@/lib/ahead";

/*
  The stack of boxes, drawn as real objects.

  The canvas is the picture; five ordinary buttons laid over the boxes
  are what the keyboard and a screen reader use. The canvas is larger
  than the space it sits in so a box can slide out, and drop a shadow,
  without meeting an edge.

  If WebGL is missing or fails, the older CSS-built stack takes over.
*/

const CssStack = dynamic(steady(() => import("../CuriosityStackStage")), { ssr: false });
const loadEngine = steady(() => import("./engine"));

const BOXES = [
  { id: "soundtrack", label: "Music" },
  { id: "books", label: "Books" },
  { id: "cinema", label: "Movies" },
  { id: "cartridge", label: "Games" },
  { id: "lab", label: "Playground, opens the playground page" },
] as const;

interface Props {
  onOpenOverlay: (type: OverlayType) => void;
  activeOverlay: OverlayType;
  panelId?: string;
}

interface Grip {
  id: number;
  box: number;
  x: number;
  y: number;
  turning: boolean;
  trail: [number, number][];
}

export default function StackStage(props: Props) {
  const { onOpenOverlay, activeOverlay, panelId } = props;
  const router = useRouter();
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef<(HTMLButtonElement | null)[]>([]);
  const engine = useRef<StackEngine | null>(null);
  const grip = useRef<Grip | null>(null);
  const hit = useRef(-1);
  const active = useRef(activeOverlay);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  /* a still of the pile, for someone who gets here before the boxes do */
  const still = useRef<HTMLDivElement>(null);

  /* ── start up once the section is close ─────────────────────── */
  useEffect(() => {
    const el = holder.current;
    const cv = canvas.current;
    if (!el || !cv || failed) return;
    let gone = false;
    let ro: ResizeObserver | null = null;
    let seen: IntersectionObserver | null = null;
    const offs: (() => void)[] = [];

    const start = async () => {
      try {
        const { StackEngine } = await loadEngine();
        if (gone) return;
        const e = await StackEngine.create({
          canvas: cv,
          reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onHover: (i) => {
            hit.current = i;
            cv.style.cursor = i >= 0 ? "pointer" : "";
            /* the site's own cursor looks for this as the pointer moves
               between elements; the boxes are not elements, so say so */
            if (i >= 0) cv.setAttribute("data-cursor", "");
            else cv.removeAttribute("data-cursor");
            cv.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
          },
        });
        if (gone) return e.dispose();
        engine.current = e;

        const place = () => {
          const w = el.offsetWidth;
          const h = el.offsetHeight;
          if (w < 1 || h < 1) return;
          /* spill as far as there is page to spill into, never past it */
          const room = (document.documentElement.clientWidth - w) / 2;
          const padX = Math.round(Math.max(0, Math.min(w * 0.42, room)));
          const padTop = Math.round(h * 0.12);
          const padBottom = Math.round(h * 0.12);
          cv.style.left = `${-padX}px`;
          cv.style.top = `${-padTop}px`;
          cv.style.width = `${w + padX * 2}px`;
          cv.style.height = `${h + padTop + padBottom}px`;
          e.resize({ w, h, padX, padTop, padBottom });
        };
        const ring = () =>
          keys.current.forEach((b, i) => {
            const r = e.bounds(i);
            if (b && r) b.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
          });
        e.onRest = ring;
        place();
        ro = new ResizeObserver(place);
        ro.observe(el);
        window.addEventListener("resize", place);
        offs.push(() => window.removeEventListener("resize", place));

        e.setOpen(BOXES.findIndex((b) => b.id === active.current));
        setReady(true);
        seen = new IntersectionObserver(
          ([x]) => {
            if (!x.isIntersecting) return;
            e.arrive();
            seen?.disconnect();
          },
          { threshold: 0.35 }
        );
        /* already on screen: the still is what they are looking at */
        const box = el.getBoundingClientRect();
        if (box.top < viewH() && box.bottom > 0 && still.current?.querySelector("img")?.complete) e.arrive(true);
        seen.observe(el);

        /* while the section is held on screen the view travels round the
           pile, so the scroll is visibly still doing something */
        const hold = el.closest<HTMLElement>(".cstackHold");
        if (hold) {
          let raf = 0;
          const read = () => {
            raf = 0;
            const r = hold.getBoundingClientRect();
            const run = r.height - viewH();
            if (r.top > viewH() || r.bottom < 0 || run <= 0) return;
            e.sweep(Math.max(0, Math.min(1, -r.top / run)));
          };
          const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(read);
          };
          read();
          window.addEventListener("scroll", onScroll, { passive: true });
          offs.push(() => {
            cancelAnimationFrame(raf);
            window.removeEventListener("scroll", onScroll);
          });
        }

        /* the camera leans with the pointer, anywhere in the section */
        const section = el.closest("section");
        const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        if (section && fine) {
          const move = (ev: PointerEvent) => {
            const r = section.getBoundingClientRect();
            e.look(((ev.clientX - r.left) / r.width) * 2 - 1, ((ev.clientY - r.top) / r.height) * 2 - 1);
          };
          const leave = () => e.look(0, 0);
          section.addEventListener("pointermove", move, { passive: true });
          section.addEventListener("pointerleave", leave);
          offs.push(() => {
            section.removeEventListener("pointermove", move);
            section.removeEventListener("pointerleave", leave);
          });
        }
      } catch (err) {
        console.warn("Stack: falling back to the CSS build.", err);
        if (!gone) setFailed(true);
      }
    };

    const near = new IntersectionObserver(
      ([x]) => {
        if (!x.isIntersecting) return;
        near.disconnect();
        void start();
      },
      { rootMargin: "450% 0px" }
    );
    near.observe(el);
    /* the code is here long before the boxes are */
    const cancel = whenQuiet(() => void loadEngine(), 1200);

    return () => {
      gone = true;
      cancel();
      near.disconnect();
      seen?.disconnect();
      ro?.disconnect();
      offs.forEach((f) => f());
      engine.current?.dispose();
      engine.current = null;
    };
  }, [failed]);

  useEffect(() => {
    active.current = activeOverlay;
    engine.current?.setOpen(BOXES.findIndex((b) => b.id === activeOverlay));
  }, [activeOverlay]);

  const choose = useCallback(
    (i: number) => {
      const b = BOXES[i];
      engine.current?.knock(i);
      if (b.id === "lab") {
        /* let the drawer be felt moving before the page goes */
        window.setTimeout(() => router.push("/playground"), 180);
      } else onOpenOverlay(b.id);
    },
    [onOpenOverlay, router]
  );

  /* ── pointer ────────────────────────────────────────────────── */
  const at = (e: React.PointerEvent | React.MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return engine.current?.pick(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2) ?? -1;
  };

  const onDown = (e: React.PointerEvent) => {
    if (!e.isPrimary || e.button > 0) return;
    const box = at(e);
    if (box < 0) return;
    grip.current = { id: e.pointerId, box, x: e.clientX, y: e.clientY, turning: false, trail: [[performance.now(), e.clientX]] };
    engine.current?.press(box);
    try {
      canvas.current?.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer has already gone; a drag that leaves the canvas ends early */
    }
  };

  const onMove = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g) {
      if (e.pointerType !== "touch") engine.current?.setHover(at(e));
      return;
    }
    if (g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.turning) {
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        g.turning = true;
        g.x = e.clientX;
        engine.current?.release();
        engine.current?.beginTurn(g.box);
      } else if (Math.abs(dy) > 12) {
        grip.current = null;
        engine.current?.release();
      }
      return;
    }
    engine.current?.turn(e.clientX - g.x);
    g.trail.push([performance.now(), e.clientX]);
    if (g.trail.length > 6) g.trail.shift();
  };

  const onUp = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    engine.current?.release();
    if (g.turning) {
      const [t0, x0] = g.trail[0];
      const [t1, x1] = g.trail[g.trail.length - 1];
      const fresh = performance.now() - t1 < 80 && t1 - t0 > 10;
      engine.current?.endTurn(fresh ? ((x1 - x0) / (t1 - t0)) * 1000 : 0);
      return;
    }
    if (e.type === "pointerup" && Math.hypot(e.clientX - g.x, e.clientY - g.y) <= 6) choose(g.box);
  };

  if (failed) return <CssStack {...props} />;

  return (
    <div className="cstack3DStageWrapper">
      <div className={`cstack3DContainer stack3d ${ready ? "is-ready" : ""}`} ref={holder}>
        <div
          className="stack3d__still"
          ref={still}
          aria-hidden="true"
          onClick={(e) => {
            /* the still answers to a tap as the boxes will */
            const r = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - r.left - r.width / 2) / ((r.height * 1060) / 913);
            const y = (e.clientY - r.top) / r.height;
            if (Math.abs(x) > 0.26 || y < 0.17 || y > 0.82) return;
            e.stopPropagation();
            choose([0.35, 0.47, 0.585, 0.68, 1].findIndex((foot) => y < foot));
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/stack/pile.webp" alt="" width={1060} height={912} suppressHydrationWarning loading="lazy" decoding="async" draggable={false} />
        </div>
        <canvas
          ref={canvas}
          className="stack3d__canvas"
          aria-hidden="true"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={() => !grip.current && engine.current?.setHover(-1)}
          onClick={(e) => {
            /* a click on a box is the box's; on bare floor it is the room's */
            if (at(e) >= 0) e.stopPropagation();
          }}
          onDoubleClick={() => engine.current?.tidy()}
        />
        {BOXES.map((b, i) => (
          <button
            key={b.id}
            ref={(el) => {
              keys.current[i] = el;
            }}
            type="button"
            className="stack3d__key"
            data-box={i}
            aria-label={b.label}
            aria-expanded={b.id === "lab" ? undefined : activeOverlay === b.id}
            aria-controls={activeOverlay === b.id ? panelId : undefined}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && engine.current?.setHover(i)}
            onBlur={() => hit.current === i && engine.current?.setHover(-1)}
            onClick={(e) => {
              e.stopPropagation();
              choose(i);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                engine.current?.spinBy(i, e.key === "ArrowLeft" ? -1 : 1);
              } else if (e.key === "Escape" && !activeOverlay) engine.current?.tidy();
            }}
          />
        ))}
      </div>
    </div>
  );
}
