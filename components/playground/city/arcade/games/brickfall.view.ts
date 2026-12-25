import { Fx, box, clamp, disc, glow, text, type GameDef } from "../kit.ts";
import { BH, BW, Brickfall, H, W, WALLS, type Kind } from "./brickfall.ts";

const INK: Record<string, [string, string, string]> = {
  "1": ["#ff4f6d", "#ff93a4", "#a81f3e"], "2": ["#ff9a3d", "#ffc487", "#ad5413"], "3": ["#ffd447", "#ffeb9e", "#ab7f0e"],
  "4": ["#43d6a5", "#98f3d3", "#16805f"], "5": ["#5a8cff", "#a5c2ff", "#2a48ad"], "#": ["#b9c3e6", "#eef2ff", "#69739c"],
  "@": ["#c184ff", "#e6cbff", "#7038ac"], X: ["#4b5170", "#7f87ab", "#282c44"], "*": ["#2a1a2c", "#6b3044", "#130a18"],
};
const POWER: Record<Kind, [string, string, string]> = { wide: ["W", "#43d6a5", "Wide paddle"], multi: ["M", "#5be3ff", "More balls"], laser: ["L", "#ff4f6d", "Lasers"], slow: ["S", "#5a8cff", "Slow ball"], catch: ["C", "#ffd447", "Sticky paddle"], life: ["+", "#ff5c9a", "Extra ball"] };
const PY = H - 20;

export const brickfall: GameDef = {
  title: "Brickfall",
  song: "sports",
  goal: "Ten walls. Keep the ball up in the bricks: the chain only resets when it touches your paddle.",
  how: [{ keys: ["A", "D"], text: "Move, or use the mouse" }, { keys: ["Space"], text: "Launch, and fire when you have lasers" }, { keys: [], text: "Catch what falls. Dark bricks blow up their neighbours." }],
  touch: ["Slide a finger to move the paddle", "Lift it to launch the ball", "Catch what falls from the bricks"],
  score: "Score",
  size: () => [W, H],
  start(_, sound, rnd) {
    const g = new Brickfall(rnd);
    const fx = new Fx();
    let x = W / 2;
    let v = 0;
    let lastPtr = -1;
    let banner = 90;
    const trail: { x: number; y: number }[][] = [];
    return {
      rules: g,
      step(i) {
        const d = (i.held.right ? 1 : 0) - (i.held.left ? 1 : 0);
        v = d ? clamp(v + d * 0.7, -5.4, 5.4) * (Math.sign(v) === -d ? 0.5 : 1) : v * 0.6;
        x = clamp(x + v, g.half, W - g.half);
        if (i.ptr.seen && i.ptr.x !== lastPtr) { x = i.ptr.x; lastPtr = i.ptr.x; }
        const stuck = g.balls.some((b) => b.stuck !== null);
        g.step(x, i.tap.a || (i.held.a && !stuck) || (stuck ? i.ptr.left : i.ptr.down));
        x = g.px;
        if (banner) banner--;
        g.balls.forEach((b, n) => { (trail[n] ??= []).unshift({ x: b.x, y: b.y }); trail[n].length = Math.min(9, trail[n].length); });
        trail.length = g.balls.length;
        fx.step();
        for (const s of g.says) {
          if (s.is === "brick") { sound("brick", Math.min(14, g.chain)); fx.burst(s.x, s.y, 8, [INK[s.c!][0], INK[s.c!][1]], 1.3, 0.05, 2.4); if (s.n! > 10) fx.pop(s.x, s.y, `${s.n}`, "#fff", 6); }
          else if (s.is === "bomb") { sound("boom"); fx.shake = 8; fx.burst(s.x, s.y, 30, ["#ffd447", "#ff6a3a", "#fff"], 2.8, 0.03, 3); }
          else if (s.is === "hit" || s.is === "steel") { sound("steel"); fx.burst(s.x, s.y, 3, "#fff", 0.8); }
          else if (s.is === "paddle" || s.is === "wall") sound("bounce", s.is === "wall" ? 5 : 0);
          else if (s.is === "power") { sound("power"); fx.pop(clamp(s.x, 50, W - 50), s.y, POWER[s.k!][2], POWER[s.k!][1], 8); }
          else if (s.is === "shoot") sound("shoot");
          else if (s.is === "lose") { sound("crash"); fx.shake = 6; }
          else if (s.is === "clear") { sound("level"); banner = 100; }
          else if (s.is === "over") sound("lose");
          else if (s.is === "won") sound("win");
        }
      },
      draw(c, t) {
        const bg = c.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, "#1d1440"); bg.addColorStop(1, "#0a0c1e");
        c.fillStyle = bg; c.fillRect(0, 0, W, H);
        c.save();
        fx.jolt(c);
        c.fillStyle = "rgba(160,140,255,.07)";
        for (let j = 0; j < 16; j++) for (let i = 0; i < 13; i++) if ((i + j) % 2) c.fillRect(i * 20 - 10, ((j * 20 + t * 9) % 320) - 20, 20, 20);
        for (const b of g.bricks) {
          const [a, hi, lo] = INK[b.c];
          c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(b.x + 2.5, b.y + 3, BW - 1, BH - 1);
          c.fillStyle = lo; c.fillRect(b.x + 0.5, b.y + 0.5, BW - 1, BH - 1);
          c.fillStyle = a; c.fillRect(b.x + 0.5, b.y + 0.5, BW - 1, BH - 3);
          c.fillStyle = hi; c.fillRect(b.x + 0.5, b.y + 0.5, BW - 1, 1.6); c.fillRect(b.x + 0.5, b.y + 0.5, 1.4, BH - 3);
          if (b.steel) { disc(c, b.x + 3.6, b.y + 5, 0.9, "#a9b0d0"); disc(c, b.x + BW - 3.6, b.y + 5, 0.9, "#a9b0d0"); }
          if (b.bomb) { const p = 0.5 + 0.5 * Math.sin(t * 6 + b.x); glow(c, b.x + BW / 2, b.y + 4.4, 13, "#ff6a3a", 0.3 + p * 0.4); disc(c, b.x + BW / 2, b.y + 4.4, 2.5, p > 0.5 ? "#ffd447" : "#ff6a3a"); }
          if ((b.c === "#" && b.hits < 2) || (b.c === "@" && b.hits < 3)) { c.strokeStyle = lo; c.lineWidth = 1; c.beginPath(); c.moveTo(b.x + 5, b.y + 1); c.lineTo(b.x + 8, b.y + 5); c.lineTo(b.x + 6, b.y + 8); if (b.hits === 1) { c.moveTo(b.x + 15, b.y + 1); c.lineTo(b.x + 12, b.y + 4); c.lineTo(b.x + 14, b.y + 8); } c.stroke(); }
        }
        for (const d of g.drops) {
          const [l, col] = POWER[d.k];
          glow(c, d.x, d.y, 16, col, 0.5);
          box(c, d.x - 9, d.y - 5.5, 18, 11, 5.5, col); box(c, d.x - 7, d.y - 4.5, 14, 3, 1.5, "rgba(255,255,255,.5)");
          text(c, l, d.x + 0.5, d.y + 1, 7, "#0a0c1e", "center");
        }
        for (const s of g.shots) { glow(c, s.x, s.y, 7, "#ff4f6d", 0.8); c.fillStyle = "#fff"; c.fillRect(s.x - 1, s.y - 4, 2, 7); }
        const pw = g.half * 2;
        glow(c, g.px, PY + 4, 46, g.grab ? "#ffd447" : "#5be3ff", 0.26);
        box(c, g.px - g.half, PY, pw, 8, 4, "#d6202f"); box(c, g.px - g.half, PY, pw, 5.4, 3, "#f24355"); box(c, g.px - g.half + 3, PY + 1, pw - 6, 1.6, 1, "#ffb3bb");
        box(c, g.px - g.half + 7, PY, pw - 14, 8, 0, g.grab ? "#ffd447" : "#e9eeff"); c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(g.px - g.half + 7, PY + 5.4, pw - 14, 2.6);
        if (g.laser) for (const s of [-1, 1]) box(c, g.px + s * (g.half - 4) - 2, PY - 5, 4, 6, 1, "#b9c3e6");
        g.balls.forEach((b, n) => {
          (trail[n] ?? []).forEach((p, i) => disc(c, p.x, p.y, 3 * (1 - i / 10), `rgba(91,227,255,${0.3 - i * 0.032})`));
          glow(c, b.x, b.y, 14, g.slow ? "#5a8cff" : "#5be3ff", 0.6);
          disc(c, b.x, b.y, 3.1, "#fff");
        });
        fx.draw(c);
        c.restore();
        if (g.chain > 7) text(c, `Chain x${Math.min(8, 1 + Math.floor(g.chain / 4))}`, W / 2, 16, 9, "#ffd447", "center");
        if (banner > 0 && !g.over && !g.won) { c.globalAlpha = Math.min(1, banner / 20); text(c, `Wall ${g.level + 1}`, W / 2, H * 0.62, 14, "#fff4dc", "center", "#0a0c1e"); c.globalAlpha = 1; }
        else if (g.balls.some((b) => b.stuck !== null) && !g.over && Math.sin(t * 5) > -0.4) text(c, "Launch!", W / 2, H * 0.72, 9, "#ffc94a", "center", "#0a0c1e");
      },
      status: () => ({ score: g.score, end: g.over ? "lost" : g.won ? "won" : null, side: [["Wall", `${g.level + 1} of ${WALLS.length}`], ["Balls", `${g.lives}`]] }),
    };
  },
};
