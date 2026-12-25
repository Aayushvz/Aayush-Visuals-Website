/*
  The colours between two years. Mixed as plain red, green and blue, orange on
  its way to blue goes through brown; so they are mixed by lightness, strength
  and hue instead, which takes it round by way of pink and violet, like dusk.
*/

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/* oklch, with the hue in turns */
export function toLch(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) / (2 * Math.PI) + 1) % 1];
}

/* back to red, green and blue, each 0 to 255 */
export function toRgb([L, C, H]: [number, number, number]): number[] {
  const a = C * Math.cos(H * 2 * Math.PI);
  const b = C * Math.sin(H * 2 * Math.PI);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.max(0, Math.min(255, gam(Math.max(0, v)) * 255)));
}

/* -> the colour `x` years along: 0 the wall, 1 the paint */
export function skyColours(years: { wall: string; paint: string }[]) {
  const all = years.map((y) => [toLch(y.wall), toLch(y.paint)]);
  /* which way round the hues go is settled by the wall, for both of them */
  const way = all.map((y, i) => {
    const next = all[i + 1];
    return next ? ((next[0][2] - y[0][2] + 1.5) % 1) - 0.5 : 0;
  });
  return (x: number, which: 0 | 1) => {
    const i = Math.max(0, Math.min(all.length - 1, Math.floor(x)));
    const f = Math.max(0, Math.min(1, x - i));
    const from = all[i][which];
    const to = all[Math.min(all.length - 1, i + 1)][which];
    if (f === 0) return toRgb(from);
    let turn = to[2] - from[2];
    turn -= Math.round(turn - way[i]);
    return toRgb([from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, from[2] + turn * f]);
  };
}
