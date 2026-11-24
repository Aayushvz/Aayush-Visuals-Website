"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useArcadeLoop } from "../useArcadeLoop.ts";
import { useControls, TouchPad } from "../controls.tsx";
import {
  createBreakout,
  launch,
  stepBreakout,
  FIELD_W,
  FIELD_H,
  type BreakoutState,
} from "./breakout.ts";

const ROW_COLOURS = ["#e0455f", "#e8803f", "#e8c53f", "#49c6e8", "#7a6ff0"];
const PADDLE_SPEED = 3.4;

export default function BreakoutGame({
  onScore,
}: {
  onScore: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { held, press, release } = useControls();
  const [over, setOver] = useState(false);
  const [runId, setRunId] = useState(0);

  const state = useRef<BreakoutState>(createBreakout());
  const paddleX = useRef(FIELD_W / 2);

  useEffect(() => {
    state.current = createBreakout();
    paddleX.current = FIELD_W / 2;
    setOver(false);
    onScore(0);
  }, [runId, onScore]);

  const step = useCallback(() => {
    let s = state.current;
    if (s.over) return;

    const left = held.has("KeyA") || held.has("ArrowLeft");
    const right = held.has("KeyD") || held.has("ArrowRight");
    if (left) paddleX.current -= PADDLE_SPEED;
    if (right) paddleX.current += PADDLE_SPEED;

    if (held.tapped("Space")) s = launch(s);

    const before = s.score;
    s = stepBreakout(s, paddleX.current);
    state.current = s;
    paddleX.current = s.paddle.x;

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
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);

    for (const b of s.bricks) {
      if (b.hit) continue;
      ctx.fillStyle = ROW_COLOURS[b.row % ROW_COLOURS.length];
      ctx.fillRect(Math.round(b.x), Math.round(b.y), b.w, b.h);
      /* a hard top edge, the same bevel the rest of the playground uses */
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(Math.round(b.x), Math.round(b.y), b.w, 1);
    }

    ctx.fillStyle = "#e8ecf8";
    ctx.fillRect(Math.round(s.paddle.x - s.paddle.w / 2), s.paddle.y, s.paddle.w, 4);

    ctx.fillStyle = "#59e8ff";
    ctx.fillRect(Math.round(s.ball.x) - 2, Math.round(s.ball.y) - 2, 4, 4);

    /* lives, as pips rather than a number */
    for (let i = 0; i < s.lives; i++) {
      ctx.fillStyle = "#e0455f";
      ctx.fillRect(6 + i * 7, 6, 4, 4);
    }

    if (!s.launched && !s.over) {
      ctx.fillStyle = "rgba(232,236,248,0.75)";
      ctx.font = "8px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("PRESS SPACE", FIELD_W / 2, FIELD_H - 28);
    }
  }, []);

  useArcadeLoop(step, draw, !over);

  return (
    <div className="arc__game">
      <canvas
        ref={canvasRef}
        width={FIELD_W}
        height={FIELD_H}
        className="arc__canvas"
        style={{ aspectRatio: `${FIELD_W} / ${FIELD_H}` }}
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
          { code: "ArrowLeft", label: "◀" },
          { code: "Space", label: "LAUNCH", wide: true },
          { code: "ArrowRight", label: "▶" },
        ]}
        onPress={press}
        onRelease={release}
      />
    </div>
  );
}
