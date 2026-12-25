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
  /* where the camera is when it is seen like that, if not at the start */
  from?: number;
  /* stands in front of the mist that fills the valley, its foot lost in it */
  over?: boolean;
};

const T = 1000;
export const LAYERS: Layer[] = [
  { id: "peak", src: "peak", x: 0, y: 0.28, tall: 0.62, wide: 2400 / T, z: 4.6, mist: 0.62, mistAt: 0.76 },
  { id: "hills", src: "hills", x: 0, y: 0.6, tall: 0.46, wide: 2440 / T, z: 2.3, mist: 0.4, mistAt: 0.86 },
  { id: "wood", src: "wood", x: 0, y: 0.7, tall: 0.46, wide: 2440 / T, z: 1.32 },
  { id: "left", src: "pines-left", x: 0.36, y: 0.1, tall: 0.98, wide: 0.802, z: 0.5, edge: -1 },
  { id: "right", src: "pines-right", x: 0.36, y: 0.1, tall: 0.98, wide: 0.802, z: 0.5, edge: 1 },
  /* the tops of a few pines in the mist round the ledge */
  { id: "pine-a", src: "pines-left", x: 0.20, y: 0.60, tall: 0.66, wide: 0.54, z: 2.2, edge: -1, from: 1.02, over: true },
  { id: "pine-b", src: "pines-right", x: 0.17, y: 0.64, tall: 0.60, wide: 0.491, z: 2.7, edge: 1, from: 1.02, over: true },
];

/* The rest of the way up is made of these. They are fetched later: the trail
   once the page is quiet, the summit once the trail has been reached. */
export const TRAIL = ["trail-1", "trail-2", "trail-3", "tent"];
export const SUMMIT = ["summit", "person"];

/* the height of the eye's own level on the screen */
export const LEVEL = 0.66;
