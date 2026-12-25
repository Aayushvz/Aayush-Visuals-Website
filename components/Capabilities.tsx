"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import TornEdge from "./TornEdge";
import FlowingLight from "./skills/FlowingLight";
import SkillDeck from "./skills/SkillDeck";
import { glassReady } from "./skills/glassReady";

const CALM = "(prefers-reduced-motion: reduce)";
const isCalm = () => window.matchMedia(CALM).matches;
const onCalm = (tell: () => void) => {
  const m = window.matchMedia(CALM);
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
};

/*
  Skills: a glass card holder with one card for each discipline.

  The section is 550vh tall and its stage is pinned inside it. The cards come
  out over the first 170, the full set stays out until 350, and over
  the last 100 the next section (.aboutParallax--over) slides up over the scene.
  How the cards move is in skills/SkillDeck.tsx.
*/
export default function Capabilities() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  /* read this way so the page is taken over exactly as the server sent it,
     and only then changed for someone who asked for less motion */
  const still = useSyncExternalStore(onCalm, isCalm, () => false);
  const [out, setOut] = useState(0);
  useEffect(() => glassReady(), []);

  return (
    <section
      className={`capabilities${still ? "" : " capabilities--pinned"}`}
      id="capabilities"
      ref={sectionRef}
    >
      {/* The tear carries the colour of the projects above it */}
      <TornEdge fill="var(--hero-bg)" />

      <div className="capabilities__pin" ref={stageRef}>
        <FlowingLight />
        <SkillDeck stageRef={stageRef} sectionRef={sectionRef} still={still} onCount={setOut} />
        <div className="capabilities__footer">
          <h2 className="capabilities__footerTitle">Skills</h2>
          {!still && (
            <p className="capabilities__footerSub">
              {out === 6 ? "Tap the holder to put them away" : "Scroll, or tap the holder"}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
