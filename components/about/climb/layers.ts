/*
  The parts of the world, back to front. Places are as seen from the first
  frame, in screen heights: x from the middle of the screen, y from the top;
  z is how far off it stands, in kilometres. The pictures are made by
  scripts/climb-art/build.py, and x, y and tall go with how it cut them.
*/
export type Layer = {
  id: string;
  src: string;
  x: number; y: number; tall: number; wide: number; z: number;
  /* stands at the left or right edge of the screen, however wide that is */
  edge?: -1 | 1;
  /* the mist lying in front of it: how thick, and at what height */
  mist?: number; mistAt?: number;
};

const T = 1000;
export const LAYERS: Layer[] = [
  { id: "peak", src: "peak", x: 0, y: 0.28, tall: 0.62, wide: 2400 / T, z: 4.6, mist: 0.62, mistAt: 0.76 },
  { id: "hills", src: "hills", x: 0, y: 0.6, tall: 0.46, wide: 2440 / T, z: 2.3, mist: 0.4, mistAt: 0.86 },
  { id: "wood", src: "wood", x: 0, y: 0.7, tall: 0.46, wide: 2440 / T, z: 1.32 },
  { id: "left", src: "pines-left", x: 0.36, y: 0.1, tall: 0.98, wide: 0.802, z: 0.5, edge: -1 },
  { id: "right", src: "pines-right", x: 0.36, y: 0.1, tall: 0.98, wide: 0.802, z: 0.5, edge: 1 },
];

/* the height of the eye's own level on the screen */
export const LEVEL = 0.66;
