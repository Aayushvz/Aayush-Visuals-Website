"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as Ptr } from "react";
import dynamic from "next/dynamic";
import LogoMark from "@/components/LogoMark";
import { CityAudio } from "./audio";
import { CityEngine, type HudState } from "./engine";
import { CityGL } from "./gl";
import CityMap from "./CityMap";
import Dock from "./Dock";
import GameBoy from "./GameBoy";
import Icon, { type IconName } from "./icons";
import ProjectPanel from "./ProjectPanel";
import { TAPE_SONGS, songTitle } from "./songs";
import { WORKS } from "./works";
import { MAP_H, MAP_W, PLACES, TAPES, type GameId, type Place } from "./world";
import "./city.css";

const Arcade = dynamic(() => import("./arcade/Arcade"), { ssr: false });

/*
  /playground, once you are in: the city and the screens over it.

  The engine draws and moves everything and never touches React. This file
  hears from it only when something on a screen should change, and tells it
  to hold still while one of those screens is open. The panel of the place
  you are standing at (Dock) is not one of them: the city carries on.

  It is mounted behind the title already, where it only has the city wander
  by; `playing` is the moment it is handed over.
*/
type Screen = { is: "work" | "game"; id: string } | { is: "map" } | { is: "boy"; view?: "tapes" } | null;

export default function CityExperience({ playing, sound, onReady }: { playing: boolean; sound: boolean; onReady: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<CityEngine | null>(null);
  const [audio] = useState(() => new CityAudio());
  const [hud, setHud] = useState<HudState | null>(null);
  const [ready, setReady] = useState(false);
  const [plain, setPlain] = useState(false);
  const [say, setSay] = useState<string | null>(null);
  const [tape, setTape] = useState<number | null>(null);
  const [screen, setScreen] = useState<Screen>(null);
  const [muted, setMuted] = useState(!sound);
  const [touch, setTouch] = useState(false);
  const open = screen !== null;

  /* the place whose panel is up, on its way out for a moment after you leave */
  const [dock, setDock] = useState<{ p: Place; leaving: boolean } | null>(null);
  /* the one you closed yourself: it stays shut until you leave and come back */
  const [closed, setClosed] = useState<string | null>(null);
  const act = useRef<(() => void) | null>(null);

  const play = useCallback((p: Place) => {
    audio.sfx("power");
    setScreen({ is: "game", id: p.id });
  }, [audio]);

  const told = useRef(onReady);
  useEffect(() => {
    told.current = onReady;
  });

  useEffect(() => {
    const off = audio.subscribe(() => setMuted(audio.muted));
    const box = stage.current!;
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    if (!CityGL.ok()) {
      setPlain(true);
      told.current();
      return off;
    }
    /* a canvas of its own each time: once a context is given up, that
       element can never draw again */
    const canvas = document.createElement("canvas");
    canvas.className = "cty__canvas";
    box.prepend(canvas);
    let e: CityEngine;
    try {
      e = new CityEngine({ canvas, onState: setHud, onOpen: () => act.current?.(), onTape: (i) => { audio.sfx("tape"); setTape(i); }, onSay: (t) => { if (t) audio.sfx("talk"); setSay(t); }, onLost: () => setPlain(true) });
    } catch {
      canvas.remove();
      setPlain(true);
      told.current();
      return off;
    }
    e.tour();
    e.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    engine.current = e;
    const fit = () => e.fit(box.clientWidth, box.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    e.load().then(() => setReady(true), () => setPlain(true)).then(() => told.current());
    if (process.env.NODE_ENV !== "production") Object.assign(window, { __city: { e, audio }, __open: (id: string | null) => { const p = PLACES.find((q) => q.id === id); setScreen(p ? { is: p.kind, id: p.id } : null); } });
    return () => {
      ro.disconnect();
      e.destroy();
      canvas.remove();
      engine.current = null;
      off();
    };
  }, [audio]);
  useEffect(() => () => audio.destroy(), [audio]);

  /* the press that starts it is what lets the browser make any sound */
  const first = useRef(sound);
  useEffect(() => {
    first.current = sound;
  });
  useEffect(() => {
    if (!playing) return;
    audio.setMuted(!first.current);
    const e = engine.current;
    if (!e) return;
    e.audio = audio;
    e.play();
  }, [playing, audio, ready]);

  /* the page behind must not scroll, bounce or show through */
  useEffect(() => {
    const s = document.documentElement.style;
    const was = [s.overflow, s.overscrollBehavior, s.background, s.colorScheme];
    [s.overflow, s.overscrollBehavior, s.background, s.colorScheme] = ["hidden", "none", "#0a0c1e", "dark"];
    return () => { [s.overflow, s.overscrollBehavior, s.background, s.colorScheme] = was; };
  }, []);

  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    e.setPaused(open);
    e.hidden = screen?.is === "game";
    if (open) setSay(null);
  }, [open, screen, ready]);

  const near = playing && !plain ? hud?.near ?? null : null;
  const nearId = near?.id ?? null;
  useEffect(() => setClosed(null), [nearId]);
  const wanted = near && closed !== near.id ? near : null;
  useEffect(() => {
    if (wanted) {
      setDock({ p: wanted, leaving: false });
      return;
    }
    setDock((d) => d && { ...d, leaving: true });
    const t = window.setTimeout(() => setDock(null), 200);
    return () => window.clearTimeout(t);
  }, [wanted]);
  useEffect(() => {
    if (nearId) audio.sfx("door");
  }, [nearId, audio]);
  const dismiss = useCallback(() => { audio.sfx("back"); setClosed(nearId); }, [audio, nearId]);

  useEffect(() => {
    if (tape === null) return;
    const t = window.setTimeout(() => setTape(null), 6000);
    return () => window.clearTimeout(t);
  }, [tape]);

  const day = useCallback(() => { const e = engine.current; if (e) { audio.sfx("select"); e.setDay(!e.isDay); } }, [audio]);
  const suit = useCallback(() => { const e = engine.current; if (e) { audio.sfx("select"); e.setSuit(e.suit === "spider" ? "street" : "spider"); } }, [audio]);
  const show = useCallback((s: Screen) => { audio.sfx("open"); setScreen(s); }, [audio]);
  const shut = useCallback(() => { audio.sfx("back"); setScreen(null); }, [audio]);

  useEffect(() => {
    if (plain || !playing) return;
    const on = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea")) return;
      if (open) return;
      if (e.code === "KeyM") show({ is: "map" });
      else if (e.code === "KeyG") show({ is: "boy" });
      else if (e.code === "KeyT") day();
      else if (e.code === "KeyC") suit();
      else if (e.code === "Escape" && wanted && !say) dismiss();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open, plain, playing, show, day, suit, wanted, say, dismiss]);

  const go = (p: Place) => {
    audio.sfx("warp");
    setScreen(null);
    engine.current?.setPaused(false);
    engine.current?.warp(p);
  };
  const button = (icon: IconName, label: string, on: () => void, cls = "") => (
    <button type="button" className={`cty-btn ${cls}`} onClick={on} aria-label={label} title={label}><Icon name={icon} /></button>
  );

  const at = engine.current?.at ?? { x: MAP_W / 2, y: MAP_H / 2 };
  const seen = hud?.seen ?? [];
  const tapes = hud?.tapes ?? [];
  const isDay = hud?.day ?? false;
  const person = hud?.person ?? null;

  return (
    <div className={`cty ${isDay ? "is-day" : ""} ${touch ? "is-touch" : ""} ${open ? "is-open" : ""} ${dock && !dock.leaving ? "has-dock" : ""} ${playing ? "" : "is-title"}`} inert={!playing}>
      <div className="cty__stage" ref={stage} />
      {!playing ? null : plain ? (
        <PlainList onOpen={(p) => setScreen({ is: p.kind, id: p.id })} />
      ) : (
        <>
          {!ready && <p className="cty__load" role="status">Loading the city</p>}
          <header className="cty__top">
            <a href="/" className="cty__home" aria-label="Aayush Visuals, home"><LogoMark /><Icon name="exit" /></a>
            <div className="cty__found" aria-label={`${seen.length} of ${PLACES.length} doors opened, ${tapes.length} of ${TAPES.length} tapes found`}>
              <span><Icon name="door" size={16} />{seen.length}/{PLACES.length}</span>
              <span><Icon name="tape" size={16} />{tapes.length}/{TAPES.length}</span>
            </div>
            <nav className="cty__tools" aria-label="City">
              {button("boy", "Game Boy (G)", () => show({ is: "boy" }), "is-boy")}
              {button("map", "Map (M)", () => show({ is: "map" }), "is-map")}
              {button(hud?.suit === "street" ? "suit" : "coat", hud?.suit === "street" ? "Put the suit on (C)" : "Wear street clothes (C)", suit, "is-suit")}
              {button(isDay ? "moon" : "sun", isDay ? "Make it night (T)" : "Make it day (T)", day, "is-day")}
              {button(muted ? "mute" : "sound", muted ? "Sound on" : "Sound off", () => audio.setMuted(!audio.muted))}
              <a className="cty-btn" href="/contact" aria-label="Contact" title="Contact"><Icon name="mail" /></a>
              <a className="cty-btn" href="/" aria-label="Leave the city" title="Leave the city"><Icon name="exit" /></a>
            </nav>
          </header>

          {ready && hud && <p key={hud.district.id} className="cty__district" aria-live="polite">{hud.district.name}</p>}

          {!touch && ready && <MiniMap engine={engine} seen={seen} onOpen={() => show({ is: "map" })} />}

          {say && !open ? (
            <Speech key={say} text={say} onNext={() => engine.current?.interact()} onDone={() => engine.current?.hush()} />
          ) : (
            !open && ready && person !== null && (
              <button type="button" className="cty__prompt" onClick={() => engine.current?.interact()}>
                {touch ? <Icon name="talk" size={16} /> : <kbd>E</kbd>}
                Talk
              </button>
            )
          )}

          {tape !== null && !open && (
            <div className="cty__tape" role="status">
              <Icon name="tape" size={28} />
              <p><b>{songTitle(TAPE_SONGS[tape])}</b>Tape {tapes.length} of {TAPES.length}</p>
              <button type="button" onClick={() => { audio.pick(TAPE_SONGS[tape]); setTape(null); }}>Play it</button>
            </div>
          )}

          {dock && !open && <Dock place={dock.p} leaving={dock.leaving} engine={engine} hint={touch || person !== null ? undefined : "E"} act={act} onPlay={play} onClose={dismiss} />}

          {touch && !open && ready && <Pad engine={engine} riding={hud?.riding ?? false} />}
          {!touch && ready && <Keys />}
        </>
      )}

      {screen?.is === "work" && WORKS[screen.id] && <ProjectPanel work={WORKS[screen.id]} onClose={shut} />}
      {screen?.is === "map" && <CityMap at={at} seen={seen} tapes={tapes.length} onGo={go} onClose={shut} />}
      {screen?.is === "boy" && (
        <GameBoy audio={audio} tapes={tapes} seen={seen} day={isDay} suit={hud?.suit ?? "spider"} start={screen.view} onDay={day} onSuit={suit} onMap={() => show({ is: "map" })} onWork={(p) => show({ is: "work", id: p.id })} onClose={shut} />
      )}
      {screen?.is === "game" && <Arcade id={screen.id as GameId} audio={audio} onClose={shut} />}
    </div>
  );
}

/** the first thing anyone needs to know, gone as soon as they know it */
function Keys() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    let n = 0;
    const key = (e: KeyboardEvent) => {
      if (/^(Arrow|Key[WASD])/.test(e.code) && ++n > 1) setOn(false);
    };
    const t = window.setTimeout(() => setOn(false), 14000);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerup", () => ++n > 1 && setOn(false), { once: true });
    return () => { window.clearTimeout(t); window.removeEventListener("keydown", key); };
  }, []);
  return (
    <ul className={`cty__keys ${on ? "" : "is-gone"}`} aria-hidden={!on}>
      <li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or click to walk</li>
      <li><kbd>Shift</kbd> go fast</li>
      <li><kbd>Space</kbd> leap</li>
    </ul>
  );
}

/** the words arrive a few at a time; a press finishes them, another moves on */
function Speech({ text, onNext, onDone }: { text: string; onNext: () => void; onDone: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(text.length);
    const t = window.setInterval(() => setN((k) => { if (k >= text.length) window.clearInterval(t); return k + 2; }), 28);
    return () => window.clearInterval(t);
  }, [text]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onDone]);
  return (
    <button type="button" className="cty__say" onClick={() => (n < text.length ? setN(text.length) : onNext())} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}<i>{text.slice(n)}</i></span>
      <b aria-hidden="true" className={n >= text.length ? "is-on" : ""} />
    </button>
  );
}

type EngineRef = React.RefObject<CityEngine | null>;

/** the dot is moved straight on the page, so React never hears about it */
function MiniMap({ engine, seen, onOpen }: { engine: EngineRef; seen: string[]; onOpen: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const W = 176;
    const H = 128;
    const k = 0.17;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const e = engine.current;
      if (!e || e.paused || !sheet.current) return;
      const x = Math.max(0, Math.min(MAP_W * k - W, e.at.x * k - W / 2));
      const y = Math.max(0, Math.min(MAP_H * k - H, e.at.y * k - H / 2));
      sheet.current.style.transform = `translate(${-x}px, ${-y}px)`;
      (sheet.current.lastElementChild as HTMLElement).style.transform = `translate(${e.at.x * k}px, ${e.at.y * k}px)`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine]);
  return (
    <button type="button" className="cty__mini" onClick={onOpen} aria-label="Open the map">
      <div ref={sheet} style={{ width: MAP_W * 0.17, height: MAP_H * 0.17 }}>
        {PLACES.map((p) => <i key={p.id} className={`is-${p.kind} ${seen.includes(p.id) ? "is-seen" : ""}`} style={{ left: p.x * 0.17, top: (p.y - 20) * 0.17 }} />)}
        <b />
      </div>
    </button>
  );
}

/** thumbs: a stick that appears where the left one lands, and two buttons */
function Pad({ engine, riding }: { engine: EngineRef; riding: boolean }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [fast, setFast] = useState(false);
  const knob = useRef<HTMLElement>(null);
  const id = useRef(-1);
  const set = (x: number, y: number) => {
    const e = engine.current;
    if (e) e.stick = { x, y };
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
  };
  const move = (e: Ptr) => {
    if (e.pointerId !== id.current || !at) return;
    const dx = (e.clientX - at.x) / 40;
    const dy = (e.clientY - at.y) / 40;
    const l = Math.max(1, Math.hypot(dx, dy));
    set(dx / l, dy / l);
  };
  const end = (e: Ptr) => {
    if (e.pointerId !== id.current) return;
    id.current = -1;
    set(0, 0);
    setAt(null);
  };
  useEffect(() => {
    const e = engine.current;
    if (e) e.board = fast;
    return () => { if (e) { e.board = false; e.stick = { x: 0, y: 0 }; } };
  }, [fast, engine]);
  return (
    <>
      <div
        className="cty__stick" aria-hidden="true" onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); setAt({ x: e.clientX, y: e.clientY }); }}
      >
        <span style={at ? { left: at.x, top: at.y, bottom: "auto" } : undefined} className={at ? "is-on" : ""}><i ref={knob} /></span>
      </div>
      <div className="cty__acts">
        <button type="button" className={`cty-btn ${fast ? "is-on" : ""}`} onClick={() => setFast((f) => !f)} aria-pressed={fast} aria-label={riding ? "Slow down" : "Go fast"}><Icon name="run" size={24} /></button>
        <button type="button" className="cty-btn" onPointerDown={() => engine.current?.hop()} aria-label="Leap"><Icon name="hop" size={24} /></button>
      </div>
    </>
  );
}

/** for a browser that cannot draw the city: everything in it, as a list */
function PlainList({ onOpen }: { onOpen: (p: Place) => void }) {
  return (
    <div className="cty__plain">
      <a href="/" aria-label="Aayush Visuals, home"><LogoMark /><Icon name="exit" /></a>
      <h1>Experiments</h1>
      <p>This browser cannot draw the city, but everything in it is here.</p>
      <ul>{PLACES.map((p) => <li key={p.id}><button type="button" onClick={() => onOpen(p)}>{p.name}<small>{WORKS[p.id]?.kind ?? "Game"}</small></button></li>)}</ul>
    </div>
  );
}
