"use client";

import { useEffect, useState } from "react";
import { BOOKS_ARCHIVE, type BookItem } from "@/data/curiosity-stack";
import { queryFor } from "@/lib/covers/providers";
import Cover from "./Cover";

/*
  The desktop scene for the books box: one ledge of books, and the one
  you took down lying open under it.

  Taking a book down leaves its gap on the ledge until it goes back.
  Every spine is set the way that book would be: its own cloth or
  jacket, its own type, its own size.
*/

interface Spine {
  w: number;
  h: number;
  bg: string;
  ink: string;
  type: "sans" | "serif" | "wide" | "tight";
  size: number;
  lines: string[];
  foot?: string;
  cloth?: boolean;
  /** a panel of a second colour behind the title or at the tail */
  block?: { color: string; from: number; to: number };
  rules?: boolean;
}

const SPINES: Record<string, Spine> = {
  "jony-ive": { w: 40, h: 148, bg: "#e6e6e3", ink: "#26262a", type: "sans", size: 17, lines: ["Jony Ive"], foot: "Kahney" },
  helvetica: { w: 31, h: 132, bg: "#c4161c", ink: "#fff", type: "sans", size: 18, lines: ["Helvetica"] },
  "design-as-art": { w: 27, h: 121, bg: "#efe9dc", ink: "#1c1a17", type: "sans", size: 11.5, lines: ["Design as Art"], block: { color: "#e2762a", from: 0, to: 9 } },
  "atlas-car-design": { w: 63, h: 170, bg: "#1a1b1e", ink: "#e9e4d8", type: "wide", size: 13.5, lines: ["The Atlas of", "Car Design"], foot: "Barlow" },
  "steve-jobs-young": { w: 35, h: 139, bg: "#2e3a47", ink: "#e4e0d6", type: "serif", size: 19, lines: ["Steve Jobs"], foot: "Moritz" },
  "universal-ux": { w: 38, h: 146, bg: "#e9b92f", ink: "#191919", type: "tight", size: 13.5, lines: ["Universal Principles", "of UX"] },
  "david-thulstrup": { w: 45, h: 160, bg: "#8b7a5c", ink: "#f2e7cf", type: "serif", size: 20, lines: ["David Thulstrup"], cloth: true },
  "macos-app-icon": { w: 43, h: 152, bg: "#22252b", ink: "#f4f4f2", type: "sans", size: 11.5, lines: ["The macOS", "App Icon Book"], foot: "Flarup" },
  "finnish-architecture": { w: 32, h: 143, bg: "#d6dad3", ink: "#29483d", type: "tight", size: 11.5, lines: ["Finnish Architecture", "Review 2018"] },
  "soled-out": { w: 66, h: 165, bg: "#f05a22", ink: "#141312", type: "tight", size: 28.5, lines: ["SOLED OUT"] },
  "prince-of-persia": { w: 40, h: 137, bg: "#1f3a78", ink: "#e6c67c", type: "serif", size: 14, lines: ["The Making of", "Prince of Persia"], cloth: true, rules: true },
  "braun-designed-to-keep": { w: 54, h: 158, bg: "#d3d2cc", ink: "#1b1b1b", type: "sans", size: 14, lines: ["Braun", "Designed to Keep"] },
  "dieter-rams-less": { w: 56, h: 163, bg: "#f4f2ec", ink: "#d2491a", type: "sans", size: 20, lines: ["dieter rams"] },
  "steve-jobs-isaacson": { w: 49, h: 146, bg: "#fbfaf7", ink: "#131313", type: "serif", size: 17.5, lines: ["Steve Jobs"], foot: "Isaacson" },
  "leica-m": { w: 34, h: 141, bg: "#1c1c1d", ink: "#e8e3d8", type: "wide", size: 14, lines: ["Leica M"], block: { color: "#c5201d", from: 88, to: 100 } },
};
const PLAIN: Spine = { w: 38, h: 145, bg: "#6b5a48", ink: "#f2e7d3", type: "serif", size: 13, lines: [], cloth: true };

export const spineOf = (b: BookItem): Spine => {
  const s = SPINES[b.id] ?? PLAIN;
  return s.lines.length ? s : { ...s, lines: [b.title] };
};

/** no scan of the cover: print one from the same design as the spine */
export function Printed({ book }: { book: BookItem }) {
  const s = spineOf(book);
  return (
    <span className="lbPrinted" data-type={s.type} style={{ background: s.bg, color: s.ink }}>
      <b>{s.lines.map((l) => <span key={l}>{l}</span>)}</b>
      <i>{book.author.split(" / ")[0]}</i>
    </span>
  );
}

/** what is printed on the back of a book */
export function SpineFace({ s }: { s: Spine }) {
  return (
    <span className="lbSpine__in">
      {s.block && (
        <span className="lbSpine__block" style={{ background: s.block.color, top: `${s.block.from}%`, bottom: `${100 - s.block.to}%` }} />
      )}
      {s.rules && <span className="lbSpine__rules" />}
      <span className="lbSpine__title">{s.lines.map((l) => <span key={l}>{l}</span>)}</span>
      {s.foot && <span className="lbSpine__foot">{s.foot}</span>}
    </span>
  );
}

export const spineStyle = (s: Spine) =>
  ({ "--w": s.w, "--h": s.h, "--bg": s.bg, "--ink": s.ink, "--fs": s.size }) as React.CSSProperties;

function LeftPage({ book }: { book: BookItem }) {
  return (
    <span className="lbPlate">
      <Cover kind="book" query={queryFor("book", book)} alt={`Cover of ${book.title}`} fallback={<Printed book={book} />} />
    </span>
  );
}

function RightPage({ book }: { book: BookItem }) {
  return (
    <span className="lbText">
      <strong>{book.title === book.title.toUpperCase() ? spineOf(book).lines.join(" ") : book.title}</strong>
      <em>{book.author.split(" / ")[0]}</em>
      <span className="lbText__body">{book.personalThoughts}</span>
    </span>
  );
}

const TURN_MS = 820;

export default function LibraryStage() {
  const books = BOOKS_ARCHIVE.books;
  const [i, setI] = useState(0);
  const [from, setFrom] = useState<number | null>(null);

  const open = (n: number) => {
    if (n === i) return;
    setFrom(i);
    setI(n);
  };

  /* the leaf is only there while it is turning */
  useEffect(() => {
    if (from === null) return;
    const t = window.setTimeout(() => setFrom(null), TURN_MS);
    return () => window.clearTimeout(t);
  }, [from, i]);

  const book = books[i];
  const old = from === null ? null : books[from];
  const on = from === null || i > from;

  return (
    <div className="lb">
      <div className="ledge lbLedge">
        <div className="ledge__row">
          {books.map((b, n) => {
            const s = spineOf(b);
            return (
              <button
                key={b.id}
                type="button"
                className="lbSpine"
                data-type={s.type}
                data-cloth={s.cloth ? "" : undefined}
                style={spineStyle(s)}
                onClick={() => open(n)}
                aria-pressed={n === i}
                aria-label={`${b.title} by ${b.author}`}
              >
                <SpineFace s={s} />
              </button>
            );
          })}
        </div>
      </div>

      <article className="lbBook" aria-live="polite">
        <img className="lbBook__img" src="/stack/book.webp" width={1518} height={1104} alt="" draggable={false} />
        <div className="lbPage lbPage--l">
          <LeftPage key={(old && on ? old : book).id} book={old && on ? old : book} />
        </div>
        <div className="lbPage lbPage--r">
          <RightPage book={old && !on ? old : book} />
        </div>
        {old && (
          <div className={`lbLeaf ${on ? "is-on" : "is-back"}`} key={`${from}-${i}`} aria-hidden="true">
            <div className="lbLeaf__side lbLeaf__side--r"><RightPage book={on ? old : book} /></div>
            <div className="lbLeaf__side lbLeaf__side--l"><LeftPage book={on ? book : old} /></div>
          </div>
        )}
        <img className="lbBook__ribbon" src="/stack/book.webp" alt="" draggable={false} aria-hidden="true" />
      </article>
    </div>
  );
}
