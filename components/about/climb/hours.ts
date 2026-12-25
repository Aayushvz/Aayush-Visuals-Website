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
