import { asciiSides } from "./draw.js";
import { DEFAULT_LOOK, LOOKS, SEEN_KEY, SILENT_ROUTES, type Sides } from "./shared.ts";

/*
  Starts the loader's ASCII sides from an inline script, as the page is
  parsed, so they are in the first paint instead of arriving once React has.
  components/Preloader.tsx then picks the running field up from
  window.__ldrSides and tells it when the words start and when to leave.

  Two canvases (.ldr__ascii). The page plays on the first, there and then,
  and keeps a worker told how far it has got. The worker plays on the second,
  over the top, from that same moment, and once it covers the first the page
  stops: nothing visibly changes hands.
*/

type Field = Sides & { resize(w: number, h: number, dpr: number): void; now(): [number, number] };
type Remote = Sides & Pick<Field, "resize">;
type Start = (c: HTMLCanvasElement, o: object, make: (w: number, h: number) => HTMLCanvasElement) => Field;

/* has to stand alone: it is turned into text and runs before any module */
function boot(draw: (scope: unknown) => void, looks: readonly string[], fallback: string, silent: string[], seenKey: string) {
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
  /* the other words are set once the first one has been painted */
  else requestAnimationFrame(() => setTimeout(() => document.documentElement.classList.add("ldr-words"), 30));
  const [first, live] = Array.from(document.querySelectorAll<HTMLCanvasElement>(".ldr__ascii"));
  if (!live || asked === "off" || query.get("ldr") === "dark") return;

  draw(window);
  const start = (window as unknown as { startAscii: Start }).startAscii;
  const make = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const box = (): [number, number, number] => [innerWidth, innerHeight, Math.min(innerWidth < 700 ? 3 : 2, devicePixelRatio || 1)];
  const [w, h, dpr] = box();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      exit: () => {
        lead.exit();
        send("exit", []);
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
  (window as unknown as { __ldrSides?: Sides }).__ldrSides = {
    sync: field.sync,
    exit: field.exit,
    stop: () => {
      removeEventListener("resize", onResize);
      field.stop();
    },
  };
}

const args = [LOOKS, DEFAULT_LOOK, SILENT_ROUTES, SEEN_KEY].map((a) => JSON.stringify(a)).join(",");

/* "</" would end the script tag early; neither function has one today */
export const ASCII_BOOT = `(${boot.toString()})(${asciiSides.toString()},${args});`.replace(/<\//g, "<\\/");
