/*
  What the city sounds like.

  A small band that reads songs.ts and plays a little ahead of the clock, so
  the beat holds even when the page is busy; the air of each district; and
  every knock, chime and footstep. All of it is made in the browser except
  the theme for the square, which is a recording.
*/
import { SONGS, THEME, chord, hits, songTitle, tune, type Chord, type Song, type SongId, type Voice } from "./songs.ts";
import type { Surface } from "./world.ts";

const KEY = "pg:sound";
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export type Sfx =
  | "move" | "select" | "back" | "open" | "tape" | "warp" | "talk"
  | "eat" | "trap" | "shield" | "crash" | "bounce" | "brick" | "steel" | "power" | "lose" | "win" | "level"
  | "shoot" | "boom" | "bossHit" | "bomb" | "attach" | "release" | "coin" | "whoosh"
  | "station" | "draw" | "arrive" | "alarm" | "hit" | "hurt" | "drink" | "stairs" | "door" | "crit"
  | "putt" | "wall" | "cup" | "splash" | "sand";

type Playing = { id: SongId; out: GainNode; song: Song | null; bar: number; at: number; stop: number };

export class CityAudio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private fx!: GainNode;
  private air!: GainNode;
  private room!: GainNode;
  private noise!: AudioBuffer;
  private theme: HTMLAudioElement | null = null;
  private themeGain: GainNode | null = null;
  private now: Playing | null = null;
  private old: Playing[] = [];
  private timer = 0;
  private roller: { g: GainNode; f: BiquadFilterNode } | null = null;
  private sea: GainNode | null = null;
  private hum: GainNode | null = null;
  private district = "";
  private night = 1;
  private nextBird = 0;
  /** a tape someone chose; otherwise each place plays its own */
  picked: SongId | null = null;
  private forGame: SongId | null = null;
  muted = false;
  volume = 0.7;
  playing = true;
  private subs = new Set<() => void>();

  constructor() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      this.muted = s.muted === true;
      if (typeof s.volume === "number") this.volume = Math.max(0, Math.min(1, s.volume));
    } catch {
      /* fine, the defaults then */
    }
  }
  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => void this.subs.delete(f);
  };
  private tell() {
    this.subs.forEach((f) => f());
  }
  private save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ muted: this.muted, volume: this.volume }));
    } catch {
      /* remembered for this visit only */
    }
  }
  get song(): SongId | null {
    return this.now?.id ?? null;
  }

  /** must be called from a press or a key, or the browser keeps it silent */
  start() {
    if (this.ctx) return void this.ctx.resume();
    type W = typeof window & { webkitAudioContext?: typeof AudioContext };
    const C = window.AudioContext ?? (window as W).webkitAudioContext;
    if (!C) return;
    const ctx = new C({ latencyHint: "interactive" });
    this.wire(ctx);
    this.ctx = ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.music);
    const el = document.createElement("audio");
    el.loop = true;
    el.preload = "none";
    for (const [src, type] of [["ogg", "audio/ogg; codecs=opus"], ["m4a", "audio/mp4"]]) {
      const s = document.createElement("source");
      s.src = `/playground/audio/city-theme.${src}`;
      s.type = type;
      el.appendChild(s);
    }
    ctx.createMediaElementSource(el).connect(gain);
    this.theme = el;
    this.themeGain = gain;
    this.airOn(ctx);
    document.addEventListener("visibilitychange", this.vis);
    this.timer = window.setInterval(this.pump, 60);
    if (this.district) this.play(this.want());
  }
  private vis = () => {
    if (!this.ctx) return;
    if (document.hidden) {
      this.theme?.pause();
      void this.ctx.suspend();
    } else {
      void this.ctx.resume();
      if (this.now?.id === "square" && this.playing) void this.theme?.play().catch(() => {});
    }
  };

  /** buses, a small room to play in, and a limiter so nothing ever clips */
  private wire(ctx: BaseAudioContext) {
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.ratio.value = 6;
    lim.attack.value = 0.004;
    lim.release.value = 0.2;
    lim.connect(ctx.destination);
    const g = (v: number, to: AudioNode) => {
      const n = ctx.createGain();
      n.gain.value = v;
      n.connect(to);
      return n;
    };
    this.master = g(this.muted ? 0 : this.volume, lim);
    this.music = g(0.62, this.master);
    this.fx = g(0.8, this.master);
    this.air = g(0.5, this.master);
    const conv = ctx.createConvolver();
    const n = Math.floor(ctx.sampleRate * 1.9);
    const ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.42 * (i / n));
        d[i] = lp * (1 - i / n) ** 3.2;
      }
    }
    conv.buffer = ir;
    this.room = g(1, conv);
    const back = g(0.5, this.master);
    conv.connect(back);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  destroy() {
    window.clearInterval(this.timer);
    document.removeEventListener("visibilitychange", this.vis);
    this.theme?.pause();
    this.theme?.removeAttribute("src");
    void this.ctx?.close();
    this.ctx = null;
    this.subs.clear();
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.start();
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.04);
    this.save();
    this.tell();
  }
  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.volume > 0) this.muted = false;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    this.save();
    this.tell();
  }

  /* ── which piece is on ──────────────────────────────────────────── */

  private want(): SongId {
    return this.forGame ?? this.picked ?? (this.district as SongId) ?? "square";
  }
  place(d: string, night: number) {
    this.night = night;
    if (d === this.district) return;
    this.district = d;
    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.sea?.gain.setTargetAtTime(d === "seaside" ? 0.34 : d === "neon" || d === "downtown" ? 0.06 : 0, t, 1);
      this.hum?.gain.setTargetAtTime(d === "garden" || d === "seaside" ? 0.02 : 0.09, t, 1);
    }
    if (!this.picked && !this.forGame) this.play(this.want());
  }
  pick(id: SongId | null) {
    this.picked = id;
    this.playing = true;
    this.start();
    this.play(this.want());
    this.tell();
  }
  setPlaying(p: boolean) {
    this.playing = p;
    this.start();
    if (p) {
      const id = this.want();
      this.now = null;
      this.play(id);
    } else this.fadeOut(0.3);
    this.tell();
  }
  /** a game brings its own music and hands the street back afterwards */
  game(id: SongId | null) {
    this.forGame = id;
    if (this.playing) this.play(this.want());
  }

  private fadeOut(s: number) {
    const ctx = this.ctx;
    const n = this.now;
    if (!ctx || !n) return;
    const t = ctx.currentTime;
    if (n.id === "square") {
      this.themeGain!.gain.cancelScheduledValues(t);
      this.themeGain!.gain.setTargetAtTime(0, t, s / 3);
      const el = this.theme;
      window.setTimeout(() => { if (this.now?.id !== "square") el?.pause(); }, s * 1500);
    } else {
      n.out.gain.setTargetAtTime(0, t, s / 3);
      n.stop = t + s * 1.6;
      this.old.push(n);
    }
    this.now = null;
  }
  private play(id: SongId) {
    const ctx = this.ctx;
    if (!ctx || !this.playing || this.now?.id === id) return;
    this.fadeOut(1.6);
    const t = ctx.currentTime;
    if (id === "square") {
      this.now = { id, out: this.themeGain!, song: null, bar: 0, at: 0, stop: Infinity };
      this.themeGain!.gain.cancelScheduledValues(t);
      this.themeGain!.gain.setTargetAtTime(0.62, t, 0.6);
      void this.theme!.play().catch(() => {});
    } else {
      const song = SONGS.find((s) => s.id === id)!;
      const out = ctx.createGain();
      out.gain.value = 0;
      out.gain.setTargetAtTime(song.level ?? 1, t, 0.5);
      out.connect(this.music);
      this.now = { id, out, song, bar: 0, at: t + 0.12, stop: Infinity };
    }
    this.tell();
  }

  private pump = () => {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    for (const p of [this.now, ...this.old]) {
      if (!p?.song || p.at > t + 0.5 || p.at > p.stop) continue;
      if (p.at < t - 0.1) p.at = t + 0.05;
      p.at += this.playBar(ctx, p.song, p.bar++, p.at, p.out);
    }
    this.old = this.old.filter((p) => {
      if (t < p.stop + 3) return true;
      p.out.disconnect();
      return false;
    });
    this.birds(ctx, t);
  };

  /** one bar; returns how long it lasts */
  private playBar(ctx: BaseAudioContext, s: Song, bar: number, t: number, out: GainNode): number {
    const six = 15 / s.bpm;
    const at = (step: number) => t + (step + (step % 4 === 2 ? s.swing * 2 : step % 2 ? s.swing : 0)) * six;
    const who = s.plan[Math.floor(bar / 8) % s.plan.length];
    const c = chord(s.chords[bar % s.chords.length]);
    const next = chord(s.chords[(bar + 1) % s.chords.length]);
    const pick = (a: string[]) => a[bar % a.length];
    if (who.includes("b"))
      for (const h of hits(pick(s.bass))) {
        const n = h.ch === "8" ? c.root + 12 : h.ch === "5" ? c.fifth : h.ch === "3" ? c.third : h.ch === "7" ? c.seventh : h.ch === "w" ? next.root + (next.root > c.root ? -1 : 1) : c.root;
        this.bass(ctx, out, at(h.step), n, h.len * six, s.bassTone);
      }
    if (who.includes("c"))
      for (const h of hits(pick(s.comp.at))) c.notes.forEach((n, i) => this.note(ctx, out, s.comp.voice, at(h.step) + (s.comp.voice === "nylon" ? i * 0.012 : i * 0.004), n, Math.max(1.4, h.len) * six, s.comp.gain * 0.5 * (h.step ? 0.86 : 1)));
    if (who.includes("p") && s.pad) c.notes.forEach((n) => this.note(ctx, out, "pad", t, n, 16 * six, s.pad! * 0.36));
    if (who.includes("a") && s.arp)
      for (const h of hits(s.arp.at)) {
        const k = Number(h.ch);
        this.note(ctx, out, s.arp.voice, at(h.step), c.notes[k % c.notes.length] + 12 * (1 + Math.floor(k / c.notes.length)), 2.4 * six, s.arp.gain * (h.step % 4 ? 0.72 : 1));
      }
    if (who.includes("l")) for (const e of tune(s.lead.bars[bar % s.lead.bars.length])) this.note(ctx, out, s.lead.voice, at(e.step), e.note, e.len * six * 0.94, s.lead.gain);
    const drums = who.includes("d");
    if (drums || who.includes("h"))
      for (const k in s.drums) {
        if (!drums && !["hat", "shaker", "ride", "brush"].includes(k)) continue;
        for (const h of hits(pick(s.drums[k]))) this.drum(ctx, out, k, at(h.step), h.ch === "o" ? 0.55 : 1);
      }
    return 16 * six;
  }

  /* ── the players ────────────────────────────────────────────────── */

  private env(ctx: BaseAudioContext, to: AudioNode, t: number, peak: number, a: number, d: number, wet = 0) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(to);
    if (wet) {
      const w = ctx.createGain();
      w.gain.value = wet;
      g.connect(w).connect(this.room);
    }
    return g;
  }
  private osc(ctx: BaseAudioContext, type: OscillatorType, f: number, t: number, end: number, to: AudioNode, detune = 0) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.detune.value = detune;
    o.connect(to);
    o.start(t);
    o.stop(end);
    return o;
  }
  private low(ctx: BaseAudioContext, to: AudioNode, t: number, from: number, end: number, time: number, q = 0.8) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(end, t + time);
    f.connect(to);
    return f;
  }
  /** a sine bent by another sine: electric pianos and bells */
  private fm(ctx: BaseAudioContext, t: number, f: number, end: number, ratio: number, depth: number, fall: number, to: AudioNode) {
    const m = ctx.createGain();
    m.gain.setValueAtTime(depth * f, t);
    m.gain.exponentialRampToValueAtTime(0.02 * f + 0.001, t + fall);
    this.osc(ctx, "sine", f * ratio, t, end, m);
    const o = this.osc(ctx, "sine", f, t, end, to);
    m.connect(o.frequency);
    return o;
  }

  private note(ctx: BaseAudioContext, out: AudioNode, v: Voice, t: number, n: number, len: number, gain: number) {
    const f = hz(n);
    const g = gain * 0.3;
    switch (v) {
      case "keys": {
        const d = Math.max(0.5, len) + 0.7;
        const e = this.env(ctx, out, t, g, 0.004, d, 0.22);
        this.fm(ctx, t, f, t + d + 0.1, 1, 1.5, 0.5, e);
        this.fm(ctx, t, f, t + 0.4, 14, 0.12, 0.09, this.env(ctx, out, t, g * 0.4, 0.002, 0.22));
        break;
      }
      case "bell": {
        const d = 1.5;
        this.fm(ctx, t, f, t + d + 0.1, 3.5, 1.1, 0.5, this.env(ctx, out, t, g, 0.002, d, 0.5));
        break;
      }
      case "koto": case "nylon": case "sitar": case "muted": {
        const d = v === "koto" ? 1.3 : v === "nylon" ? 0.75 : v === "sitar" ? Math.max(0.5, len) + 0.35 : Math.min(0.34, len + 0.12);
        const e = this.env(ctx, out, t, g * (v === "muted" ? 1.15 : 1), 0.003, d, v === "koto" ? 0.45 : 0.2);
        const lp = this.low(ctx, e, t, f * (v === "sitar" ? 12 : v === "koto" ? 9 : 6), f * (v === "sitar" ? 2.6 : 1.3), v === "muted" ? 0.12 : d * 0.5, v === "sitar" ? 5 : 1);
        const o = this.osc(ctx, "sawtooth", f, t, t + d + 0.1, lp);
        this.osc(ctx, "triangle", f * (v === "sitar" ? 1.004 : 2), t, t + d + 0.1, lp);
        if (v === "sitar" || v === "koto") {
          o.frequency.setValueAtTime(f * 0.965, t);
          o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
        }
        break;
      }
      case "flute": {
        const e = this.env(ctx, out, t, g, 0.07, len + 0.18, 0.5);
        const o = this.osc(ctx, "triangle", f, t, t + len + 0.35, e);
        this.osc(ctx, "sine", f * 2, t, t + len + 0.35, e, 4);
        const wob = ctx.createGain();
        wob.gain.setValueAtTime(0, t);
        wob.gain.linearRampToValueAtTime(f * 0.007, t + 0.35);
        wob.connect(o.frequency);
        this.osc(ctx, "sine", 5.1, t, t + len + 0.35, wob);
        this.puff(ctx, e, t, 0.09, f * 2, 1.2, 0.14);
        break;
      }
      case "organ": {
        const e = ctx.createGain();
        e.gain.setValueAtTime(0.0001, t);
        e.gain.linearRampToValueAtTime(g * 0.62, t + 0.012);
        e.gain.setValueAtTime(g * 0.62, t + Math.max(0.05, len - 0.03));
        e.gain.linearRampToValueAtTime(0.0001, t + len + 0.05);
        e.connect(out);
        for (const [r, a] of [[1, 1], [2, 0.6], [3, 0.35], [4, 0.2]]) {
          const h = ctx.createGain();
          h.gain.value = a;
          h.connect(e);
          this.osc(ctx, "sine", f * r, t, t + len + 0.08, h);
        }
        break;
      }
      case "saw": {
        const e = this.env(ctx, out, t, g * 0.8, 0.02, len + 0.25, 0.35);
        const lp = this.low(ctx, e, t, 4200, 1300, len + 0.2, 1.4);
        for (const d of [-9, 0, 9]) this.osc(ctx, "sawtooth", f, t, t + len + 0.35, lp, d);
        break;
      }
      case "square": {
        const e = this.env(ctx, out, t, g, 0.003, 0.16, 0.25);
        this.osc(ctx, "square", f, t, t + 0.24, this.low(ctx, e, t, 3600, 900, 0.14));
        break;
      }
      case "pad": {
        const e = ctx.createGain();
        const a = Math.min(0.9, len * 0.3);
        e.gain.setValueAtTime(0.0001, t);
        e.gain.linearRampToValueAtTime(g * 0.5, t + a);
        e.gain.setValueAtTime(g * 0.5, t + len - 0.1);
        e.gain.linearRampToValueAtTime(0.0001, t + len + 0.9);
        e.connect(out);
        const w = ctx.createGain();
        w.gain.value = 0.5;
        e.connect(w).connect(this.room);
        const lp = this.low(ctx, e, t, 520, 1100, len, 0.6);
        for (const d of [-11, 11]) this.osc(ctx, "sawtooth", f, t, t + len + 1, lp, d);
        break;
      }
    }
  }
  private bass(ctx: BaseAudioContext, out: AudioNode, t: number, n: number, len: number, tone: Song["bassTone"]) {
    const f = hz(n);
    if (tone === "synth") {
      const e = this.env(ctx, out, t, 0.24, 0.004, Math.max(0.16, len) + 0.05);
      const lp = this.low(ctx, e, t, 1100, 220, 0.16, 3);
      this.osc(ctx, "sawtooth", f, t, t + len + 0.4, lp);
      this.osc(ctx, "square", f / 2, t, t + len + 0.4, lp);
    } else {
      const d = tone === "drone" ? len + 0.5 : Math.min(len, 1.1) + 0.2;
      const e = this.env(ctx, out, t, 0.34, tone === "drone" ? 0.05 : 0.008, d);
      this.osc(ctx, "sine", f, t, t + d + 0.1, e);
      this.osc(ctx, "triangle", f, t, t + d + 0.1, this.low(ctx, e, t, 900, 260, 0.2));
    }
  }
  private puff(ctx: BaseAudioContext, to: AudioNode, t: number, len: number, freq: number, q: number, gain: number, type: BiquadFilterType = "bandpass") {
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.env(ctx, to, t, gain, 0.002, len);
    s.connect(f).connect(g);
    s.start(t, Math.random() * 1.6, len + 0.1);
    return f;
  }
  private drum(ctx: BaseAudioContext, out: AudioNode, k: string, t: number, v: number) {
    const drop = (from: number, to: number, time: number, gain: number, len: number, type: OscillatorType = "sine") => {
      const o = this.osc(ctx, type, from, t, t + len + 0.05, this.env(ctx, out, t, gain * v, 0.002, len));
      o.frequency.exponentialRampToValueAtTime(to, t + time);
    };
    switch (k) {
      case "kick": drop(150, 46, 0.09, 0.5, 0.24); this.puff(ctx, out, t, 0.012, 2400, 0.5, 0.08); break;
      case "snare": drop(210, 150, 0.05, 0.14, 0.1, "triangle"); this.puff(ctx, out, t, 0.15, 2100, 0.6, 0.24 * v); break;
      case "gated": drop(200, 140, 0.05, 0.16, 0.12, "triangle"); this.puff(ctx, out, t, 0.24, 1500, 0.4, 0.26); this.puff(ctx, this.room, t, 0.2, 1700, 0.5, 0.2); break;
      case "clap": for (const d of [0, 0.011, 0.024]) this.puff(ctx, out, t + d, d ? 0.12 : 0.02, 1500, 1.1, 0.2); break;
      case "hat": this.puff(ctx, out, t, 0.035, 8200, 0.8, 0.075 * v, "highpass"); break;
      case "ride": this.puff(ctx, out, t, 0.2, 6800, 3, 0.05 * v); break;
      case "shaker": this.puff(ctx, out, t, 0.05, 6200, 1.2, 0.07 * v); break;
      case "brush": this.puff(ctx, out, t, 0.11, 3200, 0.4, 0.05 * v); break;
      case "rim": drop(1700, 1500, 0.01, 0.09, 0.035, "triangle"); break;
      case "woodblock": drop(880, 760, 0.02, 0.13, 0.09); break;
      case "tom": drop(v < 1 ? 120 : 170, 70, 0.14, 0.34, 0.26); break;
      case "tabla": if (v < 1) drop(560, 520, 0.02, 0.3, 0.09); else { drop(130, 92, 0.12, 0.34, 0.2); drop(330, 300, 0.02, 0.1, 0.06); } break;
      case "clank": for (const f of [1240, 1870, 2630]) this.osc(ctx, "square", f, t, t + 0.14, this.env(ctx, out, t, 0.018, 0.001, 0.12, 0.6)); break;
      case "crackle": for (let i = 0; i < 9; i++) this.puff(ctx, out, t + Math.random() * 2.8, 0.006, 3000 + Math.random() * 3000, 2, 0.05); break;
    }
  }

  /* ── the air ────────────────────────────────────────────────────── */

  private airOn(ctx: AudioContext) {
    const loop = (freq: number, type: BiquadFilterType, gain: number) => {
      const s = ctx.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      s.connect(f).connect(g).connect(this.air);
      s.start();
      return { g, f };
    };
    /* waves: noise breathing in and out every seven seconds or so */
    const sea = loop(620, "lowpass", 0);
    const breath = ctx.createGain();
    breath.gain.value = 260;
    this.osc(ctx, "sine", 0.14, ctx.currentTime, 1e9, breath);
    breath.connect(sea.f.frequency);
    this.sea = sea.g;
    this.hum = loop(170, "lowpass", 0.05).g;
    this.roller = loop(480, "bandpass", 0);
  }
  private birds(ctx: AudioContext, t: number) {
    if (t < this.nextBird) return;
    const d = this.district;
    this.nextBird = t + 2 + Math.random() * 6;
    if (this.night > 0.6) {
      if (!["garden", "sports", "square", "festival"].includes(d)) return;
      for (let i = 0; i < 6; i++) this.osc(ctx, "sine", 4300, t + i * 0.055, t + i * 0.055 + 0.04, this.env(ctx, this.air, t + i * 0.055, 0.012, 0.006, 0.03));
    } else if (d === "seaside") {
      const o = this.osc(ctx, "triangle", 1500, t, t + 0.5, this.env(ctx, this.air, t, 0.05, 0.06, 0.4, 0.5));
      o.frequency.linearRampToValueAtTime(980, t + 0.45);
    } else if (d !== "yard" && d !== "neon") {
      const f = 2300 + Math.random() * 1500;
      for (let i = 0; i < 2 + Math.random() * 3; i++) {
        const o = this.osc(ctx, "sine", f, t + i * 0.13, t + i * 0.13 + 0.1, this.env(ctx, this.air, t + i * 0.13, 0.035, 0.01, 0.08, 0.6));
        o.frequency.exponentialRampToValueAtTime(f * (1.1 + Math.random() * 0.4), t + i * 0.13 + 0.07);
      }
    }
  }
  roll(v: number) {
    if (!this.ctx || !this.roller) return;
    const t = this.ctx.currentTime;
    this.roller.g.gain.setTargetAtTime(v > 0.05 ? 0.06 + v * 0.16 : 0, t, 0.06);
    this.roller.f.frequency.setTargetAtTime(280 + v * 620, t, 0.08);
  }
  step(s: Surface, running: boolean) {
    const ctx = this.live();
    if (!ctx) return;
    const [f, q, g, l] = { stone: [1500, 1.2, 0.1, 0.04], grass: [3400, 0.5, 0.05, 0.08], sand: [2300, 0.4, 0.07, 0.1], wood: [420, 3, 0.22, 0.06], dirt: [900, 0.7, 0.1, 0.07] }[s];
    this.puff(ctx, this.fx, ctx.currentTime, l, f * (0.88 + Math.random() * 0.24), q, g * (running ? 1.25 : 1));
  }
  hop() { const c = this.live(); if (c) this.slide(c, "triangle", 260, 560, 0.13, 0.1); }
  thwip() { const c = this.live(); if (c) { this.puff(c, this.fx, c.currentTime, 0.13, 4600, 1.4, 0.2); this.slide(c, "triangle", 1400, 420, 0.09, 0.06); } }
  land() { const c = this.live(); if (c) this.puff(c, this.fx, c.currentTime, 0.09, 260, 0.9, 0.4); }
  honk(near: number) {
    const c = this.live();
    if (!c || near <= 0) return;
    const t = c.currentTime;
    for (const d of [0, 0.19]) for (const f of [415, 523]) this.osc(c, "square", f, t + d, t + d + 0.15, this.low(c, this.env(c, this.fx, t + d, 0.06 * near, 0.01, 0.13), t, 1800, 1500, 0.1));
  }

  /* ── knocks and chimes ──────────────────────────────────────────── */

  private live() {
    return this.ctx && this.ctx.state === "running" && !this.muted ? this.ctx : null;
  }
  private slide(c: BaseAudioContext, type: OscillatorType, a: number, b: number, len: number, gain: number, when = 0, wet = 0) {
    const t = c.currentTime + when;
    const o = this.osc(c, type, a, t, t + len + 0.05, this.env(c, this.fx, t, gain, 0.004, len, wet));
    o.frequency.exponentialRampToValueAtTime(b, t + len);
  }
  private run(c: BaseAudioContext, notes: string, gap: number, len: number, gain: number, type: OscillatorType = "square") {
    notes.split(" ").forEach((n, i) => {
      if (n === "-") return;
      const f = hz(60 + Number(n));
      this.slide(c, type, f, f, len, gain, i * gap, 0.2);
    });
  }
  sfx(k: Sfx, pitch = 0) {
    const c = this.live();
    if (!c) return;
    const t = c.currentTime;
    const up = 2 ** (pitch / 12);
    const p = (len: number, f: number, q: number, g: number, type?: BiquadFilterType) => this.puff(c, this.fx, t, len, f, q, g, type);
    const s = (a: number, b: number, len: number, g: number, type: OscillatorType = "square", when = 0) => this.slide(c, type, a * up, b * up, len, g, when);
    switch (k) {
      case "move": s(880, 880, 0.03, 0.05); break;
      case "select": this.run(c, "14 21", 0.05, 0.08, 0.07); break;
      case "back": this.run(c, "16 9", 0.05, 0.08, 0.06); break;
      case "open": this.run(c, "7 12 16 19", 0.055, 0.22, 0.07, "triangle"); break;
      case "tape": this.run(c, "12 16 19 23 24 28", 0.075, 0.4, 0.1, "triangle"); break;
      case "warp": s(180, 1300, 0.38, 0.09, "triangle"); p(0.35, 1800, 0.5, 0.06); break;
      case "talk": s(420 + Math.random() * 120, 500, 0.035, 0.04, "triangle"); break;
      case "eat": s(520, 780, 0.07, 0.08); break;
      case "trap": this.run(c, "12 19 24 31", 0.045, 0.14, 0.07); p(0.2, 5000, 1, 0.1); break;
      case "shield": s(300, 900, 0.22, 0.09, "triangle"); break;
      case "crash": s(220, 46, 0.4, 0.16, "sawtooth"); p(0.32, 700, 0.5, 0.3); break;
      case "bounce": s(300, 260, 0.045, 0.09); break;
      case "brick": s(620, 540, 0.05, 0.07); p(0.05, 3400, 0.8, 0.07); break;
      case "steel": s(1500, 1420, 0.1, 0.05, "triangle"); s(2210, 2100, 0.08, 0.03, "triangle"); break;
      case "power": this.run(c, "0 7 12 19", 0.05, 0.12, 0.07); break;
      case "lose": this.run(c, "12 8 5 0", 0.12, 0.2, 0.09, "triangle"); break;
      case "win": this.run(c, "12 16 19 24 - 19 24", 0.1, 0.26, 0.09); break;
      case "level": this.run(c, "7 12 16 24", 0.07, 0.2, 0.08); break;
      case "shoot": s(1150, 300, 0.09, 0.05); break;
      case "boom": s(170, 40, 0.24, 0.16, "triangle"); p(0.26, 900, 0.4, 0.26); break;
      case "bossHit": s(240, 180, 0.06, 0.09, "sawtooth"); break;
      case "bomb": s(120, 28, 0.7, 0.3, "sine"); p(0.65, 500, 0.3, 0.42, "lowpass"); break;
      case "attach": p(0.1, 4800, 1.4, 0.16); s(1300, 520, 0.07, 0.05, "triangle"); break;
      case "release": p(0.16, 1500, 0.6, 0.09); break;
      case "coin": this.run(c, "23 28", 0.06, 0.16, 0.06); break;
      case "whoosh": p(0.3, 900, 0.7, 0.13); break;
      case "station": this.run(c, "12 19", 0.09, 0.3, 0.07, "triangle"); break;
      case "draw": s(500, 640, 0.06, 0.06, "triangle"); break;
      case "arrive": s(980, 980, 0.05, 0.022, "sine"); break;
      case "alarm": this.run(c, "12 11 12 11", 0.09, 0.08, 0.05); break;
      case "hit": p(0.08, 1100, 0.7, 0.24); s(200, 110, 0.08, 0.1, "triangle"); break;
      case "crit": p(0.14, 1500, 0.6, 0.34); s(320, 90, 0.16, 0.15, "sawtooth"); break;
      case "hurt": s(280, 120, 0.18, 0.11, "sawtooth"); break;
      case "drink": this.run(c, "7 9 12 14", 0.07, 0.1, 0.07, "sine"); break;
      case "stairs": for (let i = 0; i < 4; i++) this.puff(c, this.fx, t + i * 0.12, 0.06, 500 - i * 70, 1.4, 0.26); break;
      case "door": s(120, 90, 0.16, 0.12, "triangle"); p(0.12, 420, 1.2, 0.18); break;
      case "putt": p(0.035, 1700, 1.2, 0.3); s(620, 420, 0.05, 0.1, "triangle"); break;
      case "wall": s(300, 240, 0.05, 0.12, "triangle"); break;
      case "cup": this.run(c, "0 -5", 0.07, 0.08, 0.14, "sine"); this.run(c, "- - 12 16 19 24", 0.08, 0.2, 0.07, "triangle"); break;
      case "splash": p(0.4, 1300, 0.4, 0.26); s(500, 160, 0.2, 0.06, "sine"); break;
      case "sand": p(0.2, 2400, 0.4, 0.16); break;
    }
  }

  /** for checking levels: eight bars of any part of a piece, rendered at once */
  static async sample(id: SongId, section: number, seconds = 12): Promise<AudioBuffer> {
    const ctx = new OfflineAudioContext(2, 44100 * seconds, 44100);
    const a = new CityAudio();
    a.muted = false;
    a.volume = 0.7;
    a.wire(ctx);
    const song = SONGS.find((s) => s.id === id)!;
    let t = 0.05;
    const out = ctx.createGain();
    out.gain.value = song.level ?? 1;
    out.connect(a.music);
    for (let bar = section * 8; t < seconds; bar++) t += a.playBar(ctx, song, bar, t, out);
    return ctx.startRendering();
  }
}

export { songTitle, THEME };
export type { SongId, Chord };
