"use client";

import { useState } from "react";
import { BOOKS_ARCHIVE, type BookItem } from "@/data/curiosity-stack";
import { queryFor } from "@/lib/covers/providers";
import Cover from "./Cover";

/*
  THE READING ROOM.

  Books stand on a walnut shelf spine-out, the way they actually live —
  each spine its own height, width and cloth colour. Pull one and it
  opens on the desk: the jacket on the left page, what it taught me on
  the right, with a ribbon for where it sits in the reading list.
*/

function BookCover({ book }: { book: BookItem }) {
  return (
    <Cover
      kind="book"
      query={queryFor("book", book)}
      alt={`${book.title}${book.author ? ` by ${book.author}` : ""}`}
      className="bCover bCover--real"
      fallback={<DrawnCover book={book} />}
    />
  );
}

function DrawnCover({ book }: { book: BookItem }) {
  switch (book.id) {
    // ROW 1
    case "jony-ive":
      return (
        <div className="bCover bCover--jonyIve">
          <div className="bCover__jonyPortrait" />
          <div className="bCover__jonyMeta">
            <span className="bCover__jonyTitle">Jony Ive</span>
            <span className="bCover__jonySub">The Genius Behind Apple's Greatest Products</span>
            <span className="bCover__jonyAuthor">Leander Kahney</span>
          </div>
        </div>
      );
    case "helvetica":
      return (
        <div className="bCover bCover--helvetica">
          <span className="bCover__helvSpine">HELVETICA</span>
          <span className="bCover__helvH">H</span>
        </div>
      );
    case "design-as-art":
      return (
        <div className="bCover bCover--munari">
          <div className="bCover__munariHeader">
            <span>Design as Art</span>
            <span>Bruno Munari</span>
          </div>
          <div className="bCover__munariGlyphs">
            <div className="munariGlyph munariGlyph--1" />
            <div className="munariGlyph munariGlyph--2" />
            <div className="munariGlyph munariGlyph--3" />
            <div className="munariGlyph munariGlyph--4" />
            <div className="munariGlyph munariGlyph--5" />
            <div className="munariGlyph munariGlyph--6" />
          </div>
        </div>
      );
    case "atlas-car-design":
      return (
        <div className="bCover bCover--carAtlas">
          <span className="bCover__carAtlasTitle">THE ATLAS OF CAR DESIGN</span>
          <div className="bCover__carGrill">
            <div className="carGrillLine carGrillLine--1" />
            <div className="carGrillLine carGrillLine--2" />
            <div className="carGrillLine carGrillLine--3" />
            <div className="carGrillBadge" />
          </div>
          <span className="bCover__carPhaidon">PHAIDON</span>
        </div>
      );
    case "steve-jobs-young":
      return (
        <div className="bCover bCover--jobsYoung">
          <div className="bCover__jobsYoungPhoto" />
          <span className="bCover__jobsYoungTitle">Steve Jobs</span>
        </div>
      );

    // ROW 2
    case "universal-ux":
      return (
        <div className="bCover bCover--universalUx">
          <span className="bCover__uxTitle">Universal Principles of UX</span>
          <div className="bCover__uxWireframe">
            <div className="uxBox uxBox--1" />
            <div className="uxBox uxBox--2" />
            <div className="uxBox uxBox--3" />
          </div>
          <span className="bCover__uxAuthor">Irene Pereyra</span>
        </div>
      );
    case "david-thulstrup":
      return (
        <div className="bCover bCover--thulstrup">
          <span className="bCover__thulstrupTitle">David Thulstrup</span>
          <span className="bCover__thulstrupPhaidon">PHAIDON</span>
        </div>
      );
    case "macos-app-icon":
      return (
        <div className="bCover bCover--appIcon">
          <div className="bCover__appIconSquircle">
            <div className="bCover__appIconHolo" />
          </div>
          <span className="bCover__appIconTitle">The macOS APP ICON BOOK</span>
          <span className="bCover__appIconAuthor">Michael Flarup</span>
        </div>
      );
    case "finnish-architecture":
      return (
        <div className="bCover bCover--finnish">
          <div className="bCover__finnishPhoto" />
          <div className="bCover__finnishText">
            <span>FINNISH</span>
            <span>ARCHITECTURE</span>
            <span>REVIEW 2018</span>
          </div>
        </div>
      );
    case "soled-out":
      return (
        <div className="bCover bCover--soledOut">
          <span className="bCover__soledBadge">THE GOLDEN AGE OF SNEAKER ADVERTISING</span>
          <h4 className="bCover__soledHeadline">SOLED OUT</h4>
          <div className="bCover__soledShoe" />
          <span className="bCover__soledPhaidon">PHAIDON</span>
        </div>
      );

    // ROW 3
    case "prince-of-persia":
      return (
        <div className="bCover bCover--persia">
          <div className="bCover__persiaSprite" />
          <span className="bCover__persiaTitle">The Making of Prince of Persia</span>
        </div>
      );
    case "braun-designed-to-keep":
      return (
        <div className="bCover bCover--braun">
          <div className="bCover__braunClock">
            <div className="braunClockFace">
              <span className="braunClockLogo">BRAUN</span>
              <div className="braunClockHand braunClockHand--hour" />
              <div className="braunClockHand braunClockHand--minute" />
              <div className="braunClockHand braunClockHand--second" />
            </div>
          </div>
        </div>
      );
    case "dieter-rams-less":
      return (
        <div className="bCover bCover--rams">
          <span className="bCover__ramsVert">rams dieter</span>
        </div>
      );
    case "steve-jobs-isaacson":
      return (
        <div className="bCover bCover--jobsWhite">
          <span className="bCover__jobsWhiteHeader">Steve Jobs by Walter Isaacson</span>
          <div className="bCover__jobsWhitePhoto" />
        </div>
      );
    case "leica-m":
    default:
      return (
        <div className="bCover bCover--leica">
          <span className="bCover__leicaTitle">LEICA M</span>
          <div className="bCover__leicaSchematic">
            <div className="leicaLens" />
            <div className="leicaFinder" />
          </div>
        </div>
      );
  }
}


/* stable per-book proportions, so the shelf looks collected, not generated */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function spineInk(hex = "#444") {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#1b1712" : "#f4ead8";
}

const STATUS: Record<BookItem["status"], string> = {
  READ: "Finished",
  "CURRENTLY READING": "On the nightstand",
  "WANT TO READ": "Next up",
};

export default function BookOverlay() {
  const books = BOOKS_ARCHIVE.books;
  const [openId, setOpenId] = useState<string>(books[0].id);
  const [flip, setFlip] = useState(0);
  const book = books.find((b) => b.id === openId) ?? books[0];
  const shelves = [books.slice(0, 5), books.slice(5, 10), books.slice(10, 15)];

  const open = (id: string) => {
    if (id === openId) return;
    setOpenId(id);
    setFlip((f) => f + 1);
  };

  return (
    <div className="csoLibrary">
      <header className="csoHead">
        <h2 className="csoTitle">The reading room</h2>
      </header>

      <div className="csoLibrary__stage">
        {/* ── the open book on the desk ── */}
        <article className="csoOpenBook" key={flip} aria-live="polite">
          <div className="csoOpenBook__page csoOpenBook__page--left">
            <div className="csoOpenBook__jacket">
              <BookCover book={book} />
            </div>
          </div>
          <div className="csoOpenBook__page csoOpenBook__page--right">
            <span className="csoOpenBook__ribbon" aria-hidden="true" />
            <span className="csoOpenBook__status">{STATUS[book.status]}</span>
            <h3 className="csoOpenBook__title">{book.title}</h3>
            <p className="csoOpenBook__by">
              {book.author} · {book.year}
            </p>
            <p className="csoOpenBook__genre">{book.genre}</p>
            <blockquote className="csoOpenBook__quote">{book.favoriteTakeaway}</blockquote>
            <p className="csoOpenBook__thought">{book.personalThoughts}</p>
            <p className="csoOpenBook__why">
              <span>Why read it</span>
              {book.whyRecommend}
            </p>
            <span className="csoOpenBook__folio" aria-hidden="true">
              {String(books.indexOf(book) + 1).padStart(3, "0")}
            </span>
          </div>
          <div className="csoOpenBook__turn" aria-hidden="true" />
        </article>

        {/* ── the shelves ── */}
        <div className="csoBookcase">
          {shelves.map((row, r) => (
            <div className="csoBookcase__shelf" key={r}>
              <div className="csoBookcase__books">
                {row.map((b) => {
                  const h = hash(b.id);
                  const height = 78 + (h % 22);
                  const width = 36 + ((h >> 5) % 16);
                  const lean = r === 1 && b === row[row.length - 1] ? -7 : 0;
                  const bg = b.accentColor ?? "#555";
                  return (
                    <button
                      key={b.id}
                      type="button"
                      className={`csoSpine ${b.id === openId ? "is-out" : ""}`}
                      style={
                        {
                          "--sh": `${height}%`,
                          "--sw": `${width}px`,
                          "--sc": bg,
                          "--si": spineInk(bg),
                          "--lean": `${lean}deg`,
                        } as React.CSSProperties
                      }
                      onClick={() => open(b.id)}
                      aria-pressed={b.id === openId}
                      aria-label={`${b.title} by ${b.author}`}
                    >
                      <span className="csoSpine__band" />
                      <span className="csoSpine__text">{b.title}</span>
                      <span className="csoSpine__band csoSpine__band--low" />
                    </button>
                  );
                })}
                <span className="csoBookcase__bookend" aria-hidden="true" />
              </div>
              <div className="csoBookcase__plank" aria-hidden="true" />
            </div>
          ))}
          <p className="csoFine csoFine--dark">Pull a spine to open it.</p>
        </div>
      </div>
    </div>
  );
}
