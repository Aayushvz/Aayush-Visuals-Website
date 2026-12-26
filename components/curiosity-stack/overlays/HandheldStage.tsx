"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GAMES_ARCHIVE } from "@/data/curiosity-stack";
import { useBlip } from "./useBlip";
import { LCD_H, LCD_W, PixelScreen, drawMenu, drawPage, menuRows, pageLines } from "./pixelScreen";

/*
  The desktop scene for the games box: one handheld, and nothing else.

  The shell and each button are rendered objects (scripts/stage-objects);
  the screen is a real pixel display. The D-pad moves the cursor, A or
  START opens a game, B goes back. Arrow keys, Enter and Backspace do the
  same while the scene is in front of you.
*/

type Key = "up" | "down" | "left" | "right" | "a" | "b" | "start" | "select";

/* the shell as modelled, in centimetres from its middle; the picture is
   11.4 x 17.6 with the shell a little above its centre */
const box = (x: number, y: number, w: number, h: number): React.CSSProperties => ({
  left: `${((x - w / 2 + 5.7) / 11.4) * 100}%`,
  top: `${((8.25 - y - h / 2) / 17.6) * 100}%`,
  width: `${(w / 11.4) * 100}%`,
  height: `${(h / 17.6) * 100}%`,
});

export default function HandheldStage() {
  const games = GAMES_ARCHIVE.games;
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const screen = useRef<PixelScreen | null>(null);
  const [cursor, setCursor] = useState(0);
  const [openGame, setOpenGame] = useState<number | null>(null);
  const [scroll, setScroll] = useState(0);
  const [down, setDown] = useState<Key | null>(null);
  const maxScroll = useRef(0);
  const blip = useBlip();

  const rows = useMemo(() => menuRows(games.map((g) => g.short ?? g.title)), [games]);
  const g = openGame === null ? null : games[openGame];

  useEffect(() => {
    if (!canvas.current) return;
    screen.current ??= new PixelScreen(canvas.current);
    if (g) maxScroll.current = drawPage(screen.current, pageLines(g.title, g.year, g.designTakeaway), scroll);
    else drawMenu(screen.current, rows, cursor);
  }, [g, rows, cursor, scroll]);

  const press = useCallback(
    (k: Key) => {
      setDown(k);
      window.setTimeout(() => setDown((d) => (d === k ? null : d)), 130);
      const n = games.length;
      const show = (x: number | null) => {
        setScroll(0);
        setOpenGame(x);
      };
      if (openGame === null) {
        if (k === "up" || k === "left") { blip(330); setCursor((c) => (c - 1 + n) % n); }
        else if (k === "down" || k === "right" || k === "select") { blip(392); setCursor((c) => (c + 1) % n); }
        else if (k === "a" || k === "start") { blip(784, 0.09); show(cursor); }
        else blip(196, 0.05);
      } else if (k === "up") { blip(330); setScroll((s) => Math.max(0, s - 1)); }
      else if (k === "down") { blip(392); setScroll((s) => Math.min(maxScroll.current, s + 1)); }
      else if (k === "left" || k === "right") {
        blip(k === "left" ? 330 : 392);
        const x = (openGame + (k === "left" ? -1 : 1) + n) % n;
        show(x);
        setCursor(x);
      } else if (k === "b") { blip(262, 0.09); show(null); }
      else blip(196, 0.05);
    },
    [blip, cursor, games.length, openGame]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      /* only while the console's scene has the focus, or nothing does:
         arrows on a focused box still turn the box */
      const inside = !t || t === document.body || !!t.closest(".stagePanel, .csoSheet");
      if (!inside || (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
      const map: Record<string, Key> = {
        ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
        Enter: "a", z: "a", x: "b", Backspace: "b",
      };
      const k = map[e.key];
      if (!k) return;
      /* Enter on a real button does that button's own thing */
      if (k === "a" && t && t.closest("a, button")) return;
      e.preventDefault();
      press(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  /* tapping a name on the screen moves to it, tapping it again opens it */
  const touch = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (g) return;
    const r = e.currentTarget.getBoundingClientRect();
    const y = ((e.clientY - r.top) / r.height) * LCD_H;
    const n = rows.findIndex((q) => y >= q.y - 4 && y < q.y + q.h + 4);
    if (n < 0) return;
    if (n === cursor) press("a");
    else { blip(392); setCursor(n); }
  };

  const btn = (k: Key, label: string) => ({
    type: "button" as const,
    "aria-label": label,
    onClick: () => press(k),
  });
  const lit = (...k: Key[]) => (down && k.includes(down) ? down : undefined);

  return (
    <div className="hhScene">
      <div className="hh">
        <img className="hh__body" src="/stack/gb-body.webp" width={889} height={1373} alt="" draggable={false} />

        <div className="hh__lcd" style={box(0.1, 3.2, 5.4, 4.86)}>
          <canvas ref={canvas} width={LCD_W} height={LCD_H} onClick={touch} data-cursor={g ? undefined : ""} aria-hidden="true" />
        </div>
        <span className="hh__glass" style={box(0, 3.3, 7.7, 6.4)} aria-hidden="true" />
        <span className="hh__lamp" style={box(-3.22, 4.1, 0.24, 0.24)} aria-hidden="true" />

        <p className="srOnly" aria-live="polite">
          {g ? `${g.title}. ${g.designTakeaway}` : games[cursor].title}
        </p>

        <div className="hh__dpad" style={box(-2.55, -2.35, 2.8, 2.8)} data-down={lit("up", "down", "left", "right")} role="group" aria-label="Direction pad">
          <img src="/stack/gb-dpad.webp" alt="" draggable={false} />
          <button className="is-u" {...btn("up", "Up")} />
          <button className="is-l" {...btn("left", "Left")} />
          <button className="is-r" {...btn("right", "Right")} />
          <button className="is-d" {...btn("down", "Down")} />
        </div>
        <button className="hh__btn" style={box(1.42, -2.5, 1.4, 1.4)} data-down={lit("b")} {...btn("b", "B, back")}>
          <img src="/stack/gb-button.webp" alt="" draggable={false} />
        </button>
        <button className="hh__btn" style={box(3.02, -1.75, 1.4, 1.4)} data-down={lit("a")} {...btn("a", "A, open")}>
          <img src="/stack/gb-button.webp" alt="" draggable={false} />
        </button>
        <button className="hh__btn hh__btn--sys" style={box(-1.05, -5.05, 1.3, 0.52)} data-down={lit("select")} {...btn("select", "Select, next game")}>
          <img src="/stack/gb-pill.webp" alt="" draggable={false} />
        </button>
        <button className="hh__btn hh__btn--sys" style={box(0.62, -5.05, 1.3, 0.52)} data-down={lit("start")} {...btn("start", "Start, open game")}>
          <img src="/stack/gb-pill.webp" alt="" draggable={false} />
        </button>
      </div>
    </div>
  );
}
