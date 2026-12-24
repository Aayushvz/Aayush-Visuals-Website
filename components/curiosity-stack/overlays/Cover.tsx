"use client";

import { useEffect, useState } from "react";
import type { CoverKind } from "@/lib/covers/providers";

/*
  A real cover when one exists, the hand-drawn one when it does not.

  `fallback` is whatever the overlay already draws — those CSS sleeves
  are not a loading state, they are the answer for anything the
  providers have never heard of, and for anyone offline. So nothing
  here ever shows a spinner or an empty box: the fallback renders
  immediately and is replaced only once a real image has decoded.

  The image is loaded straight from the provider's CDN. We never copy
  it into this project.
*/

/* one in-memory cache per page load, so reopening an overlay or
   scrolling a list does not re-ask for covers already resolved */
const resolved = new Map<string, string | null>();

export default function Cover({
  kind,
  query,
  alt,
  className,
  fallback,
  onShape,
}: {
  kind: CoverKind;
  query: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
  /** width over height, once the real cover is here */
  onShape?: (ratio: number) => void;
}) {
  const key = `${kind}:${query}`;
  const [url, setUrl] = useState<string | null>(() => resolved.get(key) ?? null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!query) return;

    if (resolved.has(key)) {
      setUrl(resolved.get(key) ?? null);
      return;
    }

    let live = true;
    const ac = new AbortController();

    fetch(`/api/cover?kind=${kind}&q=${encodeURIComponent(query)}`, {
      signal: ac.signal,
    })
      .then((r) => (r.ok ? r.json() : { url: null }))
      .then((body: { url?: string | null }) => {
        const found = typeof body.url === "string" ? body.url : null;
        resolved.set(key, found);
        if (live) setUrl(found);
      })
      .catch(() => {
        /* offline, blocked, or aborted — the fallback is already on screen */
      });

    return () => {
      live = false;
      ac.abort();
    };
  }, [kind, query, key]);

  if (!url) return <>{fallback}</>;

  return (
    <>
      {/* the drawn sleeve stays until the real one has actually decoded,
          so a slow image never leaves a hole where the cover should be */}
      {!ready && fallback}
      <img
        src={url}
        alt={alt}
        className={className}
        /*
          Not lazy. This image starts hidden behind the drawn sleeve, and
          a lazily-loaded image that is display:none never enters the
          viewport — so the browser never fetches it, onLoad never fires,
          and it stays hidden forever. The lazy hint and the hide-until-
          decoded trick cannot both be true. These are a handful of
          covers inside an overlay the visitor just opened, so eager
          costs nothing.
        */
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          setReady(true);
          onShape?.(e.currentTarget.naturalWidth / (e.currentTarget.naturalHeight || 1));
        }}
        onError={() => {
          resolved.set(key, null);
          setUrl(null);
        }}
        style={ready ? undefined : { display: "none" }}
      />
    </>
  );
}
