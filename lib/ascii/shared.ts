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

export type Sides = {
  sync(at: number, beats: number[]): void;
  exit(): void;
  stop(): void;
};
