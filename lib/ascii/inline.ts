import { asciiSides } from "./draw.js";
import { DEFAULT_LOOK, EASE_LIFT, HOME, LOOKS, OPENS_ITSELF, RUN, SEEN_KEY, SILENT_ROUTES, WAITS, type Run, type Show, type Sides } from "./shared.ts";

/*
  Plays the loader from an inline script, as the page is parsed: the ASCII
  sides are in the first paint, and the words and the logo run right after it.
  None of it waits for the site's own JavaScript, so on a slow phone the run
  is over by the time that has arrived instead of only starting then.
  On the homepage the ending is set going here too, the sheet lifting included,
  so nothing the page does while it starts can hold it up. The other main pages
  are opened from here as well, as soon as what is on their first screen has
  come in. Elsewhere components/Preloader.tsx takes over: it waits for
  window.__ldrShow to be over, tells window.__ldrSides to leave, and lifts the
  sheet.

  Two canvases (.ldr__ascii). The page plays on the first, there and then,
  and keeps a worker told how far it has got. The worker plays on the second,
  over the top, from that same moment, and once it covers the first the page
  stops: nothing visibly changes hands.
*/

type Field = Sides & { resize(w: number, h: number, dpr: number): void; now(): [number, number] };
type Remote = Sides & Pick<Field, "resize">;
type Start = (c: HTMLCanvasElement, o: object, make: (w: number, h: number) => HTMLCanvasElement) => Field;

/* has to stand alone: it is turned into text and runs before any module */
function boot(draw: (scope: unknown) => void, looks: readonly string[], fallback: string, silent: string[], seenKey: string, run: Run, home: string, easeLift: string, own: string[], waits: number) {
  const path = location.pathname;
  if (silent.some((r) => path === r || path.indexOf(r + "/") === 0)) return;
  const query = new URLSearchParams(location.search);
  const asked = query.get("ascii");
  let again = false;
  try {
    again = asked === null && sessionStorage.getItem(seenKey) === "1";
  } catch {}
  /* a repeat visit has the logo but no words: keep the first from showing */
  if (again) document.documentElement.classList.add("ldr-again");

  /* The words, one after another, and the logo. All of it is handed over at
     once, with delays, so a busy page can't make the parts drift apart. The
     sides count from when the first word really started, which can be some
     time after it was asked for. */
  const W = window as unknown as { startAscii: Start; __ldrSides?: Sides; __ldrShow?: Show; __preloaderDone?: boolean };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const page = document.documentElement.classList;
  const opens = own.some((r) => path === r || path.indexOf(r + "/") === 0);
  if ((path === home || opens) && !still) page.add("ldr-early", "ldr-first");
  const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
  const play = (show: Show) => {
    const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
    const words = Array.from(document.querySelectorAll<HTMLElement>(".ldr__name"));
    const mark = document.querySelector(".ldr__mark");
    const sheet = document.querySelector<HTMLElement>(".ldr");
    if (!mark || !sheet || !mark.animate) return;
    let run0 = 0;
    let t = 0;
    let lead: Animation | null = null;
    const beats: number[] = [];
    words.forEach((w, i) => {
      const hold = i === 0 ? run.first : i === words.length - 1 ? run.last : run.step;
      beats.push(run0);
      run0 += hold;
      if (again) return;
      const f = Math.min(0.3, run.fade / hold);
      const a = w.animate(
        [
          /* the first word is on screen already (globals.css) */
          i === 0 ? { opacity: 1, transform: "translateY(0)" } : { opacity: 0, transform: "translateY(0.12em)", easing: ease },
          { opacity: 1, transform: "translateY(0)", offset: f },
          { opacity: 1, transform: "translateY(0)", offset: 1 - f, easing: "ease-in" },
          { opacity: 0, transform: "translateY(-0.12em)" },
        ],
        { duration: hold, delay: t, fill: "both" },
      );
      lead = lead || a;
      t = run0;
    });
    const m = mark.animate(
      [
        { opacity: 0, transform: "scale(0.9)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: again ? run.again : run.mark, delay: t, easing: ease, fill: "both" },
    );
    const first: Animation = lead || m;
    const over = t + (again ? run.again : run.mark) + run.hold;
    const lift = over + run.clear;
    const raise = (delay: number) =>
      sheet.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], {
        duration: run.lift,
        delay,
        easing: easeLift,
        fill: "forwards",
      });
    /* the page is theirs from here; no need to wait for the sheet to land */
    const open = () => {
      sheet.style.pointerEvents = "none";
      try {
        sessionStorage.setItem(seenKey, "1");
      } catch {}
      W.__preloaderDone = true;
      dispatchEvent(new Event("preloader:done"));
    };
    const end = m.finished.then(() => wait(run.hold), () => {});

    if (path === home) {
      raise(lift);
      /* the hero comes in behind it: the logo is there, then the name, then
         the line above it */
      const rise = (what: string, after: number, duration: number) => {
        const el = document.querySelector(what);
        if (!el) return false;
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration, delay: lift + after, easing: "cubic-bezier(0.33, 0, 0.67, 1)", fill: "backwards" });
        return true;
      };
      const named = rise(".zh-first__name", 550, 800);
      rise(".zh-tag", 1100, 700);
      show.opens = first.ready
        .then(() => {
          const from = typeof first.startTime === "number" ? first.startTime : performance.now();
          if (named) show.nameAt = from + lift + 550;
          return wait(from + lift - performance.now());
        }, () => {})
        .then(open);
    } else if (opens) {
      /* what is on the first screen: the type, and a picture if it opens with one */
      const parsed = new Promise<void>((done) => {
        if (document.readyState !== "loading") done();
        else addEventListener("DOMContentLoaded", () => done(), { once: true });
      });
      const here = parsed.then(() => {
        const shots = Array.from(document.querySelectorAll<HTMLImageElement>('img[fetchpriority="high"]')).filter((i) => i.getBoundingClientRect().top < innerHeight / 2);
        return Promise.all([document.fonts.ready, ...shots.map((i) => i.decode().catch(() => {}))]);
      });
      show.opens = end
        .then(() => Promise.race([here, wait(waits)]))
        .then(() => {
          if (W.__ldrSides) W.__ldrSides.exit();
          return wait(run.clear);
        })
        .then(() => {
          raise(0);
          open();
        });
    }
    if (show.opens) {
      show.gone = show.opens.then(() => wait(run.lift + 60)).then(() => {
        sheet.style.visibility = "hidden";
        if (W.__ldrSides) W.__ldrSides.stop();
      });
    }

    const go = () => {
      const at = performance.timeOrigin + (typeof first.startTime === "number" ? first.startTime : performance.now());
      if (!W.__ldrSides) return;
      W.__ldrSides.sync(at, beats);
      if (path === home) W.__ldrSides.exit(at + over);
    };
    first.ready.then(go, () => {});
    return { going: first.ready, end };
  };
  /* setting the other words is half the work of a first paint, so they come
     right after it */
  if (!still) {
    const show = {} as Show;
    const begun: Promise<ReturnType<typeof play>> = again
      ? new Promise((done) => requestAnimationFrame(() => done(play(show))))
      : new Promise((done) =>
          requestAnimationFrame(() =>
            setTimeout(() => {
              page.add("ldr-words");
              done(play(show));
            }, 30),
          ),
        );
    show.going = begun
      .then((b) => b && b.going)
      .then(() => {}, () => {})
      .then(() => page.remove("ldr-early"));
    show.end = begun.then((b) => b && b.end);
    W.__ldrShow = show;
  }

  const [first, live] = Array.from(document.querySelectorAll<HTMLCanvasElement>(".ldr__ascii"));
  if (!live || asked === "off" || query.get("ldr") === "dark") return;

  draw(window);
  const start = W.startAscii;
  const make = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const box = (): [number, number, number] => [innerWidth, innerHeight, Math.min(innerWidth < 700 ? 3 : 2, devicePixelRatio || 1)];
  const [w, h, dpr] = box();
  const o = { look: asked && looks.indexOf(asked) >= 0 ? asked : fallback, w, h, dpr, mode: still ? "still" : "run" };

  let field: Remote;
  if (still || typeof OffscreenCanvas === "undefined" || !live.transferControlToOffscreen) {
    field = start(live, { ...o, mode: still ? "still" : "lead" }, make);
  } else {
    const lead = start(first, { ...o, mode: "lead" }, make);
    const url = URL.createObjectURL(new Blob([`(${draw.toString()})(self)`], { type: "text/javascript" }));
    const worker = new Worker(url);
    const off = live.transferControlToOffscreen();
    let up = false;
    worker.onmessage = () => {
      up = true;
      URL.revokeObjectURL(url);
      /* "drawn" comes some frames before the drawing is on screen, and nothing
         says when it is. So play on underneath for a bit, and leave the canvas
         there: taking it away on the message blanked the sides on a busy load */
      setTimeout(lead.stop, 250);
    };
    worker.postMessage({ type: "start", canvas: off, o }, [off]);
    const send = (type: string, args: unknown[]) => worker.postMessage({ type, args });
    const tell = () => {
      if (up) return;
      send("from", lead.now());
      requestAnimationFrame(tell);
    };
    tell();
    field = {
      sync: (at, beats) => {
        lead.sync(at, beats);
        send("sync", [at, beats]);
      },
      exit: (at) => {
        lead.exit(at);
        send("exit", [at]);
      },
      resize: (...b) => send("resize", b),
      stop: () => {
        up = true;
        lead.stop();
        worker.terminate();
      },
    };
  }

  const onResize = () => field.resize(...box());
  addEventListener("resize", onResize);
  W.__ldrSides = {
    sync: field.sync,
    exit: field.exit,
    stop: () => {
      removeEventListener("resize", onResize);
      field.stop();
    },
  };
}

const args = [LOOKS, DEFAULT_LOOK, SILENT_ROUTES, SEEN_KEY, RUN, HOME, EASE_LIFT, OPENS_ITSELF, WAITS].map((a) => JSON.stringify(a)).join(",");

/* "</" would end the script tag early; neither function has one today */
export const ASCII_BOOT = `(${boot.toString()})(${asciiSides.toString()},${args});`.replace(/<\//g, "<\\/");
