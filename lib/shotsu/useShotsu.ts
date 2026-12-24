"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Memory } from "./brain";

/*
  A conversation with Shotsu, for whichever component is showing it.

  The answers come from brain.ts, in the page. It is fetched the first time
  someone opens the chat (call `warm`), so it costs visitors who never do
  nothing. An answer arrives at a readable pace, a few words at a time,
  after a short pause; with reduced motion it simply appears.
*/

export type Msg = { role: "user" | "assistant"; content: string };

const brain = () => import("./brain");

export function useShotsu(opening: Msg[] = []) {
  const [msgs, setMsgs] = useState<Msg[]>(opening);
  const [next, setNext] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const memory = useRef<Memory | undefined>(undefined);
  /* bumping this drops whatever is still being typed */
  const turn = useRef(0);
  const first = useRef(opening);

  useEffect(
    () => () => {
      turn.current++;
    },
    []
  );

  const ask = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || busy) return;
      const mine = ++turn.current;
      const live = () => mine === turn.current;
      const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
      const say = (content: string) =>
        setMsgs((l) => [...l.slice(0, -1), { role: "assistant", content }]);

      setMsgs((l) => [...l, { role: "user", content: q }, { role: "assistant", content: "" }]);
      setBusy(true);
      try {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const [{ reply }] = await Promise.all([brain(), wait(still ? 0 : 420 + Math.min(q.length * 6, 380))]);
        if (!live()) return;
        const r = reply(q, memory.current);
        memory.current = r.memory;
        setNext(r.next);
        if (!still) {
          /* whole links at a time, so a half-written one is never on screen */
          const bits = r.text.match(/\[[^\]]+\]\([^)]+\)\S*\s*|\S+\s*/g) ?? [r.text];
          const step = Math.max(1, Math.round(bits.length / 45));
          for (let i = step; i < bits.length; i += step) {
            say(bits.slice(0, i).join(""));
            await wait(26);
            if (!live()) return;
          }
        }
        say(r.text);
      } catch {
        if (live()) say("Something went wrong on my side. Try once more, or email aayushvisuals@gmail.com.");
      } finally {
        if (live()) setBusy(false);
      }
    },
    [busy]
  );

  /** back to the start, dropping an answer that's still being typed */
  const reset = useCallback(() => {
    turn.current++;
    memory.current = undefined;
    setMsgs(first.current);
    setNext([]);
    setBusy(false);
  }, []);

  const warm = useCallback(() => {
    brain().catch(() => {});
  }, []);

  return { msgs, next, busy, ask, reset, warm };
}
