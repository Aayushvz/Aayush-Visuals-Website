"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createScoreStore } from "./scores.ts";
import SnakeGame from "./games/snake.tsx";
import BreakoutGame from "./games/breakout.tsx";
import InvadersGame from "./games/invaders.tsx";
import "./arcade.css";

export type ArcadeGameId = "snake" | "breakout" | "invaders";

const CABINETS: Record<
  ArcadeGameId,
  { title: string; sub: string; hint: string }
> = {
  snake: {
    title: "WEBLINE",
    sub: "CAB-01 · 1984",
    hint: "Arrows / WASD to steer",
  },
  breakout: {
    title: "BRICKFALL",
    sub: "CAB-02 · 1986",
    hint: "Arrows / A D to move · Space to launch",
  },
  invaders: {
    title: "SKYWARD",
    sub: "CAB-03 · 1988",
    hint: "Arrows / A D to move · Space to fire",
  },
};

type Props = {
  gameId: ArcadeGameId;
  onClose: () => void;
};

export default function ArcadeOverlay({ gameId, onClose }: Props) {
  const cab = CABINETS[gameId];
  const store = useMemo(() => createScoreStore(), []);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => store.get(gameId));

  /* a new cabinet is a new run */
  useEffect(() => {
    setScore(0);
    setBest(store.get(gameId));
  }, [gameId, store]);

  const handleScore = useCallback(
    (next: number) => {
      setScore(next);
      setBest((b) => (next > b ? store.set(gameId, next) : b));
    },
    [gameId, store]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="arc" role="dialog" aria-modal="true" aria-label={cab.title}>
      <div className="arc__cabinet">
        <header className="arc__top">
          <div className="arc__ident">
            <span className="arc__title">{cab.title}</span>
            <span className="arc__sub">{cab.sub}</span>
          </div>

          <dl className="arc__scores">
            <div className="arc__scoreCell">
              <dt>Score</dt>
              <dd>{String(score).padStart(4, "0")}</dd>
            </div>
            <div className="arc__scoreCell">
              <dt>Best</dt>
              <dd>{String(best).padStart(4, "0")}</dd>
            </div>
          </dl>

          <button
            type="button"
            className="arc__exit"
            onClick={onClose}
            aria-label="Leave the cabinet"
          >
            EXIT
          </button>
        </header>

        <div className="arc__screen">
          {gameId === "snake" && <SnakeGame onScore={handleScore} />}
          {gameId === "breakout" && <BreakoutGame onScore={handleScore} />}
          {gameId === "invaders" && <InvadersGame onScore={handleScore} />}
        </div>

        <p className="arc__hint">
          {cab.hint} · <kbd>Esc</kbd> to leave
        </p>
      </div>
    </div>
  );
}
