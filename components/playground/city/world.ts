/*
  The city as data.

  Everything about where things stand comes from world-data.json, written by
  scripts/city-art/build.py together with the pictures, so the art, the
  collisions and the doors can never disagree. This file unpacks it and adds
  what the artist's script has no business knowing: what each door opens, and
  what people say.
*/
import raw from "./world-data.json" with { type: "json" };

export type DistrictId =
  | "garden" | "oldtown" | "yard" | "sports" | "square" | "festival" | "seaside" | "neon" | "downtown";

export type Pt = [number, number];
export type District = { id: DistrictId; name: string; x0: number; y0: number; x1: number; y1: number };
/** left, right, top, bottom */
export type Area = [x0: number, x1: number, y0: number, y1: number];
export type Frame = [x: number, y: number, w: number, h: number, ax: number, ay: number];

type Raw = {
  w: number; h: number; atlas: Pt; spawn: Pt; cell: number; solid: string; surface: string[];
  districts: District[];
  places: { id: string; x: number; y: number; area: Area }[];
  tapes: Pt[];
  folk: { id: string; style: number; x: number; y: number; face: number }[];
  lanes: { loop: boolean; p: Pt[] }[];
  strolls: Pt[][];
  poles: Pt[]; strings: Pt[];
  lights: [x: number, y: number, z: number, colour: number, radius: number, strength: number][];
  items: (string | number)[][];
  sway: string[];
  frames: Record<string, Frame>;
};
const data = raw as unknown as Raw;

export const { w: MAP_W, h: MAP_H, cell: CELL, districts: DISTRICTS, frames: FRAMES } = data;
export const SPAWN = { x: data.spawn[0], y: data.spawn[1] };
export const ATLAS = { w: data.atlas[0], h: data.atlas[1] };
export const LANES = data.lanes;
export const STROLLS = data.strolls;
export const POLES = data.poles;
export const STRINGS = data.strings;
export const LIGHTS = data.lights;
export const TAPES = data.tapes;

const swaying = new Set(data.sway);
export type Item = { name: string; x: number; y: number; sort: number; sway: boolean };
export const ITEMS: Item[] = data.items.map(([name, x, y, sort]) => ({
  name: name as string,
  x: x as number,
  y: y as number,
  sort: (y as number) + ((sort as number) ?? 0),
  sway: swaying.has(name as string),
}));

/* ── what you can walk on ─────────────────────────────────────────── */

export const GRID_W = MAP_W / CELL;
export const GRID_H = MAP_H / CELL;
const bits = Uint8Array.from(atob(data.solid), (c) => c.charCodeAt(0));
export const SOLID = new Uint8Array(GRID_W * GRID_H);
for (let i = 0; i < SOLID.length; i++) SOLID[i] = (bits[i >> 3] >> (7 - (i & 7))) & 1;

export const solidCell = (cx: number, cy: number) =>
  cx < 0 || cy < 0 || cx >= GRID_W || cy >= GRID_H || SOLID[cy * GRID_W + cx] === 1;

/** half the width of a pair of feet */
export const FOOT = 7;
/** can someone stand here? checked at the four corners of their feet */
export const canStand = (x: number, y: number) =>
  !solidCell(Math.floor((x - FOOT) / CELL), Math.floor((y - 5) / CELL)) &&
  !solidCell(Math.floor((x + FOOT) / CELL), Math.floor((y - 5) / CELL)) &&
  !solidCell(Math.floor((x - FOOT) / CELL), Math.floor((y + 2) / CELL)) &&
  !solidCell(Math.floor((x + FOOT) / CELL), Math.floor((y + 2) / CELL));

export type Surface = "stone" | "grass" | "sand" | "wood" | "dirt";
const SURFACES: Surface[] = ["stone", "grass", "sand", "wood", "dirt"];
export const surfaceAt = (x: number, y: number): Surface =>
  SURFACES[Number(data.surface[Math.floor(y / 32)]?.[Math.floor(x / 32)] ?? 0)] ?? "stone";

export const districtAt = (x: number, y: number): District =>
  DISTRICTS.find((d) => x >= d.x0 && x < d.x1 && y >= d.y0 && y < d.y1) ?? DISTRICTS[4];

/** the garden bridge is arched, so people rise as they cross it */
export const liftAt = (x: number, y: number) =>
  Math.abs(x - 300) < 66 && y > 130 && y < 176 ? 15 * (1 - ((x - 300) / 66) ** 2) : 0;

/* ── doors ────────────────────────────────────────────────────────── */

export type GameId = "webline" | "brickfall" | "skyward" | "swing" | "metro" | "undercity" | "golf";
export type Place = {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: "work" | "game";
  district: District;
  /** the ground in front of it: step on and it opens, step off and it closes */
  area: Area;
};

const NAMES: Record<string, { name: string; kind: "work" | "game" }> = {
  pond: { name: "Lotus Pond", kind: "work" },
  invoice: { name: "Invoice Generator", kind: "work" },
  contract: { name: "Contract Generator", kind: "work" },
  cat: { name: "CAT Operator Assistant", kind: "work" },
  dpl: { name: "Design Premier League", kind: "work" },
  "mike-tyson-invitational": { name: "Mike Tyson Invitational", kind: "work" },
  yantra: { name: "Yantra", kind: "work" },
  dropby: { name: "DropBy", kind: "work" },
  golf: { name: "Pocket Golf", kind: "game" },
  webline: { name: "Webline", kind: "game" },
  brickfall: { name: "Brickfall", kind: "game" },
  skyward: { name: "Skyward", kind: "game" },
  metro: { name: "Night Lines", kind: "game" },
  swing: { name: "Swingline", kind: "game" },
  undercity: { name: "Undercity", kind: "game" },
};

export const PLACES: Place[] = data.places.map((p) => ({
  ...p,
  ...NAMES[p.id],
  district: districtAt(p.x, p.y),
}));
/** how far past the edge you can wander before a place lets go of you */
const SLACK = 14;
/** whose ground this is. The one you are already on holds a little wider, so
    walking along an edge cannot flick a panel open and shut. */
export const placeAt = (x: number, y: number, held: Place | null = null): Place | null => {
  const on = (p: Place, by: number) => x > p.area[0] - by && x < p.area[1] + by && y > p.area[2] - by && y < p.area[3] + by;
  return (held && on(held, SLACK) ? held : null) ?? PLACES.find((p) => on(p, 0)) ?? null;
};
export const placeById = (id: string) => PLACES.find((p) => p.id === id);

/* ── people ───────────────────────────────────────────────────────── */

export type Folk = { id: string; style: number; x: number; y: number; face: number; lines: string[] };

const LINES: Record<string, string[]> = {
  guide: [
    "New here? Every district has something behind a door. Tap anywhere and you'll walk there.",
    "In a hurry? Hold Shift, or the run button on a phone. Space throws you down the street.",
    "Press C to change clothes. The street outfit comes with a skateboard.",
    "Someone left nine tapes lying around the city. Find one and the Game Boy plays it.",
  ],
  keeper: ["The frog never misses. Go and sit by the water, you'll see.", "Cross the red bridge slowly. That's the whole trick to it."],
  clerk: ["Invoices on this side of the square, contracts under the clock.", "The numbers never leave the building. Same goes for your browser."],
  foreman: ["Mind the digger. The cab screens are inside, big buttons, made for gloves.", "Rain at three, so we pour at one. The dashboard worked that out."],
  umpire: ["Six balls. Watch the ball, not the bat.", "The pavilion's open if you want to face an over."],
  coach: ["Hands up, chin down. Fight card's inside.", "Ring's free. Nobody wants to go first."],
  vendor: ["The big tent is Yantra. Go on, the lights are better inside.", "Best view in the city is from the top of that wheel."],
  caddie: ["Nine holes. The windmill one is not fair and we know it.", "Aim off the wall. Everyone aims at the flag."],
  player: ["Webline changed. The webs close now, so you can trap things.", "Skyward has a boss every fifth wave. Save a bomb."],
  commuter: ["You can draw the metro yourself down there. Mine ran for eleven days.", "Undercity? Bring a potion. Bring two."],
  cook: ["Sit, sit. It's hot.", "The arcade kids never eat. They say one more round."],
  sailor: ["End of the pier. Something washed up there this morning.", "Calm tonight. Good for the lighthouse."],
};
export const FOLK: Folk[] = data.folk.map((f) => ({ ...f, lines: LINES[f.id] ?? [] }));
