"use client";

import { useCallback, useEffect, useRef } from "react";

/** the console's button sounds: one square wave, made on the spot */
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
