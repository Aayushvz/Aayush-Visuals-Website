"use client";

import { useEffect, useRef, useState } from "react";
import type { MusicTrack } from "@/data/curiosity-stack";
import { fmt, tracks, useDeck } from "./useDeck";

/*
  THE DECK — a turntable you can actually play.

  Each record streams Apple's official 30-second preview (looked up by
  /api/track, played straight from Apple's CDN). Apple serves those with
  open CORS, so the audio can also feed a Web Audio analyser and the
  meter on the right is the real spectrum of what you are hearing, not
  a looping animation.

  The tonearm is the play button: drop it on the record to play, lift it
  to stop. The transport buttons do the same for anyone who would rather
  not.
*/

/* a sleeve for anything Apple has no art for: still looks like a record */
function PlainSleeve({ track, index }: { track: MusicTrack; index: number }) {
  const hue = (index * 47 + 18) % 360;
  return (
    <div
      className="csoPlainSleeve"
      style={{ ["--h" as string]: hue } as React.CSSProperties}
    >
      <span>{track.artist}</span>
      <strong>{track.album}</strong>
    </div>
  );
}

function Sleeve({ src, track, index }: { src?: string | null; track: MusicTrack; index: number }) {
  const [ok, setOk] = useState(true);
  if (src && ok)
    return (
      <img
        src={src}
        alt={`${track.album} by ${track.artist}`}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setOk(false)}
      />
    );
  return <PlainSleeve track={track} index={index} />;
}

export default function SoundtrackOverlay() {
  const deck = useDeck();
  const {
    index, track, info, crateArt, playing, time, duration, volume, setVolume,
    go, toggle, pick, seek, loading, noPreview, art, spotify,
    rootRef, crateRef, analyserRef,
  } = deck;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  /* the meter: real spectrum while playing, a calm floor when not */
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    let raf = 0;
    const bins = new Uint8Array(64);
    const bars = 28;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== w * dpr) {
        c.width = w * dpr;
        c.height = h * dpr;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const an = analyserRef.current;
      if (an && playing) an.getByteFrequencyData(bins);
      else bins.fill(0);
      const gap = 3;
      const bw = (w - gap * (bars - 1)) / bars;
      for (let i = 0; i < bars; i++) {
        const v = bins[Math.min(63, Math.floor(i * 1.6) + 1)] / 255;
        const bh = Math.max(2, v * h);
        const grad = g.createLinearGradient(0, h, 0, h - bh);
        grad.addColorStop(0, "#ff6b00");
        grad.addColorStop(1, v > 0.7 ? "#ffd27a" : "#ff9a3c");
        g.fillStyle = grad;
        g.fillRect(i * (bw + gap), h - bh, bw, bh);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [playing, analyserRef]);

  return (
    <div ref={rootRef} className={`csoDeck ${playing ? "is-playing" : ""}`}>
      <header className="csoHead">
        <h2 className="csoTitle">On the deck</h2>
      </header>

      <div className="csoDeck__stage">
        {/* ── the turntable ── */}
        <div className="csoTurntable">
          <div className="csoTurntable__plinth">
            <span className="csoTurntable__led" aria-hidden="true" />
            <span className="csoTurntable__badge" aria-hidden="true">AV-1200 · DIRECT DRIVE</span>

            <div className="csoPlatter" aria-hidden="true">
              <div className="csoPlatter__strobe" />
              <div className="csoRecord">
                <div className="csoRecord__grooves" />
                <div className="csoRecord__label">
                  <Sleeve src={art} track={track} index={index} />
                </div>
                <span className="csoRecord__spindle" />
                <div className="csoRecord__glint" />
              </div>
            </div>

            <button
              type="button"
              className="csoTonearm"
              onClick={toggle}
              disabled={!info?.preview}
              aria-label={playing ? "Lift the needle (pause)" : "Drop the needle (play)"}
            >
              <span className="csoTonearm__base" />
              <span className="csoTonearm__arm">
                <span className="csoTonearm__head" />
              </span>
            </button>

            <label className="csoPitch">
              <span>VOL</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
              />
            </label>
          </div>
        </div>

        {/* ── now playing ── */}
        <div className="csoNow">
          <span className="csoNow__status">
            <span className="csoNow__dot" />
            {loading ? "Finding the record…" : noPreview ? "No preview available" : playing ? "Now spinning" : "Needle up"}
          </span>
          <h3 className="csoNow__title">{track.title}</h3>
          <p className="csoNow__artist">{track.artist}</p>
          <p className="csoNow__meta">
            {track.album} · {track.year} · {track.genre}
          </p>
          <p className="csoNow__note">“{track.note}”</p>

          <canvas ref={canvasRef} className="csoMeter" aria-hidden="true" />

          <div className="csoScrub">
            <span>{fmt(time)}</span>
            <input
              type="range"
              min={0}
              max={duration || 30}
              step={0.1}
              value={Math.min(time, duration || 30)}
              onChange={(e) => seek(Number(e.target.value))}
              disabled={!info?.preview}
              aria-label="Seek"
              style={{ ["--p" as string]: `${(time / (duration || 30)) * 100}%` } as React.CSSProperties}
            />
            <span>{fmt(duration)}</span>
          </div>

          <div className="csoTransport">
            <button type="button" onClick={() => go(-1)} aria-label="Previous record">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor" /></svg>
            </button>
            <button
              type="button"
              className="csoTransport__main"
              onClick={toggle}
              disabled={!info?.preview}
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L19.5 12z" fill="currentColor" /></svg>
              )}
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next record">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor" /></svg>
            </button>
          </div>

          <div className="csoLinks">
            {info?.url && (
              <a href={info.url} target="_blank" rel="noopener noreferrer">Apple Music ↗</a>
            )}
            <a href={spotify} target="_blank" rel="noopener noreferrer">Spotify ↗</a>
          </div>
        </div>
      </div>

      {/* ── the crate ── */}
      <div className="csoCrate">
        <div className="csoCrate__head">
          <span>The crate</span>
          <span>{String(index + 1).padStart(2, "0")} / {tracks.length}</span>
        </div>
        <div
          className="csoCrate__row"
          ref={crateRef}
          style={{ "--n": tracks.length } as React.CSSProperties}
        >
          {tracks.map((t, i) => (
            <button
              key={t.id}
              type="button"
              data-i={i}
              className={`csoCrate__item ${i === index ? "is-active" : ""}`}
              style={{ "--i": i } as React.CSSProperties}
              onClick={() => pick(i)}
              aria-label={`${t.title} by ${t.artist}`}
              aria-pressed={i === index}
            >
              <span className="csoCrate__sleeve">
                <Sleeve src={crateArt[t.id]} track={t} index={i} />
                {i === index && playing && (
                  <span className="csoCrate__eq" aria-hidden="true"><i /><i /><i /></span>
                )}
              </span>
              <span className="csoCrate__title">{t.title}</span>
              <span className="csoCrate__artist">{t.artist}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="csoFine">30-second previews courtesy of Apple Music.</p>
    </div>
  );
}
