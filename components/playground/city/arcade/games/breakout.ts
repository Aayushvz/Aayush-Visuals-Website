/*
  Breakout, as rules only.

  The one number that matters here is the speed cap. The ball moves by a
  velocity each fixed step, and if that step can carry it further than a
  brick is tall, it crosses the wall without ever overlapping a brick —
  the ball passes straight through and the player is robbed. Everything
  below is arranged so that cannot happen, and a test asserts it across
  twelve hundred steps.
*/

export type Brick = {
  x: number;
  y: number;
  w: number;
  h: number;
  hit: boolean;
  row: number;
};

export type BreakoutState = {
  w: number;
  h: number;
  ball: { x: number; y: number; vx: number; vy: number };
  paddle: { x: number; w: number; y: number };
  bricks: Brick[];
  lives: number;
  score: number;
  round: number;
  over: boolean;
  launched: boolean;
};

export const FIELD_W = 240;
export const FIELD_H = 180;
export const BRICK_H = 8;

const BRICK_W = 26;
const COLS = 8;
const ROWS = 5;
const WALL_TOP = 26;
const GAP = 2;

const PADDLE_W = 42;
const PADDLE_Y = FIELD_H - 10;
const BALL_R = 2;

/*
  Speed is capped below BRICK_H so a single step can never skip a brick.
  The cap is on the resultant, not on each axis, which is why it is
  applied after the round multiplier rather than baked into it.
*/
const MAX_SPEED = BRICK_H - 0.75;
const BASE_SPEED = 2.6;

const speedFor = (round: number) =>
  Math.min(MAX_SPEED, BASE_SPEED + (round - 1) * 0.45);

function buildWall(): Brick[] {
  const bricks: Brick[] = [];
  const left = (FIELD_W - (COLS * BRICK_W + (COLS - 1) * GAP)) / 2;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      bricks.push({
        x: left + col * (BRICK_W + GAP),
        y: WALL_TOP + row * (BRICK_H + GAP),
        w: BRICK_W,
        h: BRICK_H,
        hit: false,
        row,
      });
    }
  }
  return bricks;
}

export function createBreakout(): BreakoutState {
  return {
    w: FIELD_W,
    h: FIELD_H,
    ball: { x: FIELD_W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0 },
    paddle: { x: FIELD_W / 2, w: PADDLE_W, y: PADDLE_Y },
    bricks: buildWall(),
    lives: 3,
    score: 0,
    round: 1,
    over: false,
    launched: false,
  };
}

export function launch(s: BreakoutState): BreakoutState {
  if (s.launched || s.over) return s;
  const speed = speedFor(s.round);
  /* always upward, leaning slightly right, so the opening is never a
     vertical bounce that plays itself */
  return {
    ...s,
    launched: true,
    ball: { ...s.ball, vx: speed * 0.55, vy: -speed },
  };
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

export function stepBreakout(s: BreakoutState, paddleX: number): BreakoutState {
  if (s.over) return s;

  const half = s.paddle.w / 2;
  const px = clamp(paddleX, half, s.w - half);
  const paddle = { ...s.paddle, x: px };

  /* before launch the ball rides the paddle */
  if (!s.launched) {
    return {
      ...s,
      paddle,
      ball: { ...s.ball, x: px, y: paddle.y - BALL_R - 1, vx: 0, vy: 0 },
    };
  }

  let { x, y, vx, vy } = s.ball;
  x += vx;
  y += vy;

  /* side walls */
  if (x <= BALL_R) {
    x = BALL_R;
    vx = Math.abs(vx);
  } else if (x >= s.w - BALL_R) {
    x = s.w - BALL_R;
    vx = -Math.abs(vx);
  }

  /* ceiling */
  if (y <= BALL_R) {
    y = BALL_R;
    vy = Math.abs(vy);
  }

  /* bricks: at most one per step, which is what keeps score honest */
  let score = s.score;
  let bricks = s.bricks;
  const hitIndex = bricks.findIndex(
    (b) =>
      !b.hit &&
      x + BALL_R > b.x &&
      x - BALL_R < b.x + b.w &&
      y + BALL_R > b.y &&
      y - BALL_R < b.y + b.h
  );

  if (hitIndex >= 0) {
    const b = bricks[hitIndex];
    bricks = bricks.map((other, i) =>
      i === hitIndex ? { ...other, hit: true } : other
    );
    score += 1;

    /*
      Bounce off the shallower axis of overlap: hitting a brick's side
      should reverse x, hitting its face should reverse y. Comparing the
      two penetration depths is what tells them apart.
    */
    const depthX = Math.min(x + BALL_R - b.x, b.x + b.w - (x - BALL_R));
    const depthY = Math.min(y + BALL_R - b.y, b.y + b.h - (y - BALL_R));
    if (depthX < depthY) {
      vx = -vx;
      x += vx > 0 ? depthX : -depthX;
    } else {
      vy = -vy;
      y += vy > 0 ? depthY : -depthY;
    }
  }

  /* paddle */
  if (
    vy > 0 &&
    y + BALL_R >= paddle.y &&
    y - BALL_R <= paddle.y + 3 &&
    x >= px - half &&
    x <= px + half
  ) {
    const offset = (x - px) / half; // -1 at the left tip, 1 at the right
    const speed = speedFor(s.round);
    const angle = offset * 1.05; // radians from vertical
    vx = Math.sin(angle) * speed;
    vy = -Math.abs(Math.cos(angle) * speed);
    y = paddle.y - BALL_R;
  }

  /* cleared the wall */
  let round = s.round;
  if (bricks.every((b) => b.hit)) {
    round += 1;
    bricks = buildWall();
    const speed = speedFor(round);
    const mag = Math.hypot(vx, vy) || speed;
    vx = (vx / mag) * speed;
    vy = (vy / mag) * speed;
  }

  /* lost it */
  if (y - BALL_R > s.h) {
    const lives = s.lives - 1;
    if (lives <= 0) {
      return { ...s, paddle, bricks, score, round, lives: 0, over: true };
    }
    return {
      ...s,
      paddle,
      bricks,
      score,
      round,
      lives,
      launched: false,
      ball: { x: px, y: paddle.y - BALL_R - 1, vx: 0, vy: 0 },
    };
  }

  return { ...s, paddle, bricks, score, round, ball: { x, y, vx, vy } };
}
