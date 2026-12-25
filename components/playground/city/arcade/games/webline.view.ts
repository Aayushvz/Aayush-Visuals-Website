import { Fx, disc, glow, lerp, text, type GameDef } from "../kit.ts";
import { H, W, Webline, type Bug, type Cell, type Dir } from "./webline.ts";

const S = 13;
const TOP = 6;
const PW = W * S + 12;
const PH = H * S + 12;
const cx = (x: number) => 6 + (x + 0.5) * S;
const cy = (y: number) => TOP + (y + 0.5) * S;

export const webline: GameDef = {
  title: "Webline",
  song: "neon",
  goal: "Your tail is a web. Draw a ring with it and everything inside is caught.",
  how: [{ keys: ["W", "A", "S", "D"], text: "Steer" }, { keys: [], text: "Cross your own web to close the ring. More bugs at once is worth far more." }, { keys: [], text: "Wasps cut the thread. Ring them too, but never touch one." }],
  touch: ["Swipe to steer", "Cross your own web to close the ring", "Wasps cut the thread, so keep clear"],
  pad: { dirs: "four" },
  swipe: true,
  score: "Score",
  size: () => [PW, PH],
  start(_, sound, rnd) {
    const g = new Webline(rnd);
    const fx = new Fx();
    let shine: { cells: Cell[]; t: number } | null = null;
    let from: Cell[] = g.body.map((b) => ({ ...b }));
    let banner = 90;
    const bug = (c: CanvasRenderingContext2D, b: Bug, t: number) => {
      const k = Math.min(1, (g.t - b.moved) / (b.kind === "wasp" ? 9 : 12));
      const x = cx(lerp(b.px, b.x, k));
      const y = cy(lerp(b.py, b.y, k)) + Math.sin(t * 5 + b.id) * 1.2;
      const flap = Math.abs(Math.sin(t * 34 + b.id)) * 3 + 1.4;
      const [body, wing, light] = b.kind === "fly" ? ["#8ff0b0", "rgba(210,255,230,.65)", "#7dffb0"] : b.kind === "moth" ? ["#ffd27a", "#f3a65e", "#ffc060"] : [g.frozen ? "#9fd8ff" : "#ffcf2e", "rgba(255,255,255,.7)", g.frozen ? "#7fc8ff" : "#ff6a3a"];
      glow(c, x, y, b.kind === "wasp" ? 13 : 11, light, 0.4);
      c.fillStyle = wing;
      c.beginPath();
      c.ellipse(x - 2.4, y - 2, flap, b.kind === "moth" ? 3.4 : 2.2, 0.6, 0, 7);
      c.ellipse(x + 2.4, y - 2, flap, b.kind === "moth" ? 3.4 : 2.2, -0.6, 0, 7);
      c.fill();
      c.fillStyle = body;
      c.beginPath();
      c.ellipse(x, y, 2.6, b.kind === "wasp" ? 4.4 : 3.2, 0, 0, 7);
      c.fill();
      if (b.kind === "wasp") {
        c.fillStyle = "#1b1420";
        c.fillRect(x - 2.4, y - 1.4, 4.8, 1.3);
        c.fillRect(x - 2.2, y + 1.1, 4.4, 1.2);
      }
    };
    return {
      rules: g,
      step(i) {
        for (const [k, d] of [["up", 0], ["right", 1], ["down", 2], ["left", 3]] as [("up" | "right" | "down" | "left"), Dir][]) if (i.tap[k]) g.turn(d);
        if (banner > 0) banner--;
        const was = g.body.map((b) => ({ ...b }));
        const tick = g.tick;
        g.step();
        if (g.tick < tick) from = was;
        if (shine && ++shine.t > 34) shine = null;
        fx.step();
        for (const s of g.says) {
          if (s.is === "eat") { sound("eat", Math.min(12, g.caught)); fx.burst(cx(s.x), cy(s.y), 10, ["#8ff0b0", "#fff"]); fx.pop(cx(s.x), cy(s.y) - 6, `+${s.n}`); }
          else if (s.is === "trap") {
            shine = { cells: s.cells, t: 0 };
            sound(s.bugs.length ? "trap" : "attach", s.bugs.length * 2);
            for (const b of s.bugs) fx.burst(cx(b.x), cy(b.y), 14, b.kind === "wasp" ? ["#ffcf2e", "#ff6a3a"] : ["#fff", "#5be3ff"]);
            if (s.bugs.length) { const m = s.cells[s.cells.length >> 1]; fx.pop(cx(m.x), cy(m.y), `${s.bugs.length} caught +${s.n}`, "#ffc94a", 8); fx.shake = 3 + s.bugs.length; }
          } else if (s.is === "cut") { sound("release"); for (const l of s.lost) fx.burst(cx(l.x), cy(l.y), 2, "#dfe8ff", 0.7); }
          else if (s.is === "dew") { sound("power"); fx.pop(cx(g.body[0].x), cy(g.body[0].y), "Wasps frozen", "#9fd8ff"); }
          else if (s.is === "hurt") { sound("crash"); fx.shake = 9; from = g.body; }
          else if (s.is === "level") { sound("level"); banner = 100; from = g.body; }
          else sound("lose");
        }
      },
      draw(c, t) {
        c.fillStyle = "#0d0b22";
        c.fillRect(0, 0, PW, PH);
        c.save();
        fx.jolt(c);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 2) { c.fillStyle = "#13102d"; c.fillRect(6 + x * S, TOP + y * S, S, S); }
        /* an old web, stretched across the whole frame */
        c.strokeStyle = "rgba(140,130,220,.1)";
        c.lineWidth = 1;
        for (let a = 0; a < 12; a++) { c.beginPath(); c.moveTo(PW / 2, PH / 2); c.lineTo(PW / 2 + Math.cos(a / 12 * 6.283) * 240, PH / 2 + Math.sin(a / 12 * 6.283) * 240); c.stroke(); }
        for (let r = 30; r < 220; r += 32) { c.beginPath(); for (let a = 0; a <= 12; a++) { const q = a / 12 * 6.283; c.lineTo(PW / 2 + Math.cos(q) * r, PH / 2 + Math.sin(q) * r); } c.stroke(); }
        c.strokeStyle = "#5b4fd0";
        c.lineWidth = 2;
        c.strokeRect(5, TOP - 1, W * S + 2, H * S + 2);
        for (const k of g.walls) {
          const x = 6 + (k % W) * S;
          const y = TOP + Math.floor(k / W) * S;
          c.fillStyle = "#51324a"; c.fillRect(x, y, S, S);
          c.fillStyle = "#7a4a5c"; c.fillRect(x, y, S, 4);
          c.fillStyle = "#3a2336"; c.fillRect(x, y + S - 3, S, 3);
        }
        if (shine) { c.globalAlpha = (1 - shine.t / 34) * 0.75; c.fillStyle = "#5be3ff"; for (const q of shine.cells) c.fillRect(6 + q.x * S, TOP + q.y * S, S, S); c.globalAlpha = 1; }
        if (g.dew) { const x = cx(g.dew.x); const y = cy(g.dew.y); if (g.dew.t > 120 || g.dew.t % 16 < 9) { glow(c, x, y, 16, "#7fc8ff", 0.7); disc(c, x, y, 4.4 + Math.sin(t * 5) * 0.6, "#bfe8ff"); disc(c, x - 1.4, y - 1.6, 1.3, "#fff"); } }
        for (const b of g.bugs) bug(c, b, t);

        /* the thread, eased between squares so it runs rather than steps */
        const k = (g.tick + 1) / g.pace;
        const pts = g.body.map((b, i) => { const f = from[i] ?? b; const near = Math.abs(f.x - b.x) + Math.abs(f.y - b.y) <= 1; return near ? { x: cx(lerp(f.x, b.x, k)), y: cy(lerp(f.y, b.y, k)) } : { x: cx(b.x), y: cy(b.y) }; });
        const off = g.safe > 0 && g.safe % 12 < 5;
        c.lineCap = c.lineJoin = "round";
        if (!off) {
          for (const [w, col] of [[7, "rgba(91,227,255,.16)"], [2.6, "#e9f4ff"]] as [number, string][]) {
            c.lineWidth = w; c.strokeStyle = col; c.beginPath();
            pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
            c.stroke();
          }
          for (let i = 2; i < pts.length; i++) disc(c, pts[i].x, pts[i].y, 1.9, i % 2 ? "#9fdcff" : "#fff");
          const p = pts[0];
          const a = (g.dir * Math.PI) / 2;
          glow(c, p.x, p.y, 20, "#ff3b52", 0.55);
          c.save(); c.translate(p.x, p.y); c.rotate(a);
          c.strokeStyle = "#e3202f"; c.lineWidth = 1.5;
          for (const s of [-1, 1]) for (let l = 0; l < 4; l++) { const m = Math.sin(t * 26 + l * 1.7) * 1.4; c.beginPath(); c.moveTo(s * 3, -2.5 + l * 2); c.lineTo(s * 7.4, -6 + l * 3 + m); c.lineTo(s * 9, -3.4 + l * 3.4 + m); c.stroke(); }
          disc(c, 0, 1.6, 4.6, "#d6202f"); disc(c, 0, -3.4, 3.4, "#f0394a");
          disc(c, -1.4, -4.6, 1.1, "#fff"); disc(c, 1.4, -4.6, 1.1, "#fff");
          c.fillStyle = "#1d3fae"; c.fillRect(-1, 0, 2, 4.4);
          c.restore();
        }
        fx.draw(c);
        c.restore();
        if (banner > 0 && !g.over) { c.globalAlpha = Math.min(1, banner / 20); text(c, `Level ${g.level}`, PW / 2, PH * 0.3, 15, "#fff4dc", "center", "#0d0b22"); text(c, `Catch ${g.need} bugs`, PW / 2, PH * 0.3 + 20, 8, "#ffc94a", "center", "#0d0b22"); c.globalAlpha = 1; }
      },
      status: () => ({ score: g.score, end: g.over ? "lost" : null, side: [["Level", `${g.level}`], ["Bugs", `${g.caught} of ${g.need}`], ["Lives", `${g.lives}`]] }),
    };
  },
};
