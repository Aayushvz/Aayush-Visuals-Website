/*
  The summit as a plain picture, for the page when it stands still. It is a
  photograph of the real one, so run it (with the site on port 3000) after any
  change to the summit:

    node scripts/climb-art/still.mjs [address] [path to chrome]
*/
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const site = process.argv[2] ?? "http://localhost:3000";
const chrome = process.argv[3] ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const out = path.join(root, "public/about/climb/summit-still.webp");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "still-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9800 + Math.floor(Math.random() * 100);
const run = spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}/p`, "--no-first-run", "--hide-scrollbars", "--enable-gpu", "--ignore-gpu-blocklist", "about:blank"], { stdio: "ignore" });
let tab;
for (let i = 0; i < 60 && !tab; i++) {
  await sleep(250);
  tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((t) => t.find((x) => x.type === "page")).catch(() => null);
}
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const say = (expression) => send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1800, height: 1100, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: `${site}/about` });
await sleep(9000);
/* everything but the picture goes, and stays gone */
await say(`document.head.append(Object.assign(document.createElement("style"), { textContent: "body *:not(:has(.climb)):not(.climb):not(.climb *) { visibility: hidden !important } .climb__acts { visibility: hidden !important } .climb__acts * { visibility: hidden !important }" }))`);
await say(`{ const s = document.querySelector(".summit"); scrollTo(0, s.getBoundingClientRect().top + scrollY + innerHeight * 0.92); }`);
await sleep(6000);
const { data } = await send("Page.captureScreenshot", { format: "png" });
const png = path.join(dir, "a.png");
fs.writeFileSync(png, Buffer.from(data, "base64"));
execFileSync("python", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=72,method=6)", png, out]);
console.log(Math.round(fs.statSync(out).size / 1024), "KB");
await send("Browser.close");
run.kill();
await sleep(500);
fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
process.exit(0);
