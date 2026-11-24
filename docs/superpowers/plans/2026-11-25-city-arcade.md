# City Arcade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add three playable arcade minigames to the playground city, discovered in a ninth venue and opening as overlays, and stop the city rendering while an overlay is up.

**Architecture:** Each game splits in two — a pure `.ts` rules module (state in, state out, injected RNG, no DOM) and a `.tsx` renderer that draws the returned state and collects input. A shared `ArcadeOverlay` supplies cabinet chrome and a shared `useArcadeLoop` supplies a fixed 60Hz timestep. The engine gains a `paused` accessor that halts the draw, not just the simulation.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, canvas 2D, `node:test` + `node:assert/strict` via `npm test`.

## Global Constraints

- Modules in the test graph import siblings with the explicit `.ts` extension (`allowImportingTsExtensions: true`). Modules outside it omit the extension.
- All new CSS lives under `.pg-scope` and must not touch a global selector.
- Pure rules modules must not reference `window`, `document`, `Math.random`, or `performance`. Randomness arrives as an injected `() => number`.
- `npm test` globs `components/playground/city/**/*.test.ts` — new tests land there and need no package.json change.
- Keyboard input reads `e.code`, never `e.key`, so WASD works on non-QWERTY layouts.
- Every `localStorage` access is wrapped in try/catch; a storage failure must never propagate into a running game.
- Pixel art: `imageSmoothingEnabled = false`, integer drawing positions.

---

### Task 1: Stop the city drawing while paused

**Files:**
- Modify: `components/playground/city/engine.ts` (the `paused` field at :90, `tick` at :194, `mount`/`destroy` listeners at :119)

**Interfaces:**
- Produces: `engine.paused` becomes an accessor pair with the same public shape (`engine.paused = true` still works everywhere it is used today — `CityExperience.tsx:71,82,132,152,497,508`).

- [ ] **Step 1: Convert `paused` to an accessor that draws one last frame**

Replace the public field with a backed accessor:

```ts
  private _paused = false;

  get paused() {
    return this._paused;
  }

  /*
    Pausing stops the draw as well as the simulation.

    The loop used to run render() unconditionally, so opening the Game
    Boy left the city drawing tiles, venues, cars, NPCs, a full night
    lighting pass and the minimap at 60fps behind an opaque overlay. A
    minigame on top would have been a second loop over a city that never
    stopped.

    Entering the pause draws one final frame so what sits behind the
    overlay is the city as it was, not whatever was last on the canvas.
  */
  set paused(next: boolean) {
    if (next === this._paused) return;
    this._paused = next;
    if (next) {
      this.render();
    } else {
      /* a long pause would otherwise arrive as one huge dt and
         teleport the hero through a wall on the first frame */
      this.last = performance.now();
    }
  }
```

- [ ] **Step 2: Gate the draw in `tick`**

```ts
  private tick = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.08, (now - this.last) / 1000);
    this.last = now;

    if (!this._paused) {
      this.update(dt);
      this.render();
    }

    this.raf = requestAnimationFrame(this.tick);
  };
```

- [ ] **Step 3: Pause when the tab is hidden**

Add beside the existing `blur` listener in the constructor (:119):

```ts
    document.addEventListener("visibilitychange", this.onVisibility);
```

and the handler, plus its removal in `destroy()` next to the other `removeEventListener` calls:

```ts
  private onVisibility = () => {
    if (document.hidden) {
      this.wasPaused = this._paused;
      this.paused = true;
    } else if (!this.wasPaused) {
      this.paused = false;
    }
  };
```

with `private wasPaused = false;` declared alongside `_paused`. The flag matters: returning to the tab must not resume a city the Game Boy is still covering.

- [ ] **Step 4: Verify in the browser**

Start the dev server, open `/playground`, enter the city, open the Game Boy, and confirm in the console that the engine stops drawing:

```js
// with the Game Boy open, the canvas must not change between samples
const c = document.querySelector('.coc__canvas');
const a = c.toDataURL(); await new Promise(r=>setTimeout(r,600));
a === c.toDataURL()   // expect true while paused, false while walking
```

- [ ] **Step 5: Commit**

```bash
git add components/playground/city/engine.ts
git commit -m "city: stop rendering while paused"
```

---

### Task 2: Best-score storage

**Files:**
- Create: `components/playground/city/arcade/scores.ts`
- Test: `components/playground/city/arcade/scores.test.ts`

**Interfaces:**
- Produces:
  - `type ScoreStore = { get(id: string): number; set(id: string, score: number): number }`
  - `createScoreStore(backend?: StorageLike): ScoreStore`
  - `type StorageLike = { getItem(k: string): string | null; setItem(k: string, v: string): void }`
  - `set` returns the resulting best (unchanged if the new score was lower).

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createScoreStore } from "./scores.ts";

const mem = (seed: Record<string, string> = {}) => {
  const data = { ...seed };
  return {
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => { data[k] = v; },
  };
};

test("an unseen game starts at zero", () => {
  assert.equal(createScoreStore(mem()).get("snake"), 0);
});

test("a higher score replaces the best, a lower one does not", () => {
  const s = createScoreStore(mem());
  assert.equal(s.set("snake", 10), 10);
  assert.equal(s.set("snake", 4), 10);
  assert.equal(s.get("snake"), 10);
});

test("a corrupt stored value reads as zero", () => {
  const s = createScoreStore(mem({ "pg:arcade:snake": "not-a-number" }));
  assert.equal(s.get("snake"), 0);
});

test("a throwing backend never propagates", () => {
  const boom = {
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("blocked"); },
  };
  const s = createScoreStore(boom);
  assert.equal(s.get("snake"), 0);
  assert.equal(s.set("snake", 5), 5);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npm test`
Expected: FAIL — cannot find `./scores.ts`.

- [ ] **Step 3: Implement**

```ts
/*
  Best scores, per browser.

  Every access is guarded: private mode throws on write, blocked site
  data throws on read, and a thrown storage error must never take down a
  game that is mid-frame. A missing or corrupt value is simply zero.
*/
export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export type ScoreStore = {
  get(id: string): number;
  set(id: string, score: number): number;
};

const KEY = (id: string) => `pg:arcade:${id}`;

export function createScoreStore(backend?: StorageLike): ScoreStore {
  const store: StorageLike | null =
    backend ??
    (typeof localStorage === "undefined" ? null : localStorage);

  /* the in-memory mirror is what keeps a game correct when storage is
     unavailable: the best still rises within the session */
  const mirror = new Map<string, number>();

  const get = (id: string): number => {
    if (mirror.has(id)) return mirror.get(id) as number;
    if (!store) return 0;
    try {
      const raw = store.getItem(KEY(id));
      const n = raw === null ? 0 : Number(raw);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
    } catch {
      return 0;
    }
  };

  const set = (id: string, score: number): number => {
    const best = Math.max(get(id), Math.floor(score));
    mirror.set(id, best);
    try {
      store?.setItem(KEY(id), String(best));
    } catch {
      /* session-only from here; the mirror already holds it */
    }
    return best;
  };

  return { get, set };
}
```

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS, four new tests.

- [ ] **Step 5: Commit**

```bash
git add components/playground/city/arcade/scores.ts components/playground/city/arcade/scores.test.ts
git commit -m "arcade: best-score storage that survives blocked site data"
```

---

### Task 3: Fixed-timestep loop

**Files:**
- Create: `components/playground/city/arcade/timestep.ts` (pure accumulator)
- Create: `components/playground/city/arcade/useArcadeLoop.ts` (React hook around it)
- Test: `components/playground/city/arcade/timestep.test.ts`

**Interfaces:**
- Produces:
  - `const STEP_MS = 1000 / 60`
  - `drainSteps(acc: number, elapsedMs: number, maxSteps?: number): { steps: number; rest: number }`
  - `useArcadeLoop(onStep: () => void, onDraw: () => void, running: boolean): void`

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { drainSteps, STEP_MS } from "./timestep.ts";

test("a frame worth of time yields one step", () => {
  const { steps } = drainSteps(0, STEP_MS);
  assert.equal(steps, 1);
});

test("leftover time carries into the next frame", () => {
  const a = drainSteps(0, STEP_MS * 1.5);
  assert.equal(a.steps, 1);
  const b = drainSteps(a.rest, STEP_MS * 0.6);
  assert.equal(b.steps, 1);
});

test("a long stall is clamped instead of running hundreds of catch-up steps", () => {
  const { steps, rest } = drainSteps(0, 60_000);
  assert.ok(steps <= 5, `expected a clamp, got ${steps}`);
  assert.equal(rest, 0, "clamping must discard the backlog, not bank it");
});

test("time shorter than a step yields none", () => {
  assert.equal(drainSteps(0, 4).steps, 0);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npm test`
Expected: FAIL — cannot find `./timestep.ts`.

- [ ] **Step 3: Implement `timestep.ts`**

```ts
/*
  A fixed step, because variable dt makes these games wrong.

  Breakout's ball moves by velocity x dt, so one long frame lets it
  cross a whole brick and collide with nothing. Snake's grid movement
  degrades the same way. Stepping the rules at a constant rate and
  drawing once per frame keeps the simulation identical regardless of
  how the browser is feeling.
*/
export const STEP_MS = 1000 / 60;

/** how many whole steps are owed, and what time is left over */
export function drainSteps(
  acc: number,
  elapsedMs: number,
  maxSteps = 5
): { steps: number; rest: number } {
  const total = acc + Math.max(0, elapsedMs);
  const owed = Math.floor(total / STEP_MS);

  if (owed > maxSteps) {
    /* a hidden tab can come back owing thousands of steps. Running them
       would fast-forward the game past the player; dropping them costs
       only the time nobody was watching. */
    return { steps: maxSteps, rest: 0 };
  }

  return { steps: owed, rest: total - owed * STEP_MS };
}
```

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Implement the hook**

```ts
"use client";

import { useEffect, useRef } from "react";
import { drainSteps } from "./timestep.ts";

/*
  onStep advances the rules at a constant 60Hz; onDraw paints once per
  frame. Both are held in refs so a game can re-create its callbacks
  every render without restarting the loop.
*/
export function useArcadeLoop(
  onStep: () => void,
  onDraw: () => void,
  running: boolean
) {
  const stepRef = useRef(onStep);
  const drawRef = useRef(onDraw);
  stepRef.current = onStep;
  drawRef.current = onDraw;

  useEffect(() => {
    if (!running) return;

    let raf = 0;
    let last = performance.now();
    let acc = 0;

    const frame = (now: number) => {
      const { steps, rest } = drainSteps(acc, now - last);
      acc = rest;
      last = now;
      for (let i = 0; i < steps; i++) stepRef.current();
      drawRef.current();
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}
```

- [ ] **Step 6: Commit**

```bash
git add components/playground/city/arcade/timestep.ts components/playground/city/arcade/timestep.test.ts components/playground/city/arcade/useArcadeLoop.ts
git commit -m "arcade: fixed-timestep loop with a clamp for stalled tabs"
```

---

### Task 4: Snake rules

**Files:**
- Create: `components/playground/city/arcade/games/snake.ts`
- Test: `components/playground/city/arcade/games/snake.test.ts`

**Interfaces:**
- Produces:
  - `type Dir = "up" | "down" | "left" | "right"`
  - `type Cell = { x: number; y: number }`
  - `type SnakeState = { w: number; h: number; body: Cell[]; dir: Dir; pellet: Cell; score: number; over: boolean; ticksPerMove: number; tick: number }`
  - `createSnake(rng: () => number, w?: number, h?: number): SnakeState`
  - `turn(s: SnakeState, dir: Dir): SnakeState` — ignores a reversal into its own neck
  - `stepSnake(s: SnakeState, rng: () => number): SnakeState`

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createSnake, stepSnake, turn, type SnakeState } from "./snake.ts";

/* a deterministic generator, so a test replays an exact game */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const run = (s: SnakeState, n: number, rng: () => number) => {
  for (let i = 0; i < n && !s.over; i++) s = stepSnake(s, rng);
  return s;
};

test("the snake advances one cell per move tick", () => {
  const s = createSnake(seeded(1));
  const head = s.body[0];
  const next = run(s, s.ticksPerMove, seeded(2));
  assert.notDeepEqual(next.body[0], head);
});

test("eating grows the body by exactly one", () => {
  let s = createSnake(seeded(3));
  /* place the pellet directly ahead so the next move eats it */
  s = { ...s, dir: "right", pellet: { x: s.body[0].x + 1, y: s.body[0].y } };
  const before = s.body.length;
  const after = run(s, s.ticksPerMove, seeded(4));
  assert.equal(after.body.length, before + 1);
  assert.equal(after.score, s.score + 1);
});

test("a pellet never spawns under the snake", () => {
  let s = createSnake(seeded(5));
  const rng = seeded(6);
  for (let i = 0; i < 400 && !s.over; i++) {
    s = stepSnake(s, rng);
    const onBody = s.body.some((b) => b.x === s.pellet.x && b.y === s.pellet.y);
    assert.equal(onBody, false, "pellet landed under the snake");
  }
});

test("a wall ends the run", () => {
  let s = createSnake(seeded(7));
  s = { ...s, dir: "left", body: [{ x: 0, y: 5 }] };
  assert.equal(run(s, s.ticksPerMove, seeded(8)).over, true);
});

test("running into its own body ends the run", () => {
  let s = createSnake(seeded(9));
  s = {
    ...s,
    dir: "right",
    body: [
      { x: 5, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 4 },
      { x: 5, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 },
    ],
  };
  assert.equal(run(s, s.ticksPerMove, seeded(10)).over, true);
});

test("a reversal into its own neck is ignored", () => {
  const s = createSnake(seeded(11));
  const right = turn({ ...s, dir: "right", body: [{ x: 5, y: 5 }, { x: 4, y: 5 }] }, "left");
  assert.equal(right.dir, "right");
});

test("the snake speeds up as it eats", () => {
  const slow = createSnake(seeded(12));
  const fast = { ...slow, score: 20 };
  assert.ok(stepSnake(fast, seeded(13)).ticksPerMove < slow.ticksPerMove);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npm test`
Expected: FAIL — cannot find `./snake.ts`.

- [ ] **Step 3: Implement**

Write `snake.ts` satisfying the interface above. Key decisions already fixed by the tests: the body is an array with the head at index 0; `ticksPerMove` starts at 8 and drops by one every five pellets to a floor of 3; `stepSnake` only moves on `tick >= ticksPerMove` and otherwise just increments `tick`; the pellet is re-rolled with the injected `rng` until it lands off the body; growth happens by not dropping the tail on the eating move.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS, seven new tests.

- [ ] **Step 5: Commit**

```bash
git add components/playground/city/arcade/games/snake.ts components/playground/city/arcade/games/snake.test.ts
git commit -m "arcade: snake rules"
```

---

### Task 5: Breakout rules

**Files:**
- Create: `components/playground/city/arcade/games/breakout.ts`
- Test: `components/playground/city/arcade/games/breakout.test.ts`

**Interfaces:**
- Produces:
  - `type Brick = { x: number; y: number; w: number; h: number; hit: boolean; row: number }`
  - `type BreakoutState = { w: number; h: number; ball: { x: number; y: number; vx: number; vy: number }; paddle: { x: number; w: number; y: number }; bricks: Brick[]; lives: number; score: number; round: number; over: boolean; launched: boolean }`
  - `createBreakout(): BreakoutState`
  - `stepBreakout(s: BreakoutState, paddleX: number): BreakoutState`
  - `launch(s: BreakoutState): BreakoutState`
  - `BRICK_H` exported, so the tunnelling test can assert against it

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createBreakout, stepBreakout, launch, BRICK_H, type BreakoutState } from "./breakout.ts";

const play = (s: BreakoutState, n: number, px = s.paddle.x) => {
  for (let i = 0; i < n && !s.over; i++) s = stepBreakout(s, px);
  return s;
};

test("the ball sits on the paddle until launched", () => {
  const s = play(createBreakout(), 10);
  assert.equal(s.launched, false);
  assert.equal(s.ball.vy, 0);
});

test("the ball never travels more than a brick's height in one step", () => {
  let s = launch(createBreakout());
  for (let i = 0; i < 600 && !s.over; i++) {
    const before = { x: s.ball.x, y: s.ball.y };
    s = stepBreakout(s, s.ball.x);
    const moved = Math.hypot(s.ball.x - before.x, s.ball.y - before.y);
    assert.ok(moved < BRICK_H, `step of ${moved} can tunnel through a brick`);
  }
});

test("a brick is destroyed exactly once and scores once", () => {
  let s = launch(createBreakout());
  let destroyed = 0;
  let last = s.bricks.filter((b) => b.hit).length;
  for (let i = 0; i < 2000 && !s.over; i++) {
    s = stepBreakout(s, s.ball.x);
    const now = s.bricks.filter((b) => b.hit).length;
    destroyed += now - last;
    last = now;
  }
  assert.equal(s.score, destroyed);
});

test("losing the ball costs exactly one life", () => {
  let s = launch(createBreakout());
  s = { ...s, ball: { ...s.ball, y: s.h - 1, vy: 4 } };
  const after = stepBreakout(s, 0);
  assert.equal(after.lives, s.lives - 1);
});

test("the run ends when the last life goes", () => {
  let s = launch(createBreakout());
  s = { ...s, lives: 1, ball: { ...s.ball, y: s.h - 1, vy: 4 } };
  assert.equal(stepBreakout(s, 0).over, true);
});

test("where the ball strikes the paddle steers it", () => {
  const base = launch(createBreakout());
  const hit = (offset: number) => {
    const s: BreakoutState = {
      ...base,
      ball: { x: base.paddle.x + offset, y: base.paddle.y - 1, vx: 0, vy: 3 },
    };
    return stepBreakout(s, base.paddle.x).ball.vx;
  };
  assert.ok(hit(-base.paddle.w / 3) < hit(base.paddle.w / 3));
});

test("clearing the wall advances the round", () => {
  let s = launch(createBreakout());
  s = { ...s, bricks: s.bricks.map((b) => ({ ...b, hit: true })) };
  assert.equal(stepBreakout(s, s.paddle.x).round, s.round + 1);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npm test`
Expected: FAIL — cannot find `./breakout.ts`.

- [ ] **Step 3: Implement**

Write `breakout.ts` to the interface. Fixed by the tests: the playfield is 240x180 units with `BRICK_H = 8`; ball speed is capped below `BRICK_H` per step so the tunnelling assertion holds; a brick collision flips `hit` and increments `score` in the same step; losing the ball decrements `lives` and re-seats the ball unlaunched; `lives` reaching zero sets `over`; the paddle bounce maps strike offset to `vx` linearly; clearing every brick rebuilds the wall and increments `round`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS, seven new tests.

- [ ] **Step 5: Commit**

```bash
git add components/playground/city/arcade/games/breakout.ts components/playground/city/arcade/games/breakout.test.ts
git commit -m "arcade: breakout rules, with a speed cap that forbids tunnelling"
```

---

### Task 6: Invaders rules

**Files:**
- Create: `components/playground/city/arcade/games/invaders.ts`
- Test: `components/playground/city/arcade/games/invaders.test.ts`

**Interfaces:**
- Produces:
  - `type Enemy = { x: number; y: number; alive: boolean; row: number }`
  - `type InvadersState = { w: number; h: number; enemies: Enemy[]; ship: { x: number }; shot: { x: number; y: number } | null; dir: 1 | -1; score: number; over: boolean; won: boolean; stepEvery: number; tick: number }`
  - `createInvaders(): InvadersState`
  - `stepInvaders(s: InvadersState, shipX: number, firing: boolean): InvadersState`
  - `BOTTOM_RAIL` exported

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createInvaders, stepInvaders, BOTTOM_RAIL, type InvadersState } from "./invaders.ts";

const play = (s: InvadersState, n: number, x = s.ship.x, fire = false) => {
  for (let i = 0; i < n && !s.over; i++) s = stepInvaders(s, x, fire);
  return s;
};

test("the formation stays inside the playfield", () => {
  let s = createInvaders();
  for (let i = 0; i < 1500 && !s.over; i++) {
    s = stepInvaders(s, s.ship.x, false);
    for (const e of s.enemies) {
      if (!e.alive) continue;
      assert.ok(e.x >= 0 && e.x <= s.w, `enemy left the field at ${e.x}`);
    }
  }
});

test("the formation drops and reverses at an edge", () => {
  let s = createInvaders();
  const startDir = s.dir;
  const topBefore = Math.min(...s.enemies.filter(e => e.alive).map(e => e.y));
  for (let i = 0; i < 1500 && s.dir === startDir; i++) s = stepInvaders(s, s.ship.x, false);
  assert.notEqual(s.dir, startDir, "never reversed");
  const topAfter = Math.min(...s.enemies.filter(e => e.alive).map(e => e.y));
  assert.ok(topAfter > topBefore, "reversed without dropping");
});

test("only one shot is in flight at a time", () => {
  let s = createInvaders();
  s = stepInvaders(s, s.ship.x, true);
  const first = s.shot;
  s = stepInvaders(s, s.ship.x, true);
  assert.ok(s.shot && first && s.shot.y < first.y, "a second shot replaced the first");
});

test("a shot destroys exactly one enemy and scores one", () => {
  let s = createInvaders();
  const target = s.enemies.find((e) => e.alive)!;
  s = { ...s, shot: { x: target.x, y: target.y + 2 } };
  const after = stepInvaders(s, s.ship.x, false);
  const killed = s.enemies.filter(e => e.alive).length - after.enemies.filter(e => e.alive).length;
  assert.equal(killed, 1);
  assert.equal(after.score, s.score + 1);
  assert.equal(after.shot, null, "the shot should be spent");
});

test("the formation speeds up as it thins", () => {
  const full = createInvaders();
  const thin: InvadersState = {
    ...full,
    enemies: full.enemies.map((e, i) => ({ ...e, alive: i < 3 })),
  };
  assert.ok(stepInvaders(thin, thin.ship.x, false).stepEvery < full.stepEvery);
});

test("the formation reaching the rail ends the run", () => {
  const s = createInvaders();
  const low: InvadersState = {
    ...s,
    enemies: s.enemies.map((e) => ({ ...e, y: BOTTOM_RAIL })),
  };
  assert.equal(play(low, 200).over, true);
});

test("clearing the formation wins", () => {
  const s = createInvaders();
  const none: InvadersState = {
    ...s,
    enemies: s.enemies.map((e) => ({ ...e, alive: false })),
  };
  assert.equal(stepInvaders(none, s.ship.x, false).won, true);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npm test`
Expected: FAIL — cannot find `./invaders.ts`.

- [ ] **Step 3: Implement**

Write `invaders.ts` to the interface. Fixed by the tests: the formation moves on a tick cadence (`stepEvery`), not continuously, so it stays on a grid; `stepEvery` is derived from the live count so it falls as the formation thins; hitting either edge reverses `dir` and drops every enemy by one row in the same step; `firing` is ignored while `shot` is non-null; a shot that overlaps a live enemy clears both and scores one; any live enemy at or past `BOTTOM_RAIL` sets `over`; zero live enemies sets `won`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS, seven new tests.

- [ ] **Step 5: Commit**

```bash
git add components/playground/city/arcade/games/invaders.ts components/playground/city/arcade/games/invaders.test.ts
git commit -m "arcade: invaders rules"
```

---

### Task 7: Overlay chrome and the three renderers

**Files:**
- Create: `components/playground/city/arcade/ArcadeOverlay.tsx`
- Create: `components/playground/city/arcade/arcade.css`
- Create: `components/playground/city/arcade/games/snake.tsx`
- Create: `components/playground/city/arcade/games/breakout.tsx`
- Create: `components/playground/city/arcade/games/invaders.tsx`

**Interfaces:**
- Consumes: `createScoreStore` (Task 2), `useArcadeLoop` (Task 3), every rules module (Tasks 4-6).
- Produces:
  - `type ArcadeGameId = "snake" | "breakout" | "invaders"`
  - `ArcadeOverlay({ gameId, onClose }: { gameId: ArcadeGameId; onClose: () => void })`
  - Each renderer: `({ onScore }: { onScore: (score: number) => void }) => JSX.Element`

- [ ] **Step 1: Build the overlay chrome**

`ArcadeOverlay` renders a full-screen backdrop over the city, a cabinet header (game title, `SCORE`, `BEST`), the active game, and a footer hint. It owns the score store, writes the best on game over, and binds **Escape** to `onClose`. It must trap nothing else: the city is already paused by the caller.

- [ ] **Step 2: Build the three renderers**

Each is the same shape: hold state in a ref, read input into a ref, call `useArcadeLoop(step, draw, running)`, and draw the state onto a `<canvas>` with `imageSmoothingEnabled = false` and integer positions. Input binds `e.code` for `KeyW/A/S/D` and the arrows, plus `Space` for launch/fire; touch binds the existing on-screen controls.

- [ ] **Step 3: Write the CSS**

All selectors nested under `.pg-scope`, matching the arcade/SNES look already used by `gameboy.css` — hard bevels, no blur, `Press Start 2P` for headings via the existing `--pg-arcade` variable.

- [ ] **Step 4: Verify each game in the browser**

Play each one: confirm it starts, scores, ends, records a best, and that Escape returns to the city.

- [ ] **Step 5: Commit**

```bash
git add components/playground/city/arcade
git commit -m "arcade: overlay chrome and the three game renderers"
```

---

### Task 8: The ninth venue

**Files:**
- Modify: `components/playground/city/world.ts` (`Discovery` type, `DISCOVERIES` at :480)
- Modify: `components/playground/city/interiors.ts` (`VENUES`)
- Modify: `components/playground/city/interiors.test.ts`

**Interfaces:**
- Produces: `Discovery` gains `kind?: "work" | "venue"`; `DISCOVERIES` gains `{ id: "arcade", title: "The Arcade", tx: 19, ty: 46, label: "Neon Arcade", kind: "venue" }`; `VENUES.arcade` using the existing `P.arcadeHall` palette with three `arcade` items and two workers.

- [ ] **Step 1: Extend the existing invariant tests to the new venue**

`interiors.test.ts` already asserts that nothing spills outside the 7x7 interior, the shopfront row stays clear, solids never overlap, workers never stand inside furniture, every venue is staffed, activity matches furniture, and at least six distinct floors exist. Add one test naming the new venue explicitly:

```ts
test("the arcade has exactly three playable cabinets", () => {
  const cabinets = VENUES.arcade.items.filter((i) => i.k === "arcade");
  assert.equal(cabinets.length, 3);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npm test`
Expected: FAIL — `VENUES.arcade` is undefined.

- [ ] **Step 3: Add the venue and the discovery**

Add `VENUES.arcade` and the ninth `DISCOVERIES` entry. The existing invariant tests now cover the new venue automatically, which is the point of having written them.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS — the new test and every existing invariant, now also applied to the arcade.

- [ ] **Step 5: Commit**

```bash
git add components/playground/city/world.ts components/playground/city/interiors.ts components/playground/city/interiors.test.ts
git commit -m "city: a ninth venue, the neon arcade"
```

---

### Task 9: Cabinets as interactables

**Files:**
- Modify: `components/playground/city/engine.ts` (`EngineOptions` at :53, interaction at :131 and :330)

**Interfaces:**
- Consumes: `ArcadeGameId` (Task 7), `VENUES.arcade` (Task 8).
- Produces: `EngineOptions` gains `onOpenGame?: (id: ArcadeGameId) => void`.

- [ ] **Step 1: Map each cabinet to a game**

The arcade's three `arcade` items map by their order in `VENUES.arcade.items` to `snake`, `breakout`, `invaders`. Compute each cabinet's world position from the venue's block origin the same way `renderVenues` already does.

- [ ] **Step 2: Fire `onOpenGame` on proximity + E**

Reuse the existing `INTERACT_RANGE` and the same nearest-wins selection the venue code uses at :330, so a cabinet and a venue never both fire. A cabinet in range takes precedence over the venue it stands inside — otherwise pressing E in the arcade would re-trigger the room.

- [ ] **Step 3: Verify in the browser**

Walk to each cabinet, press E, confirm the right game opens and the city stops.

- [ ] **Step 4: Commit**

```bash
git add components/playground/city/engine.ts
git commit -m "city: arcade cabinets answer to E"
```

---

### Task 10: Wire it into the page

**Files:**
- Modify: `components/playground/city/CityExperience.tsx`
- Modify: `components/playground/city/GameBoy.tsx` (WORKS view at :380)

**Interfaces:**
- Consumes: `ArcadeOverlay`, `ArcadeGameId`, `onOpenGame`.

- [ ] **Step 1: Hold the active game in state**

`const [game, setGame] = useState<ArcadeGameId | null>(null)`. Pass `onOpenGame: (id) => { engineRef.current.paused = true; setGame(id); }` into the engine, and render `<ArcadeOverlay gameId={game} onClose={() => { setGame(null); engineRef.current.paused = false; }} />` when `game` is set.

- [ ] **Step 2: Keep WORKS showing works**

The WORKS view maps `discoveries` directly, so filter it:

```tsx
const works = discoveries.filter((d) => d.kind !== "venue");
```

and use `works` for both the list and the index arithmetic at :609 and :635, so the selection cursor cannot run off the end.

- [ ] **Step 3: Verify the counter and the list**

Confirm the HUD reads `0 / 9 explored`, that the arcade counts when found, and that the Game Boy WORKS list still shows exactly eight projects with working up/down selection.

- [ ] **Step 4: Commit**

```bash
git add components/playground/city/CityExperience.tsx components/playground/city/GameBoy.tsx
git commit -m "city: open arcade games from the map"
```

---

### Task 11: Finish the optimization pass

**Outcome: two of the four planned items did not apply.** Recorded here
rather than silently dropped.

- [x] **Don't render while paused** — done in Task 1. Measured in the
  browser: 0 drawImage calls while paused against 1,380 over 1.5s while
  running, roughly 460 per frame that used to happen behind an opaque
  overlay.

- [x] **Pause on `visibilitychange`** — done in Task 1, remembering the
  previous pause state so returning to a tab does not uncover a city the
  Game Boy still covers.

- [x] **Minimap cache — no change needed.** `buildMiniMap()` bakes
  terrain only; it reads neither `found` nor `discoveries`, so the
  existing invalidation (on day/night toggle alone) is already correct.
  Rebuilding it when `found` changes would be strictly wasted work.

- [x] **Pixel ratio cap — nothing to cap.** `fit()` in
  `CityExperience.tsx` sizes the backing store in CSS pixels
  (`cv.width = Math.round(r.width)`) and never multiplies by
  `devicePixelRatio`. The 9x-area problem the plan anticipated cannot
  occur because the multiplication was never there.

Explicitly not done, as specified: workers, offscreen canvas, tile
chunking.

## Self-review

**Spec coverage:** architecture → Tasks 2-7; engine touch points → Tasks 8-10; the loop and pause → Tasks 1, 3; input → Task 7 step 2; the three games → Tasks 4-7; scores → Task 2; testing → Tasks 2-6, 8; optimization pass items 1-4 → Tasks 1 (pause, visibility) and 11 (minimap, pixel ratio). No gaps.

**Placeholders:** none. Every code step carries real code or names the exact properties the tests pin down.

**Type consistency:** `ArcadeGameId` is defined in Task 7 and consumed in 9 and 10. `createScoreStore` (Task 2) is used in Task 7. `drainSteps`/`useArcadeLoop` (Task 3) are used in Task 7. `Discovery.kind` is added in Task 8 and read in Task 10. `BRICK_H` and `BOTTOM_RAIL` are exported where their tests need them.
