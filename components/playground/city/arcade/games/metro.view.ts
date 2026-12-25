import { Fx, box, disc, glow, text, type GameDef } from "../kit.ts";
import { DAY, Metro, PATIENCE, ROOM, type Gift, type Shape } from "./metro.ts";

const INK = ["#ff4f6d", "#3fa9ff", "#ffc93d", "#3fd69a", "#b983ff", "#ff9147"];
const BAR = 34;
const GIFT: Record<Gift, [string, string]> = { line: ["A new line", "with its train"], train: ["Another train", "for the fullest line"], car: ["A carriage", "six more seats"] };

const shape = (c: CanvasRenderingContext2D, k: Shape, x: number, y: number, r: number) => {
  c.beginPath();
  if (k === 0) c.arc(x, y, r, 0, 7);
  else if (k === 1) { c.moveTo(x, y - r * 1.12); c.lineTo(x + r * 1.12, y + r * 0.86); c.lineTo(x - r * 1.12, y + r * 0.86); }
  else if (k === 2) c.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
  else if (k === 3) { c.moveTo(x, y - r * 1.2); c.lineTo(x + r * 1.2, y); c.lineTo(x, y + r * 1.2); c.lineTo(x - r * 1.2, y); }
  else for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - 1.571; const q = i % 2 ? r * 0.56 : r * 1.28; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath();
};

export const nightlines: GameDef = {
  title: "Night Lines",
  song: "square",
  goal: "Draw the metro. Everyone waiting shows the shape they want to reach. Keep the platforms clear.",
  how: [{ keys: [], text: "Drag from one station to the next to draw a line. Drag its end to carry it on, or its middle to bend it." }, { keys: ["Space"], text: "Or use the arrow keys to choose a station, and Space to join it" }, { keys: ["X"], text: "Remove the line you are on. Its train comes back to you." }],
  touch: ["Drag between stations to draw a line", "Drag an end to extend it, or the middle to bend it", "Tap a line's colour twice to take it up"],
  score: "Riders",
  size: (p) => (p ? [280, 400] : [480, 320]),
  start([W, H], sound, rnd) {
    const g = new Metro(W, H - BAR, rnd);
    const fx = new Fx();
    let drag: { from: number; line: number; end: "head" | "tail"; bend: number | null } | null = null;
    let keys = false;
    let cur = 0;
    let gift = 0;
    let warn = -1;
    let warnT = 0;
    let note = "Drag from one station to another";
    let noteT = 480;
    let px = 0;
    let py = 0;
    const near = (x: number, y: number, r: number) => { let b = -1; let d = r; for (const s of g.stops) { const q = Math.hypot(s.x - x, s.y - y); if (q < d) { d = q; b = s.id; } } return b; };
    /** where the little handle past the end of a line sits */
    const cap = (i: number, end: "head" | "tail") => { const l = g.lines[i]!; const a = g.stops[end === "tail" ? l.stops[l.stops.length - 1] : l.stops[0]]; const b = g.stops[end === "tail" ? l.stops[l.stops.length - 2] : l.stops[1]]; const d = Math.hypot(a.x - b.x, a.y - b.y); return { x: a.x + ((a.x - b.x) / d) * 19, y: a.y + ((a.y - b.y) / d) * 19 }; };
    const tell = (s: string) => { note = s; noteT = 170; };
    /** what a press on a station means */
    const pick = (id: number) => {
      if (g.lines.includes(null)) return { from: id, line: -1, end: "tail" as const, bend: null };
      for (const [i, l] of g.lines.entries()) if (l && !l.loop) { if (l.stops[l.stops.length - 1] === id) return { from: id, line: i, end: "tail" as const, bend: null }; if (l.stops[0] === id) return { from: id, line: i, end: "head" as const, bend: null }; }
      tell("Every line is in use");
      return null;
    };
    const join = (id: number) => {
      if (!drag) return;
      if (drag.bend !== null) { if (g.insert(drag.line, drag.bend, id)) { sound("station"); drag = null; } return; }
      if (drag.line < 0) { if (id !== drag.from) { const i = g.draw(drag.from, id); if (i >= 0) { drag.line = i; drag.end = "tail"; sound("draw", i); if (!g.trains.some((t) => t.line === i)) tell("No train left for this line"); } } return; }
      const l = g.lines[drag.line];
      if (!l) return void (drag = null);
      const n = l.stops.length;
      const back = drag.end === "tail" ? l.stops[n - 2] : l.stops[1];
      if (id === back && !l.loop && n > 2) { g.trim(drag.line, drag.end); sound("release"); }
      else if (g.extend(drag.line, drag.end, id)) { sound(l.loop ? "power" : "draw", n); if (l.loop) drag = null; }
    };
    const chip = (i: number) => ({ x: W / 2 + (i - (g.lines.length - 1) / 2) * 30, y: H - BAR / 2 });
    const card = (i: number) => { const n = g.gift?.length ?? 2; const w = Math.min(120, (W - 20) / n - 8); return { x: W / 2 + (i - (n - 1) / 2) * (w + 8) - w / 2, y: H / 2 - 38, w, h: 92 }; };
    const drop = (i: number) => { g.clear(i); sound("release"); warn = -1; drag = null; };
    return {
      rules: g,
      step(i) {
        const p = i.ptr;
        if (p.seen && (p.down || p.went) && (p.x !== px || p.y !== py)) keys = false;
        px = p.x; py = p.y;
        if (noteT) noteT--;
        if (warnT && --warnT === 0) warn = -1;
        if (g.gift) {
          const n = g.gift.length;
          if (i.tap.left) gift = (gift + n - 1) % n;
          if (i.tap.right) gift = (gift + 1) % n;
          let take = i.tap.a ? gift : -1;
          if (p.went) for (let k = 0; k < n; k++) { const q = card(k); if (p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h) take = k; }
          if (take >= 0) { sound("power"); g.choose(g.gift[take % n]); gift = 0; }
          return;
        }
        if (p.went && !g.over) {
          const c = g.lines.findIndex((_, k) => { const q = chip(k); return Math.hypot(q.x - p.x, q.y - p.y) < 15; });
          if (c >= 0) { if (g.lines[c]) { if (warn === c) drop(c); else { warn = c; warnT = 150; tell("Tap again to take this line up"); } } }
          else {
            for (const [k, l] of g.lines.entries()) if (l && !l.loop && !drag) for (const end of ["tail", "head"] as const) { const q = cap(k, end); if (Math.hypot(q.x - p.x, q.y - p.y) < 11) drag = { from: end === "tail" ? l.stops[l.stops.length - 1] : l.stops[0], line: k, end, bend: null }; }
            if (!drag) { const s = near(p.x, p.y, 17); if (s >= 0) drag = pick(s); }
            if (!drag) for (const [k, l] of g.lines.entries()) if (l) for (let j = 0; j < l.stops.length - (l.loop ? 0 : 1); j++) {
              const a = g.stops[l.stops[j]]; const b = g.stops[l.stops[(j + 1) % l.stops.length]];
              const u = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)));
              if (Math.hypot(a.x + (b.x - a.x) * u - p.x, a.y + (b.y - a.y) * u - p.y) < 9) drag = { from: a.id, line: k, end: "tail", bend: j };
            }
          }
        } else if (p.down && drag && !keys) { const s = near(p.x, p.y, 15); if (s >= 0) join(s); }
        if (p.left && !keys) drag = null;

        const d = ([["up", 0, -1], ["down", 0, 1], ["left", -1, 0], ["right", 1, 0]] as const).find(([k]) => i.tap[k]);
        if (d) {
          keys = true;
          const a = g.stops[cur];
          const to = g.stops.filter((s) => s !== a && (s.x - a.x) * d[1] + (s.y - a.y) * d[2] > 4).sort((q, r) => { const f = (s: typeof a) => Math.hypot(s.x - a.x, s.y - a.y) + Math.abs((s.x - a.x) * d[2]) * 1.2 + Math.abs((s.y - a.y) * d[1]) * 1.2; return f(q) - f(r); })[0];
          if (to) cur = to.id;
        }
        if (i.tap.a) { keys = true; if (!drag) drag = pick(cur); else if (cur === drag.from && drag.line < 0) drag = null; else join(cur); }
        if (i.tap.b) { keys = true; if (drag) drag = null; else { const k = g.lines.findIndex((l) => l?.stops.includes(cur)); if (k >= 0) drop(k); } }

        g.step();
        fx.step();
        for (const s of g.says) {
          if (s.is === "home") { sound("coin", g.score % 5); fx.burst(s.x, s.y, 5, "#ffe9b0", 1, 0, 2); }
          else if (s.is === "ride") sound("arrive");
          else if (s.is === "stop") { sound("station"); fx.burst(s.x, s.y, 12, "#fff", 1.3, 0); }
          else if (s.is === "crowd") { sound("alarm"); tell("A platform is too full"); }
          else if (s.is === "gift") { sound("level"); drag = null; gift = 0; }
          else if (s.is === "over") { sound("lose"); fx.shake = 8; }
        }
      },
      draw(c, t) {
        c.fillStyle = "#141a33"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#1a2140"; for (let y = 6; y < H - BAR; y += 36) for (let x = 6 + ((y / 36) % 2 ? -14 : 0); x < W; x += 46) { c.beginPath(); c.roundRect(x, y, 39, 29, 5); c.fill(); }
        c.save();
        fx.jolt(c);
        c.lineCap = c.lineJoin = "round";
        /* lines sharing a stretch run side by side */
        g.lines.forEach((l, i) => {
          if (!l) return;
          const o = (i - 2.5) * 0.9;
          const pts = [...l.stops, ...(l.loop ? [l.stops[0]] : [])].map((s) => g.stops[s]);
          for (const [w, col] of [[8.4, "rgba(8,10,24,.6)"], [5, INK[i]]] as [number, string][]) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = warn === i ? 0.4 + 0.3 * Math.sin(t * 14) : 1; c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p.x + o, p.y + o) : c.moveTo(p.x + o, p.y + o))); c.stroke(); }
          if (!l.loop) for (const end of ["head", "tail"] as const) { const s = g.stops[end === "tail" ? l.stops[l.stops.length - 1] : l.stops[0]]; const q = cap(i, end); c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(q.x, q.y); c.stroke(); disc(c, q.x, q.y, 4.6, INK[i]); disc(c, q.x, q.y, 1.9, "#141a33"); }
          c.globalAlpha = 1;
        });
        if (drag) {
          const s = g.stops[drag.line >= 0 && drag.bend === null && g.lines[drag.line] ? (drag.end === "tail" ? g.lines[drag.line]!.stops.at(-1)! : g.lines[drag.line]!.stops[0]) : drag.from];
          const to = keys ? g.stops[cur] : { x: px, y: py };
          c.strokeStyle = INK[drag.line >= 0 ? drag.line : g.lines.indexOf(null)] ?? "#fff"; c.lineWidth = 5; c.globalAlpha = 0.65; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(to.x, to.y);
          if (drag.bend !== null) { const l = g.lines[drag.line]!; const e = g.stops[l.stops[(drag.bend + 1) % l.stops.length]]; c.lineTo(e.x, e.y); }
          c.stroke(); c.globalAlpha = 1;
        }
        for (const s of g.stops) {
          const age = Math.min(1, (g.t - s.born) / 26);
          const r = 8.4 * (age < 1 ? 0.4 + age * 0.9 - 0.3 * age * age : 1);
          if (s.full) { const k = s.full / PATIENCE; glow(c, s.x, s.y, 28, "#ff4f4f", 0.4 + 0.25 * Math.sin(t * 10)); c.strokeStyle = "#ff5c5c"; c.lineWidth = 4; c.beginPath(); c.arc(s.x, s.y, 16, -1.571, -1.571 + k * 6.283); c.stroke(); }
          if (keys && s.id === cur) { c.strokeStyle = "#fff"; c.lineWidth = 1.6; c.setLineDash([4, 3]); c.beginPath(); c.arc(s.x, s.y, 14.5, t, t + 6.283); c.stroke(); c.setLineDash([]); }
          shape(c, s.k, s.x, s.y, r + 2.4); c.fillStyle = "#0c1024"; c.fill();
          shape(c, s.k, s.x, s.y, r); c.fillStyle = "#fff4dc"; c.fill();
          shape(c, s.k, s.x, s.y, r * 0.5); c.fillStyle = "#28305a"; c.fill();
          const flip = s.x > W - 52 ? -1 : 1;
          s.wait.forEach((k, i) => { shape(c, k, s.x + flip * (16 + (i % 4) * 7.4), s.y - 5 + Math.floor(i / 4) * 7.6, 2.7); c.fillStyle = s.wait.length > ROOM ? "#ff8a8a" : "#ffe9b0"; c.fill(); });
        }
        for (const q of g.trains) for (let k = 0; k < q.cars; k++) {
          c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.translate(-k * 22, 0);
          c.fillStyle = "rgba(8,10,24,.55)"; c.beginPath(); c.roundRect(-10, -5.4, 22, 13, 3); c.fill();
          c.fillStyle = "#fff"; c.beginPath(); c.roundRect(-10.4, -6.4, 20.8, 12.8, 3.4); c.fill();
          c.fillStyle = INK[q.line]; c.beginPath(); c.roundRect(-9.2, -5.2, 18.4, 10.4, 2.6); c.fill();
          if (!k) { c.fillStyle = "#fff4c0"; c.fillRect(8.2, -3.4, 1.8, 2); c.fillRect(8.2, 1.4, 1.8, 2); }
          q.riders.slice(k * 6, k * 6 + 6).forEach((r, i) => { shape(c, r, -5.4 + (i % 3) * 5.2, i < 3 ? -2.3 : 2.5, 1.75); c.fillStyle = "#fff"; c.fill(); });
          c.restore();
        }
        fx.draw(c);
        c.restore();

        c.fillStyle = "#0c1024"; c.fillRect(0, H - BAR, W, BAR);
        g.lines.forEach((l, i) => { const q = chip(i); if (l) { disc(c, q.x, q.y, 10, INK[i]); if (warn === i) { c.strokeStyle = "#fff"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(q.x - 4, q.y - 4); c.lineTo(q.x + 4, q.y + 4); c.moveTo(q.x + 4, q.y - 4); c.lineTo(q.x - 4, q.y + 4); c.stroke(); } } else { c.strokeStyle = INK[i]; c.lineWidth = 2; c.beginPath(); c.arc(q.x, q.y, 8.4, 0, 7); c.stroke(); } });
        /* the day, going round */
        const k = (g.t % DAY) / DAY;
        disc(c, W - 20, H - BAR / 2, 9, "#28305a"); c.fillStyle = "#ffc94a"; c.beginPath(); c.moveTo(W - 20, H - BAR / 2); c.arc(W - 20, H - BAR / 2, 9, -1.571, -1.571 + k * 6.283); c.fill();
        if (noteT > 0 && !g.gift && !g.over) { c.globalAlpha = Math.min(1, noteT / 24); text(c, note, W / 2, H - BAR - 14, 8, "#fff4dc", "center", "#0c1024"); c.globalAlpha = 1; }
        if (g.gift) {
          c.fillStyle = "rgba(8,10,24,.8)"; c.fillRect(0, 0, W, H);
          text(c, `Day ${Math.floor(g.t / DAY) + 1}`, W / 2, H / 2 - 74, 15, "#ffc94a", "center");
          text(c, "Choose one", W / 2, H / 2 - 54, 8, "#fff4dc", "center");
          g.gift.forEach((o, i) => {
            const q = card(i); const on = i === gift;
            box(c, q.x - 2, q.y - 2, q.w + 4, q.h + 4, 8, on ? "#ffc94a" : "#3c4678"); box(c, q.x, q.y, q.w, q.h, 6, "#1d2548");
            const x = q.x + q.w / 2;
            if (o === "line") { c.strokeStyle = INK[g.lines.length]; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 24, q.y + 36); c.lineTo(x - 4, q.y + 20); c.lineTo(x + 24, q.y + 30); c.stroke(); for (const [a, b] of [[-24, 36], [-4, 20], [24, 30]]) disc(c, x + a, q.y + b, 5, "#fff4dc"); }
            else for (let k = 0; k < (o === "car" ? 2 : 1); k++) { box(c, x - 13 + (o === "car" ? k * 30 - 15 : 0), q.y + 20, 27, 16, 4, "#fff"); box(c, x - 11.5 + (o === "car" ? k * 30 - 15 : 0), q.y + 21.5, 24, 13, 3, o === "car" && !k ? "#3fd69a" : "#ff4f6d"); }
            text(c, GIFT[o][0], x, q.y + 58, 7.4, "#fff4dc", "center"); text(c, GIFT[o][1], x, q.y + 74, 5.6, "#aab4e0", "center");
          });
        }
      },
      status: () => ({ score: g.score, end: g.over ? "lost" : null, side: [["Day", `${g.day}`], ["Trains", `${g.trains.length}`]] }),
    };
  },
};
