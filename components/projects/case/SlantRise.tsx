"use client";

import { useRef } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

/*
  The slants on a dark band, scrubbed by scroll. Two of them, mirror images.

  TOP - the band coming in. A second sheet of the band's own ink, laid over
  the band (inset 0). As the band's top travels from the bottom of the
  viewport to the top, the sheet skews to +7deg around its centre and lifts.
  Skewing around the centre raises its left edge and drops its right, and
  the lift is always larger than that drop, so the whole top edge clears the
  band and cuts across the section above at an angle. The band's own
  background fills whatever the sheet leaves uncovered, so nothing else on
  the band moves.

  BOTTOM - the page coming back. The band's own bottom edge is CUT on a
  slant (a clip-path on the band, driven from here through two custom
  properties), high on the right and low on the left: the mirror of the top.
  It is a cut rather than a sheet of page colour painted over the gap,
  because what sits under a band differs - white paper under About, the
  beige "More work" block soon after the last band - and a painted sheet
  shows its own colour wherever that guess is wrong. A cut only ever
  reveals what is really behind the band. At full tilt the edge has risen
  2.47vw at the left and 8.13vw at the right: exactly the edge of the
  reference's sheet (-3.24deg, lifted 5.3vw, skewed about its centre).

  Both are taken from the reference at 1920px (top: 7deg / 180px, bottom:
  -3.24deg / 102px, both linear over the edge crossing the viewport) and the
  lifts are in vw rather than px, because the drop they have to beat is a
  fraction of the width (half the width x tan of the angle).

  The wrapper is what useScroll measures, and it is never transformed, so the
  progress always reads the band's real position rather than the sheet's.
*/

const TOP = { from: 0.2, skew: 7, lift: "-9.4vw" };
/* the bottom cut at full tilt, in vw, at each end of the edge */
const CUT = { left: 2.47, right: 8.13 };

export default function SlantRise({ edge = "top" }: { edge?: "top" | "bottom" }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start start"],
  });
  const skewY = useTransform(scrollYProgress, [TOP.from, 1], [0, TOP.skew]);
  const y = useTransform(scrollYProgress, [TOP.from, 1], ["0vw", TOP.lift]);

  /* bottom: write the cut straight onto the band - no re-render per frame */
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (edge !== "bottom" || reduce) return;
    const band = ref.current?.parentElement;
    if (!band) return;
    const t = Math.min(1, Math.max(0, p));
    band.style.setProperty("--cs-cut-l", `${(CUT.left * t).toFixed(3)}vw`);
    band.style.setProperty("--cs-cut-r", `${(CUT.right * t).toFixed(3)}vw`);
  });

  if (edge === "bottom") {
    /* only a measuring box in the gap under the band; the band does the cut */
    return <div ref={ref} className="csSlant csSlant--bottom" aria-hidden />;
  }

  return (
    <div ref={ref} className="csSlant csSlant--top" aria-hidden>
      <motion.div className="csSlant__sheet" style={reduce ? undefined : { skewY, y }} />
    </div>
  );
}
