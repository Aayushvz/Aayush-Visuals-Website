/*
  Where the skill cards sit and how they travel. No React and no DOM in here,
  so it can be tested on its own. Every length is a pixel measured from the
  top left of the stage; a card's position is its centre.
*/

/* the art: cards are 1000 x 628, and the holder is drawn in card widths
   (scripts/holder-art/build.py, which has to agree with these) */
export const CARD_RATIO = 0.628;
export const HOLDER = { w: 1.24, h: 0.8, rear: 0.665, front: 0.475 };

/* how each card sits in the holder: the height of its foot above the
   holder's foot, a touch of sideways slack, and which pocket it is in. The
   first out is the one at the very front. */
export const SLOTS = [
  { foot: 0.07, dx: 0.004, r: 0, rear: false },
  { foot: 0.11, dx: -0.006, r: -0.3, rear: false },
  { foot: 0.15, dx: 0.005, r: 0.35, rear: false },
  { foot: 0.255, dx: -0.004, r: 0.25, rear: true },
  { foot: 0.295, dx: 0.006, r: -0.35, rear: true },
  { foot: 0.335, dx: 0, r: 0.2, rear: true },
];

/* the first part of a card's journey is straight up out of the pocket */
export const CLEAR = 0.38;
const LIFT = 0.46;

export type Spot = { x: number; y: number; r: number };
export type Layout = { card: number; holder: { x: number; foot: number }; spots: Spot[] };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* `foot` is where the title at the bottom of the stage begins */
export function layout(w: number, h: number, foot: number): Layout {
  if (w / h > 1.05 && w >= 760) {
    /* wide: the holder in the middle, three cards down either side. On a
       narrow window the nav reaches over the columns, so they start under it */
    const top = w < 1300 ? 96 : 44;
    const bottom = foot - 18;
    const card = clamp(Math.min((bottom - top) / 3 / CARD_RATIO, w * 0.182, (w - 150) / 3.3), 120, 330);
    const ch = card * CARD_RATIO;
    const edge = (HOLDER.w / 2) * card;
    const side = Math.min(edge + (w / 2 - edge) / 2, edge + card / 2 + 150);
    const mid = (top + bottom) / 2;
    const pitch = Math.min((bottom - top - ch) / 2, ch + 34);
    const out = Math.min(card * 0.1, w / 2 - side - card / 2 - 10);
    const spots: Spot[] = [];
    [
      [-0.35, -4.5, 5],
      [1, 3, -2.5],
      [-0.1, -3, 4],
    ].forEach(([k, rl, rr], row) => {
      const y = mid + (row - 1) * pitch;
      spots.push({ x: w / 2 - side - k * out, y, r: rl }, { x: w / 2 + side + k * out, y, r: rr });
    });
    return { card, holder: { x: w / 2, foot: mid + (HOLDER.h / 2 + 0.1) * card }, spots };
  }

  /* tall: two columns of three with the holder underneath */
  const top = w < 641 ? 88 : 112;
  const bottom = foot - 22;
  const room = bottom - top;
  const peek = 0.99; // the holder and the cards standing out of it
  const card = clamp(Math.min((w - 40) / 2, 260, (room - 20) / (CARD_RATIO + 2 * 0.61 + peek)), 96, 260);
  const pitch = Math.min(0.69 * card, (room - 20 - (CARD_RATIO + peek) * card) / 2);
  const slack = Math.max(0, room - 20 - (CARD_RATIO + peek) * card - 2 * pitch);
  const x = card / 2 + 6;
  const spots: Spot[] = [];
  [
    [-2.5, 2],
    [1.5, -2],
    [-1.5, 2.5],
  ].forEach(([rl, rr], row) => {
    const y = top + slack / 3 + (CARD_RATIO * card) / 2 + row * pitch;
    spots.push({ x: w / 2 - x, y, r: rl }, { x: w / 2 + x, y, r: rr });
  });
  return { card, holder: { x: w / 2, foot: bottom - slack / 3 }, spots };
}

export type Pose = { x: number; y: number; r: number; /* lifted, 0-1 */ up: number; inside: boolean };

const smooth = (t: number) => t * t * (3 - 2 * t);

/*
  Card i at t: 0 is home in its pocket, 1 is in its place.

  Up to CLEAR it only goes straight up, so it can never cut through the
  glass. After that it follows one curve that leaves in the direction it was
  already moving, at the speed it was already moving, and comes down on its
  place from slightly above.
*/
export function pose(i: number, t: number, l: Layout): Pose {
  const s = SLOTS[i];
  const to = l.spots[i];
  const c = l.card;
  const x0 = l.holder.x + s.dx * c;
  const y0 = l.holder.foot - (s.foot + CARD_RATIO / 2) * c;
  const y1 = y0 - LIFT * c;
  if (t <= CLEAR) return { x: x0, y: y0 + (y1 - y0) * (t / CLEAR), r: s.r, up: 0, inside: true };

  const u = (t - CLEAR) / (1 - CLEAR);
  const v = 1 - u;
  const lead = (LIFT * c * (1 - CLEAR)) / (3 * CLEAR); // matches the speed at the lip
  const ax = x0;
  const ay = y1 - lead;
  const bx = to.x + (x0 - to.x) * 0.22;
  const by = to.y - 0.16 * c;
  const k0 = v * v * v;
  const k1 = 3 * v * v * u;
  const k2 = 3 * v * u * u;
  const k3 = u * u * u;
  const e = smooth(clamp(u, 0, 1));
  /* leans into the turn on the way over */
  const lean = Math.sign(to.x - x0) * 7 * Math.sin(Math.PI * clamp(u, 0, 1)) * (1 - u);
  return {
    x: k0 * x0 + k1 * ax + k2 * bx + k3 * to.x,
    y: k0 * y1 + k1 * ay + k2 * by + k3 * to.y,
    r: s.r + (to.r - s.r) * e + lean,
    up: Math.sin(Math.PI * clamp(u, 0, 1) ** 0.8),
    inside: false,
  };
}

/* ---- the scroll ----
   In hundredths of a screen from where the section locks. One card leaves
   every STEP; all six are out by 170, and the page holds from there until the
   next section starts to rise at 350. */
export const FIRST = 30;
export const STEP = 28;
const BACK = 6;

/* how many cards should be out. A card goes home a little later than it came
   out, so resting on a line never makes it flicker */
export function countAt(pos: number, was: number, total = SLOTS.length) {
  const down = clamp(Math.floor((pos - FIRST) / STEP) + 1, 0, total);
  if (down >= was) return down;
  return Math.max(down, Math.min(was, clamp(Math.floor((pos + BACK - FIRST) / STEP) + 1, 0, total)));
}

/* how close the next one is to leaving, 0-1 */
export function nextAt(pos: number, count: number) {
  return clamp((pos - (FIRST + (count - 1) * STEP)) / STEP, 0, 1);
}
