/*
  A picture, unpacked and cut into strips. A whole one of them takes longer to
  hand to the graphics card than a frame lasts, so it goes over a strip at a
  time (engine.ts).
*/
export type Cut = { wide: number; tall: number; parts: ImageBitmap[]; at: number[] };

/* how many pixels go over in one go */
const MOST = 1.1e6;

export async function strips(blob: Blob): Promise<Cut> {
  const all = await createImageBitmap(blob);
  const { width: wide, height: tall } = all;
  const step = Math.max(64, Math.floor(MOST / wide));
  if (step >= tall) return { wide, tall, parts: [all], at: [0] };
  const at: number[] = [];
  for (let y = 0; y < tall; y += step) at.push(y);
  const parts = await Promise.all(at.map((y) => createImageBitmap(all, 0, y, wide, Math.min(step, tall - y))));
  all.close();
  return { wide, tall, parts, at };
}
