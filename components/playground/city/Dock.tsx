"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Code, GameDef } from "./arcade/kit";
import { createScoreStore } from "./arcade/scores";
import type { CityEngine } from "./engine";
import { Shop, WorkCard } from "./ProjectPanel";
import { WORKS } from "./works";
import type { GameId, Place } from "./world";

const GAME_COLOURS: Record<GameId, [string, string]> = {
  webline: ["#4fe58d", "#06240f"], brickfall: ["#ffa63d", "#2a1500"], skyward: ["#b77bff", "#1b0838"], swing: ["#e3202f", "#ffffff"],
  metro: ["#5aa9ff", "#04182e"], undercity: ["#7dffb0", "#06240f"], golf: ["#7be08c", "#08260f"],
};
/* which part of a tall game shows in a wide window: how far down */
const SHOW: Partial<Record<GameId, number>> = { brickfall: 14, undercity: 46, skyward: 90, webline: 50 };
const store = createScoreStore();

/*
  What a place shows you while you are standing at it.

  It is not a screen: nothing stops, no focus is taken and every key still
  walks. It takes one side of the view (the top, on an upright phone), and the
  engine moves the city over so you are never behind it.
*/
export default function Dock({ place, leaving, engine, hint, act, onPlay, onClose }: {
  place: Place; leaving: boolean; engine: RefObject<CityEngine | null>; hint?: string;
  /** filled with what E does here */
  act: RefObject<(() => void) | null>;
  onPlay: (p: Place) => void; onClose: () => void;
}) {
  const box = useRef<HTMLElement>(null);
  const go = useRef<HTMLAnchorElement>(null);
  const [side, setSide] = useState<"right" | "left" | "top">("right");

  useLayoutEffect(() => {
    const fit = () => {
      const upright = window.innerWidth <= 700 && window.innerWidth < window.innerHeight;
      const wide = (box.current?.offsetWidth ?? 380) + 30;
      setSide(upright ? "top" : engine.current?.behindRight(place, wide) ? "left" : "right");
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [place, engine]);

  useEffect(() => {
    const el = box.current;
    const e = engine.current;
    if (!el || !e || leaving) return;
    const tell = () => {
      if (side === "top") e.setDock(0, -(el.offsetTop + el.offsetHeight));
      else e.setDock((el.offsetWidth + 30) * (side === "right" ? 1 : -1), 0);
    };
    tell();
    const ro = new ResizeObserver(tell);
    ro.observe(el);
    return () => { ro.disconnect(); e.setDock(0, 0); };
  }, [side, place, leaving, engine]);

  useEffect(() => {
    if (leaving) return;
    act.current = place.kind === "game" ? () => onPlay(place) : () => go.current?.click();
    return () => { act.current = null; };
  }, [act, place, leaving, onPlay]);

  const work = WORKS[place.id];
  return (
    <aside ref={box} key={place.id} className={`cty-dock is-${side} ${leaving ? "is-leaving" : ""}`} aria-label={place.name} inert={leaving}>
      {place.kind === "game" ? <GameCard id={place.id as GameId} hint={hint} onPlay={() => onPlay(place)} onClose={onClose} /> : work && <WorkCard work={work} hint={hint} go={go} onClose={onClose} />}
    </aside>
  );
}

function GameCard({ id, hint, onPlay, onClose }: { id: GameId; hint?: string; onPlay: () => void; onClose: () => void }) {
  const [def, setDef] = useState<GameDef | null>(null);
  const best = store.get(id);
  useEffect(() => {
    let live = true;
    void import("./arcade/games").then((m) => live && setDef(m.GAMES[id]));
    return () => { live = false; };
  }, [id]);
  if (!def) return null;
  const [accent, on] = GAME_COLOURS[id];
  return (
    <Shop accent={accent} on={on} kind="Game" title={def.title} blurb={def.goal} tags={best > 0 ? [`Your best: ${best}`] : []} window={<Attract def={def} down={SHOW[id] ?? 60} />} onClose={onClose}>
      <button type="button" className="wrk__go" onClick={onPlay}>Play{hint && <kbd>{hint}</kbd>}</button>
    </Shop>
  );
}

/** the game itself, playing in the window with someone careless at the controls */
function Attract({ def, down }: { def: GameDef; down: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current!;
    const c = cv.getContext("2d")!;
    const size = def.size(false);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let stop = false;
    void import("./arcade/kit").then(({ idle, setFace }) => {
      if (stop) return;
      setFace(getComputedStyle(cv).getPropertyValue("--px") || "monospace");
      const fresh = () => def.start(size, () => {}, Math.random);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const k = Math.max(cv.clientWidth / size[0], cv.clientHeight / size[1]) * dpr;
      cv.width = Math.round(size[0] * k);
      cv.height = Math.round(size[1] * k);
      let run = fresh();
      let last = performance.now();
      let due = 0;
      let n = 0;
      let way: Code = "right";
      const start = last;
      const frame = (now: number) => {
        if (!calm) raf = requestAnimationFrame(frame);
        due = Math.min(6, due + ((now - last) / 1000) * 60);
        last = now;
        for (; due >= 1 && !calm; due--) {
          if (n++ % 34 === 0) way = (["left", "right", "up", "right", "left", "down"] as const)[Math.floor(Math.random() * 6)];
          run.step(idle({ [way]: true, a: n % 96 > 40 }, n % 34 === 1 ? { [way]: true, a: true } : {}));
        }
        if (run.status().end) run = fresh();
        c.setTransform(k, 0, 0, k, 0, 0);
        run.draw(c, (now - start) / 1000);
      };
      frame(last);
    });
    return () => { stop = true; cancelAnimationFrame(raf); };
  }, [def]);
  return <canvas ref={canvas} aria-hidden="true" style={{ objectPosition: `50% ${down}%` }} />;
}
