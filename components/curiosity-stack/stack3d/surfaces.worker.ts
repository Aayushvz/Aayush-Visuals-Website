import * as S from "./surfaces";

/* makes the surfaces named in the message and hands each one back,
   giving its memory away rather than copying it */
const scope = self as unknown as {
  onmessage: (e: MessageEvent<string[]>) => void;
  postMessage: (m: unknown, t: Transferable[]) => void;
};

scope.onmessage = (e) => {
  for (const name of e.data) {
    const raw = (S as unknown as Record<string, () => S.Raw>)[name]();
    scope.postMessage({ name, raw }, raw.maps.map((m) => m.buffer));
  }
};
