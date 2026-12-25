"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import type { OverlayType } from "./CuriosityStackStage";
import StackStage from "./stack3d/StackStage";
import StagePanel from "./StagePanel";
import { steady } from "@/lib/ahead";
import { viewH } from "@/lib/viewport";

/*
  None of these are needed until a box is opened, so none of them are in
  the page's first load. They are fetched once the section is close (see
  the warm-up below), so the first click never waits on the network.
*/
const LOAD = {
  deck: steady(() => import("./overlays/DeckStage")),
  library: steady(() => import("./overlays/LibraryStage")),
  ticket: steady(() => import("./overlays/TicketStage")),
  handheld: steady(() => import("./overlays/HandheldStage")),
  sheet: steady(() => import("./overlays/Sheet")),
  book: steady(() => import("./overlays/BookSheet")),
};
const DeckStage = dynamic(LOAD.deck, { ssr: false });
const LibraryStage = dynamic(LOAD.library, { ssr: false });
const TicketStage = dynamic(LOAD.ticket, { ssr: false });
const HandheldStage = dynamic(LOAD.handheld, { ssr: false });
const Sheet = dynamic(LOAD.sheet, { ssr: false });
const BookSheet = dynamic(LOAD.book, { ssr: false });

/** the pictures the scenes open with */
const PICTURES = ["deck", "deck-arm", "ledge", "book", "ticket", "gb-body", "gb-dpad", "gb-button", "gb-pill", "cloth"];

/*
  Desktop gets the in-room stage (stack glides left, the scene opens on
  the right); everything else gets the same objects on a sheet drawn up
  from the bottom.
  Starts false so the server render and first paint always agree.
*/
const STAGE_QUERY = "(min-width: 1024px) and (min-height: 600px) and (hover: hover)";

function useStageMode() {
  const [stage, setStage] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(STAGE_QUERY);
    const on = () => setStage(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return stage;
}

const BOX_INDEX: Record<Exclude<OverlayType, null>, number> = {
  soundtrack: 0,
  books: 1,
  cinema: 2,
  cartridge: 3,
};

const PANEL_LABEL: Record<Exclude<OverlayType, null>, string> = {
  soundtrack: "Music",
  books: "Books",
  cinema: "Movies",
  cartridge: "Games",
};

export default function CuriosityStackSection() {
  const [activeOverlay, setActiveOverlay] = useState<OverlayType>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const holdRef = useRef<HTMLDivElement>(null);
  const stage = useStageMode();
  const staged = stage && activeOverlay !== null;
  const lastOpened = useRef<OverlayType>(null);

  const open = useCallback(
    (type: OverlayType) => {
      /* on the stage, the open box toggles its own scene shut */
      setActiveOverlay((cur) => (stage && cur === type ? null : type));
    },
    [stage]
  );
  const close = useCallback(() => setActiveOverlay(null), []);

  /* fetch what a click will need while the visitor is still on the way */
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = holdRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setNear(true);
      },
      { rootMargin: "60% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    const jobs = stage
      ? [LOAD.deck, LOAD.library, LOAD.ticket, LOAD.handheld]
      : [LOAD.sheet, LOAD.deck, LOAD.book, LOAD.ticket, LOAD.handheld];
    const t = window.setTimeout(() => {
      jobs.forEach((j) => void j().catch(() => {}));
      PICTURES.forEach((n) => {
        /* the open book is only on the desktop stage */
        if (n === "book" && !stage) return;
        const i = new Image();
        i.decoding = "async";
        i.src = `/stack/${n}.webp`;
      });
    }, 300);
    return () => window.clearTimeout(t);
  }, [near, stage]);

  /*
    The section is held on screen for a stretch of scroll (see .cstackHold).
    One that is taller than the window is held by its foot instead of its
    head, so nothing in it is ever out of reach.
  */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const place = () =>
      section.style.setProperty("--pin-top", `${Math.min(0, viewH() - section.offsetHeight)}px`);
    place();
    const ro = new ResizeObserver(place);
    ro.observe(section);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  /*
    Where the stack goes when a scene opens: the centre of the left 42%
    of the container, scaled to fit that column. Pure arithmetic on
    offset metrics, so a stack already mid-transform is never measured
    and the numbers cannot compound.
  */
  useEffect(() => {
    const section = sectionRef.current;
    const container = section?.querySelector<HTMLElement>(".cstackSection__container");
    const art = section?.querySelector<HTMLElement>(".cstack3DContainer");
    if (!section || !container || !art) return;

    if (!staged) {
      section.style.removeProperty("--stack-x");
      section.style.removeProperty("--stack-s");
      return;
    }
    const place = () => {
      const W = container.offsetWidth;
      const col = W * 0.42;
      const scale = Math.min(0.9, Math.max(0.72, (col - 24) / art.offsetWidth));
      section.style.setProperty("--stack-x", `${(col / 2 - W / 2).toFixed(1)}px`);
      section.style.setProperty("--stack-s", scale.toFixed(3));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(container);
    return () => ro.disconnect();
  }, [staged]);

  /* bring the whole scene into view on open; give focus back on close */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !stage) return;
    if (activeOverlay) {
      lastOpened.current = activeOverlay;
      const r = section.getBoundingClientRect();
      const hold = holdRef.current;
      if (hold && (r.top < Math.min(0, viewH() - r.height) - 1 || r.bottom > viewH() + 1)) {
        /* to the middle of the hold, so there is room to scroll either way
           before the scene starts to leave */
        const h = hold.getBoundingClientRect();
        window.scrollTo({
          top: window.scrollY + h.top + (h.height - viewH()) * 0.4,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      }
    } else if (lastOpened.current) {
      const i = BOX_INDEX[lastOpened.current];
      lastOpened.current = null;
      section
        .querySelector<HTMLElement>(`.stack3d__key[data-box="${i}"], .cstack3DVolume.p${i}`)
        ?.focus({ preventScroll: true });
    }
  }, [activeOverlay, stage]);

  /*
    The floor lives in the section's background so it can run edge to
    edge, but its horizon has to sit on the stack's base, which is inside
    a centred, aspect-locked stage. Measuring it keeps the two locked
    together at every width instead of guessing a percentage.
  */
  useEffect(() => {
    const section = sectionRef.current;
    const stage = section?.querySelector<HTMLElement>(".cstack3DContainer");
    if (!section || !stage) return;
    const place = () => {
      const s = section.getBoundingClientRect();
      const c = stage.getBoundingClientRect();
      // a stage caught mid-layout (zero size) would collapse the floor to nothing
      if (c.width < 1 || c.height < 1) return;
      // the scene origin (where the bottom box rests) is at 79% of the stage
      section.style.setProperty("--floor-y", `${c.top - s.top + c.height * 0.79}px`);
      /* offsetWidth, not the rect: the stack may be scaled on the stage */
      section.style.setProperty("--floor-scale", `${stage.offsetWidth / 480}`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(section);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="cstackHold" ref={holdRef}>
    <section
      ref={sectionRef}
      className={`cstackSection ${staged ? "is-staged" : ""}`}
      id="archive"
      aria-label="The Curiosity Stack"
      data-scene={staged ? activeOverlay ?? undefined : undefined}
      onClick={(e) => {
        /* a click on the room itself — not a box, not the scene — closes */
        if (!staged) return;
        const t = e.target as HTMLElement;
        if (t.closest(".cstack3DVolume, .stack3d__key, .stagePanel")) return;
        close();
      }}
    >
      {/* Immersive Studio Atmosphere Background */}
      <div className="cstackStudioEnv" aria-hidden="true">
        <div className="cstackStudioGlow" />
        <div className="cstackStudioGrid" />
        {/* what he listens to, watches, plays and reads, pressed into the
            plaster (scripts/wall-art) */}
        <div className="cstackWall">
          <picture>
            <source media="(max-width: 900px)" srcSet="/stack/wall-top.webp" />
            <img src="/stack/wall-left.webp" alt="" loading="lazy" decoding="async" draggable={false} />
          </picture>
          <img src="/stack/wall-right.webp" alt="" loading="lazy" decoding="async" draggable={false} />
        </div>
        {/* 3D studio floor the stack stands on */}
        <div className="cstackFloor">
          <div className="cstackFloor__plane" />
          <div className="cstackFloor__spot" />
        </div>
        <div className="cstackStudioVignette" />
      </div>

      <div className="cstackSection__container">
        {/* 3D Floating Curiosity Stack Composition */}
        <div className="cstackSection__stageWrapper">
          <StackStage
            activeOverlay={activeOverlay}
            onOpenOverlay={open}
            panelId="cstack-stage-panel"
          />
        </div>

        {/* Desktop: the scene opens in the room, beside the stack */}
        <AnimatePresence>
          {staged && activeOverlay && (
            <StagePanel
              key="stage"
              id="cstack-stage-panel"
              scene={activeOverlay}
              from={BOX_INDEX[activeOverlay]}
              label={PANEL_LABEL[activeOverlay]}
              onClose={close}
            >
              {activeOverlay === "soundtrack" && <DeckStage />}
              {activeOverlay === "books" && <LibraryStage />}
              {activeOverlay === "cinema" && <TicketStage />}
              {activeOverlay === "cartridge" && <HandheldStage />}
            </StagePanel>
          )}
        </AnimatePresence>
      </div>

      {/* Phone / tablet: the same objects, on a sheet */}
      {(near || activeOverlay) && !stage && (
        <Sheet scene={activeOverlay} label={activeOverlay ? PANEL_LABEL[activeOverlay] : ""} onClose={close}>
          {activeOverlay === "soundtrack" && <DeckStage />}
          {activeOverlay === "books" && <BookSheet />}
          {activeOverlay === "cinema" && <TicketStage upright />}
          {activeOverlay === "cartridge" && <HandheldStage />}
        </Sheet>
      )}
    </section>
    </div>
  );
}
