import { Fx, box, clamp, disc, glow, lerp, pixels, text, type Code, type GameDef } from "../kit.ts";
import { BOONS, FLOORS, N, Undercity, type Boon, type Foe, type P } from "./undercity.ts";

const S = 22;
const INK = { r: "#e3202f", R: "#96121f", b: "#2f5bdc", B: "#1b3488", w: "#ffffff", k: "#12122a", g: "#8f97b8", G: "#565d80", m: "#63d69a", M: "#2a8a62", p: "#a86bff", P: "#5f33a6", o: "#ff9a3d", O: "#a84f1a", y: "#ffd447", s: "#e8c9a0", n: "#7a4a34", c: "#7fe6ff" };
const HERO = ["....rrrr....", "...rrrrrr...", "...rwrrwr...", "...rwwrww...", "....rrrr....", "...brrrrb...", "..rbrkkrbr..", "..r.rrrr.r..", "..r.bbbb.r..", "....b..b....", "....b..b....", "....r..r...."];
const LOOK: Record<string, string[]> = {
  rat: ["............", "............", "............", "..g.....g...", ".gGg...gGg..", ".ggggggggg..", ".gykgggykg..", "gggggsggggG.", ".ggggggggGGs", "..G.G.G.G..s", "...........s"],
  bat: ["............", "p..........p", "pp...pp...pp", "ppp.pppp.ppp", "pppppyyppppp", "pPppykkypppP", "p.pppppppp.p", "p..pPwwPp..p", "....p..p....", "............"],
  ghoul: ["....mmmm....", "...mmmmmm...", "..mmkmmkmm..", "..mykmmykm..", "..mmmmmmmm..", "...mkwkwm...", ".m.MmmmmM.m.", ".mmMmmmmMmm.", "...MmmmmM...", "...MMmmMM...", "...M.MM.M...", "..MM....MM.."],
  archer: ["....gggg..n.", "...gggggg.sn", "...gkggkg.s.n", "...gykyyg.s.n", "....gwwg..s.n", "..nngggnnns.n", ".nnnGggGnns.n", ".n.nnnnn.s.n", "...ngggn.sn.", "...g..g..n..", "...g..g.....", "..gg..gg...."],
  brute: ["...oooooo...", "..oooooooo..", "..okkookko..", "..oyoooyoo..", "..oowwwwoo..", "oooOooooOooo", "oooOooooOooo", "ooOOooooOOoo", "oo.OOooOO.oo", "OO.kkkkkk.OO", "...oo..oo...", "..OOO..OOO.."],
  boss: ["....kkkkkkkk....", "...kkkkkkkkkk...", "...kyyyyyyyyk...", "..kkkkkkkkkkkk..", "....gggggggg....", "...ggrrggrrgg...", "...ggrwggrwgg...", "...gggggggggg...", "....gkwkwkwg....", ".BBBBkkkkkkBBBB.", "BBBbbbByyBbbbBBB", "BBbbbbByyBbbbbBB", "BBbBbbbyybbbBbBB", "gg.BbbByyBbbB.gg", "gg.BbbbyybbbB.gg", "...BBBBBBBBBB...", "...kkkk..kkkk...", "..kkkkk..kkkkk.."],
};
const hash = (x: number, y: number) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

export const undercity: GameDef = {
  title: "Undercity",
  song: "below",
  goal: `${FLOORS} floors under the city. Nothing moves until you do, and everything warns you a turn before it strikes.`,
  how: [{ keys: ["W", "A", "S", "D"], text: "Step. Walk into things to hit them, or click where you want to go." }, { keys: ["Space"], text: "Wait a turn" }, { keys: ["E"], text: "Drink a potion" }, { keys: ["X"], text: "Flare: burns everything within two tiles" }],
  touch: ["Tap where you want to go, and tap an enemy beside you to hit it", "Red tiles are about to be hit. Step off them.", "Each stairway lets you choose one thing to carry down"],
  pad: { dirs: "four", a: "Wait", b: "Flare", c: "Drink" },
  score: "Score",
  size: (p) => (p ? [264, 352] : [440, 308]),
  start([W, H], sound, rnd) {
    const g = new Undercity(rnd);
    const fx = new Fx();
    let act = 9;
    let camX = g.x * S;
    let camY = g.y * S;
    let goal: P | null = null;
    let rest = 0;
    let held = 0;
    let pick = 0;
    let bump: P | null = null;
    let banner = 120;
    let fade = 0;
    let ending = 0;
    const flash = new Map<number, number>();
    const seen = () => g.foes.filter((f) => g.lit[f.y * N + f.x]).length;
    const hear = () => {
      for (const s of g.says) {
        const x = s.x * S + S / 2; const y = s.y * S + S / 2;
        if (s.is === "step") sound("sand");
        else if (s.is === "hit" || s.is === "crit") { sound(s.is); const f = g.foeAt(s.x, s.y); if (f) flash.set(f.id, 7); fx.burst(x, y, s.is === "crit" ? 16 : 7, ["#fff", "#ffd447"], 1.5); fx.pop(x, y - 8, `${s.n}`, s.is === "crit" ? "#ffd447" : "#fff", s.is === "crit" ? 10 : 7); }
        else if (s.is === "hurt") { sound("hurt"); fx.shake = 7; fx.burst(x, y, 10, "#ff4f6d", 1.6); fx.pop(x, y - 10, `-${s.n}`, "#ff7a8c", 9); goal = null; }
        else if (s.is === "kill") { sound("trap"); fx.burst(x, y, 18, ["#a86bff", "#fff", "#ff9a3d"], 1.7); }
        else if (s.is === "coin") { sound("coin"); fx.pop(x, y - 8, s.k === "gold" ? "+20" : s.k === "potion" ? "Potion" : s.k === "bomb" ? "Flare" : "", "#ffd447"); }
        else if (s.is === "drink") { sound("drink"); fx.burst(x, y, 14, "#63d69a", 1.2, -0.03); fx.pop(x, y - 10, `+${s.n}`, "#63d69a", 8); }
        else if (s.is === "bomb") { sound(s.x < 0 ? "arrive" : "bomb"); fx.shake = 12; if (s.x >= 0) fx.burst(x, y, 60, ["#ffd447", "#ff9a3d", "#fff"], 3.2, 0, 3); }
        else if (s.is === "stairs") sound("stairs");
        else if (s.is === "boon") sound("power");
        else if (s.is === "wind") sound("alarm");
        else if (s.is === "door") sound("door");
        else if (s.is === "die") { sound("lose"); fx.shake = 14; }
        else if (s.is === "won") { sound("win"); fx.shake = 18; fx.burst(x, y, 120, ["#ffd447", "#fff", "#7fe6ff"], 4, 0.02, 3); }
      }
    };
    const did = (ok: boolean) => { if (ok) act = 0; hear(); };
    const card = (i: number) => (W < 300 ? { x: 16, y: H / 2 - 74 + i * 60, w: W - 32, h: 53 } : { x: W / 2 - 198 + i * 134, y: H / 2 - 42, w: 128, h: 98 });
    return {
      rules: g,
      step(i) {
        act++;
        if (rest) rest--;
        if (banner) banner--;
        if (fade) fade--;
        for (const [k, v] of flash) if (v <= 1) flash.delete(k); else flash.set(k, v - 1);
        fx.step();
        if (g.over || g.won) { ending++; return; }
        const p = i.ptr;
        if (g.offer) {
          const n = g.offer.length;
          if (i.tap.left || i.tap.up) pick = (pick + n - 1) % n;
          if (i.tap.right || i.tap.down) pick = (pick + 1) % n;
          let take = i.tap.a ? pick : -1;
          if (p.went) for (let k = 0; k < n; k++) { const q = card(k); if (p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h) take = k; }
          if (take >= 0) { const was = g.floor; g.take(g.offer[take]); hear(); pick = 0; goal = null; if (g.floor !== was) { banner = 120; fade = 22; camX = g.x * S; camY = g.y * S; act = 9; } }
          return;
        }
        const d = ([["up", 0, -1], ["down", 0, 1], ["left", -1, 0], ["right", 1, 0]] as [Code, number, number][]).find(([k]) => i.tap[k] || i.held[k]);
        const go = (x: number, y: number) => { bump = g.foeAt(g.x + x, g.y + y) ? { x, y } : null; const danger = seen(); did(g.move(x, y)); rest = 8; if (seen() > danger) goal = null; };
        held = d ? held + 1 : 0;
        if (d) { goal = null; if (i.tap[d[0]] || (held > 13 && !rest)) go(d[1], d[2]); }
        else if (i.tap.a) { bump = null; did(g.wait()); }
        else if (i.tap.b) { bump = null; did(g.throwBomb()); }
        else if (i.tap.c) { bump = null; did(g.drink()); }
        else if (p.went) {
          const x = Math.floor((p.x - W / 2 + camX + S / 2) / S); const y = Math.floor((p.y - H / 2 + camY + S / 2) / S);
          if (x === g.x && y === g.y) { bump = null; did(g.wait()); }
          else if (x >= 0 && y >= 0 && x < N && y < N) {
            const near = Math.abs(x - g.x) + Math.abs(y - g.y) === 1;
            if (near && (g.tile(x, y) || g.foeAt(x, y))) go(x - g.x, y - g.y);
            else if (g.known[y * N + x] && g.tile(x, y)) goal = { x, y };
            else { /* into the dark: one step that way */ const dx = x - g.x; const dy = y - g.y; if (Math.abs(dx) > Math.abs(dy)) go(Math.sign(dx), 0); else go(0, Math.sign(dy)); }
          }
        } else if (goal && !rest) {
          const n = g.route(goal);
          if (!n || (goal.x === g.x && goal.y === g.y)) goal = null; else go(n.x - g.x, n.y - g.y);
        }
      },
      draw(c, t) {
        camX += (g.x * S - camX) * 0.14; camY += (g.y * S - camY) * 0.14;
        c.fillStyle = "#07060f"; c.fillRect(0, 0, W, H);
        c.save();
        fx.jolt(c);
        c.translate(Math.round(W / 2 - camX - S / 2), Math.round(H / 2 - camY - S / 2));
        const x0 = Math.floor((camX - W / 2) / S) - 1; const y0 = Math.floor((camY - H / 2) / S) - 1;
        const at = (a: Uint8Array, x: number, y: number) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : a[y * N + x]);
        const warm = g.floor % 3;
        const [stone, stone2, wall, face] = [["#2c3150", "#333a5e", "#4b557f", "#262b48"], ["#33304a", "#3b3755", "#6a5470", "#30263c"], ["#24393f", "#2a434a", "#3f6a70", "#1d3037"]][warm];
        for (let y = y0; y < y0 + H / S + 3; y++) for (let x = x0; x < x0 + W / S + 3; x++) {
          const v = g.tile(x, y); const X = x * S; const Y = y * S;
          if (!v) {
            /* rock shows only where it borders somewhere you have been */
            let edge = false; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (at(g.known, x + i, y + j) && g.tile(x + i, y + j)) edge = true;
            if (!edge) continue;
            c.fillStyle = wall; c.fillRect(X, Y, S, S); c.fillStyle = "rgba(255,255,255,.09)"; c.fillRect(X, Y, S, 2);
            if (g.tile(x, y + 1)) { c.fillStyle = face; c.fillRect(X, Y + 7, S, S - 7); c.fillStyle = "rgba(255,255,255,.07)"; for (let k = 0; k < 2; k++) { c.fillRect(X + (k ? 0 : 5), Y + 9 + k * 7, 8, 5); c.fillRect(X + (k ? 10 : 15), Y + 9 + k * 7, k ? 9 : 6, 5); } if (hash(x, y) > 0.9) { disc(c, X + S / 2, Y + 13, 2, "#ffc766"); glow(c, X + S / 2, Y + 14, 34, "#ffb347", 0.4 + 0.06 * Math.sin(t * 7 + x)); } }
          } else if (at(g.known, x, y)) {
            c.fillStyle = hash(x, y) > 0.5 ? stone : stone2; c.fillRect(X, Y, S, S);
            c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(X, Y + S - 1, S, 1); c.fillRect(X + S - 1, Y, 1, S);
            if (v === 2) { const h = g.tile(x - 1, y) === 2 || g.tile(x + 1, y) === 2; c.fillStyle = "#4a3a34"; for (let k = 0; k < 3; k++) if (h) c.fillRect(X + 2 + k * 7.4, Y + 4, 3.4, 14); else c.fillRect(X + 4, Y + 2 + k * 7.4, 14, 3.4); c.fillStyle = "#8c94b5"; if (h) { c.fillRect(X, Y + 6, S, 1.6); c.fillRect(X, Y + 14, S, 1.6); } else { c.fillRect(X + 6, Y, 1.6, S); c.fillRect(X + 14, Y, 1.6, S); } }
            if (v === 3) { glow(c, X + S / 2, Y + S / 2, 26, "#ffc94a", 0.45 + 0.15 * Math.sin(t * 3)); for (let k = 0; k < 4; k++) { c.fillStyle = ["#ffe0a0", "#d9a75c", "#94683c", "#4a3524"][k]; c.fillRect(X + 2 + k * 1.6, Y + 2 + k * 5, S - 4 - k * 3.2, 5); } }
            if (!at(g.lit, x, y)) { c.fillStyle = "rgba(7,6,15,.58)"; c.fillRect(X, Y, S, S); }
          }
        }
        /* what is about to be hit */
        const pulse = 0.34 + 0.2 * Math.sin(t * 11);
        const mark = (x: number, y: number) => { c.fillStyle = `rgba(255,60,80,${pulse})`; c.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); c.strokeStyle = "#ff5c6e"; c.lineWidth = 1.4; c.strokeRect(x * S + 2, y * S + 2, S - 4, S - 4); };
        for (const m of g.marks) if (at(g.lit, m.x, m.y)) mark(m.x, m.y);
        for (const f of g.foes) if (f.wind && at(g.lit, f.x, f.y)) for (let k = 1; k <= (f.k === "archer" ? 6 : 1); k++) { const x = f.x + f.dir.x * k; const y = f.y + f.dir.y * k; if (!g.tile(x, y)) break; mark(x, y); }
        if (goal) { c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1.4; c.beginPath(); c.arc(goal.x * S + S / 2, goal.y * S + S / 2, 6 + Math.sin(t * 8), 0, 7); c.stroke(); }
        for (const o of g.items) {
          if (!at(g.known, o.x, o.y)) continue;
          const x = o.x * S + S / 2; const y = o.y * S + S / 2 + Math.sin(t * 3 + o.x) * 1.2;
          c.globalAlpha = at(g.lit, o.x, o.y) ? 1 : 0.45;
          if (o.k === "gold") { for (const [a, b] of [[-3, 2], [3, 2], [0, -2]]) { disc(c, x + a, y + b, 3.4, "#b87a14"); disc(c, x + a, y + b - 0.6, 2.8, "#ffd447"); } }
          else if (o.k === "potion") { glow(c, x, y, 14, "#ff4f6d", 0.5); disc(c, x, y + 2, 5, "#ff4f6d"); box(c, x - 2, y - 6, 4, 5, 1, "#ffc2cc"); disc(c, x - 1.6, y + 0.6, 1.3, "#fff"); }
          else if (o.k === "bomb") { glow(c, x, y, 15, "#ff9a3d", 0.6); c.save(); c.translate(x, y); c.rotate(0.7); box(c, -2, -6, 4, 12, 1.5, "#e3202f"); disc(c, 0, -7, 2.4, "#ffe07a"); c.restore(); }
          else { glow(c, x, y, 20, "#ffd447", 0.45); box(c, x - 8, y - 5, 16, 11, 2, "#8a4b26"); box(c, x - 8, y - 5, 16, 4.6, 2, "#b86a35"); box(c, x - 1.8, y - 2.6, 3.6, 4.6, 1, "#ffd447"); }
          c.globalAlpha = 1;
        }
        const k = Math.min(1, act / 7);
        const e = 1 - (1 - k) ** 2;
        const shadow = (x: number, y: number, r: number) => { c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, 7); c.fill(); };
        const beast = (f: Foe) => {
          if (!at(g.lit, f.x, f.y)) return;
          const x = lerp(f.fx, f.x, e) * S + S / 2; const y = lerp(f.fy, f.y, e) * S + S / 2; const big = f.k === "boss";
          const hop = f.k === "bat" ? Math.sin(t * 9 + f.id) * 2.4 - 3 : f.fx !== f.x || f.fy !== f.y ? -Math.sin(k * 3.14) * 3 : Math.sin(t * 3 + f.id) * 0.5;
          shadow(x, y + (big ? 13 : 8), big ? 15 : 7);
          c.save(); if (flash.has(f.id)) c.filter = "brightness(2.6)";
          const lean = f.wind ? Math.sin(t * 40) * 0.8 : 0;
          pixels(c, `u-${f.k}`, LOOK[f.k], INK, x + lean, y + hop - (big ? 8 : 3), big ? 2.3 : f.k === "brute" ? 1.85 : f.k === "rat" ? 1.35 : 1.6, g.x < f.x);
          c.restore();
          if (f.hp < f.max && !big) { box(c, x - 8, y - 16, 16, 3, 1, "#1a0d18"); box(c, x - 7.4, y - 15.4, 14.8 * (f.hp / f.max), 1.8, 0.6, "#ff5c6e"); }
          if (f.wind) text(c, "!", x, y - 20, 11, "#ff5c6e", "center", "#12122a");
          else if (f.at && f.k !== "brute") text(c, "?", x, y - 19, 9, "#ffd447", "center", "#12122a");
        };
        for (const f of [...g.foes].sort((a, b) => a.y - b.y)) if (f.y <= g.y) beast(f);
        if (!g.over) {
          const lunge = bump && act < 8 ? Math.sin((act / 8) * 3.14) * 9 : 0;
          const x = lerp(g.fx, g.x, e) * S + S / 2 + (bump?.x ?? 0) * lunge; const y = lerp(g.fy, g.y, e) * S + S / 2 + (bump?.y ?? 0) * lunge;
          shadow(x, y + 8, 7);
          pixels(c, "u-hero", HERO, INK, x, y - 4 - (g.fx !== g.x || g.fy !== g.y ? Math.sin(k * 3.14) * 3 : Math.max(0, Math.sin(t * 2.6)) * 0.7), 1.65, g.face < 0);
        }
        for (const f of g.foes) if (f.y > g.y) beast(f);
        fx.draw(c);
        c.restore();
        const v = c.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, Math.max(W, H) * 0.62);
        v.addColorStop(0, "rgba(7,6,15,0)"); v.addColorStop(1, "rgba(7,6,15,.86)");
        c.fillStyle = v; c.fillRect(0, 0, W, H);

        /* health, and what you carry */
        box(c, 8, 8, 104, 14, 4, "rgba(10,9,24,.8)"); box(c, 10, 10, 100, 10, 3, "#3a1624"); box(c, 10, 10, 100 * (g.hp / g.max), 10, 3, g.hp / g.max < 0.35 && Math.sin(t * 9) > 0 ? "#ff8a9a" : "#ff4f6d"); text(c, `${g.hp} / ${g.max}`, 60, 15.6, 7, "#fff", "center");
        disc(c, 124, 16, 4, "#ff4f6d"); box(c, 122.4, 9, 3.2, 4, 1, "#ffc2cc"); text(c, `${g.potions}`, 133, 16, 8, "#fff");
        c.save(); c.translate(158, 15); c.rotate(0.6); box(c, -1.8, -5, 3.6, 10, 1, "#ff9a3d"); disc(c, 0, -6, 2, "#ffe07a"); c.restore(); text(c, `${g.bombs}`, 167, 16, 8, "#fff");
        const boss = g.boss;
        if (boss) { box(c, 24, H - 24, W - 48, 12, 4, "rgba(10,9,24,.85)"); box(c, 26, H - 22, (W - 52) * (boss.hp / boss.max), 8, 3, "#ffd447"); text(c, "The Conductor", W / 2, H - 33, 8, "#ffe9a8", "center", "#12122a"); }
        if (banner > 0 && !g.offer && !g.over && !g.won) { c.globalAlpha = Math.min(1, banner / 24); text(c, g.floor === FLOORS ? "The last platform" : `Floor ${g.floor}`, W / 2, H * 0.26, g.floor === FLOORS && W < 300 ? 11 : 14, "#fff4dc", "center", "#07060f"); c.globalAlpha = 1; }
        if (fade) { c.fillStyle = `rgba(7,6,15,${fade / 22})`; c.fillRect(0, 0, W, H); }
        if (g.offer) {
          c.fillStyle = "rgba(7,6,15,.82)"; c.fillRect(0, 0, W, H);
          text(c, "Take one with you", W / 2, H / 2 - (W < 300 ? 100 : 72), 11, "#ffc94a", "center");
          g.offer.forEach((b: Boon, i) => {
            const q = card(i); const on = i === pick; const side = W < 300;
            box(c, q.x - 2, q.y - 2, q.w + 4, q.h + 4, 8, on ? "#ffc94a" : "#40406c"); box(c, q.x, q.y, q.w, q.h, 6, "#1b1a38");
            const [ix, iy] = side ? [q.x + 26, q.y + q.h / 2] : [q.x + q.w / 2, q.y + 30];
            icon(c, b, ix, iy);
            text(c, BOONS[b][0], side ? q.x + 52 : q.x + q.w / 2, side ? q.y + 19 : q.y + 60, side ? 8 : 6.4, "#fff4dc", side ? "left" : "center");
            text(c, BOONS[b][1], side ? q.x + 52 : q.x + q.w / 2, side ? q.y + 36 : q.y + 78, side ? 6 : 4.9, "#b9b6e6", side ? "left" : "center");
          });
        }
      },
      status: () => ({ score: g.score, end: ending > 80 ? (g.won ? "won" : "lost") : null, side: [["Floor", `${g.floor} of ${FLOORS}`], ["Health", `${clamp(g.hp, 0, 99)} of ${g.max}`], ["Beaten", `${g.kills}`]] }),
    };
  },
};

function icon(c: CanvasRenderingContext2D, b: Boon, x: number, y: number) {
  glow(c, x, y, 24, "#ffc94a", 0.3);
  if (b === "heart") { disc(c, x - 5, y - 3, 6.4, "#ff4f6d"); disc(c, x + 5, y - 3, 6.4, "#ff4f6d"); c.fillStyle = "#ff4f6d"; c.beginPath(); c.moveTo(x - 11, y); c.lineTo(x, y + 12); c.lineTo(x + 11, y); c.fill(); disc(c, x - 5, y - 5, 2, "#ffc2cc"); }
  else if (b === "blade") { c.save(); c.translate(x, y); c.rotate(0.7); c.fillStyle = "#e6ebff"; c.beginPath(); c.moveTo(0, -15); c.lineTo(3.4, -9); c.lineTo(3, 6); c.lineTo(-3, 6); c.lineTo(-3.4, -9); c.fill(); box(c, -7, 5, 14, 3.4, 1, "#ffc94a"); box(c, -1.8, 8, 3.6, 7, 1, "#8a4b26"); c.restore(); }
  else if (b === "plate") { box(c, x - 10, y - 10, 20, 21, 4, "#2f5bdc"); box(c, x - 1.5, y - 10, 3, 21, 0, "#1b3488"); for (const k of [-5, 1, 7]) { disc(c, x - 5, y + k, 1.6, "#ffd447"); disc(c, x + 5, y + k, 1.6, "#ffd447"); } }
  else if (b === "leech") { c.save(); c.translate(x, y); c.rotate(-0.25); box(c, -13, -7, 26, 14, 2, "#e3202f"); disc(c, -13, 0, 3, "#1b1a38"); disc(c, 13, 0, 3, "#1b1a38"); box(c, -6, -2, 12, 4, 1, "#ffd2d6"); c.restore(); }
  else if (b === "thorns") { c.fillStyle = "#9feaff"; for (const [a, s] of [[-0.5, 13], [0.1, 16], [0.7, 12]]) { c.save(); c.translate(x, y + 9); c.rotate(a); c.beginPath(); c.moveTo(-4, 0); c.lineTo(1, -s * 1.2); c.lineTo(4, 0); c.fill(); c.restore(); } }
  else if (b === "swift") { box(c, x - 11, y - 6, 11, 10, 3, "#ffd447"); box(c, x - 11, y + 1, 21, 7, 3, "#ffd447"); box(c, x - 11, y + 7, 22, 3, 1, "#fff4dc"); }
  else if (b === "bombs") for (const s of [-5, 5]) { c.save(); c.translate(x + s, y); c.rotate(s * 0.06); box(c, -2.6, -7, 5.2, 16, 2, "#e3202f"); disc(c, 0, -9, 3.4, "#ffe07a"); c.restore(); }
  else for (const s of [-6, 6]) { disc(c, x + s, y + 4, 6, "#ff4f6d"); box(c, x + s - 2, y - 7, 4, 7, 1, "#ffc2cc"); disc(c, x + s - 2, y + 2, 1.5, "#fff"); }
}
