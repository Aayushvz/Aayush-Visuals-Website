/* soft noise, five sizes of it on top of each other, that repeats at the edges */
export function clouds(n: number) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sum = new Float32Array(n * n);
  for (let o = 0, cells = 4, amp = 1; o < 5; o++, cells *= 2, amp *= 0.52) {
    const v = Float32Array.from({ length: cells * cells }, rnd);
    for (let y = 0; y < n; y++) {
      const fy = (y / n) * cells;
      const iy = Math.floor(fy);
      const ty = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * cells;
        const ix = Math.floor(fx);
        const tx = (fx - ix) ** 2 * (3 - 2 * (fx - ix));
        const g = (a: number, b: number) => v[((iy + b) % cells) * cells + ((ix + a) % cells)];
        sum[y * n + x] += amp * ((g(0, 0) * (1 - tx) + g(1, 0) * tx) * (1 - ty) + (g(0, 1) * (1 - tx) + g(1, 1) * tx) * ty);
      }
    }
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of sum) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return Uint8Array.from(sum, (v) => ((v - lo) / (hi - lo)) * 255);
}
