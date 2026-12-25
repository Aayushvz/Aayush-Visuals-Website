"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as Ptr } from "react";
import type { CityAudio } from "../audio";
import Icon from "../icons";
import Modal from "../Modal";
import type { GameId } from "../world";
import { GAMES } from "./games";
import { idle, setFace, type Code, type Input, type Runner, type Status } from "./kit";
import { createScoreStore } from "./scores";
import { drainSteps } from "./timestep";
import "./arcade.css";

/*
  One cabinet for every game in the city.

  It owns the screen, the loop, the buttons and the scores; a game only
  knows its rules and how to draw them. The loop never stops drawing, so
  the picture is there behind the instructions and the pause card, but the
  rules only move while the phase is "play".
*/
type Phase = "how" | "play" | "pause" | "over";
const KEYS: Record<string, Code> = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  Space: "a", Enter: "a", KeyZ: "a", KeyX: "b", KeyK: "b", KeyE: "c",
};
const store = createScoreStore();

export default function Arcade({ id, audio, onClose }: { id: GameId; audio: CityAudio; onClose: () => void }) {
  const def = GAMES[id];
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Runner | null>(null);
  const size = useRef<[number, number]>([240, 320]);
  const input = useRef<Input>(idle());
  const phase = useRef<Phase>("how");
  const [show, setShow] = useState<Phase>("how");
  const [stat, setStat] = useState<Status | null>(null);
  const [best, setBest] = useState(() => store.get(id));
  const [beat, setBeat] = useState(false);
  const [touch, setTouch] = useState(false);
  const [muted, setMuted] = useState(audio.muted);
  const anchor = useRef<{ x: number; y: number } | null>(null);

  const to = useCallback((p: Phase) => {
    phase.current = p;
    input.current = idle();
    setShow(p);
    if (p === "play") wrap.current?.focus({ preventScroll: true });
  }, []);

  const fit = useCallback(() => {
    const box = wrap.current;
    const cv = canvas.current;
    if (!box || !cv) return;
    const [w, h] = size.current;
    const k = Math.min(box.clientWidth / w, box.clientHeight / h);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.style.width = `${Math.floor(w * k)}px`;
    cv.style.height = `${Math.floor(h * k)}px`;
    cv.width = Math.round(Math.floor(w * k) * dpr);
    cv.height = Math.round(Math.floor(h * k) * dpr);
  }, []);

  const fresh = useCallback(() => {
    size.current = def.size(window.innerWidth < window.innerHeight);
    run.current = def.start(size.current, (k, p) => audio.sfx(k, p), Math.random);
    setStat(run.current.status());
    setBeat(false);
    fit();
  }, [audio, def, fit]);

  useEffect(() => {
    const css = getComputedStyle(wrap.current!);
    const face = css.getPropertyValue("--px") || css.fontFamily;
    setFace(face);
    void document.fonts?.load(`12px ${face}`);
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    audio.game(def.song);
    const off = audio.subscribe(() => setMuted(audio.muted));
    fresh();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap.current!);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let time = 0;
    let told = "";
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const r = run.current!;
      const { steps, rest } = drainSteps(acc, now - last);
      time += Math.min(0.1, (now - last) / 1000);
      acc = rest;
      last = now;
      if (phase.current === "play") {
        for (let i = 0; i < steps; i++) {
          const n = input.current;
          r.step(n);
          for (const k in n.tap) n.tap[k as Code] = false;
          n.ptr.went = n.ptr.left = false;
        }
        const s = r.status();
        const key = JSON.stringify(s);
        if (key !== told) {
          told = key;
          setStat(s);
        }
        if (s.end) {
          const was = store.get(id);
          /* a round of golf left half way is not a score */
          const now = def.low && s.end !== "won" ? was : store.set(id, s.score, def.low);
          setBest(now);
          setBeat(now !== was && now > 0);
          to("over");
        }
      }
      const cv = canvas.current;
      if (!cv) return;
      const c = cv.getContext("2d")!;
      c.setTransform(cv.width / size.current[0], 0, 0, cv.height / size.current[1], 0, 0);
      r.draw(c, time);
    };
    raf = requestAnimationFrame(frame);
    if (process.env.NODE_ENV !== "production") (window as unknown as { __arcade: unknown }).__arcade = { run, input, to, frame: (t: number) => { cancelAnimationFrame(raf); frame(t); } };
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      off();
      audio.game(null);
    };
  }, [audio, def, fit, fresh, id, to]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP" && !e.repeat) {
        if (phase.current === "play") to("pause");
        else if (phase.current === "pause") to("play");
        return;
      }
      const k = KEYS[e.code];
      if (!k || phase.current !== "play") return;
      /* a focused button still answers to Enter and Space */
      if ((e.code === "Enter" || e.code === "Space") && (e.target as HTMLElement).closest?.("button")) return;
      e.preventDefault();
      if (e.repeat) return;
      input.current.held[k] = input.current.tap[k] = true;
    };
    const up = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (k) input.current.held[k] = false;
    };
    const away = () => phase.current === "play" && to("pause");
    const hidden = () => document.hidden && away();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", away);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", away);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [to]);

  /* finger or mouse, in the game's own units */
  const move = (e: Ptr) => {
    const b = canvas.current!.getBoundingClientRect();
    const p = input.current.ptr;
    p.x = ((e.clientX - b.left) / b.width) * size.current[0];
    p.y = ((e.clientY - b.top) / b.height) * size.current[1];
    p.seen = true;
    const a = anchor.current;
    if (!def.swipe || !a) return;
    const dx = e.clientX - a.x;
    const dy = e.clientY - a.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    input.current.tap[Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"] = true;
    anchor.current = { x: e.clientX, y: e.clientY };
  };
  const press = (e: Ptr) => {
    if (phase.current !== "play" || (e.pointerType === "mouse" && e.button)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    anchor.current = { x: e.clientX, y: e.clientY };
    move(e);
    input.current.ptr.down = input.current.ptr.went = true;
  };
  const lift = () => {
    if (input.current.ptr.down) input.current.ptr.left = true;
    input.current.ptr.down = false;
    anchor.current = null;
  };
  const key = (k: Code) => ({
    onPointerDown: (e: Ptr) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (phase.current === "play") input.current.held[k] = input.current.tap[k] = true;
    },
    onPointerUp: () => { input.current.held[k] = false; },
    onPointerCancel: () => { input.current.held[k] = false; },
    onContextMenu: (e: { preventDefault(): void }) => e.preventDefault(),
    tabIndex: -1,
  });

  const again = () => {
    audio.sfx("select");
    fresh();
    to("play");
  };
  const quit = () => {
    if (phase.current === "play") to("pause");
    else onClose();
  };

  return (
    <Modal label={def.title} kind="arc" onClose={quit}>
      <div className={`arc${touch ? " is-touch" : ""}${touch && def.pad ? " has-pad" : ""}`} data-phase={show}>
        <header className="arc__bar">
          <h2>{def.title}</h2>
          <div className="arc__tools">
            <button type="button" className="cty-btn" aria-label={muted ? "Turn the sound on" : "Turn the sound off"} onClick={() => audio.setMuted(!muted)}><Icon name={muted ? "mute" : "sound"} /></button>
            <button type="button" className="cty-btn" aria-label={show === "pause" ? "Carry on" : "Pause"} disabled={show === "how" || show === "over"} onClick={() => to(show === "pause" ? "play" : "pause")}><Icon name={show === "pause" ? "play" : "pause"} /></button>
            <button type="button" className="cty-btn arc__x" aria-label="Back to the city" onClick={onClose}><Icon name="close" /></button>
          </div>
        </header>

        <dl className="arc__side">
          <div className="arc__score"><dt>{def.score}</dt><dd>{stat?.score ?? ""}</dd></div>
          {stat?.side.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}
          {best > 0 && <div className="arc__best"><dt>Best</dt><dd>{best}</dd></div>}
        </dl>

        <div ref={wrap} className="arc__screen" tabIndex={-1} onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift}>
          <canvas ref={canvas} aria-hidden="true" />
          {show !== "play" && (
            <div className="arc__card" onPointerDown={(e) => e.stopPropagation()}>
              {show === "how" && (
                <>
                  <p className="arc__goal">{def.goal}</p>
                  <ul className="arc__how">
                    {touch ? def.touch.map((h) => <li key={h}>{h}</li>) : def.how.map((h) => <li key={h.text}>{h.keys.length > 0 && <span>{h.keys.map((k) => <kbd key={k}>{k}</kbd>)}</span>}{h.text}</li>)}
                  </ul>
                  <button type="button" className="arc__go" data-first onClick={() => { audio.sfx("select"); to("play"); }}>Play</button>
                </>
              )}
              {show === "pause" && (
                <>
                  <h3>Paused</h3>
                  <button type="button" className="arc__go" autoFocus onClick={() => to("play")}>Carry on</button>
                  <button type="button" className="arc__alt" onClick={again}>Start again</button>
                  <button type="button" className="arc__alt" onClick={onClose}>Back to the city</button>
                </>
              )}
              {show === "over" && stat && (
                <>
                  <h3>{beat ? "New best" : stat.end === "won" ? "You did it" : "Game over"}</h3>
                  <p className="arc__final"><span>{def.score}</span>{stat.score}</p>
                  {!beat && best > 0 && <p className="arc__was">Your best is {best}</p>}
                  <button type="button" className="arc__go" autoFocus onClick={again}>Play again</button>
                  <button type="button" className="arc__alt" onClick={onClose}>Back to the city</button>
                </>
              )}
            </div>
          )}
        </div>

        {touch && def.pad && (
          <div className="arc__pad">
            {def.pad.dirs && (
              <div className={`arc__dirs arc__dirs--${def.pad.dirs}`}>
                {(def.pad.dirs === "four" ? (["up", "left", "right", "down"] as const) : (["left", "right"] as const)).map((k) => <button key={k} type="button" data-k={k} aria-label={k} {...key(k)} />)}
              </div>
            )}
            <div className="arc__btns">
              {(["c", "b", "a"] as const).map((k) => def.pad![k] && <button key={k} type="button" data-k={k} {...key(k)}>{def.pad![k]}</button>)}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
