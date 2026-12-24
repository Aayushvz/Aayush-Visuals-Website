/*
  The height of the screen, as the layout sees it.

  On a phone, window.innerHeight changes while you scroll: the browser's bar
  slides away and the number grows by 60 to 110px. Anything sized or timed
  from it grows or jumps at that moment. CSS `100vh` does not move (it is the
  screen with the bar away), so the pinned sections are sized with it and the
  scroll maths reads the same number from here.

  It is measured once and kept, so calling it in a frame loop costs nothing.
*/
let height = 0;
let width = 0;
let bound = false;

function measure() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  height = probe.offsetHeight || window.innerHeight || 1;
  probe.remove();
  width = window.innerWidth;
}

export function viewH(): number {
  if (typeof window === "undefined" || !document.body) return 1;
  if (!bound) {
    bound = true;
    const touch = window.matchMedia("(pointer: coarse)");
    /* capture, so this is up to date before any other resize listener asks */
    window.addEventListener(
      "resize",
      () => {
        /* the bar coming and going: same width, nothing has changed */
        if (touch.matches && window.innerWidth === width) return;
        height = 0;
      },
      { capture: true, passive: true }
    );
  }
  if (!height) measure();
  return height;
}
