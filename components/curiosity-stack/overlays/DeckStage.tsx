"use client";

import { useRef, useState } from "react";
import type { MusicTrack } from "@/data/curiosity-stack";
import { fmt, tracks, useDeck } from "./useDeck";

/*
  The desktop scene for the music box: a turntable, and the records on a
  ledge under it.

  The deck is one rendered picture (scripts/stage-objects). What moves is
  laid over it in the same projection: the label turns, the knob's mark
  turns, and the arm really tracks. It rests on its post, comes across to
  the lead-in groove when you play, and works its way inward as the
  preview runs.
*/

/* the deck as modelled, in centimetres; the picture is 52 x 38.5 and
   seen from 52 degrees above the table */
const W = 52;
const H = 38.5;
const SIN = Math.sin((52 * Math.PI) / 180);
const COS = Math.cos((52 * Math.PI) / 180);
const at = (x: number, y: number, z: number) => ({
  left: `${((x + W / 2) / W) * 100}%`,
  top: `${((H / 2 - (y * SIN + (z - 2.2) * COS)) / H) * 100}%`,
});

const SPINDLE = [-5.4, 0.3] as const;
const PIVOT = [15, 10.4] as const;
const DEG = 180 / Math.PI;
const STYLUS = [1.26, 23.16] as const; // from the pivot, arm pointing down
const REACH = Math.hypot(...STYLUS);
const OFFSET = Math.atan2(STYLUS[0], STYLUS[1]);
const SPAN = Math.hypot(PIVOT[0] - SPINDLE[0], PIVOT[1] - SPINDLE[1]);
const TOWARD = Math.atan2(PIVOT[0] - SPINDLE[0], PIVOT[1] - SPINDLE[1]);
/** arm angle that puts the stylus on a groove of this radius */
const armFor = (r: number) =>
  (TOWARD - Math.acos((SPAN ** 2 + REACH ** 2 - r ** 2) / (2 * SPAN * REACH)) - OFFSET) * DEG;
const REST = 18;
const LEAD_IN = armFor(14);
const RUN_OUT = armFor(6.1);

/* for a record Apple has no sleeve for: a plain printed jacket */
const JACKETS = [
  ["#d8cdb8", "#2b2620"],
  ["#2f4a5a", "#ece4d4"],
  ["#a8472c", "#f3e6d2"],
  ["#3d4a35", "#e9e2cf"],
  ["#cfa045", "#2a1f0f"],
  ["#33302f", "#d9cdb9"],
];
function Jacket({ track, i }: { track: MusicTrack; i: number }) {
  const [bg, ink] = JACKETS[i % JACKETS.length];
  return (
    <span className="dkJacket" style={{ background: bg, color: ink }}>
      <b>{track.album}</b>
      {track.artist !== track.album && <span>{track.artist}</span>}
    </span>
  );
}

function Art({ src, track, i }: { src?: string | null; track: MusicTrack; i: number }) {
  const [bad, setBad] = useState<string | null>(null);
  /* the jacket is always there; the real sleeve covers it once it lands */
  return (
    <>
      <Jacket track={track} i={i} />
      {src && src !== bad && (
        <img src={src} alt="" referrerPolicy="no-referrer" draggable={false} decoding="async" onError={() => setBad(src)} />
      )}
    </>
  );
}

export default function DeckStage() {
  const d = useDeck(true);
  const { track, index, playing, info, time, duration } = d;
  const can = !!info?.preview;
  const run = Math.min(1, time / (duration || 30));
  const arm = playing || time > 0.05 ? LEAD_IN + (RUN_OUT - LEAD_IN) * run : REST;
  const lifted = !playing;

  /* the volume knob: drag it, or arrow keys once it has focus */
  const grab = useRef<{ x: number; y: number; v: number } | null>(null);

  return (
    <div className="dk" ref={d.rootRef}>
      <div className="dkTop">
        <div className={`dkDeck ${playing ? "is-playing" : ""}`}>
          <img className="dkDeck__body" src="/stack/deck.webp" width={1768} height={1309} alt="" draggable={false} />

          <button
            type="button"
            className="dkRecord"
            style={at(SPINDLE[0], SPINDLE[1], 6.96)}
            onClick={d.toggle}
            disabled={!can}
            aria-label={playing ? "Pause" : "Play"}
            tabIndex={-1}
          >
            <span className="dkLabel" key={track.id}>
              <Art src={d.art} track={track} i={index} />
            </span>
            <i className="dkSpindle" />
          </button>

          <span className="dkArm dkArm--shadow" style={at(PIVOT[0], PIVOT[1], 8.3)} aria-hidden="true">
            <img src="/stack/deck-arm.webp" alt="" style={{ rotate: `${arm}deg` }} data-up={lifted ? "" : undefined} />
          </span>
          <button
            type="button"
            className="dkArm"
            style={at(PIVOT[0], PIVOT[1], 8.3)}
            onClick={d.toggle}
            disabled={!can}
            aria-label={playing ? "Lift the needle" : "Drop the needle"}
          >
            <img src="/stack/deck-arm.webp" alt="" draggable={false} style={{ rotate: `${arm}deg` }} data-up={lifted ? "" : undefined} />
          </button>

          <span className="dkLamp" style={at(12.2, -14.4, 5.32)} aria-hidden="true" />

          <label
            className="dkKnob"
            data-cursor=""
            style={at(17.2, -12.6, 6.8)}
            onPointerDown={(e) => {
              e.preventDefault();
              grab.current = { x: e.clientX, y: e.clientY, v: d.volume };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const g = grab.current;
              if (!g) return;
              d.setVolume(Math.max(0, Math.min(1, g.v + (e.clientX - g.x - (e.clientY - g.y)) / 130)));
            }}
            onPointerUp={() => (grab.current = null)}
            onPointerCancel={() => (grab.current = null)}
          >
            <i style={{ rotate: `${-135 + d.volume * 270}deg` }} />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={d.volume}
              onChange={(e) => d.setVolume(Number(e.target.value))}
              aria-label="Volume"
            />
          </label>
        </div>

        <div className="dkNow">
          <h3>{track.title}</h3>
          <p className="dkNow__by">{track.artist}</p>
          <p className="dkNow__on">
            {track.plays ? `${track.plays}, ` : track.album !== track.artist && track.album !== track.title ? `${track.album}, ` : ""}
            {track.year}
          </p>

          <div className="dkSeek">
            <input
              type="range"
              min={0}
              max={duration || 30}
              step={0.1}
              value={Math.min(time, duration || 30)}
              onChange={(e) => d.seek(Number(e.target.value))}
              disabled={!can}
              aria-label="Seek"
              aria-valuetext={fmt(time)}
              style={{ "--p": `${run * 100}%` } as React.CSSProperties}
            />
          </div>

          <div className="dkKeys">
            <button type="button" onClick={() => d.go(-1)} aria-label="Previous record">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5.5h2.2v13H6zM19 6v12l-9.4-6z" /></svg>
            </button>
            <button type="button" className="dkKeys__play" onClick={d.toggle} disabled={!can} aria-label={playing ? "Pause" : "Play"}>
              {playing ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              )}
            </button>
            <button type="button" onClick={() => d.go(1)} aria-label="Next record">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.8 5.5H18v13h-2.2zM5 6v12l9.4-6z" /></svg>
            </button>
          </div>

          <p className="dkLinks">
            {info?.url && <a href={info.url} target="_blank" rel="noopener noreferrer">Apple Music</a>}
            <a href={d.spotify} target="_blank" rel="noopener noreferrer">Spotify</a>
          </p>
        </div>
      </div>

      <div className="ledge dkLedge">
        <div className="ledge__row" ref={d.crateRef} style={{ "--n": tracks.length } as React.CSSProperties}>
          {tracks.map((t, i) => (
            <button
              key={t.id}
              type="button"
              data-i={i}
              className="dkSleeve"
              style={{ "--i": i } as React.CSSProperties}
              onClick={() => d.pick(i)}
              aria-label={`${t.title} by ${t.artist}`}
              aria-pressed={i === index}
            >
              <span className="dkSleeve__disc" aria-hidden="true" />
              <span className="dkSleeve__card">
                <Art src={d.crateArt[t.id]} track={t} i={i} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
