"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { LETTERS } from "./letters";
import "./start-screen.css";

/*
  The title, over the living city. The word is part of the town: every letter
  is a building, drawn by scripts/city-art/title.py, and they go up one after
  another as the page opens. A still of the city holds the place until the real
  one is drawing behind it.
*/
type Props = { ready: boolean; waiting: boolean; leaving: boolean; sound: boolean; onSound: (on: boolean) => void; onPlay: () => void };
export default function PlaygroundStartScreen({ ready, waiting, leaving, sound, onSound, onPlay }: Props) {
  /* the building starts once somebody can see it */
  const [up, setUp] = useState(false);
  useEffect(() => {
    const go = () => setUp(true);
    if ((window as Window & { __preloaderDone?: boolean }).__preloaderDone || !document.querySelector(".ldr")) return go();
    window.addEventListener("preloader:done", go, { once: true });
    return () => window.removeEventListener("preloader:done", go);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.key !== "Enter" && e.key !== " ")) return;
      if ((e.target as HTMLElement).closest?.("a, button")) return;
      e.preventDefault();
      onPlay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPlay]);

  return (
    <section className={`ttl${ready ? " is-ready" : ""}${up ? " is-up" : ""}${leaving ? " is-leaving" : ""}`} aria-labelledby="ttl-name" inert={leaving}>
      <div className="ttl__frame" data-surface="glass">
        <picture className="ttl__still" aria-hidden="true">
          <source media="(max-aspect-ratio: 1/1)" srcSet="/playground/city/title-tall.webp" />
          <img src="/playground/city/title.webp" alt="" fetchPriority="high" draggable={false} />
        </picture>
        <span className="ttl__shade" aria-hidden="true" />
        <div className="ttl__mid">
          <h1 id="ttl-name" className="ttl__word" aria-label="experiments">
            <span className="ttl__swing" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/playground/city/swinger.webp" alt="" draggable={false} />
            </span>
            {LETTERS.map(([c, from, w, x], i) => (
              <span
                key={i}
                aria-hidden="true"
                className="ttl__letter"
                style={{ "--i": i, "--from": from, "--w": w, "--x": x } as CSSProperties}
              >
                <i data-letter={c} />
              </span>
            ))}
          </h1>
          {/* one line at every size; a phone gets a shorter one */}
          <p>
            <span className="ttl__long">This is where I keep my experiments and the creative things I&rsquo;ve been working on.</span>
            <span className="ttl__short">Where I keep all my creative experiments.</span>
          </p>
          <div className="ttl__row">
            <button type="button" className="ttl__go" onClick={onPlay} aria-busy={waiting}>
              See what&rsquo;s inside
              {/* an arrow, drawn on the same pixels as the letters */}
              <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
                <path d="M0 4h9v1H0zM5 1h1v1H5zM6 2h1v1H6zM7 3h1v3H7zM6 6h1v1H6zM5 7h1v1H5z" />
              </svg>
            </button>
            <button type="button" className="ttl__sound" aria-pressed={sound} aria-label="Sound" onClick={() => onSound(!sound)} />
          </div>
        </div>
      </div>
    </section>
  );
}
