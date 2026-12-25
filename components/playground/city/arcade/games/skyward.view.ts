import { Fx, box, clamp, disc, glow, pixels, text, type GameDef } from "../kit.ts";
import { H, Skyward, W } from "./skyward.ts";

const INK = { r: "#e3202f", R: "#8f1222", w: "#f4f7ff", b: "#3565e0", B: "#1c367f", c: "#7fe6ff", y: "#ffd447", o: "#ff8a3d", g: "#8b94bd", G: "#4b5379", k: "#1a1c33", p: "#b06bff", P: "#6a2fb0", m: "#43d6a5", M: "#16805f" };
const SHIP = ["......w......", "......w......", ".....wrw.....", ".....rrr.....", ".....rcr.....", "....rrcrr....", "....rrrrr....", "..b.rrrrr.b..", "..bbrrrrrbb..", ".bbbrRrRrbbb.", "bbbBrRrRrBbbb", "bB..RRrRR..Bb", "....GG.GG...."];
const DART = ["p...ppp...p", "pp.ppppp.pp", ".pppyyyppp.", "..ppyyypp..", "..PppppPp..", "...PpppP...", "...PPpPP...", "....PpP....", ".....P....."];
const WEAVE = ["...mmmmm...", ".mmmmmmmmm.", "mmMmmmmmMmm", "mkkMmmmMkkm", "mkyMmmmMykm", "MmmmmmmmmmM", ".MmmMMMmmM.", "..M.mmm.M..", ".M...M...M."];
const TANK = ["....ggggggggg....", "..gggggggggggg...", ".ggGGggggggGGgg..", "ggGooGggggGooGgg.", "ggGooGgkkgGooGgg.", "ggGGGGgkkgGGGGgg.", "GgggggggggggggGG.", ".GGggggggggggGG..", "..GGGoo..ooGGG...", "....ooo..ooo....."];
const RING = ["....ooooo....", "..ooyyyyyoo..", ".oyyoooooyyo.", ".oyo.....oyo.", "oyo..rrr..oyo", "oyo.rrwrr.oyo", "oyo.rrrrr.oyo", "oyo..rrr..oyo", ".oyo.....oyo.", ".oyyoooooyyo.", "..ooyyyyyoo..", "....ooooo...."];
const LOOK = { dart: DART, weave: WEAVE, tank: TANK, ring: RING };
const SHOT = ["#7fe6ff", "#ff7a93", "#ffb347", "#c78bff"];
const DROP = { power: ["P", "#ff5c6e"], shield: ["S", "#5be3ff"], bomb: ["B", "#ffd447"] } as const;

export const skyward: GameDef = {
  title: "Skyward",
  song: "neon",
  goal: "Climb through the waves. Something enormous is waiting at every fifth.",
  how: [{ keys: ["W", "A", "S", "D"], text: "Fly" }, { keys: ["Space"], text: "Fire, held down" }, { keys: ["X"], text: "Bomb: clears the sky. You start with two." }],
  touch: ["Drag anywhere to fly, firing is automatic", "The bomb button clears the sky", "Every fifth wave is a boss"],
  pad: { b: "Bomb" },
  score: "Score",
  size: () => [W, H],
  start(_, sound, rnd) {
    const g = new Skyward(rnd);
    const fx = new Fx();
    let banner = 110;
    let says = "Wave 1";
    let last: { x: number; y: number } | null = null;
    let vx = 0;
    let vy = 0;
    let lean = 0;
    const cloud = Array.from({ length: 16 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, r: 16 + Math.random() * 30, v: 0.3 + (i % 3) * 0.35 }));
    const star = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 0.2 + Math.random() * 1.4 }));
    return {
      rules: g,
      step(i) {
        let mx = (i.held.right ? 1 : 0) - (i.held.left ? 1 : 0);
        let my = (i.held.down ? 1 : 0) - (i.held.up ? 1 : 0);
        const l = Math.hypot(mx, my) || 1;
        vx += ((mx / l) * 3.1 - vx) * 0.35;
        vy += ((my / l) * 3.1 - vy) * 0.35;
        mx = vx; my = vy;
        /* a finger moves the ship by as much as the finger moves */
        if (i.ptr.down) { if (last && !i.ptr.went) { mx = clamp((i.ptr.x - last.x) * 1.25, -9, 9); my = clamp((i.ptr.y - last.y) * 1.25, -9, 9); } last = { x: i.ptr.x, y: i.ptr.y }; } else last = null;
        lean += (clamp(mx / 3, -1, 1) - lean) * 0.2;
        g.step(mx, my, i.held.a || i.ptr.down, i.tap.b);
        if (banner) banner--;
        for (const q of cloud) { q.y += q.v; if (q.y > H + 40) { q.y = -40; q.x = Math.random() * W; } }
        for (const q of star) { q.y += q.v * 2; if (q.y > H) { q.y = 0; q.x = Math.random() * W; } }
        fx.step();
        for (const s of g.says) {
          if (s.is === "shoot") { if (g.t % 14 < 7) sound("shoot"); }
          else if (s.is === "hit") fx.burst(s.x, s.y, 2, "#fff", 1);
          else if (s.is === "bossHit") { if (g.t % 6 === 0) sound("bossHit"); fx.burst(s.x + rnd() * 40 - 20, s.y + 10, 2, ["#ffd447", "#fff"], 1.4); }
          else if (s.is === "boom") { sound("boom"); fx.burst(s.x, s.y, 20, ["#ffd447", "#ff8a3d", "#fff"], 2, 0.01, 3); fx.pop(s.x, s.y, `${s.n}`, "#fff", 6); fx.shake = Math.max(fx.shake, 2.4); }
          else if (s.is === "bossDown") { sound("bomb"); sound("win"); fx.shake = 18; for (let k = 0; k < 6; k++) fx.burst(s.x + rnd() * 60 - 30, s.y + rnd() * 30 - 15, 34, ["#ffd447", "#ff8a3d", "#fff", "#ff4f6d"], 3.4, 0.01, 3.4); fx.pop(s.x, s.y, `${s.n}`, "#ffd447", 12); }
          else if (s.is === "power") { sound("power"); fx.pop(s.x, s.y, s.k === "power" ? "Power up" : s.k === "shield" ? "Shield" : "Bomb", "#ffd447"); }
          else if (s.is === "drop") sound("coin");
          else if (s.is === "hurt") { sound("hurt"); fx.shake = 6; fx.burst(s.x, s.y, 16, "#7fe6ff", 2); }
          else if (s.is === "down") { sound("crash"); fx.shake = 14; fx.burst(s.x, s.y, 50, ["#ff4f6d", "#ffd447", "#fff"], 3, 0, 3); }
          else if (s.is === "bomb") { sound("bomb"); fx.shake = 16; }
          else if (s.is === "wave") { banner = 100; says = `Wave ${g.wave}`; if (g.wave > 1) sound("level"); }
          else if (s.is === "boss") { banner = 130; says = "Boss"; sound("alarm"); }
          else if (s.is === "over") sound("lose");
        }
      },
      draw(c, t) {
        const p = Math.floor((g.wave - 1) / 5) % 3;
        const [a, b, d] = [["#1a1550", "#7b2f73", "#ff8a5c"], ["#06122e", "#14406b", "#3fa7b8"], ["#1b0826", "#571346", "#c2334f"]][p];
        const bg = c.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, a); bg.addColorStop(0.65, b); bg.addColorStop(1, d);
        c.fillStyle = bg; c.fillRect(0, 0, W, H);
        for (const q of star) { c.fillStyle = `rgba(255,255,255,${0.12 + q.v * 0.24})`; c.fillRect(q.x, q.y, 1, 1 + q.v * 3); }
        for (const q of cloud) { c.fillStyle = `rgba(255,255,255,${0.035 + q.v * 0.03})`; for (const [dx, dy, k] of [[0, 0, 1], [q.r * 0.8, 4, 0.7], [-q.r * 0.8, 5, 0.65]]) { c.beginPath(); c.ellipse(q.x + dx, q.y + dy, q.r * k, q.r * k * 0.46, 0, 0, 7); c.fill(); } }
        c.save();
        fx.jolt(c);
        for (const o of g.drops) {
          if (o.k === "star") { glow(c, o.x, o.y, 9, "#ffd447", 0.5); c.save(); c.translate(o.x, o.y); c.scale(Math.cos(t * 5), 1); disc(c, 0, 0, 3.6, "#ffd447"); disc(c, 0, 0, 2, "#fff0b0"); c.restore(); }
          else { const [l, col] = DROP[o.k]; glow(c, o.x, o.y, 18, col, 0.6); box(c, o.x - 7, o.y - 7, 14, 14, 4, col); box(c, o.x - 5.5, o.y - 5.5, 11, 3.5, 2, "rgba(255,255,255,.5)"); text(c, l, o.x + 0.5, o.y + 1, 8, "#12142a", "center"); }
        }
        for (const f of g.foes) {
          c.save();
          if (f.hit) c.filter = "brightness(2.4)";
          if (f.k !== "boss") { if (f.k === "ring") { c.translate(f.x, f.y); c.rotate(t); pixels(c, f.k, LOOK[f.k], INK, 0, 0, 2); } else pixels(c, f.k, LOOK[f.k], INK, f.x, f.y, f.k === "tank" ? 2 : 1.6); }
          else {
            /* three great machines: a whale of a ship, an eye, a furnace */
            const col = [["#5a6594", "#8d9ac9", "#ff5c6e"], ["#7a3fc0", "#b983ff", "#7fe6ff"], ["#9a2f3c", "#e06a55", "#ffd447"]][f.form];
            c.translate(f.x, f.y);
            const rage = f.hp < f.max * 0.4;
            glow(c, 0, 6, 74, col[2], rage ? 0.6 : 0.35);
            for (const s of [-1, 1]) {
              c.save(); c.scale(s, 1); c.rotate(Math.sin(t * 1.4) * 0.05);
              c.fillStyle = col[0]; c.beginPath(); c.moveTo(16, -18); c.lineTo(62, -4); c.lineTo(70, 14); c.lineTo(44, 10); c.lineTo(20, 20); c.fill();
              c.fillStyle = col[1]; c.beginPath(); c.moveTo(16, -18); c.lineTo(62, -4); c.lineTo(58, 0); c.lineTo(18, -10); c.fill();
              box(c, 47, 6, 6, 13, 2, "#1a1c33"); disc(c, 50, 19, 2.6 + Math.sin(t * 12) * 0.8, col[2]);
              c.restore();
            }
            c.fillStyle = col[0]; c.beginPath(); c.ellipse(0, 0, 30, 25, 0, 0, 7); c.fill();
            c.fillStyle = col[1]; c.beginPath(); c.ellipse(0, -7, 25, 14, 0, 0, 7); c.fill();
            const look = clamp((g.x - f.x) / 60, -1, 1);
            disc(c, 0, 6, 13, "#12142a"); disc(c, look * 4, 8, 8, col[2]); disc(c, look * 5, 8, 3.6, "#fff");
            if (rage) disc(c, 0, 6, 13 + (t * 20) % 8, `rgba(255,255,255,${0.16 - ((t * 20) % 8) * 0.018})`);
          }
          c.restore();
        }
        for (const s of g.mine) { glow(c, s.x, s.y, 8, "#7fe6ff", 0.6); c.fillStyle = "#fff"; c.fillRect(s.x - 1.2, s.y - 5, 2.4, 9); }
        if (!g.over && !(g.safe && g.t % 8 < 3)) {
          const y = g.y;
          const f = 6 + Math.random() * 6;
          glow(c, g.x, y + 16, 17, "#5be3ff", 0.8);
          for (const s of [-3.6, 3.6]) { c.fillStyle = "#5be3ff"; c.beginPath(); c.moveTo(g.x + s - 2, y + 10); c.lineTo(g.x + s + 2, y + 10); c.lineTo(g.x + s, y + 12 + f); c.fill(); }
          c.save(); c.translate(g.x, y); c.scale(1 - Math.abs(lean) * 0.26, 1); c.rotate(lean * 0.09);
          pixels(c, "ship", SHIP, INK, 0, 0, 1.75); c.restore();
          if (g.shield) { c.strokeStyle = `rgba(127,230,255,${0.5 + Math.sin(t * 7) * 0.2})`; c.lineWidth = g.shield * 1.5; c.beginPath(); c.arc(g.x, y, 17, 0, 7); c.stroke(); }
          disc(c, g.x, y + 1, 1.7, "#fff");
        }
        for (const s of g.theirs) { glow(c, s.x, s.y, 9, SHOT[s.c], 0.6); disc(c, s.x, s.y, s.r + 0.7, SHOT[s.c]); disc(c, s.x, s.y, s.r * 0.55, "#fff"); }
        fx.draw(c);
        c.restore();
        if (g.flash) { c.fillStyle = `rgba(255,255,255,${(g.flash / 40) * 0.8})`; c.fillRect(0, 0, W, H); c.strokeStyle = `rgba(255,220,120,${g.flash / 40})`; c.lineWidth = 6; c.beginPath(); c.arc(g.x, g.y, (40 - g.flash) * 9, 0, 7); c.stroke(); }
        const boss = g.boss;
        if (boss) { box(c, 20, 12, W - 40, 8, 3, "rgba(8,9,24,.75)"); box(c, 22, 14, (W - 44) * Math.max(0, boss.hp / boss.max), 4, 2, boss.hp < boss.max * 0.4 ? "#ff4f6d" : "#ffd447"); }
        if (banner > 0 && !g.over) { c.globalAlpha = Math.min(1, banner / 20); text(c, says, W / 2, H * 0.36, 16, says === "Boss" ? "#ff5c6e" : "#fff4dc", "center", "#0a0c1e"); c.globalAlpha = 1; }
      },
      status: () => ({ score: g.score, end: g.over ? "lost" : null, side: [["Wave", `${g.wave}`], ["Ships", `${g.lives}`], ["Bombs", `${g.bombs}`]] }),
    };
  },
};
