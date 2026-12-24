"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { OverlayType } from "./CuriosityStackStage";
import "./overlays/overlays.css";
import "./overlays/stage.css";

/*
  The right-hand scene on desktop.

  Not a dialog: it is part of the room, so the page keeps scrolling and
  nothing is trapped. It owns its arrival and departure, Escape, and
  where focus lands. The scene inside is swapped by key, so changing
  boxes cross-fades the contents while this frame stays where it is.
*/

const EASE = [0.22, 1, 0.36, 1] as const;

export default function StagePanel({
  id,
  scene,
  from,
  label,
  onClose,
  children,
}: {
  id: string;
  scene: Exclude<OverlayType, null>;
  /** which box this came out of, counted from the top */
  from: number;
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const inBox = { x: -170, y: (from - 2) * 62, scale: 0.62 };
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  /* land focus once the scene has arrived, not while it is still moving */
  useEffect(() => {
    const t = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), reduce ? 0 : 900);
    return () => window.clearTimeout(t);
  }, [reduce]);

  return (
    <div className="stagePanel" id={id} role="region" aria-label={label} data-scene={scene}>
      <motion.div
        className="stagePanel__frame"
        /* it comes out of the box that was opened: small, from that box's
           height in the pile, as the box finishes sliding out. Transform and
           opacity only, so it holds 60fps while the stack is also moving. */
        style={{ transformOrigin: "0% 50%" }}
        initial={reduce ? { opacity: 0 } : { opacity: 0, ...inBox }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        exit={
          reduce
            ? { opacity: 0, transition: { duration: 0.2 } }
            : {
                opacity: 0,
                ...inBox,
                transition: { duration: 0.42, ease: [0.5, 0, 0.75, 0], opacity: { duration: 0.26, delay: 0.14 } },
              }
        }
        transition={
          reduce
            ? { duration: 0.2 }
            : { duration: 0.9, delay: 0.38, ease: EASE, opacity: { duration: 0.3, delay: 0.38 } }
        }
      >
        <button
          ref={closeRef}
          type="button"
          className="stagePanel__close"
          onClick={onClose}
          aria-label={`Close ${label}`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="stagePanel__body">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={scene}
              className="stagePanel__scene csoStage"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0.2 : 0.5, delay: reduce ? 0 : 0.12, ease: EASE } }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
