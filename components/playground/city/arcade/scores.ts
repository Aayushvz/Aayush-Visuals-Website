/*
  Best scores for the arcade cabinets, per browser.

  Every access is guarded. Private mode throws on write, blocked site
  data throws on read, and a storage error must never reach a game that
  is mid-frame — losing a high score is a disappointment, losing the
  running game is a bug.

  The in-memory mirror is what makes that graceful rather than merely
  safe: where nothing can be persisted, the best still rises for the
  length of the session, so the cabinet's attract screen stays honest.

  Nothing here leaves the browser it was set in. There is no server and
  no shared table, by choice.
*/

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export type ScoreStore = {
  get(id: string): number;
  /** records the score and returns the resulting best */
  set(id: string, score: number): number;
};

const key = (id: string) => `pg:arcade:${id}`;

export function createScoreStore(backend?: StorageLike): ScoreStore {
  const store: StorageLike | null =
    backend ?? (typeof localStorage === "undefined" ? null : localStorage);

  const mirror = new Map<string, number>();

  const get = (id: string): number => {
    const held = mirror.get(id);
    if (held !== undefined) return held;
    if (!store) return 0;
    try {
      const raw = store.getItem(key(id));
      if (raw === null) return 0;
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch {
      return 0;
    }
  };

  const set = (id: string, score: number): number => {
    const scored = Number.isFinite(score) ? Math.floor(score) : 0;
    const best = Math.max(get(id), Math.max(0, scored));
    mirror.set(id, best);
    try {
      store?.setItem(key(id), String(best));
    } catch {
      /* session-only from here; the mirror already holds it */
    }
    return best;
  };

  return { get, set };
}
