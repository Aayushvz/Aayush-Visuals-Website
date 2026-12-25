"use client";

import type { CSSProperties, ReactNode, Ref } from "react";
import Icon from "./icons";
import Modal from "./Modal";
import type { Work } from "./works";

/* A shop window: the work itself running behind the glass, and the door.
   `hint` is the key that opens the door, where one does. */
export function WorkCard({ work: w, hint, go, onClose }: { work: Work; hint?: string; go?: Ref<HTMLAnchorElement>; onClose: () => void }) {
  const away = /^https?:/.test(w.href);
  const Cover = w.cover;
  return (
    <Shop
      accent={w.accent} on={w.onAccent} kind={w.kind} title={w.title} line={w.line} blurb={w.blurb} tags={w.tags} onClose={onClose}
      window={w.video ? (
        <video src={w.video} poster={w.poster} autoPlay muted loop playsInline disablePictureInPicture aria-hidden="true" tabIndex={-1} />
      ) : w.poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={w.poster} alt="" />
      ) : Cover ? (
        <div className="wrk__cover"><Cover /></div>
      ) : null}
    >
      <a ref={go} className="wrk__go" data-first href={w.href} {...(away ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {w.cta}
        {hint ? <kbd>{hint}</kbd> : <Icon name={away ? "out" : "play"} size={16} />}
      </a>
    </Shop>
  );
}

type ShopProps = { accent: string; on: string; kind: string; title: string; line?: string; blurb: string; tags?: string[]; window: ReactNode; children: ReactNode; onClose: () => void };
export function Shop({ accent, on, kind, title, line, blurb, tags = [], window: glass, children, onClose }: ShopProps) {
  return (
    <article className="wrk" style={{ "--a": accent, "--on": on } as CSSProperties}>
      <div className="wrk__awning" aria-hidden="true" />
      <div className="wrk__window">{glass}</div>
      <div className="wrk__text">
        <p className="wrk__kind">{kind}</p>
        <h2>{title}</h2>
        {line && <p className="wrk__line">{line}</p>}
        <p className="wrk__blurb">{blurb}</p>
        {tags.length > 0 && <ul className="wrk__tags">{tags.map((t) => <li key={t}>{t}</li>)}</ul>}
        {children}
      </div>
      <button type="button" className="cty-x" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
    </article>
  );
}

/* over everything, for where there is no street to stand in: the Game Boy and
   the plain list */
export default function ProjectPanel({ work, onClose }: { work: Work; onClose: () => void }) {
  return (
    <Modal label={work.title} kind="work" onClose={onClose}>
      <WorkCard work={work} onClose={onClose} />
    </Modal>
  );
}
