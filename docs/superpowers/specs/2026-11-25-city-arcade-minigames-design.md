# City Arcade — three playable minigames, and the pause that pays for them

**Date:** 2026-11-25
**Status:** approved, ready for planning

## The problem

The playground city has eight buildings to find and nothing to *do* once
you arrive. The ask is minigames, discovered on the map, opening as
overlays — plus a general tightening of the page, with no specific
complaint behind it.

Those two halves turn out to be one job. The engine's loop is:

```ts
private tick = (now: number) => {
  if (!this.paused) this.update(dt);
  this.render();            // runs even when paused
  this.raf = requestAnimationFrame(this.tick);
};
```

`paused` stops the simulation but not the draw. Open the Game Boy today
and the city is still rendering tiles, venues, props, cars, NPCs, a full
night-lighting pass, markers, compass and minimap at 60fps, entirely
behind an opaque overlay. A minigame would stack a second loop on top of
a city that never stopped. Fixing the pause is what makes the feature
affordable.

## Scope

In scope: a shared arcade framework, three arcade games (Snake,
Breakout, Invaders), a ninth venue to house them, and the targeted
optimizations the feature justifies.

Out of scope, deliberately: the five other games discussed
(colour-match, alignment, kerning, courier run, photo-hunt). They get
their own specs once this framework is proven. Also out: web workers,
offscreen canvas, tile-chunk rewrites — large changes chasing problems
nobody has reported.

## Architecture

```
components/playground/city/arcade/
  ArcadeOverlay.tsx      cabinet chrome: title, score, best, lives, exit
  useArcadeLoop.ts       fixed-timestep rAF loop, shared by all games
  scores.ts              localStorage best-scores, guarded
  games/
    snake.ts    snake.tsx
    breakout.ts breakout.tsx
    invaders.ts invaders.tsx
  arcade.css             scoped under .pg-scope
```

Every `.ts` is pure: state in, state out. No canvas, no DOM, no
`window`, no `Math.random` — randomness arrives as an injected seeded
generator so a test can replay an exact game. That is what makes the
rules reachable from `npm test`, the way `interiors.test.ts` already
tests venue data.

Each `.tsx` owns pixels and input only: it calls the step function, then
draws the state it gets back.

Per repo convention, modules in the test graph import siblings with the
explicit `.ts` extension.

### Engine touch points

Three, all small:

1. `world.ts` — a ninth `Discovery`, `arcade`, at tile (19, 46), the free
   slot on the bottom row. `Discovery` gains
   `kind: "work" | "venue"`, defaulting to `"work"`.
2. `interiors.ts` — the `arcade` venue, using the `arcadeHall` palette
   that already exists in the file but is currently unused. Three
   `arcade` items (also an existing `Kind`) along the back wall, two
   workers playing them.
3. `engine.ts` — cabinets register as interactables. Standing within
   range and pressing **E** fires `onOpenGame(gameId)`, mirroring how
   venues already fire `onEnter`.

### Why the ninth entry needs `kind`

The Game Boy's WORKS view renders `DISCOVERIES` directly, so a ninth
entry would list the arcade beside real projects. WORKS filters to
`kind === "work"` and keeps showing eight. The explored counter keeps
counting all of them and reads `0 / 9`, because the arcade genuinely is
a place to find.

## The loop

`useArcadeLoop` runs a fixed timestep: accumulate elapsed time, step the
rules at a constant 60Hz, draw once per frame.

Fixed steps are not ceremony here. Breakout's ball moves by velocity ×
dt; on one long frame it can cross a whole brick and collide with
nothing. Snake's grid movement gets similarly wrong at variable dt. The
accumulator is clamped so a tab that was hidden for a minute does not
run 3,600 catch-up steps on return.

### Pausing the city

```ts
if (!this.paused) {
  this.update(dt);
  this.render();
}
```

with one correction: entering the paused state draws one final frame, so
what sits behind the overlay is the city as it was, not whatever was
last left on the canvas. On resume, `last` resets, so the first `dt`
after a pause is a normal frame rather than a multi-second jump that
would teleport the hero through walls.

This also fixes the Game Boy, which has been drawing an invisible city
since it was built.

## Input

- Keyboard: WASD **and** arrows, read from `e.code` rather than `e.key`,
  so the games work on any keyboard layout — the same correction already
  made in `engine.ts`.
- Touch: the existing joystick is reused rather than replaced, plus a
  single action button for the games that need one (Breakout: launch;
  Invaders: fire).
- **Escape** always exits to the city, which resumes where it stopped.

## The three games

Each is playable in under a minute, has a clear fail state, and reports
one score.

### Snake
A 24×18 grid. The snake advances one cell per tick, speeding up every
five pellets. Eating grows it by exactly one segment. Running into a
wall or itself ends the run. Score: pellets eaten.

### Breakout
A paddle, a ball, and a brick wall in the city's palette. Three lives.
The ball's angle off the paddle depends on where it struck, so the
player can aim. Clearing the wall advances to a faster round. Score:
bricks broken.

### Invaders
Rows of descending enemies, a ship on the bottom rail, one shot in
flight at a time. The formation drops and speeds up as its numbers
thin. It reaching the bottom rail, or the ship being hit, ends the run.
Score: enemies destroyed.

## Scores

`scores.ts` keeps one best score per game in `localStorage` under
`pg:arcade:<id>`. Every read and write is wrapped in try/catch: private
mode and blocked site data both throw, and a thrown storage error must
never take down a running game. A missing or corrupt value reads as
zero.

The best score shows on each cabinet's attract screen and in the Game
Boy status view. It never leaves the browser it was set in — no
server, no shared leaderboard, by choice.

## Testing

Pure rules modules, tested with `node:test` through the existing
`npm test` glob (which already covers
`components/playground/city/**/*.test.ts`):

- **snake.test.ts** — eating grows the snake by exactly one; the body
  never occupies one cell twice while alive; a pellet never spawns under
  the snake; walls and self-collision both end the run; speed rises on
  schedule.
- **breakout.test.ts** — the ball never tunnels (per-step travel stays
  below brick height); a brick is destroyed exactly once; paddle strike
  position maps monotonically to exit angle; losing the ball costs one
  life; clearing the wall advances the round.
- **invaders.test.ts** — the formation stays inside its bounds; it drops
  on contact with an edge; a shot destroys exactly one enemy; cadence
  rises as the formation thins; reaching the bottom rail ends the run.
- **scores.test.ts** — a corrupt stored value reads as zero; a throwing
  storage backend never propagates.

Interaction and rendering are verified in the browser, not asserted in
unit tests.

## The optimization pass

Only what evidence justifies:

1. **Don't render while paused** (above). The largest win, and the one
   the feature depends on.
2. **`visibilitychange` → pause.** A backgrounded playground currently
   keeps its loop alive; pausing stops the draw and lets the music loop
   idle.
3. **Minimap cache.** `buildMiniMap()` is cached but should rebuild only
   when `found` changes, not whenever the cache is dropped.
4. **Cap the pixel ratio.** A 3× phone must not rasterize at 9× area.

Explicitly not done: workers, offscreen canvas, tile chunking.

## Risks

- **A second canvas on a phone.** Mitigated by the city being fully
  stopped — one loop at a time, never two.
- **Scope creep across three games.** Each game's `.tsx` stays a
  renderer; shared behaviour lives in the overlay and the loop hook, so
  a fourth game is a small addition rather than a fourth copy.
- **The explored counter changing from 8 to 9** is a visible change to
  an existing display. Intended, and the WORKS list still reads eight.
