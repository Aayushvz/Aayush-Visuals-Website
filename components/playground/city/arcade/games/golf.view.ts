import { Fx, box, clamp, disc, text, type GameDef } from "../kit.ts";
import { CUP, Golf, H, HOLES, R, W, millAt, slideAt, type P } from "./golf.ts";

const path = (c: CanvasRenderingContext2D, p: P[]) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const word = (n: number, par: number) => (n === 1 ? "Hole in one" : n <= par - 2 ? "Eagle" : n === par - 1 ? "Birdie" : n === par ? "Par" : n === par + 1 ? "Bogey" : `${n - par} over`);

export const golf: GameDef = {
  title: "Pocket Golf",
  song: "seaside",
  goal: "Nine holes by the sea. Fewest strokes wins.",
  how: [{ keys: [], text: "Drag back from the ball and let go, like a slingshot" }, { keys: ["A", "D"], text: "Or turn the aim, then hold Space for power and let go" }, { keys: [], text: "Water costs a stroke. A hole is over after nine." }],
  touch: ["Drag back anywhere, then let go", "The further you pull, the harder the shot", "Water costs a stroke"],
  score: "Strokes",
  low: true,
  size: () => [W, H],
  start(_, sound) {
    const g = new Golf();
    const fx = new Fx();
    let from: { x: number; y: number } | null = null;
    let a = -Math.PI / 2;
    let pow = 0;
    let charge = 0;
    let banner = 130;
    let hole = 0;
    let keyed = false;
    const trail: { x: number; y: number }[] = [];
    const strike = () => { if (g.hit(a, pow)) { sound("putt"); from = null; charge = 0; } pow = 0; };
    return {
      rules: g,
      step(i) {
        if (banner) banner--;
        const p = i.ptr;
        if (g.still) {
          if (p.went) { from = { x: p.x, y: p.y }; keyed = false; }
          if (from) {
            const dx = from.x - p.x; const dy = from.y - p.y; const l = Math.hypot(dx, dy);
            if (l > 4) a = Math.atan2(dy, dx);
            pow = l < 6 ? 0 : Math.min(1, (l - 6) / 92);
            if (p.left) { if (pow > 0.03) strike(); from = null; pow = 0; }
          } else {
            const d = (i.held.right ? 1 : 0) - (i.held.left ? 1 : 0);
            if (d) { a += d * (i.held.up ? 0.008 : 0.028); keyed = true; }
            if (i.held.a) { keyed = true; charge++; pow = (1 - Math.cos(charge * 0.04)) / 2; }
            else if (charge) strike();
          }
        } else { from = null; charge = 0; pow = 0; }
        g.says = [];
        const moving = !g.still;
        g.step();
        if (moving && !g.rest) { trail.unshift({ x: g.x, y: g.y }); trail.length = Math.min(16, trail.length); } else trail.pop();
        if (g.n !== hole) { hole = g.n; banner = 130; a = -Math.PI / 2; trail.length = 0; sound("level"); }
        fx.step();
        for (const s of g.says) {
          if (s.is === "wall") sound("wall");
          else if (s.is === "bump") { sound("bounce", 7); fx.burst(s.x, s.y, 8, "#ffd447", 1.8); }
          else if (s.is === "splash") { sound("splash"); fx.burst(s.x, s.y, 26, ["#bfeaff", "#fff"], 1.9, 0.07); fx.pop(s.x, s.y - 8, "Splash +1", "#bfeaff"); }
          else if (s.is === "pipe") { sound("whoosh"); fx.burst(s.x, s.y, 10, "#fff", 1.2); }
          else if (s.is === "cup") { sound("cup"); fx.burst(s.x, s.y, 40, ["#ffd447", "#ff5c6e", "#5be3ff", "#fff"], 2.4, 0.05); trail.length = 0; }
          else if (s.is === "limit") sound("hurt");
          else if (s.is === "done") sound("win");
        }
      },
      draw(c, t) {
        const h = g.hole;
        c.fillStyle = "#1f6f8b"; c.fillRect(0, 0, W, H);
        c.strokeStyle = "rgba(190,240,255,.16)"; c.lineWidth = 1.4;
        for (let j = 0; j < 17; j++) { c.beginPath(); for (let x = -10; x <= W + 10; x += 12) c.lineTo(x, j * 20 + Math.sin(x * 0.05 + t * 1.2 + j * 1.7) * 3.4); c.stroke(); }
        c.save();
        fx.jolt(c);
        c.lineJoin = "round";
        /* an island of its own: sand, then the kerb, then the grass */
        path(c, h.out); c.strokeStyle = "rgba(10,40,60,.35)"; c.lineWidth = 34; c.save(); c.translate(0, 6); c.stroke(); c.restore();
        c.strokeStyle = "#ecd9a4"; c.lineWidth = 28; c.stroke();
        c.save(); c.translate(0, 4); c.strokeStyle = "#7f3d2c"; c.lineWidth = 11; c.stroke(); c.restore();
        c.strokeStyle = "#e9734a"; c.lineWidth = 11; c.stroke(); c.strokeStyle = "#ffa777"; c.lineWidth = 7; c.stroke();
        c.save();
        path(c, h.out); c.clip();
        c.fillStyle = "#58b65a"; c.fillRect(0, 0, W, H); c.fillStyle = "#65c464"; for (let i = 0; i < 12; i++) if (i % 2) c.fillRect(0, i * 28, W, 28);
        for (const [x, y, w, hh, ax, ay] of h.slope ?? []) {
          c.fillStyle = "rgba(20,90,60,.26)"; c.fillRect(x, y, w, hh);
          const n = Math.atan2(ay, ax); c.save(); c.beginPath(); c.rect(x, y, w, hh); c.clip(); c.strokeStyle = "rgba(220,255,200,.5)"; c.lineWidth = 2; c.lineCap = "round";
          for (let q = -1; q < w / 26 + 1; q++) for (let r = -1; r < hh / 26 + 1; r++) { const k = (t * 14) % 26; const X = x + 13 + q * 26 + Math.cos(n) * k; const Y = y + 13 + r * 26 + Math.sin(n) * k; c.save(); c.translate(X, Y); c.rotate(n); c.beginPath(); c.moveTo(-3, -4); c.lineTo(2, 0); c.lineTo(-3, 4); c.stroke(); c.restore(); }
          c.restore();
        }
        for (const [x, y, r] of h.sand ?? []) { disc(c, x, y + 1.5, r + 1.6, "#c7a35c"); disc(c, x, y, r, "#f0dca0"); for (let i = 0; i < 16; i++) disc(c, x + Math.cos(i * 2.4) * r * ((i + 2) / 19), y + Math.sin(i * 2.4) * r * ((i + 2) / 19), 0.9, "#d9bf7c"); }
        for (const [x, y, w, hh] of h.water ?? []) { box(c, x - 2, y - 2, w + 4, hh + 4, 5, "#3f8f4a"); box(c, x, y, w, hh, 4, "#2f9cc4"); c.strokeStyle = "rgba(230,250,255,.5)"; c.lineWidth = 1.3; for (let i = 0; i < 3; i++) { const X = x + w * (0.2 + 0.3 * i) + Math.sin(t * 1.4 + i) * 4; const Y = y + hh * (0.25 + 0.25 * i); c.beginPath(); c.moveTo(X - 7, Y); c.quadraticCurveTo(X - 3, Y - 3, X, Y); c.quadraticCurveTo(X + 3, Y + 3, X + 7, Y); c.stroke(); } }
        for (const q of h.pipe ?? []) { disc(c, q.from[0], q.from[1], 10, "#ffd447"); disc(c, q.from[0], q.from[1], 7.6, "#1c2238"); disc(c, q.to[0], q.to[1], 9, "#ffd447"); disc(c, q.to[0], q.to[1], 6.4, "#3a4468"); c.save(); c.translate(q.to[0], q.to[1]); c.rotate(q.dir); c.fillStyle = "#ffd447"; c.beginPath(); c.moveTo(17, 0); c.lineTo(11, -4); c.lineTo(11, 4); c.fill(); c.restore(); }
        disc(c, h.tee[0], h.tee[1], 8, "rgba(255,255,255,.2)");
        disc(c, h.cup[0], h.cup[1], CUP + 1.6, "#e8f7d8"); disc(c, h.cup[0], h.cup[1], CUP, "#14301f");
        c.restore();
        const solid = (p: P[], top: string, side: string) => { c.save(); c.translate(0, 5); path(c, p); c.fillStyle = side; c.fill(); c.restore(); path(c, p); c.fillStyle = top; c.fill(); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1; c.stroke(); };
        for (const p of h.blocks ?? []) solid(p, "#ffa777", "#a34e34");
        for (const s of h.slide ?? []) { const [x, y] = slideAt(s, g.t); solid([[x, y], [x + s.w, y], [x + s.w, y + s.h], [x, y + s.h]], "#ff5c6e", "#9b2440"); }
        for (const [x, y, r] of h.bump ?? []) { disc(c, x, y + 4, r, "#7d2f8c"); disc(c, x, y, r, "#c25ad0"); disc(c, x, y, r * 0.66, "#f6c8ff"); disc(c, x, y, r * 0.36, "#c25ad0"); }
        trail.forEach((p, i) => disc(c, p.x, p.y, R * (1 - i / 17), `rgba(255,255,255,${0.26 - i * 0.016})`));
        if (!g.rest && !g.done) {
          if (g.still && (from || keyed || pow > 0)) {
            const l = 16 + pow * 70;
            const col = pow < 0.5 ? "#fff4dc" : pow < 0.8 ? "#ffd447" : "#ff5c6e";
            for (let d = 10; d < l; d += 8) disc(c, g.x + Math.cos(a) * d, g.y + Math.sin(a) * d, 2.3 - (d / l) * 1.1, col);
            if (pow > 0) { const y = clamp(g.y + 22, 20, H - 14); const x = clamp(g.x, 34, W - 34); box(c, x - 26, y, 52, 7, 3.5, "rgba(12,16,36,.75)"); box(c, x - 24.5, y + 1.5, 49 * pow, 4, 2, col); }
          }
          disc(c, g.x + 1.6, g.y + 2.6, R, "rgba(10,40,20,.4)"); disc(c, g.x, g.y, R, "#fff"); disc(c, g.x - 1.2, g.y - 1.3, 1.3, "#dfe6ff");
          if (g.still && !from && pow === 0) { c.strokeStyle = `rgba(255,255,255,${0.35 + 0.25 * Math.sin(t * 5)})`; c.lineWidth = 1.4; c.beginPath(); c.arc(g.x, g.y, 9 + Math.sin(t * 5) * 1.4, 0, 7); c.stroke(); }
        }
        for (const m of h.mill ?? []) {
          c.save(); c.translate(m.x, m.y); c.rotate(millAt(m, g.t));
          for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillStyle = "rgba(10,40,20,.25)"; c.fillRect(4, 3, m.r - 4, 5); c.fillStyle = "#fff4dc"; c.fillRect(4, -2.6, m.r - 4, 5.2); c.fillStyle = "#ff5c6e"; c.fillRect(m.r - 12, -2.6, 6, 5.2); }
          disc(c, 0, 0, 5.4, "#e9734a"); disc(c, 0, 0, 2.4, "#fff4dc"); c.restore();
        }
        /* the flag lifts out of the way as the ball comes near */
        const lift = clamp(1 - (Math.hypot(g.x - h.cup[0], g.y - h.cup[1]) - 10) / 26, 0, 1) * 14;
        const [fx0, fy0] = [h.cup[0], h.cup[1] - lift];
        c.strokeStyle = "#fff4dc"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(fx0, fy0); c.lineTo(fx0, fy0 - 30); c.stroke();
        c.fillStyle = "#ff3f55"; c.beginPath(); c.moveTo(fx0, fy0 - 30); c.quadraticCurveTo(fx0 + 9, fy0 - 31 + Math.sin(t * 5) * 2, fx0 + 17, fy0 - 24 + Math.sin(t * 5 + 1) * 2); c.lineTo(fx0, fy0 - 18); c.fill();
        fx.draw(c);
        c.restore();
        if (g.rest) { const n = g.card[g.card.length - 1]; const u = Math.min(1, (110 - g.rest) / 12); c.globalAlpha = u; box(c, 34, H / 2 - 28, W - 68, 56, 10, "rgba(12,16,36,.88)"); text(c, word(n, h.par), W / 2, H / 2 - 7, 12, n <= h.par ? "#ffd447" : "#fff4dc", "center"); text(c, `${n} ${n === 1 ? "stroke" : "strokes"}`, W / 2, H / 2 + 13, 8, "#c9d4ff", "center"); c.globalAlpha = 1; }
        else if (banner && !g.done) { c.globalAlpha = Math.min(1, banner / 20); text(c, h.name, W / 2, H / 2 - 6, 12, "#fff", "center", "#143a2a"); text(c, `Hole ${g.n + 1}, par ${h.par}`, W / 2, H / 2 + 13, 8, "#ffe9a8", "center", "#143a2a"); c.globalAlpha = 1; }
      },
      status: () => ({ score: g.total, end: g.done ? "won" : null, side: [["Hole", `${g.n + 1} of ${HOLES.length}`], ["Par", `${g.hole.par}`], ["This hole", `${g.strokes}`]] }),
    };
  },
};
