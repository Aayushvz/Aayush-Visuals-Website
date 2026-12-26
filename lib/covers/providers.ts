/*
  Where cover art comes from.

  Album sleeves, book jackets, film posters and box art belong to the
  labels, publishers and studios that made them. We do not copy them
  into this repo and we do not re-host them: these helpers only build
  the query, and read a URL out of the answer. The browser then loads
  the image from the provider's own CDN, which is what these endpoints
  exist for.

  Everything here is pure — a string in, a string out — so the parsing
  can be tested without a network.
*/

export type CoverKind = "music" | "movie" | "book" | "game";

/*
  Which providers need a key.

  Music and books are keyless: Apple's Search API and Open Library are
  both open. Films and games are not — iTunes no longer returns any
  movie results at all (Apple retired that catalogue, so `media=movie`
  answers resultCount 0 for everything), and no open database serves box
  art. Both fall back to the overlay's own artwork until a key exists.
*/
export type Keys = { tmdb?: string; rawg?: string };

/** the query to ask a provider for one title's cover */
export function searchUrl(
  kind: CoverKind,
  query: string,
  keys: Keys = {}
): string | null {
  const q = encodeURIComponent(query.trim());

  if (kind === "book") {
    /* Open Library is open data and documents this endpoint for exactly
       this use. `fields` keeps the response small. */
    return `https://openlibrary.org/search.json?q=${q}&limit=1&fields=cover_i,title`;
  }

  if (kind === "music") {
    return `https://itunes.apple.com/search?term=${q}&entity=song&limit=1`;
  }

  if (kind === "movie") {
    if (!keys.tmdb) return null;
    return `https://api.themoviedb.org/3/search/movie?api_key=${keys.tmdb}&query=${q}&page=1`;
  }

  if (!keys.rawg) return null;
  return `https://api.rawg.io/api/games?key=${keys.rawg}&search=${q}&page_size=1`;
}

/** one exact song, by Apple's own number for it */
export const songUrl = (id: string): string | null =>
  /^\d{1,12}$/.test(id) ? `https://itunes.apple.com/lookup?id=${id}` : null;

/*
  iTunes hands back a 100px thumbnail. The same path serves any size, so
  asking for 600 costs nothing extra and stops the sleeve looking like a
  stamp on a retina screen.
*/
export function upscaleItunesArt(url: string, size = 600): string {
  return url.replace(/\/\d+x\d+bb\.(jpg|png)$/i, `/${size}x${size}bb.$1`);
}

type Unknown = Record<string, unknown>;

const isObj = (v: unknown): v is Unknown =>
  typeof v === "object" && v !== null;

/**
 * Pull the cover URL out of a provider response.
 * Returns null for anything unexpected — a missing result, a shape we
 * do not recognise, a cover id of zero — so a caller never has to guess
 * whether it got a usable image.
 */
export function pickCover(kind: CoverKind, body: unknown): string | null {
  if (!isObj(body)) return null;

  if (kind === "book") {
    const docs = body.docs;
    if (!Array.isArray(docs) || docs.length === 0) return null;
    const first = docs[0];
    if (!isObj(first)) return null;
    const id = first.cover_i;
    if (typeof id !== "number" || !Number.isFinite(id) || id <= 0) return null;
    return `https://covers.openlibrary.org/b/id/${id}-L.jpg`;
  }

  const results = body.results;
  if (!Array.isArray(results) || results.length === 0) return null;
  const first = results[0];
  if (!isObj(first)) return null;

  if (kind === "movie") {
    const path = first.poster_path;
    if (typeof path !== "string" || !path.startsWith("/")) return null;
    return `https://image.tmdb.org/t/p/w500${path}`;
  }

  if (kind === "game") {
    const art = first.background_image;
    if (typeof art !== "string" || !art.startsWith("https://")) return null;
    return art;
  }

  const art = first.artworkUrl100;
  if (typeof art !== "string" || !art.startsWith("https://")) return null;
  return upscaleItunesArt(art);
}

/** the text we search a provider with, built from what the data knows */
export function queryFor(
  kind: CoverKind,
  item: { title: string; artist?: string; author?: string; year?: string }
): string {
  if (kind === "music") return `${item.artist ?? ""} ${item.title}`.trim();
  if (kind === "book") return `${item.title} ${item.author ?? ""}`.trim();
  return item.title.trim();
}

/*
  A playable song: Apple's 30-second preview plus the sleeve, read from
  the same Search API answer. Previews are what Apple publishes these
  URLs for, and like the artwork they stream from Apple's CDN — nothing
  is copied here.
*/
export type TrackInfo = {
  preview: string | null;
  art: string | null;
  url: string | null;
  album: string | null;
  year: string | null;
};

export function pickTrack(body: unknown): TrackInfo | null {
  if (!isObj(body)) return null;
  const results = body.results;
  if (!Array.isArray(results) || results.length === 0) return null;
  const first = results[0];
  if (!isObj(first)) return null;

  const https = (v: unknown) =>
    typeof v === "string" && v.startsWith("https://") ? v : null;

  const art = https(first.artworkUrl100);
  const date = typeof first.releaseDate === "string" ? first.releaseDate : "";
  return {
    preview: https(first.previewUrl),
    art: art ? upscaleItunesArt(art) : null,
    url: https(first.trackViewUrl),
    album: typeof first.collectionName === "string" ? first.collectionName : null,
    year: /^\d{4}/.test(date) ? date.slice(0, 4) : null,
  };
}
