/*
  The colours of each hour of the climb. The pictures of the mountains are
  light and shape only (scripts/climb-art); these are what they are lit with.
  Mixed by lightness, strength and hue, so no change goes through grey.
*/
import { toLch, toRgb } from "../journey/colours.ts";

/* the sky at the top and at the horizon, the air, what the sun lights and
   what it does not, and how much of the mist is lit */
export type Hour = { top: string; low: string; air: string; lit: string; shade: string };

export const HOURS = {
  sunrise: { top: "#5a54c4", low: "#ffb296", air: "#e89eb2", lit: "#ffcfb0", shade: "#8482d6" },
  early: { top: "#8ea2e8", low: "#ffdcb8", air: "#fbd3c4", lit: "#ffe9d0", shade: "#9aa4e2" },
  morning: { top: "#dfe3ee", low: "#f5f2ec", air: "#f5f2ec", lit: "#fff6ea", shade: "#b9bfd6" },
  /* the mist thinning: nearly white, on its way from cream to blue */
  clear: { top: "#a9c6ec", low: "#eef3f7", air: "#f0f3f6", lit: "#fff9ef", shade: "#9fb0d6" },
  midday: { top: "#5f9ae8", low: "#d6eaf8", air: "#c3dbf0", lit: "#f6ecdb", shade: "#7594d4" },
  cloud: { top: "#f8c6ba", low: "#f8c6ba", air: "#f8c6ba", lit: "#fff1ea", shade: "#d79aa0" },
  /* the sky of the last card of the journey, as sky.ts mixes it */
  today: { top: "#a78bf6", low: "#efe8fe", air: "#dac9fc", lit: "#fcfbff", shade: "#6d28d9" },
  sunset: { top: "#5a4bb4", low: "#ffa271", air: "#d69ac4", lit: "#ffd9ae", shade: "#6a4fb0" },
  dusk: { top: "#14122b", low: "#4a3168", air: "#2b2340", lit: "#8d6f9e", shade: "#1d1838" },
} satisfies Record<string, Hour>;

export type HourName = keyof typeof HOURS;
export type Light = Record<keyof Hour, number[]>;

const PARTS = ["top", "low", "air", "lit", "shade"] as const;
const LCH = Object.fromEntries(
  Object.entries(HOURS).map(([name, h]) => [name, Object.fromEntries(PARTS.map((p) => [p, toLch(h[p])]))])
) as Record<HourName, Record<keyof Hour, [number, number, number]>>;

/* the light between two hours, every part as three shares of 1 */
export function light(from: HourName, to: HourName, f: number): Light {
  const out = {} as Light;
  for (const p of PARTS) {
    const a = LCH[from][p];
    const b = LCH[to][p];
    const turn = b[2] - a[2];
    out[p] = toRgb([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (turn - Math.round(turn)) * f]).map((v) => v / 255);
  }
  return out;
}
