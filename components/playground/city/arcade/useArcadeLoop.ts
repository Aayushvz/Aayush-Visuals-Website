"use client";

import { useEffect, useRef } from "react";
import { drainSteps } from "./timestep.ts";

/*
  One loop, shared by every cabinet.

  onStep advances the rules at a constant 60Hz; onDraw paints once per
  frame. Both are held in refs so a game can rebuild its callbacks on
  every render — which React components do constantly — without tearing
  the loop down and starting a new one, which would reset the
  accumulator and stutter the game on each state change.
*/
export function useArcadeLoop(
  onStep: () => void,
  onDraw: () => void,
  running: boolean
) {
  const stepRef = useRef(onStep);
  const drawRef = useRef(onDraw);
  stepRef.current = onStep;
  drawRef.current = onDraw;

  useEffect(() => {
    if (!running) return;

    let raf = 0;
    let last = performance.now();
    let acc = 0;

    const frame = (now: number) => {
      const { steps, rest } = drainSteps(acc, now - last);
      acc = rest;
      last = now;
      for (let i = 0; i < steps; i++) stepRef.current();
      drawRef.current();
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}
