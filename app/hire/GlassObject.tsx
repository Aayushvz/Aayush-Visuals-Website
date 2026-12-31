import type { Ref } from "react";

/*
  A glass object standing in the room above a pane, its foot behind the glass.
  It is there twice, clear above the pane's edge and blurred below it, one
  exactly over the other, so nothing has to be blurred by the browser.
  The pictures are made by scripts/hire-art/objects.py.

  decoding="sync" is not decoration. Decoded on the side, a picture that lands
  while its card is being moved by the scroll is sometimes never drawn at all
  in Chrome: loaded, sized, and an empty space for good. The same goes for the
  pictures in Boards.tsx.
*/
export default function GlassObject({ name, ref }: { name: string; ref?: Ref<HTMLDivElement> }) {
  return (
    <div className="object" ref={ref} aria-hidden>
      <span className="object__clear">
        <img src={`/hire/${name}.webp`} alt="" width={720} height={720} loading="lazy" decoding="sync" />
      </span>
      <span className="object__soft">
        <img src={`/hire/${name}-soft.webp`} alt="" width={90} height={90} loading="lazy" decoding="sync" />
      </span>
    </div>
  );
}
