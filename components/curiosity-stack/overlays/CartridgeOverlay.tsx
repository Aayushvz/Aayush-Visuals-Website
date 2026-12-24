"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GAMES_ARCHIVE, type GameItem } from "@/data/curiosity-stack";
import { queryFor } from "@/lib/covers/providers";
import Cover from "./Cover";

/*
  PLAYER TWO — a handheld you actually drive.

  The D-pad flips between cartridges, A opens the design lesson each game
  taught me, B backs out, START reboots. Arrow keys, Enter and Backspace
  do the same. Every press gets a tiny square-wave blip, made on the fly
  with Web Audio — no sound files, and nothing plays until you press.
*/

function BoxArt({ game }: { game: GameItem }) {
  return (
    <Cover
      kind="game"
      query={queryFor("game", game)}
      alt={game.title}
      className="gCover gCover--real"
      fallback={<DrawnCartridge game={game} />}
    />
  );
}

function DrawnCartridge({ game }: { game: GameItem }) {
  switch (game.id) {
    case "game-1": // Spider-Man
      return (
        <div className="gCase gCase--spider">
          <div className="gCase__psHeader">PS5</div>
          <div className="gCase__spiderIcon" />
          <span className="gCase__title">SPIDER-MAN</span>
        </div>
      );
    case "game-2": // Zelda
      return (
        <div className="gCase gCase--zelda">
          <div className="gCase__switchHeader">SWITCH</div>
          <div className="gCase__triforce" />
          <span className="gCase__title">ZELDA</span>
          <span className="gCase__sub">BREATH OF THE WILD</span>
        </div>
      );
    case "game-3": // Hades
      return (
        <div className="gCase gCase--hades">
          <div className="gCase__hadesFlame" />
          <span className="gCase__title">HADES</span>
        </div>
      );
    case "game-4": // Elden Ring
      return (
        <div className="gCase gCase--elden">
          <div className="gCase__eldenRune" />
          <span className="gCase__title">ELDEN RING</span>
        </div>
      );
    case "game-5": // Monument Valley
    default:
      return (
        <div className="gCase gCase--monument">
          <div className="gCase__monumentArch" />
          <span className="gCase__title">MONUMENT VALLEY</span>
        </div>
      );
  }
}

const STATUS: Record<GameItem["status"], string> = {
  COMPLETED: "100% · Cleared",
  "CURRENTLY PLAYING": "In progress",
  "WANT TO PLAY": "Not started",
};

export function useBlip() {
  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => () => void ctx.current?.close().catch(() => {}), []);
  return useCallback((freq: number, len = 0.06) => {
    try {
      if (!ctx.current) {
        const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctx.current = new C();
      }
      const c = ctx.current;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "square";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.05, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + len);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + len);
    } catch {
      /* silence is fine */
    }
  }, []);
}

export default function CartridgeOverlay() {
  const games = GAMES_ARCHIVE.games;
  const [i, setI] = useState(0);
  const [page, setPage] = useState<"info" | "tip">("info");
  const [boot, setBoot] = useState(1);
  const [pressed, setPressed] = useState<string | null>(null);
  const blip = useBlip();
  const g = games[i];

  const flash = (k: string) => {
    setPressed(k);
    window.setTimeout(() => setPressed((p) => (p === k ? null : p)), 140);
  };

  const load = useCallback(
    (n: number) => {
      setI((n + games.length) % games.length);
      setPage("info");
      setBoot((b) => b + 1);
    },
    [games.length]
  );

  const press = useCallback(
    (k: "left" | "right" | "up" | "down" | "a" | "b" | "start") => {
      flash(k);
      if (k === "left" || k === "up") { blip(330); load(i - 1); }
      else if (k === "right" || k === "down") { blip(392); load(i + 1); }
      else if (k === "a") { blip(784, 0.09); setPage("tip"); }
      else if (k === "b") { blip(262, 0.09); setPage("info"); }
      else { blip(523, 0.05); window.setTimeout(() => blip(784, 0.12), 70); setBoot((b) => b + 1); setPage("info"); }
    },
    [blip, i, load]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /INPUT|TEXTAREA/.test(t.tagName)) return;
      const map: Record<string, Parameters<typeof press>[0]> = {
        ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
        Enter: "a", z: "a", Backspace: "b", x: "b",
      };
      const k = map[e.key];
      if (!k) return;
      e.preventDefault();
      press(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const btn = (k: Parameters<typeof press>[0]) => ({
    onClick: () => press(k),
    "data-down": pressed === k ? "" : undefined,
  });

  return (
    <div className="csoGames">
      <header className="csoHead">
        <h2 className="csoTitle">Pick up the handheld</h2>
      </header>

      <div className="csoHandheld">
        <div className="csoHandheld__body">
          {/* left grip: d-pad */}
          <div className="csoHandheld__grip csoHandheld__grip--l">
            <div className="csoDpad" role="group" aria-label="D-pad">
              <button type="button" className="csoDpad__u" aria-label="Previous game" {...btn("up")} />
              <button type="button" className="csoDpad__l" aria-label="Previous game" {...btn("left")} />
              <span className="csoDpad__c" aria-hidden="true" />
              <button type="button" className="csoDpad__r" aria-label="Next game" {...btn("right")} />
              <button type="button" className="csoDpad__d" aria-label="Next game" {...btn("down")} />
            </div>
          </div>

          {/* the screen */}
          <div className="csoHandheld__face">
            <div className="csoBezel">
              <span className="csoBezel__power" aria-hidden="true"><i />POWER</span>
              <div className="csoLcd" aria-live="polite">
                <div className="csoLcd__boot" key={`b${boot}`} aria-hidden="true">
                  <span>PLAYER·TWO</span>
                </div>
                <div className="csoLcd__screen" key={`s${boot}-${page}`}>
                  {page === "info" ? (
                    <div className="csoLcd__info">
                      <div className="csoLcd__art">
                        <BoxArt game={g} />
                      </div>
                      <div className="csoLcd__text">
                        <span className="csoLcd__slot">FILE {String(i + 1).padStart(2, "0")}/{String(games.length).padStart(2, "0")}</span>
                        <h3>{g.title}</h3>
                        <p className="csoLcd__meta">{g.platform}</p>
                        <p className="csoLcd__meta">{g.genre} · {g.year}</p>
                        <p className={`csoLcd__status csoLcd__status--${g.status === "COMPLETED" ? "done" : "wip"}`}>
                          {g.status === "COMPLETED" ? "★" : "▶"} {STATUS[g.status]}
                        </p>
                        <p className="csoLcd__notes">{g.notes}</p>
                        <span className="csoLcd__hint">Ⓐ DESIGN LESSON</span>
                      </div>
                    </div>
                  ) : (
                    <div className="csoLcd__tip">
                      <span className="csoLcd__slot">DESIGN LESSON · {g.title}</span>
                      <p>{g.designTakeaway}</p>
                      <span className="csoLcd__hint">Ⓑ BACK</span>
                    </div>
                  )}
                </div>
                <div className="csoLcd__scan" aria-hidden="true" />
              </div>
            </div>
            <span className="csoHandheld__brand" aria-hidden="true">AAYUSH<em>BOY</em> <b>ADVANCE</b></span>
          </div>

          {/* right grip: a / b */}
          <div className="csoHandheld__grip csoHandheld__grip--r">
            <div className="csoAB">
              <button type="button" className="csoAB__b" aria-label="B — back" {...btn("b")}>B</button>
              <button type="button" className="csoAB__a" aria-label="A — design lesson" {...btn("a")}>A</button>
            </div>
            <div className="csoSpeaker" aria-hidden="true">
              {Array.from({ length: 12 }).map((_, n) => <i key={n} />)}
            </div>
          </div>

          <div className="csoHandheld__sys">
            <button type="button" aria-label="Select — previous game" {...btn("left")}><span />SELECT</button>
            <button type="button" aria-label="Start — reboot" {...btn("start")}><span />START</button>
          </div>
        </div>
      </div>

      {/* cartridges */}
      <div className="csoCarts">
        {games.map((gm, n) => (
          <button
            key={gm.id}
            type="button"
            className={`csoCart ${n === i ? "is-in" : ""}`}
            onClick={() => { blip(440); load(n); }}
            aria-pressed={n === i}
            aria-label={`Insert ${gm.title}`}
          >
            <span className="csoCart__label">
              <BoxArt game={gm} />
            </span>
            <span className="csoCart__name">{gm.title}</span>
          </button>
        ))}
      </div>
      <p className="csoFine">D-pad or ←→ to switch · A / Enter for the lesson · B to go back</p>
    </div>
  );
}
