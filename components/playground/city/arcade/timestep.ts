/*
  A fixed step, because variable dt makes these games wrong.

  Breakout's ball moves by velocity x dt, so a single long frame lets it
  cross a whole brick and collide with nothing — the ball passes through
  the wall and the player is robbed. Snake's grid movement degrades the
  same way, and Invaders' formation cadence stops being a cadence at
  all.

  Stepping the rules at a constant rate and drawing once per frame makes
  the simulation identical regardless of how the browser is feeling,
  which is also what makes it testable: the same inputs give the same
  game every time.
*/

export const STEP_MS = 1000 / 60;

/**
 * How many whole steps are owed for the time elapsed, and what time is
 * left over to carry into the next frame.
 */
export function drainSteps(
  acc: number,
  elapsedMs: number,
  maxSteps = 5
): { steps: number; rest: number } {
  const total = acc + Math.max(0, elapsedMs);
  const owed = Math.floor(total / STEP_MS);

  if (owed > maxSteps) {
    /*
      A hidden tab can come back owing thousands of steps. Running them
      would fast-forward the game past the player — they would return to
      a dead snake and no idea why. Dropping the backlog costs only the
      time nobody was watching.
    */
    return { steps: maxSteps, rest: 0 };
  }

  return { steps: owed, rest: total - owed * STEP_MS };
}
