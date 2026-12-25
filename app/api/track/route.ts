import { pickTrack, searchUrl, songUrl } from "@/lib/covers/providers";

/*
  Song lookup for the music overlay. GET /api/track?id=<Apple song id>, or
  ?q=<artist title> where there is none.

  Returns { track: { preview, art, url, album, year } } or { track: null }.
  Same guard rails as /api/cover: capped query, short upstream timeout,
  a day of edge cache, and a failure is a null rather than an error —
  the player just shows the drawn sleeve and a disabled play button.
*/

export const runtime = "nodejs";
export const revalidate = 86400;

const MAX_QUERY = 120;

const answer = (track: unknown, cacheSeconds: number) =>
  new Response(JSON.stringify({ track }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "cache-control": `public, s-maxage=${cacheSeconds}, stale-while-revalidate=604800`,
    },
  });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get("id") ?? "";
  const query = (params.get("q") ?? "").trim();
  if (!/^\d{1,12}$/.test(id) && (!query || query.length > MAX_QUERY)) return answer(null, 60);

  const target = songUrl(id) ?? searchUrl("music", query);
  if (!target) return answer(null, 3600);

  try {
    const upstream = await fetch(target, {
      signal: AbortSignal.timeout(4000),
      headers: { accept: "application/json" },
      next: { revalidate },
    });
    if (!upstream.ok) return answer(null, 300);
    return answer(pickTrack(await upstream.json()), 86400);
  } catch {
    return answer(null, 300);
  }
}
