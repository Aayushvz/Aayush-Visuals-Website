"use client";

import React, { useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

export type OverlayType = "soundtrack" | "books" | "cinema" | "cartridge" | null;

interface CuriosityStackStageProps {
  onOpenOverlay: (type: OverlayType) => void;
  activeOverlay: OverlayType;
  /** id of the desktop scene the boxes open, for aria-controls */
  panelId?: string;
}

interface BoxSpin {
  angle: number;
  velocity: number;
  rest: number;
  start: number;
}

interface GripState {
  index: number;
  id: number;
  startX: number;
  startY: number;
  fromAngle: number;
  isTurning: boolean;
  trail: [number, number][]; // [timestamp, angle]
}

const BOX_IDS: ("soundtrack" | "books" | "cinema" | "cartridge" | "lab")[] = [
  "soundtrack", // Index 0: Level 4 (Top)
  "books",      // Index 1: Level 3
  "cinema",     // Index 2: Level 2
  "cartridge",  // Index 3: Level 1
  "lab",        // Index 4: Level 0 (Bottom)
];

const INITIAL_SPINS: BoxSpin[] = [
  { angle: 0, velocity: 0, rest: 0, start: 0 },
  { angle: 0, velocity: 0, rest: 0, start: 0 },
  { angle: 0, velocity: 0, rest: 0, start: 0 },
  { angle: 0, velocity: 0, rest: 0, start: 0 },
  { angle: 0, velocity: 0, rest: 0, start: 0 },
];

export default function CuriosityStackStage({
  onOpenOverlay,
  activeOverlay,
  panelId,
}: CuriosityStackStageProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const volumeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const spinsRef = useRef<BoxSpin[]>(INITIAL_SPINS.map((s) => ({ ...s })));
  const settlingRef = useRef<Set<number>>(new Set());
  const ridingRef = useRef<Map<number, { beneath: number; offset: number }>>(new Map());
  const gripRef = useRef<GripState | null>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  // Directly update CSS variable --spin on the volume element for 60-120fps performance
  const applySpin = useCallback((index: number, angle: number) => {
    const el = volumeRefs.current[index];
    if (el) {
      el.style.setProperty("--spin", `${angle}deg`);
    }
  }, []);

  // Physics animation frame step
  const step = useCallback(
    (now: number) => {
      const last = lastTimeRef.current;
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      lastTimeRef.current = now;

      /*
        1. Settling volumes — spring toward the nearest face.

        Damping ratio is what you actually feel here: damping over
        2*sqrt(stiffness). At 110/18 that was 0.86, so a released box
        crept into place with no character and took most of a second.
        160/18 puts it at 0.71 — it arrives in about 450ms and overshoots
        just enough to read as a weighted object settling, rather than a
        value being interpolated.
      */
      const stiffness = 160;
      const damping = 18;
      const toRemove: number[] = [];

      settlingRef.current.forEach((index) => {
        const spin = spinsRef.current[index];
        if (now < spin.start) return;

        const delta = spin.rest - spin.angle;
        spin.velocity += (stiffness * delta - damping * spin.velocity) * dt;
        spin.angle += spin.velocity * dt;

        if (Math.abs(delta) < 0.04 && Math.abs(spin.velocity) < 1.5) {
          spin.angle = spin.rest;
          spin.velocity = 0;
          toRemove.push(index);
          const el = volumeRefs.current[index];
          if (el) el.classList.remove("is-turning");
        }
        applySpin(index, spin.angle);
      });

      toRemove.forEach((idx) => settlingRef.current.delete(idx));

      // 2. Riding volumes (volumes above the dragged volume follow with RIDE spring)
      let ridersMoving = false;
      ridingRef.current.forEach(({ beneath, offset }, rider) => {
        const spin = spinsRef.current[rider];
        const base = spinsRef.current[beneath];
        const target = base.angle + offset;
        /*
          The boxes above the one you are turning. These were so stiff
          (520) that the stack turned like a single welded block. Looser,
          they lag a few degrees behind and catch up a beat later, which
          is what sells five separate objects resting on each other.
        */
        const k = 380;
        const c = 30;
        const drag = 4;

        spin.velocity +=
          (k * (target - spin.angle) -
            c * (spin.velocity - base.velocity) -
            drag * spin.velocity) *
          dt;
        spin.angle += spin.velocity * dt;

        if (
          Math.abs(target - spin.angle) < 0.05 &&
          Math.abs(spin.velocity - base.velocity) < 2
        ) {
          spin.angle = target;
          spin.velocity = base.velocity;
        } else {
          ridersMoving = true;
        }
        applySpin(rider, spin.angle);
      });

      const isStillActive =
        settlingRef.current.size > 0 || ridersMoving || gripRef.current?.isTurning;

      if (isStillActive) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        /*
          Clearing the handle is what lets the loop ever start again.

          startLoop() guards on `if (!rafRef.current)`, and the id of a
          frame that has already run is still a truthy number — so
          leaving it set meant the first settle was the last one the
          stack ever did. Every drag after it released at whatever
          crooked angle the pointer happened to stop on, with no spring,
          no flick, and no riders following.
        */
        rafRef.current = 0;
        lastTimeRef.current = 0;
        ridingRef.current.clear();
      }
    },
    [applySpin]
  );

  const startLoop = useCallback(() => {
    if (!rafRef.current) {
      lastTimeRef.current = 0;
      rafRef.current = requestAnimationFrame(step);
    }
  }, [step]);

  // Establish riding hierarchy: dragging box 'index' pulls all boxes above it
  const carry = useCallback((index: number) => {
    ridingRef.current.delete(index);
    settlingRef.current.delete(index);

    let beneath = index;
    // Volumes above in the stack (index - 1 down to 0)
    for (let rider = index - 1; rider >= 0; rider--) {
      ridingRef.current.delete(rider);
      settlingRef.current.delete(rider);

      const riderSpin = spinsRef.current[rider];
      const beneathSpin = spinsRef.current[beneath];
      // Keep existing 90-degree relative offset
      const offset = Math.round((riderSpin.angle - beneathSpin.angle) / 90) * 90;
      ridingRef.current.set(rider, { beneath, offset });

      const el = volumeRefs.current[rider];
      if (el) el.classList.add("is-turning");
      beneath = rider;
    }

    const draggedEl = volumeRefs.current[index];
    if (draggedEl) draggedEl.classList.add("is-turning");
  }, []);

  // Handle Box Click / Tap
  const handleBoxClick = useCallback(
    (id: (typeof BOX_IDS)[number]) => {
      /* a short physical press before anything opens, so the click lands */
      const el = volumeRefs.current[BOX_IDS.indexOf(id)];
      if (el) {
        el.classList.remove("is-pressed");
        void el.offsetWidth;
        el.classList.add("is-pressed");
        window.setTimeout(() => el.classList.remove("is-pressed"), 160);
      }
      if (id === "lab") {
        router.push("/playground");
      } else {
        onOpenOverlay(id);
      }
    },
    [router, onOpenOverlay]
  );

  // Pointer Down
  const handlePointerDown = (index: number, e: React.PointerEvent) => {
    if (!e.isPrimary || e.button > 0) return;

    const spin = spinsRef.current[index];

    gripRef.current = {
      index,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      fromAngle: spin.angle,
      isTurning: false,
      trail: [[performance.now(), spin.angle]],
    };

    /*
      Release is already guarded; capture was not. It throws if the
      pointer ended between the browser queueing this event and React
      dispatching it — and an uncaught throw here aborts pointerdown, so
      the grip is left half-built and the box stops responding to drags
      entirely. Losing capture costs a drag that leaves the element;
      losing the handler costs the box.
    */
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
  };

  // Pointer Move
  const handlePointerMove = (index: number, e: React.PointerEvent) => {
    const grip = gripRef.current;
    if (!grip || grip.id !== e.pointerId || grip.index !== index) return;

    const dx = e.clientX - grip.startX;
    const dy = e.clientY - grip.startY;

    if (!grip.isTurning) {
      // Slop threshold: if moved > 6px horizontally, initiate 3D rotation
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        grip.isTurning = true;
        grip.startX = e.clientX;
        grip.fromAngle = spinsRef.current[index].angle;
        carry(index);
      } else if (Math.abs(dy) > 12) {
        // Vertical gesture, cancel turn
        gripRef.current = null;
        return;
      }
    }

    if (grip.isTurning) {
      const spin = spinsRef.current[index];
      const radius = 120;
      spin.angle = grip.fromAngle + ((e.clientX - grip.startX) / radius) * (180 / Math.PI);
      applySpin(index, spin.angle);

      grip.trail.push([performance.now(), spin.angle]);
      while (grip.trail.length > 5) grip.trail.shift();

      startLoop();
    }
  };

  // Pointer Up / Cancel
  const handlePointerUp = (index: number, e: React.PointerEvent) => {
    const grip = gripRef.current;
    if (!grip || grip.id !== e.pointerId || grip.index !== index) return;

    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}

    const now = performance.now();
    const spin = spinsRef.current[index];

    if (grip.isTurning) {
      // Calculate release flick velocity
      let velocity = 0;
      if (grip.trail.length >= 2) {
        const [t0, a0] = grip.trail[0];
        const [t1, a1] = grip.trail[grip.trail.length - 1];
        const dt = t1 - t0;
        if (dt > 10 && now - t1 < 80) {
          velocity = ((a1 - a0) / dt) * 1000;
        }
      }

      // Rest on the nearest 90-degree face where momentum carries it
      const reach = Math.max(-540, Math.min(540, velocity * 0.28));
      spin.velocity = velocity;
      spin.rest = Math.round((spin.angle + reach) / 90) * 90;
      spin.start = 0;

      settlingRef.current.add(index);
      startLoop();
    } else {
      // Pure Tap / Click!
      const dist = Math.hypot(e.clientX - grip.startX, e.clientY - grip.startY);
      if (dist <= 6) {
        handleBoxClick(BOX_IDS[index]);
      }
    }

    gripRef.current = null;
  };

  // Reset / Tidy Stack (Double Click or Reset Button)
  const handleReset = useCallback(() => {
    ridingRef.current.clear();
    const now = performance.now();

    // Settle all 5 volumes back to 0 spin with bottom-to-top stagger
    for (let i = 4; i >= 0; i--) {
      const spin = spinsRef.current[i];
      spin.angle -= 360 * Math.round(spin.angle / 360);
      spin.rest = 0;
      spin.velocity = 0;
      spin.start = now + (4 - i) * 35;

      const el = volumeRefs.current[i];
      if (el) el.classList.add("is-turning");
      settlingRef.current.add(i);
    }

    startLoop();
  }, [startLoop]);

  /*
    The box you picked turns its printed front to the camera — the
    nearest whole turn, so it never spins the long way round.
  */
  useEffect(() => {
    if (!activeOverlay) return;
    const i = BOX_IDS.indexOf(activeOverlay);
    if (i < 0) return;
    const spin = spinsRef.current[i];
    const rest = Math.round(spin.angle / 360) * 360;
    if (Math.abs(rest - spin.angle) < 0.5) return;
    spin.rest = rest;
    spin.start = 0;
    volumeRefs.current[i]?.classList.add("is-turning");
    settlingRef.current.add(i);
    startLoop();
  }, [activeOverlay, startLoop]);

  /* a frame left in flight would keep running against a dead tree */
  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    },
    []
  );

  // Keyboard navigation & Escape reset
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !activeOverlay) {
        handleReset();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeOverlay, handleReset]);

  return (
    <div
      className="cstack3DStageWrapper"
      ref={containerRef}
      onDoubleClick={handleReset}
      aria-label="3D Interactive Curiosity Stack"
    >
      <div className="cstack3DContainer">
        {/* Isometric Ground Drafting Grid & Smooth Elliptical Floor Shadows */}
        <svg
          className="cstack3DGround"
          viewBox="0 0 360 460"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            {/* Smooth Gaussian-free radial gradients that never clip */}
            <radialGradient id="cstackFloorContact" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1a120b" stopOpacity="0.45" />
              <stop offset="35%" stopColor="#1a120b" stopOpacity="0.32" />
              <stop offset="70%" stopColor="#1a120b" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#1a120b" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="cstackFloorMid" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#241a12" stopOpacity="0.25" />
              <stop offset="45%" stopColor="#241a12" stopOpacity="0.14" />
              <stop offset="80%" stopColor="#241a12" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#241a12" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="cstackFloorWide" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2b1f16" stopOpacity="0.12" />
              <stop offset="60%" stopColor="#2b1f16" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#2b1f16" stopOpacity="0" />
            </radialGradient>

            {/* Subtle Drafting Table Isometric Grid Pattern */}
            <pattern
              id="cstackTableGrid"
              width="40"
              height="23.094"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 23.094 L40 0 M0 0 L40 23.094"
                fill="none"
                stroke="rgba(31,31,31,0.04)"
                strokeWidth="0.8"
              />
            </pattern>

            <mask id="cstackTableMask">
              <ellipse cx="180" cy="365" rx="175" ry="58" fill="url(#cstackTableMaskGrad)" />
            </mask>
            <radialGradient id="cstackTableMaskGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="55%" stopColor="#ffffff" stopOpacity="0.75" />
              <stop offset="85%" stopColor="#ffffff" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 3D Table Surface Plane with isometric drafting lines */}
          <ellipse
            cx="180"
            cy="365"
            rx="175"
            ry="58"
            fill="url(#cstackTableGrid)"
            mask="url(#cstackTableMask)"
          />

          {/* Seamless Floor Shadows - 3 Layered Radians with ZERO straight cuts */}
          <ellipse cx="180" cy="378" rx="195" ry="42" fill="url(#cstackFloorWide)" />
          <ellipse cx="180" cy="375" rx="160" ry="30" fill="url(#cstackFloorMid)" />
          <ellipse cx="180" cy="372" rx="132" ry="20" fill="url(#cstackFloorContact)" />
        </svg>

        {/* 3D Scene Root placed at world origin on the ground */}
        <div className={`cstack3DScene ${activeOverlay ? "has-selection" : ""}`}>
          {/* ============================================================== */}
          {/* 0. MUSIC (TOP BOX - MATTE BLACK & ORANGE AUDIO EQUALIZER)       */}
          {/* ============================================================== */}
          <div
            ref={(el) => { volumeRefs.current[0] = el; }}
            className={`cstack3DVolume p0 ${activeOverlay === "soundtrack" ? "is-selected" : ""}`}
            aria-expanded={activeOverlay === "soundtrack"}
            aria-controls={activeOverlay === "soundtrack" ? panelId : undefined}
            role="button"
            tabIndex={0}
            aria-label="Music Archive 001: The Soundtrack"
            onPointerDown={(e) => handlePointerDown(0, e)}
            onPointerMove={(e) => handlePointerMove(0, e)}
            onPointerUp={(e) => handlePointerUp(0, e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleBoxClick("soundtrack");
              } else if (e.key === "ArrowLeft") {
                spinsRef.current[0].rest -= 90;
                settlingRef.current.add(0);
                startLoop();
              } else if (e.key === "ArrowRight") {
                spinsRef.current[0].rest += 90;
                settlingRef.current.add(0);
                startLoop();
              }
            }}
          >
            {/* Front Face: Equalizer Audio Bars, 'MUSIC', 'ROT. 001' badge */}
            <div className="cstack3DFace front">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #141416)" />
                <line x1="0" y1="1" x2="325" y2="1" stroke="#ff6b00" strokeWidth="0.8" strokeOpacity="0.5" />

                {/* Left: Orange/Gold Audio Equalizer Bars */}
                <g transform="translate(268, 16)">
                  <rect x="0" y="16" width="3.2" height="18" rx="1.6" fill="#ff6b00" />
                  <rect x="5.5" y="10" width="3.2" height="24" rx="1.6" fill="#f97316" />
                  <rect x="11" y="4" width="3.2" height="30" rx="1.6" fill="#eab308" />
                  <rect x="16.5" y="8" width="3.2" height="26" rx="1.6" fill="#f97316" />
                  <rect x="22" y="14" width="3.2" height="20" rx="1.6" fill="#ff6b00" />
                  <rect x="27.5" y="6" width="3.2" height="28" rx="1.6" fill="#eab308" />
                  <rect x="33" y="18" width="3.2" height="16" rx="1.6" fill="#ff6b00" />
                </g>

                {/* Center Title: Minimal Bold 'MUSIC' */}
                <text x="24" y="42" fill="#ffffff" fontSize="24" fontWeight="900" letterSpacing="0.1em" fontFamily="'Barlow Condensed', sans-serif">
                  MUSIC
                </text>

                {/* Right: Sleek ROT. 001 Badge */}
              </svg>
            </div>

            {/* Right Face: Studio Master & 15 IPS */}
            <div className="cstack3DFace right">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #0c0c0e)" />
                <rect x="18.0" y="27.1" width="2.2" height="11.9" rx="1.1" fill="#ff6b00" opacity="0.57" />
                <rect x="23.6" y="25.5" width="2.2" height="14.9" rx="1.1" fill="#ff6b00" opacity="0.61" />
                <rect x="29.2" y="23.9" width="2.2" height="18.3" rx="1.1" fill="#ff6b00" opacity="0.65" />
                <rect x="34.8" y="22.2" width="2.2" height="21.5" rx="1.1" fill="#ff6b00" opacity="0.69" />
                <rect x="40.4" y="20.9" width="2.2" height="24.3" rx="1.1" fill="#ff6b00" opacity="0.73" />
                <rect x="46.0" y="20.0" width="2.2" height="26.1" rx="1.1" fill="#ff6b00" opacity="0.76" />
                <rect x="51.6" y="19.7" width="2.2" height="26.7" rx="1.1" fill="#ff6b00" opacity="0.80" />
                <rect x="57.2" y="20.0" width="2.2" height="25.9" rx="1.1" fill="#ff6b00" opacity="0.82" />
                <rect x="62.8" y="21.1" width="2.2" height="23.9" rx="1.1" fill="#ff6b00" opacity="0.85" />
                <rect x="68.4" y="22.6" width="2.2" height="20.8" rx="1.1" fill="#ff6b00" opacity="0.87" />
                <rect x="74.0" y="24.5" width="2.2" height="17.1" rx="1.1" fill="#ff6b00" opacity="0.88" />
                <rect x="79.6" y="26.4" width="2.2" height="13.2" rx="1.1" fill="#ff6b00" opacity="0.89" />
                <rect x="85.2" y="28.1" width="2.2" height="9.9" rx="1.1" fill="#ff6b00" opacity="0.90" />
                <rect x="90.8" y="29.3" width="2.2" height="7.4" rx="1.1" fill="#ff6b00" opacity="0.90" />
                <rect x="96.4" y="29.9" width="2.2" height="6.1" rx="1.1" fill="#ff6b00" opacity="0.89" />
                <rect x="102.0" y="29.9" width="2.2" height="6.2" rx="1.1" fill="#ff6b00" opacity="0.88" />
                <rect x="107.6" y="29.2" width="2.2" height="7.6" rx="1.1" fill="#ff6b00" opacity="0.87" />
                <rect x="113.2" y="28.0" width="2.2" height="10.0" rx="1.1" fill="#ff6b00" opacity="0.85" />
                <rect x="118.8" y="26.5" width="2.2" height="12.9" rx="1.1" fill="#ff6b00" opacity="0.82" />
                <rect x="124.4" y="25.0" width="2.2" height="15.9" rx="1.1" fill="#ff6b00" opacity="0.80" />
                <rect x="130.0" y="23.7" width="2.2" height="18.6" rx="1.1" fill="#ff6b00" opacity="0.76" />
                <rect x="135.6" y="22.8" width="2.2" height="20.4" rx="1.1" fill="#ff6b00" opacity="0.73" />
                <rect x="141.2" y="22.4" width="2.2" height="21.2" rx="1.1" fill="#ff6b00" opacity="0.69" />
                <rect x="146.8" y="22.6" width="2.2" height="20.8" rx="1.1" fill="#ff6b00" opacity="0.65" />
                <rect x="152.4" y="23.3" width="2.2" height="19.5" rx="1.1" fill="#ff6b00" opacity="0.61" />
                <rect x="158.0" y="24.3" width="2.2" height="17.4" rx="1.1" fill="#ff6b00" opacity="0.57" />
              </svg>
            </div>

            {/* Back Face: Turntable Tonearm & Waveform Spectrum */}
            <div className="cstack3DFace back">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #141416)" />
                <g transform="translate(20, 16)">
                  {/* Waveform graphic */}
                  <line x1="0" y1="17" x2="0" y2="23" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
                  <line x1="5" y1="12" x2="5" y2="28" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
                  <line x1="10" y1="8" x2="10" y2="32" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
                  <line x1="15" y1="14" x2="15" y2="26" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
                  <line x1="20" y1="6" x2="20" y2="34" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
                  <line x1="25" y1="16" x2="25" y2="24" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
                  <text x="36" y="21" fill="#ffffff" fontSize="13" fontWeight="800" letterSpacing="0.14em">
                    SIDE B
                  </text>
                </g>
              </svg>
            </div>

            {/* Left Face: Barcode & Audio Spec */}
            <div className="cstack3DFace left">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #101012)" />
                <circle cx="56" cy="33" r="19" fill="none" stroke="#f97316" strokeWidth="1.1" strokeOpacity="0.85" />
                <circle cx="56" cy="33" r="6" fill="none" stroke="#f97316" strokeWidth="1.1" strokeOpacity="0.5" />
                <circle cx="129" cy="33" r="13" fill="none" stroke="#f97316" strokeWidth="1.1" strokeOpacity="0.6" />
                <circle cx="129" cy="33" r="4" fill="none" stroke="#f97316" strokeWidth="1.1" strokeOpacity="0.4" />
                <path d="M56 14 H129" stroke="#ff6b00" strokeWidth="1.4" strokeOpacity="0.55" />
                <path d="M56 52 H129" stroke="#ff6b00" strokeWidth="1.4" strokeOpacity="0.3" />
              </svg>
            </div>

            {/* Top Face: Orange Glowing Vinyl Grooves & Circular Typography */}
            <div className="cstack3DFace top">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #222226)" />
                <rect x="4" y="4" width="257" height="177" fill="none" stroke="#ff6b00" strokeWidth="0.8" strokeOpacity="0.4" />

                {/* Glowing Concentric Orange Vinyl Grooves */}
                <g transform="translate(162.5, 92.5)">
                  {[74, 66, 58, 50, 42, 34, 26, 18].map((r, i) => (
                    <circle
                      key={i}
                      cx="0"
                      cy="0"
                      r={r}
                      fill="none"
                      stroke="#ff6b00"
                      strokeWidth={i % 2 === 0 ? "0.8" : "0.5"}
                      strokeOpacity={0.18 + (i % 3) * 0.08}
                    />
                  ))}
                  {/* Center Spindle Medallion */}
                  <circle cx="0" cy="0" r="14" fill="#201a14" stroke="#ff6b00" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="3" fill="#ff6b00" />
                  <path d="M0 -8 L1.2 -1.5 L7 0 L1.2 1.5 L0 8 L-1.2 1.5 L-7 0 L-1.2 -1.5 Z" fill="#ff6b00" />
                </g>
              </svg>
            </div>

            {/* Bottom Face */}
            <div className="cstack3DFace bottom">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #08080a)" />
              </svg>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 1. BOOKS (LEVEL 3 - BRITISH RACING GREEN & CRIMSON RIBBON)      */}
          {/* ============================================================== */}
          <div
            ref={(el) => { volumeRefs.current[1] = el; }}
            className={`cstack3DVolume p1 ${activeOverlay === "books" ? "is-selected" : ""}`}
            aria-expanded={activeOverlay === "books"}
            aria-controls={activeOverlay === "books" ? panelId : undefined}
            role="button"
            tabIndex={0}
            aria-label="Books Archive 002: Between the Lines"
            onPointerDown={(e) => handlePointerDown(1, e)}
            onPointerMove={(e) => handlePointerMove(1, e)}
            onPointerUp={(e) => handlePointerUp(1, e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleBoxClick("books");
              } else if (e.key === "ArrowLeft") {
                spinsRef.current[1].rest -= 90;
                settlingRef.current.add(1);
                startLoop();
              } else if (e.key === "ArrowRight") {
                spinsRef.current[1].rest += 90;
                settlingRef.current.add(1);
                startLoop();
              }
            }}
          >
            {/* Front Face: Crimson Ribbon, 'BOOKS', 'VOL. II' badge */}
            <div className="cstack3DFace front">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #134435)" />
                <line x1="0" y1="1" x2="325" y2="1" stroke="#34d399" strokeWidth="0.8" strokeOpacity="0.4" />

                {/* Left: Crimson Ribbon Bookmark Hanging Over Edge */}
                <g transform="translate(268, 0)">
                  <polygon points="0,0 16,0 16,36 8,42 0,36" fill="#b91c1c" />
                  <polygon points="0,0 16,0 16,36 8,42 0,36" fill="#dc2626" fillOpacity="0.6" />
                  <line x1="2" y1="0" x2="2" y2="35" stroke="#fbbf24" strokeWidth="0.5" strokeOpacity="0.6" />
                  <line x1="14" y1="0" x2="14" y2="35" stroke="#fbbf24" strokeWidth="0.5" strokeOpacity="0.6" />
                </g>

                {/* Clean Bold Text: 'BOOKS' */}
                <text x="24" y="42" fill="#fef3c7" fontSize="24" fontWeight="900" letterSpacing="0.1em" fontFamily="'Barlow Condensed', sans-serif">
                  BOOKS
                </text>

                {/* Right: Edition Badge */}
              </svg>
            </div>

            {/* Right Face: Hardbound Spine & Gold Embossing */}
            <div className="cstack3DFace right">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #0c2b22)" />
                <rect x="22" y="10.0" width="118" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.16" />
                <rect x="25" y="13.1" width="109" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.24" />
                <rect x="22" y="16.2" width="100" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.32" />
                <rect x="25" y="19.3" width="118" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.40" />
                <rect x="22" y="22.4" width="109" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.16" />
                <rect x="25" y="25.5" width="100" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.24" />
                <rect x="22" y="28.6" width="118" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.32" />
                <rect x="25" y="31.7" width="109" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.40" />
                <rect x="22" y="34.8" width="100" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.16" />
                <rect x="25" y="37.9" width="118" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.24" />
                <rect x="22" y="41.0" width="109" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.32" />
                <rect x="25" y="44.1" width="100" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.40" />
                <rect x="22" y="47.2" width="118" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.16" />
                <rect x="25" y="50.3" width="109" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.24" />
                <rect x="22" y="53.4" width="100" height="1.3" rx="0.6" fill="#e8e2d2" opacity="0.32" />
                <rect x="150" y="8" width="7" height="34" rx="1" fill="#c2384a" />
                <path d="M150 42 L153.5 48 L157 42 Z" fill="#9c2a3a" />
              </svg>
            </div>

            {/* Back Face: Monograph Silhouette & Dewey Catalog */}
            <div className="cstack3DFace back">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #134435)" />
                <g transform="translate(24, 15)">
                  {/* Open Book Icon */}
                  <path d="M0 8 Q12 4 24 8 L24 30 Q12 26 0 30 Z M24 8 Q36 4 48 8 L48 30 Q36 26 24 30 Z" fill="none" stroke="#fef3c7" strokeWidth="1.8" strokeLinejoin="round" />
                  <text x="60" y="20" fill="#fef3c7" fontSize="10.7" fontWeight="800" letterSpacing="0.14em">
                    15 ESSAYS
                  </text>
                </g>
              </svg>
            </div>

            {/* Left Face: Library Dewey Stamp */}
            <div className="cstack3DFace left">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #0e3529)" />
                <rect x="20" y="12" width="145" height="42" rx="2" fill="none" stroke="#e8e2d2" strokeWidth="0.8" strokeOpacity="0.28" />
                <path d="M20 22 H165" stroke="#e8e2d2" strokeWidth="1.6" strokeOpacity="0.4" />
                <path d="M20 44 H165" stroke="#e8e2d2" strokeWidth="1.6" strokeOpacity="0.4" />
                <circle cx="92" cy="33" r="7.5" fill="none" stroke="#c2384a" strokeWidth="1.4" />
                <path d="M92 26 V40 M85 33 H99" stroke="#c2384a" strokeWidth="1.1" strokeOpacity="0.7" />
              </svg>
            </div>

            {/* Top Face: British Green Cloth Texture & Crimson Ribbon Running Across */}
            <div className="cstack3DFace top">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #1a5744)" />
                <rect x="6" y="6" width="253" height="173" fill="none" stroke="#34d399" strokeWidth="0.6" strokeOpacity="0.3" />
                {/* Crimson Bookmark Ribbon running from bottom to top */}
                <rect x="20" y="0" width="16" height="185" fill="#b91c1c" />
                <line x1="22" y1="0" x2="22" y2="185" stroke="#fbbf24" strokeWidth="0.5" strokeOpacity="0.6" />
                <line x1="34" y1="0" x2="34" y2="185" stroke="#fbbf24" strokeWidth="0.5" strokeOpacity="0.6" />
              </svg>
            </div>

            {/* Bottom Face */}
            <div className="cstack3DFace bottom">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #081e18)" />
              </svg>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 2. MOVIES (LEVEL 2 - CINEMA TERRACOTTA & FILM CLAPPERBOARD)     */}
          {/* ============================================================== */}
          <div
            ref={(el) => { volumeRefs.current[2] = el; }}
            className={`cstack3DVolume p2 ${activeOverlay === "cinema" ? "is-selected" : ""}`}
            aria-expanded={activeOverlay === "cinema"}
            aria-controls={activeOverlay === "cinema" ? panelId : undefined}
            role="button"
            tabIndex={0}
            aria-label="Movies Archive 003: The Aftercredits"
            onPointerDown={(e) => handlePointerDown(2, e)}
            onPointerMove={(e) => handlePointerMove(2, e)}
            onPointerUp={(e) => handlePointerUp(2, e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleBoxClick("cinema");
              } else if (e.key === "ArrowLeft") {
                spinsRef.current[2].rest -= 90;
                settlingRef.current.add(2);
                startLoop();
              } else if (e.key === "ArrowRight") {
                spinsRef.current[2].rest += 90;
                settlingRef.current.add(2);
                startLoop();
              }
            }}
          >
            {/* Front Face: Film Clapperboard 'TAKE 3', 'MOVIES', SMPTE Timecode */}
            <div className="cstack3DFace front">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #b8441f)" />
                <line x1="0" y1="1" x2="325" y2="1" stroke="#fb923c" strokeWidth="0.8" strokeOpacity="0.4" />

                {/* Left: Film Clapperboard */}
                <g transform="translate(268, 17)">
                  <rect x="0" y="3" width="30" height="24" rx="2" fill="#18181b" stroke="#ffffff" strokeWidth="1" />
                  <path d="M0 9 L30 9 M7 3 L3 9 M15 3 L11 9 M23 3 L19 9" stroke="#ffffff" strokeWidth="1.2" />
                </g>

                {/* Clean Bold Text: 'MOVIES' */}
                <text x="24" y="42" fill="#ffffff" fontSize="24" fontWeight="900" letterSpacing="0.1em" fontFamily="'Barlow Condensed', sans-serif">
                  MOVIES
                </text>

                {/* Right: SMPTE Timecode Box */}
              </svg>
            </div>

            {/* Right Face: 35mm Reel Specs & Perforations */}
            <div className="cstack3DFace right">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #7c2a10)" />
                <rect x="16.0" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="16.0" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="31.5" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="31.5" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="47.0" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="47.0" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="62.5" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="62.5" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="78.0" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="78.0" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="93.5" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="93.5" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="109.0" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="109.0" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="124.5" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="124.5" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="140.0" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="140.0" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="155.5" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="155.5" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="171.0" y="7" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="171.0" y="53" width="7" height="6" rx="1.6" fill="#f2c9a0" opacity="0.5" />
                <rect x="18" y="18" width="38" height="30" rx="1.5" fill="none" stroke="#f2c9a0" strokeWidth="0.9" strokeOpacity="0.45" />
                <rect x="60" y="18" width="38" height="30" rx="1.5" fill="none" stroke="#f2c9a0" strokeWidth="0.9" strokeOpacity="0.45" />
                <rect x="102" y="18" width="38" height="30" rx="1.5" fill="none" stroke="#f2c9a0" strokeWidth="0.9" strokeOpacity="0.45" />
                <rect x="144" y="18" width="38" height="30" rx="1.5" fill="none" stroke="#f2c9a0" strokeWidth="0.9" strokeOpacity="0.45" />
              </svg>
            </div>

            {/* Back Face: Anamorphic Frame & Color Bars */}
            <div className="cstack3DFace back">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #b8441f)" />
                <g transform="translate(20, 16)">
                  <rect x="0" y="2" width="46" height="26" rx="2" fill="none" stroke="#ffffff" strokeWidth="1.2" />
                  <text x="56" y="16" fill="#ffffff" fontSize="11.1" fontWeight="800" letterSpacing="0.12em">
                    1.85:1
                  </text>
                </g>
              </svg>
            </div>

            {/* Left Face: Kodak Vision3 Canister Badge */}
            <div className="cstack3DFace left">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #8c3114)" />
                <circle cx="92" cy="33" r="21" fill="none" stroke="#f2c9a0" strokeWidth="1.2" strokeOpacity="0.55" />
                <circle cx="92" cy="33" r="4" fill="#f2c9a0" opacity="0.6" />
                <path d="M92 33 L113.0 33.0" stroke="#f2c9a0" strokeWidth="1" strokeOpacity="0.4" />
                <path d="M92 33 L106.8 47.8" stroke="#f2c9a0" strokeWidth="1" strokeOpacity="0.4" />
                <path d="M92 33 L92.0 54.0" stroke="#f2c9a0" strokeWidth="1" strokeOpacity="0.4" />
                <path d="M92 33 L77.2 47.8" stroke="#f2c9a0" strokeWidth="1" strokeOpacity="0.4" />
                <path d="M92 33 L71.0 33.0" stroke="#f2c9a0" strokeWidth="1" strokeOpacity="0.4" />
                <path d="M92 33 L77.2 18.2" stroke="#f2c9a0" strokeWidth="1" strokeOpacity="0.4" />
                <path d="M92 33 L92.0 12.0" stroke="#f2c9a0" strokeWidth="1" strokeOpacity="0.4" />
                <path d="M92 33 L106.8 18.2" stroke="#f2c9a0" strokeWidth="1" strokeOpacity="0.4" />
              </svg>
            </div>

            {/* Top Face: Cinema Amber Finish & Aperture Blades */}
            <div className="cstack3DFace top">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #d05329)" />
                <rect x="6" y="6" width="253" height="173" fill="none" stroke="#fdba74" strokeWidth="0.6" strokeOpacity="0.25" />
                <circle cx="132.5" cy="92.5" r="45" fill="none" stroke="#7c2a10" strokeWidth="1.5" />
                <circle cx="132.5" cy="92.5" r="30" fill="none" stroke="#7c2a10" strokeWidth="1" strokeDasharray="4 4" />
              </svg>
            </div>

            {/* Bottom Face */}
            <div className="cstack3DFace bottom">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #571c0b)" />
              </svg>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 3. GAMES (LEVEL 1 - COBALT ARCADE BLUE & RETRO D-PAD)           */}
          {/* ============================================================== */}
          <div
            ref={(el) => { volumeRefs.current[3] = el; }}
            className={`cstack3DVolume p3 ${activeOverlay === "cartridge" ? "is-selected" : ""}`}
            aria-expanded={activeOverlay === "cartridge"}
            aria-controls={activeOverlay === "cartridge" ? panelId : undefined}
            role="button"
            tabIndex={0}
            aria-label="Games Archive 004: Player Two"
            onPointerDown={(e) => handlePointerDown(3, e)}
            onPointerMove={(e) => handlePointerMove(3, e)}
            onPointerUp={(e) => handlePointerUp(3, e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleBoxClick("cartridge");
              } else if (e.key === "ArrowLeft") {
                spinsRef.current[3].rest -= 90;
                settlingRef.current.add(3);
                startLoop();
              } else if (e.key === "ArrowRight") {
                spinsRef.current[3].rest += 90;
                settlingRef.current.add(3);
                startLoop();
              }
            }}
          >
            {/* Front Face: Arcade D-Pad, 'GAMES', 'SAVE SLOT 01' badge */}
            <div className="cstack3DFace front">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #1d4ed8)" />
                <line x1="0" y1="1" x2="325" y2="1" stroke="#60a5fa" strokeWidth="0.8" strokeOpacity="0.4" />

                {/* Left: Retro Arcade D-Pad & Action Buttons */}
                <g transform="translate(268, 20)">
                  <rect x="6" y="0" width="7" height="22" rx="1.5" fill="#facc15" />
                  <rect x="0" y="7" width="19" height="7" rx="1.5" fill="#facc15" />
                  {/* Action Buttons */}
                  <circle cx="28" cy="7" r="2.8" fill="#ef4444" />
                  <circle cx="35" cy="13" r="2.8" fill="#06b6d4" />
                </g>

                {/* Clean Bold Text: 'GAMES' */}
                <text x="24" y="42" fill="#ffffff" fontSize="24" fontWeight="900" letterSpacing="0.1em" fontFamily="'Barlow Condensed', sans-serif">
                  GAMES
                </text>

                {/* Right: Save Memory Chip Badge */}
              </svg>
            </div>

            {/* Right Face: Gold Connector Pins & SNES Model */}
            <div className="cstack3DFace right">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #13389e)" />
                <rect x="14" y="14" width="157" height="38" rx="2" fill="#0d2566" />
                <rect x="20.0" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.55" />
                <rect x="27.6" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.70" />
                <rect x="35.2" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.85" />
                <rect x="42.8" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.55" />
                <rect x="50.4" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.70" />
                <rect x="58.0" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.85" />
                <rect x="65.6" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.55" />
                <rect x="73.2" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.70" />
                <rect x="80.8" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.85" />
                <rect x="88.4" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.55" />
                <rect x="96.0" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.70" />
                <rect x="103.6" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.85" />
                <rect x="111.2" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.55" />
                <rect x="118.8" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.70" />
                <rect x="126.4" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.85" />
                <rect x="134.0" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.55" />
                <rect x="141.6" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.70" />
                <rect x="149.2" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.85" />
                <rect x="156.8" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.55" />
                <rect x="164.4" y="20" width="4.4" height="26" rx="0.8" fill="#e8c53f" opacity="0.70" />
              </svg>
            </div>

            {/* Back Face: Controller Schematic */}
            <div className="cstack3DFace back">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #1d4ed8)" />
                <g transform="translate(24, 15)">
                  <text x="0" y="16" fill="#ffffff" fontSize="12" fontWeight="800" letterSpacing="0.14em">
                    INSERT COIN
                  </text>
                </g>
              </svg>
            </div>

            {/* Left Face: Cartridge Spec */}
            <div className="cstack3DFace left">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #163da8)" />
                <rect x="20" y="12" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.25" />
                <rect x="53" y="12" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.79" />
                <rect x="86" y="12" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.61" />
                <rect x="119" y="12" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.43" />
                <rect x="152" y="12" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.25" />
                <rect x="42" y="21" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.79" />
                <rect x="75" y="21" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.61" />
                <rect x="108" y="21" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.43" />
                <rect x="141" y="21" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.25" />
                <rect x="31" y="30" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.79" />
                <rect x="64" y="30" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.61" />
                <rect x="97" y="30" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.43" />
                <rect x="130" y="30" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.25" />
                <rect x="163" y="30" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.79" />
                <rect x="20" y="39" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.79" />
                <rect x="53" y="39" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.61" />
                <rect x="86" y="39" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.43" />
                <rect x="119" y="39" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.25" />
                <rect x="152" y="39" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.79" />
                <rect x="42" y="48" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.61" />
                <rect x="75" y="48" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.43" />
                <rect x="108" y="48" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.25" />
                <rect x="141" y="48" width="7" height="7" rx="1" fill="#7fb0ff" opacity="0.79" />
              </svg>
            </div>

            {/* Top Face: Cobalt Blue Cartridge Grip & Heat Vents */}
            <div className="cstack3DFace top">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #2b66f5)" />
                <rect x="8" y="8" width="249" height="169" fill="none" stroke="#60a5fa" strokeWidth="0.6" strokeOpacity="0.3" />
                {/* Cartridge top ventilation slots */}
                <g transform="translate(40, 75)">
                  {[0, 16, 32, 48, 64, 80, 96, 112, 128, 144, 160, 176].map((x, i) => (
                    <rect key={i} x={x} y="0" width="8" height="36" rx="2" fill="#0f2a70" />
                  ))}
                </g>
              </svg>
            </div>

            {/* Bottom Face */}
            <div className="cstack3DFace bottom">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #0d2566)" />
              </svg>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 4. PLAYGROUND (BOTTOM BOX - SPIDER-MAN RED & STARK TECH NAVY)   */}
          {/* ============================================================== */}
          <div
            ref={(el) => { volumeRefs.current[4] = el; }}
            className="cstack3DVolume p4"
            role="button"
            tabIndex={0}
            aria-label="Creative Playground 005: P. Parker R&D Lab"
            onPointerDown={(e) => handlePointerDown(4, e)}
            onPointerMove={(e) => handlePointerMove(4, e)}
            onPointerUp={(e) => handlePointerUp(4, e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleBoxClick("lab");
              } else if (e.key === "ArrowLeft") {
                spinsRef.current[4].rest -= 90;
                settlingRef.current.add(4);
                startLoop();
              } else if (e.key === "ArrowRight") {
                spinsRef.current[4].rest += 90;
                settlingRef.current.add(4);
                startLoop();
              }
            }}
          >
            {/* Front Face: Spider-Man Red, Stark Micro-Mesh, Eye Mask Badge, 'PLAYGROUND ↗', Radioactive Caution */}
            <div className="cstack3DFace front">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #dc2626)" />
                <line x1="0" y1="1" x2="325" y2="1" stroke="#fca5a5" strokeWidth="0.8" strokeOpacity="0.4" />

                {/* Subtle Stark Hexagonal Nanotech Mesh */}
                <g opacity="0.14" stroke="#ffffff" strokeWidth="0.5" fill="none">
                  <line x1="0" y1="22" x2="325" y2="22" />
                  <line x1="0" y1="44" x2="325" y2="44" />
                  <line x1="20" y1="0" x2="40" y2="66" />
                  <line x1="60" y1="0" x2="80" y2="66" />
                  <line x1="100" y1="0" x2="120" y2="66" />
                  <line x1="140" y1="0" x2="160" y2="66" />
                  <line x1="180" y1="0" x2="200" y2="66" />
                  <line x1="220" y1="0" x2="240" y2="66" />
                </g>

                {/* Left: Spider-Man Angular Eye Mask Icon */}
                <g transform="translate(268, 16)">
                  <path
                    d="M3 5 C10 0 18 0 25 5 C23 16 18 24 14 28 C10 24 5 16 3 5 Z"
                    fill="#b91c1c"
                    stroke="#ffffff"
                    strokeWidth="1.6"
                  />
                  {/* Left Eye */}
                  <path d="M7 11 Q12 11 12 17 Q8 17 7 11 Z" fill="#ffffff" stroke="#111827" strokeWidth="1" />
                  {/* Right Eye */}
                  <path d="M21 11 Q16 11 16 17 Q20 17 21 11 Z" fill="#ffffff" stroke="#111827" strokeWidth="1" />
                </g>

                {/* Clean Bold Typography: 'PLAYGROUND ↗' */}
                <text x="24" y="42" fill="#ffffff" fontSize="17" fontWeight="900" letterSpacing="0.1em" fontFamily="'Barlow Condensed', sans-serif">
                  PLAYGROUND ↗
                </text>

                {/* Yellow Hazard Radioactive Lab Badge */}
              </svg>
            </div>

            {/* Right Face: Stark Spec Avionics & Playground Link */}
            <div className="cstack3DFace right">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #0f172a)" />
                <path d="M92 33 L172.0 33.0" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L161.3 51.0" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L132.0 64.2" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L92.0 69.0" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L52.0 64.2" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L22.7 51.0" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L12.0 33.0" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L22.7 15.0" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L52.0 1.8" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L92.0 -3.0" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L132.0 1.8" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <path d="M92 33 L161.3 15.0" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.4" />
                <polyline points="116.0,33.0 112.8,38.4 104.0,42.4 92.0,43.8 80.0,42.4 71.2,38.4 68.0,33.0 71.2,27.6 80.0,23.6 92.0,22.2 104.0,23.6 112.8,27.6 116.0,33.0" fill="none" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.44" />
                <polyline points="136.0,33.0 130.1,42.9 114.0,50.1 92.0,52.8 70.0,50.1 53.9,42.9 48.0,33.0 53.9,23.1 70.0,15.9 92.0,13.2 114.0,15.9 130.1,23.1 136.0,33.0" fill="none" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.39" />
                <polyline points="156.0,33.0 147.4,47.4 124.0,57.9 92.0,61.8 60.0,57.9 36.6,47.4 28.0,33.0 36.6,18.6 60.0,8.1 92.0,4.2 124.0,8.1 147.4,18.6 156.0,33.0" fill="none" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.34" />
                <polyline points="172.0,33.0 161.3,51.0 132.0,64.2 92.0,69.0 52.0,64.2 22.7,51.0 12.0,33.0 22.7,15.0 52.0,1.8 92.0,-3.0 132.0,1.8 161.3,15.0 172.0,33.0" fill="none" stroke="#ff5a6a" strokeWidth="0.7" strokeOpacity="0.30" />
              </svg>
            </div>

            {/* Back Face: Web-Shooter Blueprint Schematic */}
            <div className="cstack3DFace back">
              <svg viewBox="0 0 325 66">
                <rect width="325" height="66" fill="var(--face-bg, #0f172a)" />
                <g transform="translate(20, 14)">
                  {/* Web-Shooter Trigger / Valve schematic */}
                  <rect x="0" y="4" width="30" height="24" rx="2" fill="none" stroke="#38bdf8" strokeWidth="1.2" />
                  <circle cx="15" cy="16" r="6" fill="none" stroke="#38bdf8" strokeWidth="1" />
                  <line x1="30" y1="16" x2="42" y2="16" stroke="#38bdf8" strokeWidth="2" />
                  <polygon points="42,13 48,16 42,19" fill="#38bdf8" />
                  <text x="56" y="18" fill="#ffffff" fontSize="12" fontWeight="800" letterSpacing="0.14em">
                    PROTO-01
                  </text>
                </g>
              </svg>
            </div>

            {/* Left Face: Lab Experiments Badge */}
            <div className="cstack3DFace left">
              <svg viewBox="0 0 185 66">
                <rect width="185" height="66" fill="var(--face-bg, #0f172a)" />
                <path d="M16 16 H70 L82 10 H169" fill="none" stroke="#49c6e8" strokeWidth="0.9" strokeOpacity="0.5" />
                <circle cx="70" cy="16" r="2.2" fill="#49c6e8" opacity="0.75" />
                <path d="M16 27 H92 L104 33 H169" fill="none" stroke="#49c6e8" strokeWidth="0.9" strokeOpacity="0.5" />
                <circle cx="92" cy="27" r="2.2" fill="#49c6e8" opacity="0.75" />
                <path d="M16 39 H114 L126 33 H169" fill="none" stroke="#49c6e8" strokeWidth="0.9" strokeOpacity="0.5" />
                <circle cx="114" cy="39" r="2.2" fill="#49c6e8" opacity="0.75" />
                <path d="M16 50 H136 L148 56 H169" fill="none" stroke="#49c6e8" strokeWidth="0.9" strokeOpacity="0.5" />
                <circle cx="136" cy="50" r="2.2" fill="#49c6e8" opacity="0.75" />
              </svg>
            </div>

            {/* Top Face: Spider-Man Red, Cyan Blueprint Grid & Spider Emblem */}
            <div className="cstack3DFace top">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #e63946)" />
                <rect x="6" y="6" width="253" height="173" fill="none" stroke="#fca5a5" strokeWidth="0.8" strokeOpacity="0.35" />
                {/* Blueprint grid */}
                {Array.from({ length: 8 }).map((_, i) => (
                  <line key={`h${i}`} x1="0" y1={i * 24} x2="325" y2={i * 24} stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.15" />
                ))}
                {Array.from({ length: 11 }).map((_, i) => (
                  <line key={`v${i}`} x1={i * 24} y1="0" x2={i * 24} y2="185" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.15" />
                ))}
                {/* Center Spider Silhouette & Targeting HUD */}
                <g transform="translate(162.5, 92.5)">
                  <circle cx="0" cy="0" r="38" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.5" strokeDasharray="6 4" />
                  <circle cx="0" cy="0" r="26" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.4" />
                  <circle cx="0" cy="0" r="14" fill="#b91c1c" stroke="#facc15" strokeWidth="1.2" />
                  <path d="M-6 -5 L-14 -11 M-8 0 L-16 0 M-6 5 L-14 11 M6 -5 L14 -11 M8 0 L16 0 M6 5 L14 11" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
                  <circle cx="0" cy="0" r="4" fill="#ffffff" />
                </g>
              </svg>
            </div>

            {/* Bottom Face */}
            <div className="cstack3DFace bottom">
              <svg viewBox="0 0 325 185">
                <rect width="325" height="185" fill="var(--face-bg, #080d1a)" />
              </svg>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
