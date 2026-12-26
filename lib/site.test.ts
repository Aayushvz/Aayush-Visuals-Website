import test from "node:test";
import assert from "node:assert/strict";
import { pageMeta, snippet } from "./site.ts";

test("a short text is left alone, without its bold marks", () => {
  assert.equal(snippet("**Fuzion** is a brand."), "Fuzion is a brand.");
});

test("a long text ends at a sentence when one is near enough", () => {
  const first = `${"word ".repeat(22).trim()}.`;
  assert.equal(snippet(`${first} ${"more ".repeat(40)}`), first);
});

test("otherwise it ends at a whole word, inside the limit", () => {
  const out = snippet("alpha, ".repeat(60));
  assert.ok(out.length <= 158);
  assert.match(out, /alpha…$/);
});

test("a page's X card says the page's own title, not the homepage's", () => {
  const m = pageMeta({ title: "Work", description: "d", path: "/work" });
  assert.equal(m.twitter?.title, "Work - Aayush Raj");
  assert.equal(m.openGraph?.title, "Work - Aayush Raj");
  assert.equal(m.alternates?.canonical, "/work");
});
