"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { LETTERS } from "./letters";
import "./start-screen.css";

/*
  The title, over the living city. The word is part of the town: every letter
  is a building, drawn by scripts/city-art/title.py, and they go up one after
  another as the page opens. The way in is the cab in the street in front of
  it (scripts/city-art/taxi.py), which drives off with you. A still of the city holds the place until the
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
                style={{ "--i": i, "--from": from, "--w": w, "--x": x } as CSSProperties}
              >
                <i data-letter={c} />
              </span>
            ))}
          </h1>
          {/* the street the word stands on, with a cab waiting in it */}
          <div className="ttl__street">
            <button type="button" className="ttl__cab" aria-label="Play" onClick={onPlay} aria-busy={waiting}>
              <i />
            </button>
          </div>
          <p>
            Walk around my pixel city. <span>Some doors open games, others open my projects.</span>
          </p>
          <button type="button" className="ttl__sound" aria-pressed={sound} aria-label="Sound" onClick={() => onSound(!sound)} />
        </div>
      </div>
    </section>
  );
}
