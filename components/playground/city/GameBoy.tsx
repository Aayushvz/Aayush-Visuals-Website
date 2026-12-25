"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useShotsu } from "@/lib/shotsu/useShotsu";
import type { CityAudio, SongId } from "./audio";
import type { Suit } from "./engine";
import Icon from "./icons";
import Modal from "./Modal";
import { TAPE_SONGS, songTitle } from "./songs";
import { DISTRICTS, PLACES, type Place } from "./world";
import "./gameboy.css";

/*
  The Game Boy. Every button on it works: the pad moves, A chooses, B goes
  back. Tapping the screen does the same things for anyone who would rather.
*/

type View = "home" | "tapes" | "work" | "chat" | "options";
type Row = { key: string; label: string; value?: string; dim?: boolean; on?: boolean; go?: () => void; turn?: (d: 1 | -1) => void; bar?: number };
type Props = {
  audio: CityAudio; tapes: number[]; seen: string[]; day: boolean; suit: Suit; start?: View;
  onDay: () => void; onSuit: () => void; onMap: () => void; onWork: (p: Place) => void; onClose: () => void;
};
const TITLE: Record<View, string> = { home: "Menu", tapes: "Tapes", work: "Work", chat: "Shotsu", options: "Options" };
const words = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
const ASK = ["Show me his best work", "How did he start?", "How can I contact him?"];

export default function GameBoy({ audio, tapes, seen, day, suit, start = "home", onDay, onSuit, onMap, onWork, onClose }: Props) {
  const [view, setView] = useState<View>(start);
  const [sel, setSel] = useState(0);
  const [down, setDown] = useState("");
  const list = useRef<HTMLDivElement>(null);
  /* the buttons read out what the music is doing, so follow it */
  useSyncExternalStore(audio.subscribe, () => `${audio.song}|${audio.picked}|${audio.muted}|${audio.volume}|${audio.playing}`, () => "");

  const { msgs, next, busy, ask, warm } = useShotsu([{ role: "assistant", content: "Hey! I'm Shotsu. Ask me about Aayush: his projects, how he started, or what he plays." }]);
  const [draft, setDraft] = useState("");

  const to = (v: View) => {
    audio.sfx("select");
    if (v === "chat") warm();
    setView(v);
    setSel(0);
  };
  const back = () => {
    audio.sfx("back");
    if (view === "home") onClose();
    else {
      setSel(["tapes", "work", "chat", "map", "options"].indexOf(view));
      setView("home");
    }
  };

  const works = PLACES.filter((p) => p.kind === "work");
  const pick = (id: SongId | null) => audio.pick(id);
  const rows: Row[] =
    view === "home"
      ? [
          { key: "tapes", label: "Tapes", value: `${tapes.length} of ${TAPE_SONGS.length}`, go: () => to("tapes") },
          { key: "work", label: "Work", value: `${works.length}`, go: () => to("work") },
          { key: "chat", label: "Ask Shotsu", go: () => to("chat") },
          { key: "map", label: "Map", go: onMap },
          { key: "options", label: "Options", go: () => to("options") },
        ]
      : view === "tapes"
        ? [
            { key: "auto", label: "Whatever the street plays", on: !audio.picked && audio.playing, go: () => pick(null) },
            ...TAPE_SONGS.map((id, i) =>
              tapes.includes(i)
                ? { key: id, label: songTitle(id), on: audio.picked === id && audio.playing, go: () => pick(id) }
                : { key: id, label: "Still out there", value: DISTRICTS.find((d) => d.id === id)?.name, dim: true }
            ),
          ]
        : view === "work"
          ? works.map((p) => ({ key: p.id, label: p.name, value: seen.includes(p.id) ? "Seen" : undefined, go: () => onWork(p) }))
          : view === "options"
            ? [
                { key: "sound", label: "Sound", value: audio.muted ? "Off" : "On", go: () => audio.setMuted(!audio.muted), turn: () => audio.setMuted(!audio.muted) },
                { key: "vol", label: "Volume", bar: audio.volume, turn: (d) => { audio.setVolume(Math.round((audio.volume + d * 0.1) * 10) / 10); audio.sfx("move"); } },
                { key: "music", label: "Music", value: audio.playing ? "On" : "Off", go: () => audio.setPlaying(!audio.playing), turn: () => audio.setPlaying(!audio.playing) },
                { key: "day", label: "Time", value: day ? "Day" : "Night", go: onDay, turn: onDay },
                { key: "suit", label: "Clothes", value: suit === "spider" ? "Spider-Man" : "Street", go: onSuit, turn: onSuit },
              ]
            : [];

  const move = (d: 1 | -1) => {
    if (view === "chat") return list.current?.scrollBy({ top: d * 70, behavior: "smooth" });
    audio.sfx("move");
    setSel((s) => (s + d + rows.length) % rows.length);
  };
  const a = () => {
    const r = rows[sel];
    if (r?.go) {
      if (view !== "home") audio.sfx("select");
      r.go();
    } else if (r?.dim) audio.sfx("back");
  };
  const press = (b: string) => {
    if (b === "up") move(-1);
    else if (b === "down") move(1);
    else if (b === "left") rows[sel]?.turn?.(-1);
    else if (b === "right") rows[sel]?.turn?.(1);
    else if (b === "a") a();
    else if (b === "b") back();
  };
  const latest = useRef(press);
  useEffect(() => {
    latest.current = press;
  });

  useEffect(() => {
    const KEYS: Record<string, string> = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Enter: "a", Space: "a", KeyE: "a", Backspace: "b", KeyB: "b" };
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest?.("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = KEYS[e.code];
      if (!k || ((e.code === "Enter" || e.code === "Space") && t.closest?.("button, a") && !t.closest(".gb__screen"))) return;
      e.preventDefault();
      setDown(k);
      latest.current(k);
    };
    const off = () => setDown("");
    window.addEventListener("keydown", on);
    window.addEventListener("keyup", off);
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener("keyup", off);
    };
  }, []);

  useEffect(() => {
    list.current?.querySelector(".is-sel")?.scrollIntoView({ block: "nearest" });
  }, [sel, view]);
  useEffect(() => {
    if (view === "chat" && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [msgs, view]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    audio.sfx("select");
    void ask(draft);
    setDraft("");
  };
  const key = (b: string, cls: string, label: string, text = "") => (
    <button type="button" className={`${cls} ${down === b ? "is-down" : ""}`} onClick={() => press(b)} aria-label={label}>{text}</button>
  );
  const playing = audio.playing && !audio.muted ? audio.song : null;

  return (
    <Modal label="Game Boy" kind="boy" onClose={onClose}>
      <div className="gb">
        <div className="gb__glass">
          <div className="gb__screen" data-first tabIndex={-1}>
            <header>
              <h2>{TITLE[view]}</h2>
              {playing && <p><span className="gb__eq" aria-hidden="true"><i /><i /><i /></span>{songTitle(playing)}</p>}
            </header>
            {view === "chat" ? (
              <>
                <div className="gb__chat" ref={list} aria-live="polite">
                  {msgs.map((m, i) => <p key={i} className={`is-${m.role}`}>{m.content ? words(m.content) : <span className="gb__dots" aria-label="Thinking"><i /><i /><i /></span>}</p>)}
                  {!busy && (
                    <div className="gb__asks">
                      {(msgs.length > 1 ? next : ASK).map((q) => <button key={q} type="button" onClick={() => { audio.sfx("select"); void ask(q); }}>{q}</button>)}
                    </div>
                  )}
                </div>
                <form className="gb__form" onSubmit={send}>
                  <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask anything" aria-label="Ask Shotsu" maxLength={300} enterKeyHint="send" />
                  <button type="submit" disabled={busy || !draft.trim()} aria-label="Send"><Icon name="play" size={14} /></button>
                </form>
              </>
            ) : (
              <div className="gb__rows" ref={list}>
                {rows.map((r, i) => (
                  <button
                    key={r.key} type="button" tabIndex={-1} className={`gb__row ${i === sel ? "is-sel" : ""} ${r.dim ? "is-dim" : ""}`}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setSel(i)}
                    onClick={(e) => {
                      setSel(i);
                      if (r.bar !== undefined) {
                        const b = e.currentTarget.querySelector(".gb__bar")!.getBoundingClientRect();
                        if (e.clientX) audio.setVolume(Math.round(((e.clientX - b.left) / b.width) * 10) / 10);
                        audio.sfx("move");
                      } else if (r.go) { if (view !== "home") audio.sfx("select"); r.go(); }
                    }}
                  >
                    <span>{r.label}</span>
                    {r.bar !== undefined ? <span className="gb__bar" aria-label={`${Math.round(r.bar * 100)} percent`}>{Array.from({ length: 10 }, (_, k) => <i key={k} className={k < Math.round(r.bar! * 10) ? "is-full" : ""} />)}</span>
                      : r.on ? <span className="gb__eq" aria-label="Playing"><i /><i /><i /></span>
                      : r.value ? <small>{r.value}</small> : null}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <p className="gb__name" aria-hidden="true">GAME BOY</p>
        <div className="gb__keys">
          <div className="gb__pad">
            {key("up", "gb__up", "Up")}{key("left", "gb__left", "Left")}<i aria-hidden="true" />{key("right", "gb__right", "Right")}{key("down", "gb__down", "Down")}
          </div>
          <div className="gb__ab">{key("b", "gb__b", "Back", "B")}{key("a", "gb__a", "Choose", "A")}</div>
        </div>
        <div className="gb__foot" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <button type="button" className="cty-x" onClick={onClose} aria-label="Put the Game Boy away"><Icon name="close" size={16} /></button>
      </div>
    </Modal>
  );
}
