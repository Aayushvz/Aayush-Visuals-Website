/*
  Photographs the hero's opening frame for the stills that ship in the page
  (components/test/zhu/FirstPicture.tsx), so the hero is there from the first
  paint and the live 3D scene fades in over its own likeness.

  Run it again whenever the logo's material, the backdrop's shader or their
  resting pose changes:

    npm run dev -- -p 3378
    node scripts/hero-still.mjs http://localhost:3378

  Needs Chrome or Edge installed.
*/
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3378";
const exe = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find(existsSync);
if (!exe) throw new Error("No Chrome or Edge found");

/* the frame is the window less 10px on every side. Wide, so that one picture
   covers any screen by cropping its sides, as the 3D view itself does */
const H = 1600;
const W = 3840;
const out = path.resolve("public/hero");
const profile = mkdtempSync(path.join(tmpdir(), "hero-still-"));
const port = 9333;
const chrome = spawn(exe, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--enable-gpu", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  let tab;
  for (let i = 0; i < 100 && !tab; i++) {
    tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page"), () => null);
    if (!tab) await sleep(100);
  }
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    waiting.get(m.id)?.(m.result);
  };
  const send = (method, params = {}) => new Promise((r) => (waiting.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
  const run = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;

  await send("Emulation.setDeviceMetricsOverride", { width: W + 20, height: H + 20, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: base });
  for (let i = 0; i < 120 && !(await run("!!(window.__zh && window.__zhReady)")); i++) await sleep(500);
  await sleep(4000);

  const shoot = async (what) => {
    const { url, scale } = JSON.parse(await run(`JSON.stringify(window.__zh.still("${what}"))`));
    return { png: Buffer.from(url.split(",")[1], "base64"), scale };
  };

  const back = await shoot("backdrop");
  const size = await sharp(back.png).metadata();
  console.log("photographed at", size.width, "x", size.height);
  const backdrop = sharp(back.png).removeAlpha();
  await backdrop.clone().resize({ height: 640 }).webp({ quality: 90, smartSubsample: true, effort: 6 }).toFile(path.join(out, "backdrop.webp"));
  /* a thumbnail small enough to sit in the stylesheet, for the moment before */
  const thumb = await backdrop.clone().resize(60, 25, { fit: "fill" }).webp({ quality: 70, effort: 6 }).toBuffer();
  console.log("poster in zhu.css:\ndata:image/webp;base64," + thumb.toString("base64"));

  /* 1.6 x 1.2 of the logo's height, centred (FirstPicture's box) */
  const mark = await shoot("mark");
  const w = Math.round(mark.scale * 1.6);
  const h = Math.round(mark.scale * 1.2);
  await sharp(mark.png)
    .extract({ left: Math.round((size.width - w) / 2), top: Math.round((size.height - h) / 2), width: w, height: h })
    .webp({ quality: 88, alphaQuality: 95, effort: 6 })
    .toFile(path.join(out, "mark.webp"));
  console.log("logo", w, "x", h);
  await send("Browser.close");
} finally {
  await sleep(500);
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
process.exit(0);
