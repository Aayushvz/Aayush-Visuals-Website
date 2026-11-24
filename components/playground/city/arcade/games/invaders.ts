/*
  Invaders, as rules only.

  The formation moves on a cadence rather than continuously: every
  stepEvery ticks it shifts one column-width sideways, and on touching
  an edge it drops a row and reverses. That is what gives the original
  its menace — the march is a clock, and the clock speeds up as you
  thin the ranks, so the game gets harder precisely as you get closer to
  winning.
*/

export type Enemy = {
  x: number;
  y: number;
  alive: boolean;
  row: number;
};

export type InvadersState = {
  w: number;
  h: number;
  enemies: Enemy[];
  ship: { x: number };
  shot: { x: number; y: number } | null;
  dir: 1 | -1;
  score: number;
  over: boolean;
  won: boolean;
  /** ticks between formation moves — lower is faster */
  stepEvery: number;
  tick: number;
};

export const FIELD_W = 220;
export const FIELD_H = 180;
/** any live enemy at or past this line ends the run */
export const BOTTOM_RAIL = 150;

const COLS = 8;
const ROWS = 4;
const COL_GAP = 22;
const ROW_GAP = 16;
const MARGIN = 18;
const TOP = 20;

const ENEMY_W = 12;
const ENEMY_H = 10;
const SHIP_W = 16;

const MARCH = 6;
const DROP = 8;
const SHOT_SPEED = 4;

const SLOWEST = 30;
const FASTEST = 4;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

/*
  Cadence from the live count: a full formation crawls, the last few
  sprint. Linear between the two, which is close enough to the original
  and far easier to reason about than its real table.
*/
function cadenceFor(aliveCount: number, total: number): number {
  if (aliveCount <= 0) return FASTEST;
  const ratio = aliveCount / total;
  return Math.round(FASTEST + (SLOWEST - FASTEST) * ratio);
}

export function createInvaders(): InvadersState {
  const enemies: Enemy[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      enemies.push({
        x: MARGIN + col * COL_GAP,
        y: TOP + row * ROW_GAP,
        alive: true,
        row,
      });
    }
  }

  return {
    w: FIELD_W,
    h: FIELD_H,
    enemies,
    ship: { x: FIELD_W / 2 },
    shot: null,
    dir: 1,
    score: 0,
    over: false,
    won: false,
    stepEvery: cadenceFor(enemies.length, enemies.length),
    tick: 0,
  };
}

export function stepInvaders(
  s: InvadersState,
  shipX: number,
  firing: boolean
): InvadersState {
  if (s.over || s.won) return s;

  const halfShip = SHIP_W / 2;
  const ship = { x: clamp(shipX, halfShip, s.w - halfShip) };

  const total = s.enemies.length;
  const aliveCount = s.enemies.filter((e) => e.alive).length;

  if (aliveCount === 0) {
    return { ...s, ship, won: true };
  }

  const stepEvery = cadenceFor(aliveCount, total);

  /* ── the shot ── */
  let shot = s.shot;
  if (!shot && firing) {
    shot = { x: ship.x, y: s.h - 16 };
  } else if (shot) {
    shot = { x: shot.x, y: shot.y - SHOT_SPEED };
    if (shot.y < 0) shot = null;
  }

  /* ── impact: at most one enemy per step ── */
  let enemies = s.enemies;
  let score = s.score;
  if (shot) {
    /* bound to a const so the narrowing survives into the closure */
    const live = shot;
    const hitIndex = enemies.findIndex(
      (e) =>
        e.alive &&
        live.x >= e.x - ENEMY_W / 2 &&
        live.x <= e.x + ENEMY_W / 2 &&
        live.y >= e.y - ENEMY_H / 2 &&
        live.y <= e.y + ENEMY_H / 2
    );
    if (hitIndex >= 0) {
      enemies = enemies.map((e, i) => (i === hitIndex ? { ...e, alive: false } : e));
      score += 1;
      shot = null;
    }
  }

  /* ── the march ── */
  let dir = s.dir;
  let tick = s.tick + 1;

  if (tick >= stepEvery) {
    tick = 0;
    const living = enemies.filter((e) => e.alive);
    const leftMost = Math.min(...living.map((e) => e.x));
    const rightMost = Math.max(...living.map((e) => e.x));

    const wouldLeave =
      (dir === 1 && rightMost + MARCH > s.w - MARGIN / 2) ||
      (dir === -1 && leftMost - MARCH < MARGIN / 2);

    if (wouldLeave) {
      dir = (dir === 1 ? -1 : 1) as 1 | -1;
      enemies = enemies.map((e) => ({ ...e, y: e.y + DROP }));
    } else {
      enemies = enemies.map((e) => ({ ...e, x: e.x + MARCH * dir }));
    }
  }

  const breached = enemies.some((e) => e.alive && e.y >= BOTTOM_RAIL);
  const cleared = enemies.every((e) => !e.alive);

  return {
    ...s,
    ship,
    shot,
    enemies,
    score,
    dir,
    tick,
    stepEvery,
    over: breached,
    won: cleared,
  };
}
