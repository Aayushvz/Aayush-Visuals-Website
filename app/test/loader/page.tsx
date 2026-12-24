"use client";

import { useEffect, useState } from "react";
import { LOOKS, type Look } from "@/lib/ascii/shared";
import "./loader-test.css";

/*
  /test/loader - the loader's ASCII versions, side by side. It loads the real
  homepage in a frame with ?ascii=..., so what plays is the actual loader with
  its actual timing, not a mock-up of it. Keys 1-2 switch, R replays.
*/

const ABOUT: Record<Look, { name: string; note: string }> = {
  tide: { name: "Tide", note: "Symbols, like your reference" },
  scripts: { name: "Scripts", note: "Your name, in the language the middle is saying" },
};

export default function LoaderTest() {
  const [look, setLook] = useState<Look>("tide");
  const [run, setRun] = useState(0);

  const play = (l: Look) => {
    setLook(l);
    setRun((n) => n + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (LOOKS[i]) play(LOOKS[i]);
      else if (e.key.toLowerCase() === "r") setRun((n) => n + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="ldrTest">
      <iframe key={run} className="ldrTest__frame" src={`/?ascii=${look}`} title={`Loader: ${ABOUT[look].name}`} />
      <div className="ldrTest__bar">
        <div className="ldrTest__row">
          {LOOKS.map((l, i) => (
            <button key={l} type="button" className="ldrTest__btn" aria-pressed={l === look} onClick={() => play(l)}>
              <kbd>{i + 1}</kbd> {ABOUT[l].name}
            </button>
          ))}
          <button type="button" className="ldrTest__btn ldrTest__btn--replay" onClick={() => setRun((n) => n + 1)}>
            Replay
          </button>
        </div>
        <p className="ldrTest__note">{ABOUT[look].note}</p>
      </div>
    </main>
  );
}
