"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useArcadeLoop } from "../useArcadeLoop.ts";
import { useControls, TouchPad } from "../controls.tsx";
import {
  createSnake,
  stepSnake,
  turn,
  GRID_W,
  GRID_H,
  type Dir,
  type SnakeState,
} from "./snake.ts";

const CELL = 10;
const W = GRID_W * CELL;
const H = GRID_H * CELL;

const TURNS: { codes: string[]; dir: Dir }[] = [
  { codes: ["KeyW", "ArrowUp"], dir: "up" },
  { codes: ["KeyS", "ArrowDown"], dir: "down" },
  { codes: ["KeyA", "ArrowLeft"], dir: "left" },
  { codes: ["KeyD", "ArrowRight"], dir: "right" },
];

export default function SnakeGame({
  onScore,
}: {
  onScore: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { held, press, release } = useControls();
  const [over, setOver] = useState(false);
  const [runId, setRunId] = useState(0);

  /* the generator lives for the run, so a replay is a fresh game */
  const rng = useRef(Math.random);
  const state = useRef<SnakeState>(createSnake(rng.current));

  useEffect(() => {
    state.current = createSnake(rng.current);
    setOver(false);
    onScore(0);
  }, [runId, onScore]);

  const step = useCallback(() => {
    let s = state.current;
    if (s.over) return;

    for (const t of TURNS) {
      if (t.codes.some((c) => held.has(c))) {
        s = turn(s, t.dir);
        break;
      }
    }

    const before = s.score;
    s = stepSnake(s, rng.current);
    state.current = s;

    if (s.score !== before) onScore(s.score);
    if (s.over) setOver(true);
  }, [held, onScore]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const s = state.current;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#0b1020";
    ctx.fillRect(0, 0, W, H);

    /* a faint grid, so the cell size is legible rather than implied */
    ctx.strokeStyle = "rgba(89,232,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= GRID_W; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL + 0.5, 0);
      ctx.lineTo(x * CELL + 0.5, H);
      ctx.stroke();
    }
    for (let y = 0; y <= GRID_H; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL + 0.5);
      ctx.lineTo(W, y * CELL + 0.5);
      ctx.stroke();
    }

    ctx.fillStyle = "#e0455f";
    ctx.fillRect(s.pellet.x * CELL + 2, s.pellet.y * CELL + 2, CELL - 4, CELL - 4);

    s.body.forEach((c, i) => {
      ctx.fillStyle = i === 0 ? "#59e8ff" : "#2f8fb0";
      ctx.fillRect(c.x * CELL + 1, c.y * CELL + 1, CELL - 2, CELL - 2);
    });
  }, []);

  useArcadeLoop(step, draw, !over);

  return (
    <div className="arc__game">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="arc__canvas"
        style={{ aspectRatio: `${W} / ${H}` }}
      />

      {over && (
        <div className="arc__gameOver">
          <p>GAME OVER</p>
          <button type="button" onClick={() => setRunId((n) => n + 1)}>
            PLAY AGAIN
          </button>
        </div>
      )}

      <TouchPad
        codes={[
          { code: "ArrowUp", label: "▲" },
          { code: "ArrowLeft", label: "◀" },
          { code: "ArrowDown", label: "▼" },
          { code: "ArrowRight", label: "▶" },
        ]}
        onPress={press}
        onRelease={release}
      />
    </div>
  );
}
