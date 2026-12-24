"use client";

import { useState } from "react";
import { MOVIES_ARCHIVE, type MovieItem } from "@/data/curiosity-stack";
import { queryFor } from "@/lib/covers/providers";
import Cover from "./Cover";

/*
  THE LATE SHOW.

  A small cinema: velvet curtains part on open, the projector throws the
  selected film onto the screen, and the programme runs along a strip of
  35mm stock underneath. Each film gets an admit-one stub with where to
  watch more about it.
*/

function Poster({ movie }: { movie: MovieItem }) {
  return (
    <Cover
      kind="movie"
      query={queryFor("movie", movie)}
      alt={movie.title}
      className="fCover fCover--real"
      fallback={<DrawnPoster movie={movie} />}
    />
  );
}

function DrawnPoster({ movie }: { movie: MovieItem }) {
  switch (movie.id) {
    case "movie-1": // Blade Runner 2049
      return (
        <div className="filmPoster filmPoster--bladeRunner">
          <div className="filmPoster__haze" />
          <div className="filmPoster__spinner" />
          <span className="filmPoster__title">BLADE RUNNER 2049</span>
          <span className="filmPoster__director">DENIS VILLENEUVE</span>
        </div>
      );
    case "movie-2": // Spider-Man: Into the Spider-Verse
      return (
        <div className="filmPoster filmPoster--spiderVerse">
          <div className="filmPoster__halftone" />
          <div className="filmPoster__milesLeap" />
          <span className="filmPoster__title">SPIDER-MAN</span>
          <span className="filmPoster__sub">INTO THE SPIDER-VERSE</span>
        </div>
      );
    case "movie-3": // Interstellar
      return (
        <div className="filmPoster filmPoster--interstellar">
          <div className="filmPoster__blackHole" />
          <span className="filmPoster__title">INTERSTELLAR</span>
          <span className="filmPoster__director">CHRISTOPHER NOLAN</span>
        </div>
      );
    case "movie-4": // Her
      return (
        <div className="filmPoster filmPoster--her">
          <div className="filmPoster__herFace" />
          <span className="filmPoster__herTitle">her</span>
          <span className="filmPoster__herDirector">A SPIKE JONZE LOVE STORY</span>
        </div>
      );
    case "movie-5": // Grand Budapest Hotel
    default:
      return (
        <div className="filmPoster filmPoster--budapest">
          <div className="filmPoster__hotelFaçade" />
          <span className="filmPoster__title">THE GRAND BUDAPEST HOTEL</span>
          <span className="filmPoster__director">WES ANDERSON</span>
        </div>
      );
  }
}

export default function CinemaOverlay() {
  const movies = MOVIES_ARCHIVE.movies;
  const [i, setI] = useState(0);
  const [reel, setReel] = useState(0);
  const m = movies[i];

  const show = (n: number) => {
    if (n === i) return;
    setI(n);
    setReel((r) => r + 1);
  };

  return (
    <div className="csoCinema">
      <header className="csoHead">
        <h2 className="csoTitle">The late show</h2>
      </header>

      <div className="csoTheatre">
        <div className="csoTheatre__curtain csoTheatre__curtain--l" aria-hidden="true" />
        <div className="csoTheatre__curtain csoTheatre__curtain--r" aria-hidden="true" />
        <div className="csoTheatre__valance" aria-hidden="true" />
        <div className="csoTheatre__beam" aria-hidden="true" />

        <div className="csoScreen" key={reel}>
          <div className="csoScreen__glow" aria-hidden="true">
            <Poster movie={m} />
          </div>
          <div className="csoScreen__poster">
            <Poster movie={m} />
          </div>
          <div className="csoScreen__info">
            <span className="csoScreen__cat">{m.category.toLowerCase()}</span>
            <h3 className="csoScreen__title">{m.title}</h3>
            <p className="csoScreen__dir">
              {m.director} · {m.year}
            </p>
            <div className="csoScreen__tags">
              {m.genre.map((g) => (
                <span key={g}>{g}</span>
              ))}
            </div>
            <p className="csoScreen__rec">{m.recommendation}</p>
          </div>
          <div className="csoScreen__grain" aria-hidden="true" />
        </div>
      </div>

      <div className="csoCinema__lower">
        {/* the programme, on a strip of film */}
        <div className="csoStrip" role="listbox" aria-label="Films">
          {movies.map((mv, n) => (
            <button
              key={mv.id}
              type="button"
              role="option"
              aria-selected={n === i}
              className={`csoStrip__frame ${n === i ? "is-on" : ""}`}
              onClick={() => show(n)}
              aria-label={`${mv.title}, ${mv.year}`}
            >
              <span className="csoStrip__img">
                <Poster movie={mv} />
              </span>
              <span className="csoStrip__no">{String(n + 1).padStart(2, "0")}A</span>
            </button>
          ))}
        </div>

        {/* admit one */}
        <div className="csoTicket">
          <div className="csoTicket__main">
            <span className="csoTicket__admit">Admit one</span>
            <span className="csoTicket__film">{m.title}</span>
            {m.cinematographyNote && (
              <p className="csoTicket__note">
                <span>The frame I remember</span>
                {m.cinematographyNote}
              </p>
            )}
            <div className="csoTicket__links">
              {m.letterboxdUrl && (
                <a href={m.letterboxdUrl} target="_blank" rel="noopener noreferrer">Letterboxd ↗</a>
              )}
              {m.imdbUrl && (
                <a href={m.imdbUrl} target="_blank" rel="noopener noreferrer">IMDb ↗</a>
              )}
            </div>
          </div>
          <div className="csoTicket__stub" aria-hidden="true">
            <span>Row</span>
            <strong>{String.fromCharCode(65 + i)}</strong>
            <span>Seat</span>
            <strong>{String(7 + i * 3).padStart(2, "0")}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
