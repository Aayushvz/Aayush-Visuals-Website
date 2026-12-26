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

/* The run in the middle, ms: how long each word holds (the first, those
   between, the last), then the logo coming in and holding. `again` is the
   logo on its own, for somebody who has seen the words. */
export const RUN = { first: 190, step: 90, last: 210, fade: 44, mark: 240, hold: 40, again: 200 };
export type Run = typeof RUN;

/** left on the window by the inline script: when the logo has had its hold */
export type Show = { end: Promise<void> };

export type Sides = {
  sync(at: number, beats: number[]): void;
  exit(): void;
  stop(): void;
};
