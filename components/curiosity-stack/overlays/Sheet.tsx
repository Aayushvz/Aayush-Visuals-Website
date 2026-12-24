"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import "./stage.css";
import "./sheet.css";

/*
  Where a box opens on a phone or a tablet: a sheet of the same paper as the
  page, drawn up from the bottom, with the box's one object on it.

  It owns what every dialog has to get right (portal, scroll lock, Escape,
  focus in, kept in, and handed back) and one gesture: pull it down by its
  top edge to put it away.
*/
export default function Sheet({
  scene,
  label,
  onClose,
  children,
}: {
  /** which box is open, or null */
  scene: string | null;
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {scene && (
        <Panel key={scene} scene={scene} label={label} onClose={onClose}>
          {children}
        </Panel>
      )}
    </AnimatePresence>,
    document.body
  );
}

function Panel({ scene, label, onClose, children }: { scene: string; label: string; onClose: () => void; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const drag = useDragControls();
  const panel = useRef<HTMLDivElement>(null);
  const closeKey = useRef<HTMLButtonElement>(null);
  const pressed = useRef(false);
  const shut = useRef(onClose);
  useEffect(() => {
    shut.current = onClose;
  });

  useEffect(() => {
    const cameFrom = document.activeElement as HTMLElement | null;
    const body = document.body.style;
    const had = [body.overflow, body.paddingRight];
    const bar = window.innerWidth - document.documentElement.clientWidth;
    body.overflow = "hidden";
    if (bar > 0) body.paddingRight = `${bar}px`;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        shut.current();
      } else if (e.key === "Tab" && panel.current) {
        /* the page behind is out of reach while this is up */
        const all = [...panel.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled)")];
        if (!all.length) return;
        const at = document.activeElement;
        const inside = panel.current.contains(at);
        const edge = e.shiftKey ? all[0] : all[all.length - 1];
        if (at === edge || !inside) {
          e.preventDefault();
          (e.shiftKey ? all[all.length - 1] : all[0]).focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => closeKey.current?.focus({ preventScroll: true }), 60);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      [body.overflow, body.paddingRight] = had;
      cameFrom?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="csoSheetWrap">
      <motion.div
        className="csoVeil"
        /* the tap that opened this ends in a click, and by then the veil is
           under the finger: only a press that began here counts */
        onPointerDown={() => (pressed.current = true)}
        onClick={() => pressed.current && onClose()}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.3 } }}
        exit={{ opacity: 0, transition: { duration: 0.26 } }}
      />
      <motion.div
        ref={panel}
        className="csoSheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-scene={scene}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={(_, g) => {
          if (g.offset.y > 110 || g.velocity.y > 520) onClose();
        }}
        initial={reduce ? { opacity: 0 } : { y: "104%" }}
        animate={reduce ? { opacity: 1 } : { y: 0, transition: { duration: 0.52, ease: [0.32, 0.72, 0, 1] } }}
        exit={reduce ? { opacity: 0 } : { y: "104%", transition: { duration: 0.3, ease: [0.5, 0, 0.8, 0.4] } }}
      >
        <div className="csoSheet__top" onPointerDown={(e) => !(e.target as HTMLElement).closest("button") && drag.start(e)}>
          <span className="csoSheet__pull" aria-hidden="true" />
          <button ref={closeKey} type="button" className="csoSheet__close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M17.5 6.5l-11 11M6.5 6.5l11 11" />
            </svg>
          </button>
        </div>
        <div className="csoSheet__scene csoStage">{children}</div>
      </motion.div>
    </div>
  );
}
