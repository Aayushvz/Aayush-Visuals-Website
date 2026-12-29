/*
  The hero's opening frame, as part of the page itself: the backdrop and the
  logo photographed from the 3D scene (scripts/hero-still.mjs) and the name as
  type, each sized and placed by the same rules as the scene (zhu.css; the
  numbers are Scene's and NameType's).

  So the hero is there from the first paint, on any connection, and the live
  scene fades in over its own likeness whenever it is ready. Without WebGL,
  this simply stays.
*/
export default function FirstPicture({ gone }: { gone: boolean }) {
  return (
    <div className={`zh-first${gone ? " is-gone" : ""}`} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="zh-first__back" src="/hero/backdrop.webp" alt="" width={1536} height={640} fetchPriority="high" decoding="async" draggable={false} />
      <span className="zh-first__name">
        aayush
        <br />
        visuals
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="zh-first__mark" src="/hero/mark.webp" alt="" width={768} height={576} fetchPriority="high" decoding="async" draggable={false} />
    </div>
  );
}
