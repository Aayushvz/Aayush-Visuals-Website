"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MOVIES_ARCHIVE } from "@/data/curiosity-stack";

/*
  The desktop scene for the movies box: one big paper ticket on a small
  pile of them.

  The stock is a rendered sheet of card (scripts/stage-objects), tinted
  per film and printed in one ink. Turning to the next film slides the
  top ticket out and tucks it under the pile, so it is always the same
  five tickets going round.
*/

const STOCK = [
  { paper: "#f3dfb2", ink: "#a12318" },
  { paper: "#f0c4b4", ink: "#59141f" },
  { paper: "#cfdfc6", ink: "#1c4a34" },
  { paper: "#f2cf86", ink: "#6a2f0b" },
  { paper: "#c9d9e4", ink: "#1b3657" },
  { paper: "#f1d3a2", ink: "#8a2a12" },
];

/* how the pile lies: nothing in a real one is square */
const LIE = [
  { x: "0%", y: "0%", rotate: -1.3 },
  { x: "1.3%", y: "4.6%", rotate: 2.1 },
  { x: "-1.5%", y: "7.6%", rotate: -3.1 },
  { x: "0.6%", y: "6.5%", rotate: 1.1 },
  { x: "-0.4%", y: "5.5%", rotate: -0.8 },
];

/* on end, the pile fans to the sides; there is less room below it */
const LIE_UP = [
  { x: "0%", y: "0%", rotate: -1.2 },
  { x: "2.4%", y: "0.9%", rotate: 2.4 },
  { x: "-2.6%", y: "1.3%", rotate: -3.4 },
  { x: "1.2%", y: "1.6%", rotate: 1.2 },
  { x: "-0.8%", y: "1.1%", rotate: -2 },
];

/** break a title where a printer would */
function setTitle(title: string, want = title.length <= 13 ? 1 : title.length > 26 ? 3 : 2): string[] {
  const words = title.toUpperCase().split(" ");
  if (want === 1) return [words.join(" ")];
  let best = [words.join(" ")];
  let score = Infinity;
  const walk = (k: number, lines: string[]) => {
    if (k === words.length) {
      if (lines.length !== want) return;
      const longest = Math.max(...lines.map((l) => l.length));
      /* prefer the short lines last, and a break after a colon */
      const s = longest - (lines[0].endsWith(":") ? 0.5 : 0);
      if (s < score) {
        score = s;
        best = lines;
      }
      return;
    }
    walk(k + 1, [...lines, words[k]]);
    if (lines.length) walk(k + 1, [...lines.slice(0, -1), `${lines[lines.length - 1]} ${words[k]}`]);
  };
  walk(0, []);
  return best;
}

/* a line's length in letters; the broad ones count for more than one */
const lengthOf = (l: string) => [...l].reduce((n, c) => n + (c === "M" || c === "W" ? 1.4 : c === "A" ? 1.18 : c === "I" || c === " " ? 0.7 : 1), 0);

/* the type is as big as the space allows: `w` by `h`, in the ticket's own units */
const sizeOf = (lines: string[], w: number, h: number, max: number) =>
  Math.min(w / (Math.max(...lines.map(lengthOf)) * 0.5), h / (lines.length * 0.9), max);

/** stood on end there is room to stack the words; take whichever reads biggest */
function stackTitle(title: string): string[] {
  const options = Array.from({ length: Math.min(5, title.split(" ").length) }, (_, k) => setTitle(title, k + 1));
  return options.reduce((a, b) => (sizeOf(b, 80, 112, 34) > sizeOf(a, 80, 112, 34) ? b : a));
}

/* the fine wavy ground printed on tickets so they cannot be copied */
const GROUND = Array.from({ length: 22 }, (_, n) => {
  let d = "";
  for (let x = -4; x <= 204; x += 4) {
    const y = n * 4.4 - 2 + Math.sin(x * 0.085 + n * 0.55) * 3.4 + Math.sin(x * 0.21 - n * 0.3) * 1.2;
    d += `${d ? "L" : "M"}${x} ${y.toFixed(2)}`;
  }
  return d;
}).join("");

/*
  The paper's picture is also the ticket's outline, so without it there is
  only ink, and every film in the pile shows through the one on top. The
  tickets wait for it; if it never comes they are cut from plain card.
*/
function usePaper() {
  const [paper, setPaper] = useState<"wait" | "ready" | "plain">("wait");
  useLayoutEffect(() => {
    const img = new Image();
    img.src = "/stack/ticket.webp";
    if (img.complete && img.naturalWidth) return setPaper("ready");
    const slow = window.setTimeout(() => setPaper("plain"), 4000);
    const done = (to: "ready" | "plain") => () => {
      window.clearTimeout(slow);
      setPaper(to);
    };
    img.onload = done("ready");
    img.onerror = done("plain");
    return () => {
      window.clearTimeout(slow);
      img.onload = img.onerror = null;
    };
  }, []);
  return paper;
}

/** @param upright on a phone the ticket stands on its end, and can be flicked away */
export default function TicketStage({ upright = false }: { upright?: boolean }) {
  const movies = MOVIES_ARCHIVE.movies;
  const n = movies.length;
  const reduce = useReducedMotion();
  const paper = usePaper();
  const [i, setI] = useState(0);
  const was = useRef(0);
  const m = movies[i];

  const go = (d: number) => {
    was.current = i;
    setI((i + d + n) % n);
  };

  return (
    <div
      className={`tkScene ${upright ? "tkScene--up" : ""}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      }}
    >
      <div className="tkPile" data-paper={paper}>
        {movies.map((f, k) => {
          const slot = (k - i + n) % n;
          const last = (k - was.current + n) % n;
          const lie = (upright ? LIE_UP : LIE)[slot % LIE.length];
          /* top to bottom or bottom to top: out past the edge, then in */
          const round = !reduce && last !== slot && (last === 0 || slot === 0) && Math.abs(last - slot) === n - 1;
          const lines = upright ? stackTitle(f.title) : setTitle(f.title);
          const size = upright ? sizeOf(lines, 80, 112, 34) : sizeOf(lines, 65, 25.5, 18);
          const s = STOCK[k % STOCK.length];
          return (
            <motion.article
              key={f.id}
              className="tk"
              aria-hidden={slot !== 0}
              drag={upright && slot === 0 ? "x" : false}
              dragSnapToOrigin
              dragElastic={0.55}
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, g) => {
                if (Math.abs(g.offset.x) > 60 || Math.abs(g.velocity.x) > 420) go(g.offset.x < 0 ? 1 : -1);
              }}
              style={{ "--paper": s.paper, "--ink": s.ink } as React.CSSProperties}
              initial={false}
              animate={
                round
                  ? { x: [null, upright ? "74%" : "38%", lie.x], y: [null, upright ? "-5%" : "-34%", lie.y], rotate: [null, 9, lie.rotate], zIndex: n - slot }
                  : { ...lie, zIndex: n - slot }
              }
              transition={
                reduce
                  ? { duration: 0 }
                  : {
                      duration: round ? 0.78 : 0.6,
                      ease: round ? [0.45, 0, 0.25, 1] : [0.22, 1, 0.36, 1],
                      delay: round ? 0 : 0.12,
                      ...(round ? { times: [0, 0.48, 1] } : {}),
                      zIndex: { duration: 0, delay: round ? 0.37 : 0 },
                    }
              }
            >
              <div className="tk__stock" />
              <div className="tk__print">
                <svg className="tk__ground" viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden="true">
                  <path d={GROUND} fill="none" stroke="currentColor" strokeWidth="0.22" />
                </svg>
                <div className="tk__main">
                  <h3 style={{ fontSize: `${size.toFixed(2)}cqi` }}>
                    {lines.map((l) => <span key={l}>{l}</span>)}
                  </h3>
                  <p>
                    <span>{f.director}</span>
                    <span>{f.year}</span>
                  </p>
                </div>
                <div className="tk__stub" aria-hidden="true">
                  <span>Admit<br />One</span>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      <p className="srOnly" aria-live="polite">{`${m.title}, ${m.director}, ${m.year}`}</p>

      <div className="tkBar">
        <button type="button" className="roundKey" onClick={() => go(-1)} aria-label="Previous film">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5" /></svg>
        </button>
        <p className="dkLinks">
          {m.letterboxdUrl && <a href={m.letterboxdUrl} target="_blank" rel="noopener noreferrer">Letterboxd</a>}
          {m.imdbUrl && <a href={m.imdbUrl} target="_blank" rel="noopener noreferrer">IMDb</a>}
        </p>
        <button type="button" className="roundKey" onClick={() => go(1)} aria-label="Next film">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5" /></svg>
        </button>
      </div>
    </div>
  );
}
