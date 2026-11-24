"use client";

import { useEffect, useRef } from "react";

/*
  One input surface for every cabinet.

  Keys are read by e.code rather than e.key, so the WASD block works on
  a layout that types z/q/s/d — the same correction the city engine
  needed. Touch presses feed the identical set, which means a game only
  ever asks "is this code down?" and never cares how it got there.
*/

export type Held = {
  has: (code: string) => boolean;
  /** true once, then consumed — for fire and launch, which must not repeat */
  tapped: (code: string) => boolean;
};

const WATCHED = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

export function useControls() {
  const down = useRef(new Set<string>());
  const taps = useRef(new Set<string>());

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (!WATCHED.has(e.code)) return;
      /* the arrows and space scroll the page underneath otherwise */
      e.preventDefault();
      if (!down.current.has(e.code)) taps.current.add(e.code);
      down.current.add(e.code);
    };
    const onUp = (e: KeyboardEvent) => {
      down.current.delete(e.code);
    };
    const clear = () => {
      down.current.clear();
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clear);
    };
  }, []);

  const held: Held = {
    has: (code) => down.current.has(code),
    tapped: (code) => {
      if (!taps.current.has(code)) return false;
      taps.current.delete(code);
      return true;
    },
  };

  const press = (code: string) => {
    if (!down.current.has(code)) taps.current.add(code);
    down.current.add(code);
  };
  const release = (code: string) => down.current.delete(code);

  return { held, press, release };
}

/** the on-screen pad, for the phone where there is no keyboard */
export function TouchPad({
  codes,
  onPress,
  onRelease,
}: {
  /** which buttons this cabinet needs, in render order */
  codes: { code: string; label: string; wide?: boolean }[];
  onPress: (code: string) => void;
  onRelease: (code: string) => void;
}) {
  return (
    <div className="arc__pad" aria-hidden="true">
      {codes.map(({ code, label, wide }) => (
        <button
          key={code}
          type="button"
          className={`arc__padBtn ${wide ? "arc__padBtn--wide" : ""}`}
          onPointerDown={(e) => {
            e.preventDefault();
            onPress(code);
          }}
          onPointerUp={() => onRelease(code)}
          onPointerLeave={() => onRelease(code)}
          onPointerCancel={() => onRelease(code)}
          tabIndex={-1}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
