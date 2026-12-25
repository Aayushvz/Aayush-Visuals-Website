"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { LETTERS } from "./letters";
import "./start-screen.css";

/* on a tall screen the word stands in two rows, broken before this letter */
const BREAK = 6;

/*
  The title, over the living city. The word is part of the town: every letter
  is a building, drawn by scripts/city-art/title.py, and they go up one after
  another as the page opens. A still of the city holds the place until the
  real one is drawing behind it.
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
                style={{ "--i": i, "--from": from, "--w": w, "--x": x, "--x2": i < BREAK ? x : x - LETTERS[BREAK][3] - 2, "--row": i < BREAK ? 0 : 1 } as CSSProperties}
              >
                <i data-letter={c} />
              </span>
            ))}
          </h1>
          <p>Walk around my pixel city. Some doors open games, others open my projects.</p>
          <div className="ttl__row">
            <button type="button" className="ttl__play" onClick={onPlay} aria-busy={waiting}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.3c0-1.3 1.4-2.1 2.5-1.4l11.3 7.7c1 .7 1 2.1 0 2.8L9 21.1c-1.1.7-2.5-.1-2.5-1.4z" /></svg>
              Play
            </button>
            <button type="button" className="ttl__sound" aria-pressed={sound} aria-label="Sound" onClick={() => onSound(!sound)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9.5v5h3.5L12.5 19V5L7.5 9.5z" />
                <path className="ttl__wave" d={sound ? "M16 9a4.2 4.2 0 0 1 0 6M18.7 6.5a8 8 0 0 1 0 11" : "M16.5 9.5l5 5M21.5 9.5l-5 5"} />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
