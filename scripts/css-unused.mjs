/*
  Finds (and with --write, removes) rules in a stylesheet whose classes
  appear nowhere in the source.

    node scripts/css-unused.mjs app/globals.css [--write]

  Careful by design: a class counts as used if its name appears as text in
  any source file, or if it starts with something built in a template
  literal (`thing--${x}`). A rule goes only when every one of its selectors
  names a class that is not used.
*/
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

const [file, write] = process.argv.slice(2);
let src = "";
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    if (/^(node_modules|\.next|\.git|public|docs|scripts)$/.test(f)) continue;
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|jsx?|mjs)$/.test(f)) src += fs.readFileSync(p, "utf8") + "\n";
  }
})(".");
const words = new Set(src.match(/[A-Za-z_][\w-]*/g));
const starts = [...new Set([...src.matchAll(/([A-Za-z_][\w-]*)\$\{/g)].map((m) => m[1]).concat([...words].filter((w) => w.endsWith("-"))))].filter((s) => s.length > 2);
const used = (c) => words.has(c) || starts.some((s) => c.startsWith(s));

const css = fs.readFileSync(file, "utf8");
const root = postcss.parse(css);
const gone = new Map();
let bytes = 0;
root.walkRules((r) => {
  if (r.parent.type === "atrule" && /keyframes/.test(r.parent.name)) return;
  /* what's inside :not() excludes, so a dead class there kills nothing */
  const dead = (s) => (s.replace(/:not\([^)]*\)/g, "").match(/\.-?[A-Za-z_][\w-]*/g) ?? []).filter((c) => !used(c.slice(1)));
  const keep = r.selectors.filter((s) => !dead(s).length);
  for (const s of r.selectors) for (const c of dead(s)) gone.set(c, (gone.get(c) ?? 0) + 1);
  if (keep.length === r.selectors.length) return;
  if (keep.length) r.selectors = keep;
  else {
    bytes += r.toString().length;
    const before = r.prev();
    /* the comment that introduced it goes too, if it introduced nothing else */
    if (before?.type === "comment" && (!r.next() || r.next().type === "comment" || r.next().type === "atrule")) before.remove();
    r.remove();
  }
});
let more = true;
while (more) {
  more = false;
  root.walkAtRules((a) => {
    if (a.nodes && !a.nodes.some((n) => n.type !== "comment")) {
      a.remove();
      more = true;
    }
  });
}
const left = root.toString();
root.walkAtRules(/keyframes$/, (k) => {
  const n = k.params.trim();
  if (!new RegExp(`animation[^;}]*[\\s:,]${n}\\b`).test(left) && !src.includes(n)) {
    bytes += k.toString().length;
    gone.set(`@${n}`, 1);
    k.remove();
  }
});
console.log(`${gone.size} unused names, ${(bytes / 1024) | 0} KB of ${(css.length / 1024) | 0} KB`);
console.log([...gone.keys()].join(" "));
if (write === "--write") fs.writeFileSync(file, root.toString());
