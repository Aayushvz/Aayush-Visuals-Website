/* Away from the page: pictures unpacked and cut into strips, and the noise. */
import { clouds } from "./noise";
import { strips } from "./strips";

type Ask = { id: number; blob?: Blob; noise?: number };
const post = (msg: unknown, give: Transferable[] = []) => (self as unknown as Worker).postMessage(msg, give);

self.onmessage = async ({ data: { id, blob, noise } }: MessageEvent<Ask>) => {
  try {
    if (noise) {
      const all = clouds(noise);
      post({ id, got: all }, [all.buffer]);
    } else {
      const cut = await strips(blob!);
      post({ id, got: cut }, cut.parts);
    }
  } catch {
    post({ id, got: null });
  }
};
