"use client";

import { useState } from "react";
import Icon from "./icons";
import Modal from "./Modal";
import { DISTRICTS, MAP_H, MAP_W, PLACES, TAPES, type Place } from "./world";

type Props = { at: { x: number; y: number }; seen: string[]; tapes: number; onGo: (p: Place) => void; onClose: () => void };
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;

/* The whole city from above. Choose a door and you are standing at it. */
export default function CityMap({ at, seen, tapes, onGo, onClose }: Props) {
  const [on, setOn] = useState<string | null>(null);
  return (
    <Modal label="City map" kind="map" onClose={onClose}>
      <div className="cmap">
        <header className="cmap__top">
          <h2>Map</h2>
          <p><Icon name="door" size={16} />{seen.length} of {PLACES.length} doors<Icon name="tape" size={16} />{tapes} of {TAPES.length} tapes</p>
          <button type="button" className="cty-x" onClick={onClose} aria-label="Close the map"><Icon name="close" size={16} /></button>
        </header>
        <div className="cmap__sheet">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/playground/city/map.webp" alt="" width={960} height={746} />
          {DISTRICTS.map((d) => (
            <span key={d.id} className="cmap__zone" style={{ left: pct((d.x0 + d.x1) / 2, MAP_W), top: pct(d.y0 + 46, MAP_H) }}>{d.name}</span>
          ))}
          {PLACES.map((p) => (
            <button
              key={p.id} type="button" onClick={() => onGo(p)} onPointerEnter={() => setOn(p.id)} onPointerLeave={() => setOn(null)} onFocus={() => setOn(p.id)}
              className={`cmap__pin cmap__pin--${p.kind} ${seen.includes(p.id) ? "is-seen" : ""} ${on === p.id ? "is-on" : ""}`}
              style={{ left: pct(p.x, MAP_W), top: pct(p.y - 30, MAP_H) }} aria-label={`Go to ${p.name}`}
            >
              <span className={p.x > MAP_W * 0.8 ? "is-left" : ""}>{p.name}</span>
            </button>
          ))}
          <span className="cmap__you" style={{ left: pct(at.x, MAP_W), top: pct(at.y, MAP_H) }} aria-label="You are here" role="img" />
        </div>
        <div className="cmap__list">
          {(["work", "game"] as const).map((k) => (
            <section key={k}>
              <h3 className={`is-${k}`}>{k === "work" ? "Work" : "Games"}</h3>
              <ul>
                {PLACES.filter((p) => p.kind === k).map((p) => (
                  <li key={p.id}>
                    <button type="button" className={on === p.id ? "is-on" : ""} onClick={() => onGo(p)} onPointerEnter={() => setOn(p.id)} onPointerLeave={() => setOn(null)}>
                      <span>{p.name}</span>
                      <small>{p.district.name}</small>
                      {seen.includes(p.id) && <Icon name="check" size={14} />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </Modal>
  );
}
