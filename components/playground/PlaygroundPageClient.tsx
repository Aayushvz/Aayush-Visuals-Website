"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Cursor from "@/components/Cursor";
import MobileNav from "@/components/MobileNav";
import Navbar from "@/components/Navbar";
import PlaygroundStartScreen from "./PlaygroundStartScreen";

/*
  The title sits over the city itself, wandering by with nobody in it, and
  Play hands that same city over: nothing is loaded or swapped at the press.
  The city is a chunk of its own, so the title never waits for it.
*/
const CityExperience = dynamic(() => import("./city/CityExperience"), { ssr: false });

/** whether they turned the sound off last time */
function wasMuted() {
  try {
    return Boolean(JSON.parse(localStorage.getItem("pg:sound") ?? "{}").muted);
  } catch {
    return false;
  }
}

/* how long the title takes to get out of the way */
const LEAVE = 1000;

export default function PlaygroundPageClient() {
  const [ready, setReady] = useState(false);
  /* a press is never refused: if the city is still on its way it is held */
  const [pressed, setPressed] = useState(false);
  const [gone, setGone] = useState(false);
  const [sound, setSound] = useState(true);
  const playing = pressed && ready;

  useEffect(() => setSound(!wasMuted()), []);
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setGone(true), LEAVE);
    return () => window.clearTimeout(t);
  }, [playing]);
  const onReady = useCallback(() => setReady(true), []);
  const onPlay = useCallback(() => setPressed(true), []);

  return (
    <div className={`pgs${playing ? " is-playing" : ""}${gone ? " is-in" : ""}`}>
      <Cursor />
      {!gone && (
        <div className="pgs__nav" data-surface="glass" inert={playing}>
          <Navbar />
          <MobileNav />
        </div>
      )}
      <main>
        <CityExperience playing={playing} sound={sound} onReady={onReady} />
        {!gone && <PlaygroundStartScreen ready={ready} waiting={pressed && !ready} leaving={playing} sound={sound} onSound={setSound} onPlay={onPlay} />}
      </main>
    </div>
  );
}
