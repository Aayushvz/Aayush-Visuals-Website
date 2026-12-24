/*
  Getting things ready before they are reached.
*/

/*
  An import that does not give up.

  A chunk that fails to arrive (a tunnel, a lift, a deploy swapping files
  mid-visit) rejects its import(), and React turns that into an error for the
  whole page. The bundler forgets a failed chunk, so asking again really does
  ask again; until it comes, whatever is on the page stays there.
*/
export function steady<T>(load: () => Promise<T>): () => Promise<T> {
  let going: Promise<T> | null = null;
  const attempt = (wait: number): Promise<T> =>
    load().catch(
      () =>
        new Promise<T>((done) => {
          setTimeout(() => done(attempt(Math.min(wait * 2, 8000))), wait);
        })
    );
  return () => (going ??= attempt(400));
}

/** visitors who asked their browser to go easy on data */
export function saving(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (!!c.saveData || /2g/.test(c.effectiveType ?? ""));
}

type W = Window & { __preloaderDone?: boolean };

/*
  Runs `job` once the page is up and has a moment to spare: loaded, the
  opening screen gone, and the browser idle. Returns a cancel.
*/
export function whenQuiet(job: () => void, after = 600): () => void {
  let off = false;
  let timer = 0;
  let idle = 0;
  const hasIdle = "requestIdleCallback" in window;
  const go = () => {
    if (off || timer) return;
    timer = window.setTimeout(() => {
      if (off) return;
      if (hasIdle) idle = window.requestIdleCallback(() => !off && job(), { timeout: 2500 });
      else job();
    }, after);
  };
  const opened = () => {
    if ((window as W).__preloaderDone || !document.querySelector(".ldr")) go();
    else window.addEventListener("preloader:done", go, { once: true });
  };
  if (document.readyState === "complete") opened();
  else window.addEventListener("load", opened, { once: true });
  /* whatever happens to the opening screen or a stuck request */
  const failsafe = window.setTimeout(go, 9000);
  return () => {
    off = true;
    window.clearTimeout(timer);
    window.clearTimeout(failsafe);
    if (idle) window.cancelIdleCallback(idle);
    window.removeEventListener("load", opened);
    window.removeEventListener("preloader:done", go);
  };
}
