import { whenQuiet } from "@/lib/ahead";

/*
  The first time a browser ever draws the holder's glass it stops for a third
  of a second to work out how. That would land in the middle of scrolling, just
  as the holder shows. So a scrap of the same glass, too faint to be seen, is
  drawn for a few frames while the page is still standing at its opening.
  Whoever has set off by then meets it on the way, as before.
*/
export function glassReady() {
  let box: HTMLElement | null = null;
  const cancel = whenQuiet(() => {
    if (window.scrollY > 40) return;
    box = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:fixed;left:30vw;bottom:0;z-index:50;pointer-events:none;--cw:120px;--hx:0px;--hy:0px";
    for (const part of ["back", "rear", "front"]) {
      const glass = document.createElement("span");
      glass.className = `glass glass--${part}`;
      glass.style.opacity = "0.012";
      box.append(glass);
    }
    document.body.append(box);
    let frames = 5;
    const step = () => (frames-- ? void requestAnimationFrame(step) : box?.remove());
    step();
  }, 900);
  return () => {
    cancel();
    box?.remove();
  };
}
