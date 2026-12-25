/*
  The land of the first frame, on nothing, as the engine draws it: what stands
  on the page until the engine is running. Run it after any change to the
  opening's pictures, layers, shaders or first key:

    node scripts/climb-art/first.mjs [path to chrome]
*/
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const chrome = process.argv[2] ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const page = (small) => `<!doctype html><style>*{margin:0}canvas{position:fixed;inset:0;width:100vw;height:100vh}</style><canvas></canvas><img src="/wait" style="visibility:hidden"><script type="module">
globalThis.process={env:{}};
const {climb}=await import("/components/about/climb/engine");
const c=climb(document.querySelector("canvas"),{small:${small},bare:true,font:"sans-serif",onReady(){setTimeout(()=>fetch("/done"),200)},onLost(){}});
c.see(true);</script>`;

/* the picture is taken when the page has loaded, and it has not until this
   answers, which is when the engine has drawn */
let waiting = [];
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/") return res.setHeader("content-type", "text/html"), res.end(page(false));
  if (url.pathname === "/wait") return void waiting.push(res);
  if (url.pathname === "/done") { waiting.forEach((w) => w.end()); waiting = []; return res.end(); }
  if (url.pathname.startsWith("/about/")) return fs.createReadStream(path.join(root, "public", url.pathname)).pipe(res);
  const file = path.join(root, url.pathname.replace(/(\.ts)?$/, ".ts"));
  if (!file.startsWith(root) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.setHeader("content-type", "text/javascript");
  res.end(ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: "esnext", target: "esnext" } }).outputText);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { port } = server.address();
const { execFile } = await import("node:child_process");
for (const [name, w, h] of [["wide", 2400, 1000], ["tall", 650, 1000]]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "first-"));
  const png = path.join(dir, "a.png");
  await new Promise((done, fail) => execFile(chrome, ["--headless=new", `--user-data-dir=${dir}/p`, "--no-first-run", "--hide-scrollbars", "--enable-gpu", "--ignore-gpu-blocklist", "--default-background-color=00000000", `--window-size=${w},${h}`, `--screenshot=${png}`, `http://127.0.0.1:${port}/`], (e) => (e ? fail(e) : done())));
  const out = path.join(root, `public/about/climb/first-${name}.webp`);
  execFileSync("python", ["-c", "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGBA');print(i.size,i.getpixel((5,5)),i.getbbox());i.save(sys.argv[2],quality=50,alpha_quality=70,method=6)", png, out], { stdio: "inherit" });
  console.log(name, Math.round(fs.statSync(out).size / 1024), "KB");
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
server.close();
