import { Fx, clamp, disc, glow, text, type GameDef } from "../kit.ts";
import { FLOOR, Swingline } from "./swingline.ts";

const noise = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export const swingline: GameDef = {
  title: "Swingline",
  song: "downtown",
  goal: "Cross the city on a thread. Let go on the way up and you fly. The storm behind you never tires.",
  how: [{ keys: ["Space"], text: "Hold to catch the ringed hook, let go to fly. The mouse button works too." }, { keys: [], text: "Letting go past the hook, on the way up, makes a chain worth more each time" }, { keys: [], text: "Drones knock you down, unless you land on one from above" }],
  touch: ["Hold anywhere to catch the ringed hook", "Let go on the way up to fly", "Land on drones, never fly into them"],
  score: "Score",
  size: (p) => (p ? [270, 400] : [480, 320]),
  start([W, H], sound, rnd) {
    const g = new Swingline(rnd);
    const fx = new Fx();
    const up = H - 320;
    let cam = 0;
    let lift = 0;
    let ready = true;
    let aim = g.aim();
    const ghost: { x: number; y: number }[] = [];
    const man = (c: CanvasRenderingContext2D, x: number, y: number, a: number, t: number) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.lineCap = "round";
      const kick = g.rope ? clamp(g.vx * 0.16, -0.7, 0.9) : Math.sin(t * 6) * 0.25;
      const limb = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, col: string, tip: string) => {
        c.lineWidth = 3.6; c.strokeStyle = col; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.strokeStyle = tip; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      };
      limb(-1.6, 6, -4 - kick * 3, 11, -7 - kick * 7, 14 - Math.abs(kick) * 3, "#1f45b8", "#c41b2a");
      limb(1.6, 6, 5 + kick * 3, 9.6, 3 + kick * 8, 15, "#2a55d0", "#e3202f");
      if (g.rope) limb(-1.4, -3, -2.6, -9, 0, -16, "#c41b2a", "#e3202f"); else limb(-2, -3, -7, -5, -10, -1, "#c41b2a", "#e3202f");
      c.fillStyle = "#e3202f"; c.beginPath(); c.roundRect(-4, -5, 8, 12, 3); c.fill();
      c.fillStyle = "#1f45b8"; c.fillRect(-4, 1.4, 2, 5); c.fillRect(2, 1.4, 2, 5);
      disc(c, 0, -1.4, 1, "#0d1024");
      limb(2, -3, 6.4, -1, 9, -5, "#e3202f", "#f0394a");
      disc(c, 0.6, -9, 4.4, "#e3202f"); disc(c, -0.6, -10.4, 2.4, "#f34a5a");
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(2.4, -9.4, 1.5, 2, 0.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(-1, -9.2, 1.1, 1.7, -0.4, 0, 7); c.fill();
      c.restore();
    };
    return {
      rules: g,
      step(i) {
        const hold = i.held.a || i.held.up || i.ptr.down;
        if (ready) { if (!i.tap.a && !i.tap.up && !i.ptr.went) return; ready = false; }
        g.step(hold);
        aim = g.rope ? null : g.aim();
        ghost.unshift({ x: g.x, y: g.y });
        ghost.length = Math.min(14, ghost.length);
        cam += (g.x - W * 0.3 + g.vx * 9 - cam) * 0.1;
        lift += ((g.y < 30 ? 30 - g.y : 0) - lift) * 0.08;
        fx.step();
        for (const s of g.says) {
          if (s.is === "attach") { sound("attach"); fx.burst(s.x, s.y, 5, "#e9f4ff", 0.9); }
          else if (s.is === "release") sound("release");
          else if (s.is === "perfect") { sound("whoosh", Math.min(9, g.streak)); fx.pop(s.x, s.y - 18, s.n === 25 ? "Bounce +25" : `x${g.streak}  +${s.n}`, "#ffd447", 8); fx.burst(s.x, s.y, 14, ["#ffd447", "#5be3ff"], 1.6); }
          else if (s.is === "coin") { sound("coin", Math.min(10, g.coinsGot % 11)); fx.burst(s.x, s.y, 6, "#ffd447", 1); }
          else if (s.is === "drone") { sound("crash"); fx.shake = 8; fx.burst(s.x, s.y, 20, ["#ff6a3a", "#fff"], 2); }
          else if (s.is === "vent") fx.burst(s.x, s.y + 20, 2, "#cfe0ff", 0.8, -0.06);
          else if (s.is === "over") { sound(g.why === "storm" ? "alarm" : "crash"); sound("lose"); fx.shake = 14; fx.burst(s.x, s.y, 30, ["#e3202f", "#2a55d0", "#fff"], 2.4); }
        }
      },
      draw(c, t) {
        const sky = c.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#191441"); sky.addColorStop(0.55, "#7c2f6d"); sky.addColorStop(0.85, "#f27b52"); sky.addColorStop(1, "#ffb25c");
        c.fillStyle = sky; c.fillRect(0, 0, W, H);
        glow(c, W * 0.72, H * 0.62, H * 0.5, "#ffd08a", 0.5); disc(c, W * 0.72, H * 0.62, 27, "#ffe2a8");
        for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.15 + 0.35 * noise(i + 3) * (0.6 + 0.4 * Math.sin(t * 2 + i))})`; c.fillRect(noise(i) * W, noise(i + 50) * H * 0.4, 1, 1); }
        for (const [z, col, lamp, base, w] of [[0.16, "#6b2c66", "#a8527c", 130, 54], [0.36, "#3e1f56", "#c46a62", 175, 66]] as [number, string, string, number, number][]) {
          const off = cam * z;
          for (let i = Math.floor(off / w) - 1; i < (off + W) / w + 1; i++) {
            const h = base - noise(i * 3.7 + z * 90) * 92;
            const x = i * w - off;
            c.fillStyle = col; c.fillRect(x, up + h + lift * z, w - 5 + noise(i) * 9, H);
            c.fillStyle = lamp;
            for (let q = 0; q < 24; q++) if (noise(i * 31 + q + z) > 0.62) c.fillRect(x + 6 + (q % 4) * (w / 5), up + h + lift * z + 9 + Math.floor(q / 4) * 13, 3, 4);
          }
        }
        c.save();
        fx.jolt(c);
        c.translate(-cam, up + lift);
        /* every hook is the mast on a roof */
        for (const h of g.hooks) {
          if (h.x < cam - 60 || h.x > cam + W + 60) continue;
          const w = 34 + noise(h.id) * 22;
          const top = h.y + 24 + noise(h.id + 7) * 26;
          const x = h.x - w / 2;
          c.fillStyle = "#1d1637"; c.fillRect(x, top, w, FLOOR - top);
          c.fillStyle = "#2b2150"; c.fillRect(x, top, w * 0.32, FLOOR - top); c.fillStyle = "#41326f"; c.fillRect(x - 2, top - 3, w + 4, 4);
          for (let q = 0; q < 40; q++) { const wy = top + 9 + Math.floor(q / 3) * 14; if (wy > FLOOR - 12) break; c.fillStyle = noise(h.id * 17 + q) > 0.55 ? "#ffc766" : "#32285a"; c.fillRect(x + 6 + (q % 3) * ((w - 9) / 3), wy, 5, 7); }
          c.fillStyle = "#6d5fa5"; c.fillRect(h.x - 1, h.y, 2, top - h.y);
          disc(c, h.x, h.y, 3, "#c9bfff");
        }
        for (const v of g.vents) {
          c.fillStyle = "#4a4070"; c.fillRect(v.x, FLOOR - 9, v.w, 6);
          for (let q = 0; q < 6; q++) { const k = (t * 0.7 + q / 6) % 1; c.fillStyle = `rgba(220,230,255,${0.2 * (1 - k)})`; c.beginPath(); c.ellipse(v.x + v.w / 2 + Math.sin(q * 9 + t * 2) * 12, FLOOR - 10 - k * 130, 9 + k * 14, 7 + k * 9, 0, 0, 7); c.fill(); }
        }
        c.fillStyle = "#120d26"; c.fillRect(cam - 20, FLOOR, W + 40, 60);
        c.fillStyle = "#ffc766"; for (let q = Math.floor(cam / 36); q < (cam + W) / 36 + 1; q++) c.fillRect(q * 36, FLOOR + 9, 16, 1.6);
        for (let q = Math.floor(cam / 90) - 1; q < (cam + W) / 90 + 1; q++) { const x = q * 90 + ((t * 40) % 90); c.fillStyle = ["#d2456b", "#4a7fd0", "#e0a13f"][((q % 3) + 3) % 3]; c.beginPath(); c.roundRect(x, FLOOR - 1, 22, 8, 3); c.fill(); glow(c, x + 23, FLOOR + 3, 12, "#ffe2a8", 0.6); }

        for (const k of g.coins) if (!k.got) { glow(c, k.x, k.y, 9, "#ffd447", 0.4); c.save(); c.translate(k.x, k.y); c.scale(Math.cos(t * 4 + k.x * 0.05), 1); disc(c, 0, 0, 4.2, "#e8a41f"); disc(c, 0, 0, 3, "#ffe07a"); c.restore(); }
        for (const d of g.drones) if (!d.dead) {
          glow(c, d.x, d.y, 24, "#ff4f4f", 0.35 + 0.2 * Math.sin(t * 9));
          c.fillStyle = "#c7cde8"; for (const s of [-1, 1]) { const w = 5 + 4 * Math.abs(Math.sin(t * 40 + s)); c.globalAlpha = 0.6; c.fillRect(d.x + s * 9 - w, d.y - 8, w * 2, 1.4); c.globalAlpha = 1; c.fillRect(d.x + s * 9 - 0.8, d.y - 8, 1.6, 6); }
          c.fillStyle = "#38406a"; c.beginPath(); c.roundRect(d.x - 12, d.y - 4, 24, 8, 4); c.fill(); disc(c, d.x, d.y + 1, 4.8, "#1a1e38"); disc(c, d.x + clamp((g.x - d.x) * 0.02, -1.6, 1.6), d.y + 1, 2.4, "#ff4f4f");
        }
        if (aim && !g.over) { c.strokeStyle = "#5be3ff"; c.lineWidth = 1.6; c.beginPath(); c.arc(aim.x, aim.y, 9 + Math.sin(t * 8) * 1.4, 0, 7); c.stroke(); c.setLineDash([3, 5]); c.strokeStyle = "rgba(91,227,255,.4)"; c.lineWidth = 1; c.beginPath(); c.moveTo(g.x, g.y - 8); c.lineTo(aim.x, aim.y); c.stroke(); c.setLineDash([]); }
        ghost.forEach((p, i) => i % 2 && disc(c, p.x, p.y, 4 - i * 0.24, `rgba(255,80,100,${0.2 - i * 0.013})`));
        const a = g.rope ? Math.atan2(g.y - g.rope.y, g.x - g.rope.x) - Math.PI / 2 : clamp(Math.atan2(g.vy, g.vx) * 0.55, -0.7, 1);
        if (g.rope) { c.strokeStyle = "rgba(233,244,255,.35)"; c.lineWidth = 3; c.beginPath(); c.moveTo(g.x + Math.sin(a) * 16, g.y - Math.cos(a) * 16); c.lineTo(g.rope.x, g.rope.y); c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 1.2; c.stroke(); }
        if (!g.over) man(c, g.x, g.y, g.stun ? t * 14 : a, t);
        fx.draw(c);
        /* the storm */
        const s = g.storm;
        if (s > cam - 60) {
          const m = c.createLinearGradient(s - 110, 0, s + 26, 0);
          m.addColorStop(0, "#0a0718"); m.addColorStop(0.7, "rgba(24,14,50,.92)"); m.addColorStop(1, "rgba(24,14,50,0)");
          c.fillStyle = m; c.fillRect(cam - 30, -up - lift - 20, s + 26 - cam + 30, H + 60);
          for (let q = 0; q < 9; q++) disc(c, s - 12 + Math.sin(t * 1.7 + q * 2.1) * 9, -up + (q / 8) * H, 22 + noise(q) * 13, "rgba(32,18,64,.85)");
          if (noise(Math.floor(t * 5)) > 0.72) { c.strokeStyle = "#d9c8ff"; c.lineWidth = 1.6; c.beginPath(); let y = -up; let x = s - 16; c.moveTo(x, y); while (y < FLOOR) { y += 26; x += (noise(y + Math.floor(t * 5)) - 0.5) * 30; c.lineTo(x, y); } c.stroke(); }
        }
        c.restore();
        if (g.storm > cam - 70 && g.storm > g.x - 170 && !g.over) { c.fillStyle = `rgba(120,60,200,${0.12 + 0.08 * Math.sin(t * 9)})`; c.fillRect(0, 0, W, H); }
        if (ready) { text(c, "Hold to swing", W / 2, H * 0.4, 13, "#fff4dc", "center", "#191441"); text(c, "Let go on the way up", W / 2, H * 0.4 + 19, 8, "#ffd447", "center", "#191441"); }
      },
      status: () => ({ score: g.score, end: g.over ? "lost" : null, side: [["Distance", `${g.metres} m`], ["Coins", `${g.coinsGot}`]] }),
    };
  },
};
