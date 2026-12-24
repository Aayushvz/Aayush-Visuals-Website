"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { createPortal } from "react-dom";
import "./overlays.css";

interface ArchiveOverlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  archiveNo: string;
  themeClass?: string;
  children: React.ReactNode;
}

/*
  One shell for all four archives. Each archive brings its own scene
  (turntable, reading room, cinema, handheld) and its own theme class;
  this only owns the things every dialog must get right: portal, scroll
  lock, Escape, focus in and focus back, and — on a phone — becoming a
  bottom sheet that respects the notch and the home bar instead of a
  floating card squeezed between them.
*/
export default function ArchiveOverlayModal({
  isOpen,
  onClose,
  title,
  archiveNo,
  themeClass = "",
  children,
}: ArchiveOverlayModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (!isOpen) return;

    returnFocusRef.current = document.activeElement as HTMLElement | null;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;

    window.addEventListener("keydown", handleKeyDown);
    const t = window.setTimeout(() => closeButtonRef.current?.focus({ preventScroll: true }), 50);

    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
      window.removeEventListener("keydown", handleKeyDown);
      returnFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className={`csoBackdrop ${themeClass}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="csoShell"
        role="dialog"
        aria-modal="true"
        aria-label={`${title} — archive ${archiveNo}`}
      >
        <span className="csoGrabber" aria-hidden="true" />
        <button
          ref={closeButtonRef}
          type="button"
          className="csoClose"
          onClick={onClose}
          aria-label="Close"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
        <div className="csoBody">{children}</div>
      </div>
    </div>,
    document.body
  );
}
