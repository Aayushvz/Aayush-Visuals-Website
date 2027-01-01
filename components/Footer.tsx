"use client";

import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { BRAND_NAME, EMAIL, PERSON_NAME } from "@/lib/site";
import PageLink from "./PageLink";
import { dayStrip, spoken } from "./footer/clock";
import useLake from "./footer/useLake";
import "./footer/footer.css";

/*
  The footer: a lake at the foot of the mountain the Journey page climbs, with
  the name standing in the wood on its far shore.

  The light over it is that of the hour it is in India, where the messages from
  the section above are read. The hour can be moved, with the slider or by
  pulling the sky sideways, and the whole view follows (./footer/lake.ts). A
  plain picture of it at dawn is there from the start, and stays where the live
  one cannot be drawn.
*/

const PAGES = [
  [
    { label: "Home", href: "/" },
    { label: "Journey", href: "/about" },
    { label: "Projects", href: "/work" },
    { label: "Experiments", href: "/playground" },
  ],
  [
    { label: "Hire me", href: "/hire" },
    { label: "Articles", href: "/articles" },
    { label: "Contact", href: "/contact" },
  ],
];
const ELSEWHERE = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aayushvz" },
  { label: "Behance", href: "https://www.behance.net/AAYUSHVISUALS" },
  { label: "Instagram", href: "https://www.instagram.com/aayush.visuals" },
  { label: "GitHub", href: "https://github.com/Aayushvz" },
];

const STRIP = { "--day": dayStrip() } as CSSProperties;

export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const { hour, own, state, pick, back, lake } = useLake(root);
  const [clock, half] = spoken(hour);
  const minute = Math.floor((((hour % 24) + 24) % 24) * 60 + 1e-6);

  /* the sky, pulled sideways: once across it is half a day */
  const pull = useRef<{ x: number; hour: number; id: number } | null>(null);
  const wet = useRef({ x: 0, y: 0, at: 0 });
  const where = (e: PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height, wide: box.width };
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    const p = where(e);
    lake.current?.touch(p.x, p.y, 1.5);
    if (e.button || state !== "live" || (e.target as Element).closest("a, button, input")) return;
    pull.current = { x: e.clientX, hour, id: e.pointerId };
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const p = where(e);
    if (e.pointerType === "mouse") lake.current?.lean(p.x * 2 - 1);
    const held = pull.current;
    if (held && held.id === e.pointerId && Math.abs(e.clientX - held.x) > 6) {
      if (!root.current!.hasPointerCapture(e.pointerId)) root.current!.setPointerCapture(e.pointerId);
      pick(held.hour + ((e.clientX - held.x) / p.wide) * 12);
    }
    /* a ring for every little way the pointer goes over the water */
    const w = wet.current;
    if (Math.hypot(e.clientX - w.x, e.clientY - w.y) > 46 && e.timeStamp - w.at > 90) {
      wet.current = { x: e.clientX, y: e.clientY, at: e.timeStamp };
      lake.current?.touch(p.x, p.y, 0.55);
    }
  };
  const drop = () => { pull.current = null; };

  /* the arrows go a quarter of an hour at a time, not a minute */
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    const by = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25, PageUp: 2, PageDown: -2 }[e.key];
    if (!by) return;
    e.preventDefault();
    pick(hour + by);
  };

  return (
    <footer
      ref={root}
      className="footer lakeFooter"
      data-lake={state || undefined}
      data-night={hour % 24 < 5.9 || hour % 24 > 18.1 || undefined}
      suppressHydrationWarning
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      <div className="lakeFooter__view" aria-hidden>
        <canvas />
      </div>
      <p className="srOnly">{BRAND_NAME}</p>

      <div className="lakeFooter__deck">
        <div className="lakeFooter__clock">
          <p className="lakeFooter__time">
            {clock}
            <span>{half}</span>
          </p>
          <p className="lakeFooter__say">
            {own ? "The lake at another hour." : "My time, in India."}
            {own ? (
              <button type="button" onClick={back}>
                Back to now
              </button>
            ) : state !== "plain" ? (
              <span>Drag to change the light.</span>
            ) : null}
          </p>
          {state !== "plain" ? (
            <input
              type="range"
              min={0}
              max={1439}
              value={minute}
              style={STRIP}
              aria-label="Hour of the day over the lake"
              aria-valuetext={`${clock} ${half}`}
              onChange={(e) => pick(Number(e.target.value) / 60)}
              onKeyDown={keys}
            />
          ) : null}
        </div>

        <nav className="lakeFooter__links" aria-label="Footer">
          {PAGES.map((group) => (
            <ul key={group[0].href}>
              {group.map((l) => (
                <li key={l.href}>
                  <PageLink href={l.href}>{l.label}</PageLink>
                </li>
              ))}
            </ul>
          ))}
          <ul>
            {ELSEWHERE.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noreferrer">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <p className="lakeFooter__sign">
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <span>
            &copy; {new Date().getFullYear()} {PERSON_NAME}
          </span>
        </p>
      </div>
    </footer>
  );
}
