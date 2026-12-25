/*
  Best scores, kept in this browser and nowhere else.

  Private windows throw on write and blocked storage throws on read, and
  neither may ever reach a game in the middle of a frame. Where nothing can
  be stored the best still holds for as long as the page is open.
*/
export type StorageLike = { getItem(key: string): string | null; setItem(key: string, value: string): void };
export type ScoreStore = {
  /** 0 until there is one */
  get(id: string): number;
  /** takes the score if it is better, and says what the best is now */
  set(id: string, score: number, low?: boolean): number;
};

export function createScoreStore(backend?: StorageLike): ScoreStore {
  const store = (): StorageLike | null => {
    if (backend) return backend;
    try {
      return typeof localStorage === "undefined" ? null : localStorage;
    } catch {
      return null;
    }
  };
  const held = new Map<string, number>();
  const get = (id: string): number => {
    const h = held.get(id);
    if (h !== undefined) return h;
    try {
      const n = Number(store()?.getItem(`pg:arcade:${id}`) ?? 0);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch {
      return 0;
    }
  };
  const set = (id: string, score: number, low = false): number => {
    const s = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
    const was = get(id);
    const best = low ? (was && s ? Math.min(was, s) : was || s) : Math.max(was, s);
    held.set(id, best);
    try {
      store()?.setItem(`pg:arcade:${id}`, String(best));
    } catch {
      /* for this visit only, then */
    }
    return best;
  };
  return { get, set };
}
