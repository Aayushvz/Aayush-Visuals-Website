/*
  Renders the objects in the Curiosity Stack's desktop scenes.

    node scripts/stage-objects/bake.mjs [name ...]

  Each is a small 3D model lit by a few hundred area-light samples in
  headless Chrome and written to public/stack as webp. Nothing here
  ships; only the images do.
*/
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const out = path.join(root, "public/stack");
const only = process.argv.slice(2);

const page = `<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/stage-objects/scenes.js"></script>`;
const server = http
  .createServer((q, r) => {
    const u = decodeURIComponent(q.url.split("?")[0]);
    if (u === "/") return r.writeHead(200, { "content-type": "text/html" }).end(page);
    let f = path.join(root, u);
    if (!path.extname(f)) f += ".ts";
    if (!f.startsWith(root) || !fs.existsSync(f)) return r.writeHead(404).end();
    let body = fs.readFileSync(f);
    if (f.endsWith(".ts")) body = ts.transpile(body.toString(), { target: 9, module: 99 });
    r.writeHead(200, { "content-type": "text/javascript" }).end(body);
  })
  .listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const origin = `http://127.0.0.1:${server.address().port}/`;

const port = 9800 + Math.floor(Math.random() * 150);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "bake-"));
const chrome = spawn(
  process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "--use-angle=d3d11", "--ignore-gpu-blocklist", "about:blank"],
  { stdio: "ignore" }
);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let tab;
for (let i = 0; i < 80 && !tab; i++) {
  try {
    tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  } catch {}
  if (!tab) await wait(200);
}
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id) waiting.get(d.id)?.(d);
  else if (d.method === "Runtime.exceptionThrown") console.error(d.params.exceptionDetails.exception?.description);
  else if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") console.error(d.params.args.map((a) => a.value).join(" ").slice(0, 600));
};
const send = (method, params = {}) =>
  new Promise((r) => {
    waiting.set(++id, r);
    ws.send(JSON.stringify({ id, method, params }));
  });
const ev = async (expression) => {
  const d = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (d.result.exceptionDetails) throw new Error(d.result.exceptionDetails.exception?.description);
  return d.result.result.value;
};
let failed = false;
try {
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Page.navigate", { url: origin });
  for (let i = 0; i < 100 && !(await ev("!!window.bake")); i++) await wait(100);
  fs.mkdirSync(out, { recursive: true });
  const names = await ev("window.bakeNames");
  for (const n of names) {
    if (only.length && !only.includes(n)) continue;
    const b64 = await ev(`window.bake(${JSON.stringify(n)})`);
    const png = Buffer.from(b64.split(",")[1], "base64");
    const info = await sharp(png).webp({ quality: 93, alphaQuality: 95, smartSubsample: true, effort: 6 }).toFile(path.join(out, `${n}.webp`));
    console.log(n, `${info.width}x${info.height}`, `${(info.size / 1024).toFixed(0)}KB`);
  }
} catch (e) {
  console.error(e);
  failed = true;
}
await send("Browser.close").catch(() => {});
chrome.kill();
server.close();
await wait(400);
fs.rmSync(prof, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
process.exit(failed ? 1 : 0);
