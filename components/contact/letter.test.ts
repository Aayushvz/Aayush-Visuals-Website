import test from "node:test";
import assert from "node:assert/strict";
import { CONTACT_EMAIL, mailto } from "./letter.ts";

test("everything written on the card reaches the mail", () => {
  const l = { name: "Mia & Co", email: "mia@example.com", about: "A role? 100%", message: "Hi,\nline two + more #1" };
  const url = mailto(l);
  assert.ok(url.startsWith(`mailto:${CONTACT_EMAIL}?subject=`));
  const q = new Map(url.split("?").slice(1).join("?").split("&").map((s) => s.split("=") as [string, string]));
  assert.equal(decodeURIComponent(q.get("subject")!), "A role? 100%");
  assert.equal(decodeURIComponent(q.get("body")!), "Dear Aayush,\r\n\r\nHi,\r\nline two + more #1\r\n\r\nMia & Co\r\nmia@example.com");
});

test("a card with no subject still gets one", () => {
  assert.ok(mailto({ name: "Mia", email: "m@x.co", about: " ", message: "Hi" }).includes("subject=Hello%20from%20Mia&"));
});
