import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pickCover,
  queryFor,
  searchUrl,
  upscaleItunesArt,
} from "./providers.ts";

/** searchUrl is nullable for the keyed providers; assert it resolved */
const url = (v: string | null) => {
  assert.ok(v, "expected a search URL");
  return v as string;
};

test("a music query goes to iTunes as a song", () => {
  const u = url(searchUrl("music", "Daft Punk Veridis Quo"));
  assert.ok(u.startsWith("https://itunes.apple.com/search?"));
  assert.ok(u.includes("entity=song"));
  assert.ok(u.includes("Daft%20Punk"));
});

test("a book query goes to Open Library", () => {
  const u = url(searchUrl("book", "Jony Ive Leander Kahney"));
  assert.ok(u.startsWith("https://openlibrary.org/search.json?"));
  assert.ok(u.includes("limit=1"));
});

test("films and games need a key, and say so by returning null", () => {
  assert.equal(searchUrl("movie", "Arrival"), null);
  assert.equal(searchUrl("game", "Hades"), null);
});

test("with a key, films go to TMDB and games to RAWG", () => {
  const m = url(searchUrl("movie", "Arrival", { tmdb: "KEY1" }));
  assert.ok(m.startsWith("https://api.themoviedb.org/3/search/movie?"));
  assert.ok(m.includes("api_key=KEY1"));

  const g = url(searchUrl("game", "Hades", { rawg: "KEY2" }));
  assert.ok(g.startsWith("https://api.rawg.io/api/games?"));
  assert.ok(g.includes("key=KEY2"));
});

test("a query with an ampersand is escaped, not left to break the URL", () => {
  const u = url(searchUrl("music", "Khruangbin & Leon Bridges Texas Sun"));
  assert.ok(u.includes("%26"), "the ampersand must be encoded");
  assert.equal(u.split("?").length, 2, "only one query separator");
});

test("iTunes art is asked for at a usable size", () => {
  const small = "https://is1-ssl.mzstatic.com/image/thumb/abc/100x100bb.jpg";
  assert.equal(
    upscaleItunesArt(small),
    "https://is1-ssl.mzstatic.com/image/thumb/abc/600x600bb.jpg"
  );
});

test("a URL that is not a sized thumbnail is left alone", () => {
  const odd = "https://is1-ssl.mzstatic.com/image/thumb/abc/cover.jpg";
  assert.equal(upscaleItunesArt(odd), odd);
});

test("a song result yields an upscaled cover", () => {
  const cover = pickCover("music", {
    results: [
      { artworkUrl100: "https://is1-ssl.mzstatic.com/a/100x100bb.jpg" },
    ],
  });
  assert.equal(cover, "https://is1-ssl.mzstatic.com/a/600x600bb.jpg");
});

test("a book result yields an Open Library cover", () => {
  assert.equal(
    pickCover("book", { docs: [{ cover_i: 8231856 }] }),
    "https://covers.openlibrary.org/b/id/8231856-L.jpg"
  );
});

test("a book with no cover on file is null, not a broken URL", () => {
  assert.equal(pickCover("book", { docs: [{ title: "x" }] }), null);
  assert.equal(pickCover("book", { docs: [{ cover_i: 0 }] }), null);
});

test("empty and malformed responses are null", () => {
  for (const body of [null, undefined, {}, [], "nope", 7, { results: [] }, { docs: [] }]) {
    assert.equal(pickCover("music", body), null, `music: ${JSON.stringify(body)}`);
    assert.equal(pickCover("book", body), null, `book: ${JSON.stringify(body)}`);
  }
});

test("a non-https artwork URL is refused", () => {
  assert.equal(
    pickCover("music", { results: [{ artworkUrl100: "http://insecure/100x100bb.jpg" }] }),
    null
  );
});

test("the search text is built from what each kind knows", () => {
  assert.equal(
    queryFor("music", { title: "Veridis Quo", artist: "Daft Punk" }),
    "Daft Punk Veridis Quo"
  );
  assert.equal(
    queryFor("book", { title: "Jony Ive", author: "Leander Kahney" }),
    "Jony Ive Leander Kahney"
  );
  assert.equal(queryFor("movie", { title: "Arrival" }), "Arrival");
});

test("a missing artist or author does not leave stray spaces", () => {
  assert.equal(queryFor("music", { title: "Awake" }), "Awake");
  assert.equal(queryFor("book", { title: "Helvetica" }), "Helvetica");
});

test("a TMDB result yields a poster", () => {
  assert.equal(
    pickCover("movie", { results: [{ poster_path: "/abc123.jpg" }] }),
    "https://image.tmdb.org/t/p/w500/abc123.jpg"
  );
});

test("a RAWG result yields box art", () => {
  assert.equal(
    pickCover("game", {
      results: [{ background_image: "https://media.rawg.io/media/games/x.jpg" }],
    }),
    "https://media.rawg.io/media/games/x.jpg"
  );
});

test("a film with no poster on file is null", () => {
  assert.equal(pickCover("movie", { results: [{ title: "x" }] }), null);
  assert.equal(pickCover("movie", { results: [{ poster_path: "abc.jpg" }] }), null);
});

test("pickTrack reads the preview, an upscaled sleeve and the year", async () => {
  const { pickTrack } = await import("./providers.ts");
  const t = pickTrack({
    results: [
      {
        previewUrl: "https://audio-ssl.itunes.apple.com/a.m4a",
        artworkUrl100: "https://is1-ssl.mzstatic.com/x/100x100bb.jpg",
        trackViewUrl: "https://music.apple.com/t",
        collectionName: "Discovery",
        releaseDate: "2001-03-12T08:00:00Z",
      },
    ],
  });
  assert.deepEqual(t, {
    preview: "https://audio-ssl.itunes.apple.com/a.m4a",
    art: "https://is1-ssl.mzstatic.com/x/600x600bb.jpg",
    url: "https://music.apple.com/t",
    album: "Discovery",
    year: "2001",
  });
  assert.equal(pickTrack({ results: [] }), null);
  assert.equal(pickTrack({ results: [{ previewUrl: "http://insecure" }] })?.preview, null);
});
