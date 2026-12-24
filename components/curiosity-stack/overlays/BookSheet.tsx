"use client";

import { useEffect, useRef, useState } from "react";
import { BOOKS_ARCHIVE } from "@/data/curiosity-stack";
import { queryFor } from "@/lib/covers/providers";
import Cover from "./Cover";
import { Printed, SpineFace, spineOf, spineStyle } from "./LibraryStage";

/*
  The books box on a phone: the shelf, which slides sideways under a thumb,
  and the book you took down stood under it.

  An open book is two pages wide and a phone is one, so here the book itself
  is what you get: a solid object with its own spine, turning from the back
  it showed on the shelf round to its cover.
*/
export default function BookSheet() {
  const books = BOOKS_ARCHIVE.books;
  const [i, setI] = useState(0);
  /* covers come in every shape; the board is cut to fit */
  const [shape, setShape] = useState<Record<string, number>>({});
  const row = useRef<HTMLDivElement>(null);
  const book = books[i];
  const s = spineOf(book);
  const ratio = Math.min(0.98, Math.max(0.62, shape[book.id] ?? 0.74));

  /* keep the gap it came from in view, moving the shelf only */
  useEffect(() => {
    const r = row.current;
    const el = r?.children[i] as HTMLElement | undefined;
    if (r && el) r.scrollTo({ left: el.offsetLeft - (r.clientWidth - el.clientWidth) / 2, behavior: "smooth" });
  }, [i]);

  return (
    <div className="bs">
      <div className="ledge bsLedge">
        <div className="ledge__row" ref={row}>
          {books.map((b, n) => {
            const f = spineOf(b);
            return (
              <button
                key={b.id}
                type="button"
                className="lbSpine"
                data-type={f.type}
                data-cloth={f.cloth ? "" : undefined}
                style={spineStyle(f)}
                onClick={() => setI(n)}
                aria-pressed={n === i}
                aria-label={`${b.title} by ${b.author}`}
              >
                <SpineFace s={f} />
              </button>
            );
          })}
        </div>
      </div>

      <article className="bsOut" aria-live="polite" key={book.id}>
        <div className="bsBook" style={{ ...spineStyle(s), "--ratio": ratio } as React.CSSProperties} aria-hidden="true">
          <span className="bsBook__shade" />
          <div className="bsBook__solid">
            <span className="bsBook__back" data-type={s.type} data-cloth={s.cloth ? "" : undefined}>
              <SpineFace s={s} />
            </span>
            <span className="bsBook__front">
              <Cover
                kind="book"
                query={queryFor("book", book)}
                alt=""
                fallback={<Printed book={book} />}
                onShape={(r) => setShape((m) => (m[book.id] === r ? m : { ...m, [book.id]: r }))}
              />
            </span>
          </div>
        </div>
        <div className="bsText">
          <h3>{book.title === book.title.toUpperCase() ? s.lines.join(" ") : book.title}</h3>
          <p className="bsText__by">{book.author.split(" / ")[0]}</p>
          <p className="bsText__body">{book.personalThoughts}</p>
        </div>
      </article>
    </div>
  );
}
