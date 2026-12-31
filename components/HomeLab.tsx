"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import PageLink from "@/components/PageLink";
import { EXPERIMENTS } from "@/components/playground/experiments";
import { viewH } from "@/lib/viewport";

/*
  The homepage's side projects: a sideways row of pockets, one per live
  entry on EXPERIMENTS, each in its own colour with the real thing peeking
  out over the top edge. The last one is the way into the city they all
  live in. A new experiment needs an entry in LOOKS below for its colour and
  its picture.
*/

const isExternal = (href: string) => /^https?:\/\//.test(href);

function CardLink({
  href,
  className,
  children,
  label,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
  label: string;
}) {
  if (isExternal(href)) {
    return (
      <a href={href} className={className} target="_blank" rel="noreferrer" aria-label={label}>
        {children}
      </a>
    );
  }
  return (
    <PageLink href={href} className={className} aria-label={label}>
      {children}
    </PageLink>
  );
}

function Arrow({ dir = 1 }: { dir?: 1 | -1 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={dir === -1 ? { transform: "scaleX(-1)" } : undefined}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/*
  What stands in each card, and the card's own colour. The thing is always
  the real one: the batter from the cricket game, the machine from the cab
  dashboard, the frog off the pond, the papers the two generators print and
  a corner of the pixel city.

  `name` is where the title breaks. Every card shows its name on exactly two
  lines, so all the pockets are the same height and the line under the name
  always has its room.
*/
type Look = { name: [string, string]; paint: string; ink: string; src: string; w: number; h: number; paper?: boolean };

const LOOKS: Record<string, Look> = {
  dpl: { name: ["Design", "Premier League"], paint: "#7c3aed", ink: "#fff", src: "/lab/batter.webp", w: 142, h: 399 },
  cat: { name: ["CAT Operator", "Assistant"], paint: "#ffcd11", ink: "#1a1400", src: "/lab/digger.webp", w: 894, h: 1000 },
  pond: { name: ["Lotus", "Pond"], paint: "#12655c", ink: "#fff", src: "/lab/frog.webp", w: 750, h: 420 },
  invoice: { name: ["Invoice", "Generator"], paint: "#2563eb", ink: "#fff", src: "/lab/invoice.webp", w: 840, h: 722, paper: true },
  contract: { name: ["Contract", "Generator Tool"], paint: "#cdbcfb", ink: "#1d1530", src: "/lab/contract.webp", w: 840, h: 722, paper: true },
  city: { name: ["The whole", "city"], paint: "#211c46", ink: "#fff", src: "/lab/city.webp", w: 1184, h: 1016 },
};

/* a pocket in the project's colour with the thing itself standing in it */
function LabCard({ id, href, title, text, cta }: { id: string; href: string; title: string; text: string; cta: string }) {
  const look = LOOKS[id];
  return (
    <li
      className={`labCard labCard--${id}`}
      style={{ "--paint": look.paint, "--on": look.ink, "--ratio": look.w / look.h } as React.CSSProperties}
    >
      <CardLink href={href} className="labCard__link" label={`${title}. ${text} ${cta}.`}>
        <span className="labCard__back" />
        <span className="labCard__well">
          <span className={`labCard__thing${look.paper ? " labCard__thing--paper" : ""}`}>
            <Image src={look.src} alt="" width={look.w} height={look.h} unoptimized draggable={false} />
          </span>
        </span>
        <span className="labCard__pocket">
          <span className="labCard__title">
            {look.name.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </span>
          <span className="labCard__text">{text}</span>
          <span className="labCard__go" aria-hidden>
            <Arrow />
          </span>
        </span>
      </CardLink>
    </li>
  );
}

export default function HomeLab() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const [pinned, setPinned] = useState(false);
  /* how far the row travels sideways, and the still stretches either side
     of that travel. The section is one screen plus all three tall */
  const [dist, setDist] = useState(0);
  const [hold, setHold] = useState({ lead: 0, tail: 0 });
  const [edge, setEdge] = useState({ start: true, end: false });

  /* the things rise out of their pockets the first time the row is seen */
  const [up, setUp] = useState(false);
  useEffect(() => {
    const t = trackRef.current;
    if (!t) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setUp(true);
        io.disconnect();
      },
      { threshold: 0.35 },
    );
    io.observe(t);
    return () => io.disconnect();
  }, []);

  /* the server renders the plain swipeable strip (it has no viewport to
     size a pin against); the pin takes over once the page is live, on
     every screen size */
  useEffect(() => {
    setPinned(true);
  }, []);

  /*
    Pinned mode. The section is one screen plus the row's overflow tall;
    its inner stage is sticky, so it locks to the viewport while the page
    scrolls through that extra height, and the scroll progress through it
    becomes the row's sideways offset. When the last card is in view the
    stage unpins and the page carries on to the next section.
  */
  useEffect(() => {
    if (!pinned) return;
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    let d = 0;
    /* A beat of stillness after the stage locks, before the row starts to
       move, so the section visibly settles first; and a shorter one after
       the last card, before the page carries on */
    let lead = 0;
    let tail = 0;
    let raf = 0;

    /* travel = how far the last card sits past the row's right edge, plus
       the row's own right inset, so the last card stops at the same margin
       the first one starts at (scrollWidth leaves that padding out) */
    const measure = () => {
      const last = track.lastElementChild as HTMLElement | null;
      if (!last) return;
      const prev = track.style.transform;
      track.style.transform = "none";
      const pr = parseFloat(getComputedStyle(track).paddingRight) || 0;
      d = Math.max(0, last.getBoundingClientRect().right + pr - track.getBoundingClientRect().right);
      track.style.transform = prev;
      lead = Math.round(viewH() * 0.18);
      tail = Math.round(viewH() * 0.1);
      setDist(d);
      setHold({ lead, tail });
    };

    /*
      On a phone the row moves in card-sized steps rather than continuously:
      the scroll is split into one segment per step, each card rests fully
      aligned for most of its segment and glides to the next in the middle
      third. A continuous slide on a narrow screen spends most of its time
      with a card sliced in half at the edge; this way it almost never does.
    */
    const stepped = () => window.innerWidth <= 760;
    const ease = (t: number) => t * t * (3 - 2 * t);
    const offset = (p: number) => {
      if (!stepped() || d <= 0) return p * d;
      const card = track.querySelector<HTMLElement>(".labCard");
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const unit = card ? card.offsetWidth + gap : d;
      const stops: number[] = [];
      for (let x = 0; x < d - 1; x += unit) stops.push(x);
      stops.push(d);
      const segs = stops.length - 1;
      if (segs <= 0) return 0;
      const t = p * segs;
      const k = Math.min(Math.floor(t), segs - 1);
      const f = Math.min(Math.max((t - k - 0.33) / 0.34, 0), 1);
      return stops[k] + (stops[k + 1] - stops[k]) * ease(f);
    };

    const update = () => {
      raf = 0;
      const top = section.getBoundingClientRect().top;
      const p = d > 0 ? Math.min(Math.max((-top - lead) / d, 0), 1) : 0;
      track.style.transform = `translate3d(${(-offset(p)).toFixed(1)}px, 0, 0)`;
      setEdge((prev) => {
        const next = { start: p <= 0.001, end: p >= 0.999 };
        return prev.start === next.start && prev.end === next.end ? prev : next;
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      update();
    };

    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    /* Re-measure whenever the row itself changes size, not only on window
       resize: on a phone the first measurement can land before fonts and
       the final layout settle, and a stale travel stops the row short of
       its last card. Once the page has fully loaded, measure once more. */
    const ro = new ResizeObserver(onResize);
    ro.observe(track);
    window.addEventListener("load", onResize);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onResize);
      track.style.transform = "";
    };
  }, [pinned]);

  /* swipe mode: the arrows follow the strip's own scroll position */
  useEffect(() => {
    if (pinned) return;
    const t = trackRef.current;
    if (!t) return;
    const sync = () =>
      setEdge({
        start: t.scrollLeft <= 4,
        end: t.scrollLeft + t.clientWidth >= t.scrollWidth - 4,
      });
    sync();
    t.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      t.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [pinned]);

  /* one card (plus its gap) per press. Pinned, that means scrolling the
     page by the same amount, since page scroll is what drives the row */
  const step = useCallback(
    (dir: 1 | -1) => {
      const t = trackRef.current;
      const section = sectionRef.current;
      const card = t?.querySelector<HTMLElement>(".labCard");
      if (!t || !card || !section) return;
      const gap = parseFloat(getComputedStyle(t).columnGap) || 0;
      const unit = card.offsetWidth + gap;

      if (!pinned) {
        t.scrollBy({ left: dir * unit, behavior: "smooth" });
        return;
      }
      const sectionTop =
        section.getBoundingClientRect().top + window.scrollY + hold.lead;
      const current = Math.min(Math.max(window.scrollY - sectionTop, 0), dist);
      /* snap to the card grid so repeated presses land on whole cards */
      const target = Math.min(
        Math.max((Math.round(current / unit) + dir) * unit, 0),
        dist,
      );
      window.scrollTo({ top: sectionTop + target, behavior: "smooth" });
    },
    [pinned, dist, hold.lead],
  );

  return (
    <section
      className={`lab${pinned ? " lab--pinned" : ""}${up ? " is-up" : ""}`}
      id="experiments"
      suppressHydrationWarning
      aria-labelledby="lab-heading"
      ref={sectionRef}
      style={
        pinned
          ? { height: `calc(100vh + ${dist + hold.lead + hold.tail}px)` }
          : undefined
      }
    >
      <div className="lab__stage">
        <div className="lab__head">
          <div>
            <h2 className="display lab__title" id="lab-heading" data-reveal>
              Experimental tools
              <br />
              and toys I have built
            </h2>
          </div>
          <div className="lab__nav">
            <button
              type="button"
              className="lab__arrow"
              aria-label="Previous experiments"
              onClick={() => step(-1)}
              disabled={edge.start}
            >
              <Arrow dir={-1} />
            </button>
            <button
              type="button"
              className="lab__arrow"
              aria-label="Next experiments"
              onClick={() => step(1)}
              disabled={edge.end}
            >
              <Arrow />
            </button>
          </div>
        </div>

        <ul className="lab__track" ref={trackRef}>
          {EXPERIMENTS.filter((e) => LOOKS[e.id]).map((e) => (
            <LabCard key={e.id} id={e.id} href={e.href} title={e.title} text={e.tagline} cta={e.cta} />
          ))}
          <LabCard
            id="city"
            href="/playground"
            title="The whole city"
            text="Walk around a pixel city where all of these live."
            cta="Enter the city"
          />
        </ul>
      </div>
    </section>
  );
}
