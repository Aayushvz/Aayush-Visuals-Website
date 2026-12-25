"use client";

import { useEffect, useRef, type ReactNode } from "react";

/*
  What every screen over the city shares: Escape and the backdrop close it,
  Tab stays inside it, and focus goes back where it came from afterwards.
*/
export default function Modal({ label, kind, onClose, children }: { label: string; kind: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = box.current!;
    (el.querySelector<HTMLElement>("[data-first]") ?? el).focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
      }
      if (e.key !== "Tab") return;
      const all = [...el.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, [tabindex='0']")].filter((n) => n.offsetParent && n.tabIndex >= 0);
      if (!all.length) return;
      const at = all.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? at <= 0 : at === all.length - 1 || at < 0) {
        e.preventDefault();
        all[e.shiftKey ? all.length - 1 : 0].focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className={`cty-over cty-over--${kind}`} onPointerDown={(e) => e.target === e.currentTarget && close.current()}>
      <div ref={box} className={`cty-modal cty-modal--${kind}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}
