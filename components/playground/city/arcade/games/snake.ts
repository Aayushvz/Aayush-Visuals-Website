/*
  Snake, as rules only.

  No canvas, no DOM, no Math.random: randomness arrives as an injected
  generator, which is what lets a test replay one exact game and assert
  that a pellet never lands under the body across six hundred moves.

  Every function returns a new state rather than mutating the one it was
  given, so the renderer can hold a frame without it changing underneath.
*/

export type Dir = "up" | "down" | "left" | "right";
export type Cell = { x: number; y: number };

export type SnakeState = {
  w: number;
  h: number;
  /** head first */
  body: Cell[];
  dir: Dir;
  pellet: Cell;
  score: number;
  over: boolean;
  /** how many ticks pass between moves — lower is faster */
  ticksPerMove: number;
  tick: number;
};

export const GRID_W = 24;
export const GRID_H = 18;

const START_CADENCE = 8;
const MIN_CADENCE = 3;
/** one step faster for every five pellets */
const PELLETS_PER_SPEEDUP = 5;

const STEPS: Record<Dir, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const cadenceFor = (score: number) =>
  Math.max(MIN_CADENCE, START_CADENCE - Math.floor(score / PELLETS_PER_SPEEDUP));

const occupies = (body: Cell[], c: Cell) =>
  body.some((b) => b.x === c.x && b.y === c.y);

/** a free cell for the next pellet, chosen without ever landing on the snake */
function placePellet(body: Cell[], w: number, h: number, rng: () => number): Cell {
  /*
    Rejection sampling is fine while the board is mostly empty, but a
    long snake makes it unbounded — so after a bounded number of tries
    we fall back to scanning for the first free cell. The game stays
    correct even when the board is nearly full.
  */
  for (let i = 0; i < 200; i++) {
    const c = {
      x: Math.floor(rng() * w),
      y: Math.floor(rng() * h),
    };
    if (!occupies(body, c)) return c;
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!occupies(body, { x, y })) return { x, y };
    }
  }

  /* the board is full, which means the player has won it entirely */
  return { x: body[0].x, y: body[0].y };
}

export function createSnake(
  rng: () => number,
  w = GRID_W,
  h = GRID_H
): SnakeState {
  const cy = Math.floor(h / 2);
  const body: Cell[] = [
    { x: 4, y: cy },
    { x: 3, y: cy },
    { x: 2, y: cy },
  ];

  return {
    w,
    h,
    body,
    dir: "right",
    pellet: placePellet(body, w, h, rng),
    score: 0,
    over: false,
    ticksPerMove: START_CADENCE,
    tick: 0,
  };
}

/**
 * Point the snake somewhere new. A reversal straight into its own neck
 * is ignored rather than ending the run — pressing left while travelling
 * right is a slip, not a decision, and killing the player for it feels
 * like a bug to them.
 */
export function turn(s: SnakeState, dir: Dir): SnakeState {
  if (s.over) return s;
  if (s.body.length > 1) {
    const step = STEPS[dir];
    const neck = s.body[1];
    const head = s.body[0];
    if (head.x + step.x === neck.x && head.y + step.y === neck.y) return s;
  }
  return { ...s, dir };
}

export function stepSnake(s: SnakeState, rng: () => number): SnakeState {
  if (s.over) return s;

  const tick = s.tick + 1;
  if (tick < s.ticksPerMove) return { ...s, tick };

  const step = STEPS[s.dir];
  const head: Cell = { x: s.body[0].x + step.x, y: s.body[0].y + step.y };

  if (head.x < 0 || head.y < 0 || head.x >= s.w || head.y >= s.h) {
    return { ...s, tick: 0, over: true };
  }

  const ate = head.x === s.pellet.x && head.y === s.pellet.y;

  /*
    The tail cell is vacated on this same move, so running into where
    the tail *was* is legal — except while eating, when the tail stays
    put and the cell is genuinely occupied.
  */
  const survives = ate ? s.body : s.body.slice(0, -1);
  if (occupies(survives, head)) {
    return { ...s, tick: 0, over: true };
  }

  const body = [head, ...survives];
  const score = ate ? s.score + 1 : s.score;

  return {
    ...s,
    body,
    score,
    tick: 0,
    ticksPerMove: cadenceFor(score),
    pellet: ate ? placePellet(body, s.w, s.h, rng) : s.pellet,
  };
}
