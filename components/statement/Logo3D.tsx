"use client";

import { useEffect, useRef } from "react";
import { breathe } from "@/lib/three/warm";
import { logoStudio } from "./logoStudio";

let line: Promise<unknown> = Promise.resolve();

/*
  One tool logo, turning slowly in its tile. All the drawing happens in
  logoStudio.ts; this sets it up when the tile is about a screen away and
  only asks for frames while the tile is on screen.
*/
export default function Logo3D({ id, phase = 0, onReady }: { id: string; phase?: number; onReady?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tile: ReturnType<ReturnType<typeof logoStudio>["add"]> | null = null;
    let shown = false;
    let gone = false;
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        /* all four tiles come near together; build one a frame */
        line = line.then(breathe).then(async () => {
          if (gone) return;
          try {
            const studio = logoStudio(Math.round(el.offsetWidth * Math.min(2, window.devicePixelRatio || 1)));
            await breathe();
            const model = await studio.model(id);
            if (gone) return;
            tile = studio.add(el, model, id, phase, still, () => ready.current?.());
            tile.show(shown);
          } catch {
            /* no graphics context to be had: the flat icon stays */
          }
        });
      },
      { rootMargin: "150% 0px" },
    );
    const vis = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      tile?.show(shown);
    });
    near.observe(el);
    vis.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      vis.disconnect();
      tile?.remove();
    };
  }, [id, phase]);

  return (
    <div className="toolTile__3d" aria-hidden>
      <canvas ref={canvas} style={{ display: "block", width: "100%", height: "100%" }} />
    </div>
  );
}
