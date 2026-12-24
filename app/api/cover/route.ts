import {
  pickCover,
  searchUrl,
  type CoverKind,
} from "@/lib/covers/providers";

/*
  Cover lookup. GET /api/cover?kind=music|movie|book&q=<title>

  Returns { url } — a link to the provider's own CDN — or { url: null }
  when nothing was found. Music comes from Apple and books from Open
  Library, both keyless. Films need TMDB_API_KEY and games need
  RAWG_API_KEY; without those this answers null and the overlay keeps
  its own drawn artwork. The image itself is never proxied through
  here: the browser fetches it straight from Apple or Open Library, so
  this site never stores or re-serves artwork it does not own.

  It exists at all because the providers do not reliably send CORS
  headers, and because a server-side hop lets the answer be cached
  rather than re-asked on every overlay open.

  Guard rails, because this is a public endpoint on a portfolio:
  - the query is capped in length and the kind must be one we know;
  - upstream gets a short timeout, so a slow provider cannot pin a
    request open;
  - answers are cached for a day at the edge, since a book's cover does
    not change;
  - a failure returns { url: null } rather than an error, because the
    overlay has its own artwork to fall back to and a missing cover is
    not worth breaking the panel over.
*/

export const runtime = "nodejs";
export const revalidate = 86400;

const KINDS = new Set<CoverKind>(["music", "movie", "book", "game"]);
const MAX_QUERY = 120;
const UPSTREAM_TIMEOUT_MS = 4000;

const answer = (url: string | null, cacheSeconds: number) =>
  new Response(JSON.stringify({ url }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "cache-control": `public, s-maxage=${cacheSeconds}, stale-while-revalidate=604800`,
    },
  });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind") as CoverKind | null;
  const query = (params.get("q") ?? "").trim();

  if (!kind || !KINDS.has(kind) || !query || query.length > MAX_QUERY) {
    /* a bad request is still cacheable, briefly — it is almost always a
       typo in a data file rather than something that will start working */
    return answer(null, 60);
  }

  /*
    Films and games need a key. Without one there is nothing to ask, so
    say so immediately rather than spending a round trip to find out —
    the overlay draws its own artwork either way.
  */
  const target = searchUrl(kind, query, {
    tmdb: process.env.TMDB_API_KEY,
    rawg: process.env.RAWG_API_KEY,
  });
  if (!target) return answer(null, 3600);

  try {
    const upstream = await fetch(target, {
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        /* Open Library asks callers to identify themselves */
        "user-agent": "aayushvisuals-portfolio/1.0 (curiosity stack covers)",
        accept: "application/json",
      },
      next: { revalidate },
    });

    if (!upstream.ok) return answer(null, 300);

    return answer(pickCover(kind, await upstream.json()), 86400);
  } catch {
    /* timeout, network, or a provider answering with something that is
       not JSON. The overlay draws its own art instead. */
    return answer(null, 300);
  }
}
