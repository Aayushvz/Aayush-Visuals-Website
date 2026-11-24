"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useArcadeLoop } from "../useArcadeLoop.ts";
import { useControls, TouchPad } from "../controls.tsx";
import {
  createInvaders,
  stepInvaders,
  FIELD_W,
  FIELD_H,
  type InvadersState,
} from "./invaders.ts";

const ROW_COLOURS = ["#e0455f", "#e8803f", "#49c6e8", "#7a6ff0"];
const SHIP_SPEED = 2.6;

export default function InvadersGame({
  onScore,
}: {
  onScore: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { held, press, release } = useControls();
  const [ended, setEnded] = useState<null | "over" | "won">(null);
  const [runId, setRunId] = useState(0);

  const state = useRef<InvadersState>(createInvaders());
  const shipX = useRef(FIELD_W / 2);

  useEffect(() => {
    state.current = createInvaders();
    shipX.current = FIELD_W / 2;
    setEnded(null);
    onScore(0);
  }, [runId, onScore]);

  const step = useCallback(() => {
    const s0 = state.current;
    if (s0.over || s0.won) return;

    if (held.has("KeyA") || held.has("ArrowLeft")) shipX.current -= SHIP_SPEED;
    if (held.has("KeyD") || held.has("ArrowRight")) shipX.current += SHIP_SPEED;

    const firing = held.tapped("Space");
    const s = stepInvaders(s0, shipX.current, firing);
    state.current = s;
    shipX.current = s.ship.x;

    if (s.score !== s0.score) onScore(s.score);
    if (s.over) setEnded("over");
    else if (s.won) setEnded("won");
  }, [held, onScore]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const s = state.current;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#0b1020";
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);

    for (const e of s.enemies) {
      if (!e.alive) continue;
      ctx.fillStyle = ROW_COLOURS[e.row % ROW_COLOURS.length];
      const x = Math.round(e.x) - 6;
      const y = Math.round(e.y) - 5;
      ctx.fillRect(x, y + 2, 12, 6);
      ctx.fillRect(x + 2, y, 8, 2);
      /* legs, so the silhouette reads as a creature not a block */
      ctx.fillRect(x, y + 8, 3, 2);
      ctx.fillRect(x + 9, y + 8, 3, 2);
    }

    if (s.shot) {
      ctx.fillStyle = "#e8c53f";
      ctx.fillRect(Math.round(s.shot.x) - 1, Math.round(s.shot.y) - 3, 2, 6);
    }

    const sx = Math.round(s.ship.x);
    ctx.fillStyle = "#59e8ff";
    ctx.fillRect(sx - 8, FIELD_H - 12, 16, 5);
    ctx.fillRect(sx - 2, FIELD_H - 16, 4, 4);

    /* the rail the formation must not reach */
    ctx.fillStyle = "rgba(224,69,95,0.3)";
    ctx.fillRect(0, 150, FIELD_W, 1);
  }, []);

  useArcadeLoop(step, draw, ended === null);

  return (
    <div className="arc__game">
      <canvas
        ref={canvasRef}
        width={FIELD_W}
        height={FIELD_H}
        className="arc__canvas"
        style={{ aspectRatio: `${FIELD_W} / ${FIELD_H}` }}
      />

      {ended && (
        <div className="arc__gameOver">
          <p>{ended === "won" ? "CITY SAVED" : "GAME OVER"}</p>
          <button type="button" onClick={() => setRunId((n) => n + 1)}>
            PLAY AGAIN
          </button>
        </div>
      )}

      <TouchPad
        codes={[
          { code: "ArrowLeft", label: "◀" },
          { code: "Space", label: "FIRE", wide: true },
          { code: "ArrowRight", label: "▶" },
        ]}
        onPress={press}
        onRelease={release}
      />
    </div>
  );
}
