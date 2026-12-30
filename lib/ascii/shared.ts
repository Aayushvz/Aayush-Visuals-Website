/*
  What the loader (components/Preloader.tsx) and the script that starts its
  ASCII sides (./inline.ts) have to agree on. Kept apart from that script so
  its text is not sent to the browser a second time in the bundle.
*/

/* tide - symbols, like surf. scripts - letters of the name, in whichever
   script the middle is saying. Compare with ?ascii=..., or at /test/loader */
export const LOOKS = ["tide", "scripts"] as const;
export type Look = (typeof LOOKS)[number];
export const DEFAULT_LOOK: Look = "tide";

/* routes that own their own opening; see the /cricket note in globals.css */
export const SILENT_ROUTES = ["/cricket", "/test/loader"];

/* set once the loader has been seen in this tab */
export const SEEN_KEY = "ldr:seen";

/* The homepage opens by itself, on time, whatever its own code is doing: the
   hero's first picture is in the page (components/test/zhu/FirstPicture). */
export const HOME = "/";
/* So do these: their first screen is in the page as well. They give their
   fonts and their picture up to `WAITS` ms to come in after the run; the sheet
   covers what comes in just after that. Any other page lifts once React is up. */
export const OPENS_ITSELF = ["/about", "/work", "/articles", "/contact", "/hire"];
export const WAITS = 300;

/* The run in the middle, ms: how long each word holds (the first, those
   between, the last), then the logo coming in and holding. `again` is the
   logo on its own, for somebody who has seen the words. Then the sides clear,
   a little ahead of the sheet: the lift eases in slowly, so they are gone by
   the time it is really travelling. */
export const RUN = { first: 160, step: 80, last: 190, fade: 40, mark: 220, hold: 40, again: 200, clear: 100, lift: 600 };
export type Run = typeof RUN;
export const EASE_LIFT = "cubic-bezier(0.76, 0, 0.24, 1)";

/** left on the window by the inline script */
export type Show = {
  /** the run is playing, by itself from here on */
  going: Promise<void>;
  /** the logo has had its hold */
  end: Promise<void>;
  /** only where the page opens itself: the sheet starts to lift, and has gone */
  opens?: Promise<void>;
  gone?: Promise<void>;
  /** when the hero's name starts to fade in, on the page's clock
      (performance.now). It takes 800ms; the 3D scene's copy keeps time with it */
  nameAt?: number;
};

export type Sides = {
  sync(at: number, beats: number[]): void;
  /** now, or at a moment to come (epoch ms) */
  exit(at?: number): void;
  stop(): void;
};
