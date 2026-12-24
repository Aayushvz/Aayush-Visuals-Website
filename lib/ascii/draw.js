// @ts-nocheck - plain browser code, handled as text; see the note below
/* eslint-disable */
/*
  The loader's ASCII sides: coloured characters that roll in from both edges
  of the white sheet while the site loads.

  This whole function is turned into text (./inline.ts) and written into the
  page, because it has to be drawing before any of the site's own JavaScript
  has arrived. The page draws the opening frame with it, then a worker made
  from the same text carries on, so hydrating and compiling three.js cannot
  make it stutter. So: no imports, nothing from outside, old-style syntax.

  How a frame is made. Every cell asks one question - how deep inside the
  colour am I, 0 to 1 - and the answer picks its character (. - ~ + * #) and
  its opacity together. That depth comes from slow, continuous noise, so a
  cell only ever steps to the next character up or down. Nothing is
  re-rolled at random; that reads as static, not as movement.
*/
export function asciiSides(scope) {
  var RAMP = [".", "-", "~", "+", "*", "#"];

  /* one set per word in the loader, in the same order (NAMES in
     components/Preloader.tsx). Whole letters, never bare vowel signs. */
  var SCRIPTS = [
    ["a", "a", "y", "u", "s", "h"],
    ["आ", "यु", "ष"],
    ["ア", "ー", "ユ", "シ", "ュ"],
    ["아", "유", "시"],
    ["ஆ", "யு", "ஷ்"],
    ["আ", "য়ু", "ষ"],
    ["А", "ю", "ш"],
    ["阿", "尤", "什"],
    ["a", "a", "y", "u", "s", "h"],
  ];

  /* Tuned for white paper: every stop holds its own there, so yellow is a
     marigold and the greens stay clear of olive. Blended in OKLab, where the
     steps between them stay bright instead of dipping through grey. */
  var WHEEL = ["#ff2e7e", "#ff4a4a", "#ff7416", "#ffa200", "#7fc41c", "#12b76a", "#00b5b0", "#0a9bff", "#3d6bff", "#7440ff", "#ab2cff", "#ea2bc4"];
  var HUES = 96;
  var FONT = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, "Nirmala UI", "Noto Sans", monospace';

  /* seconds */
  var ENTER = 0.75;
  var EXIT = 0.5;

  var TAU = Math.PI * 2;
  function clamp01(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }
  function smooth(a, b, n) { var k = clamp01((n - a) / (b - a)); return k * k * (3 - 2 * k); }
  function epoch() { return performance.timeOrigin + performance.now(); }

  /* a steady random number for a whole-number point */
  function hash(x, y, z) {
    var h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* smooth 3D noise, 0 to 1 */
  function noise(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var u = x - xi, v = y - yi, w = z - zi;
    u = u * u * u * (u * (u * 6 - 15) + 10);
    v = v * v * v * (v * (v * 6 - 15) + 10);
    w = w * w * w * (w * (w * 6 - 15) + 10);
    function row(yy, zz) { var a = hash(xi, yy, zz); return a + (hash(xi + 1, yy, zz) - a) * u; }
    function sheet(zz) { var a = row(yi, zz); return a + (row(yi + 1, zz) - a) * v; }
    var a = sheet(zi);
    return a + (sheet(zi + 1) - a) * w;
  }

  /*
    What only depends on the row and the side, worked out once per row: where
    the shoreline is. f = { w, h, t, enter, exit, load } (the last three 0-1).
  */
  function shoreline(y, side, f) {
    var roll = noise(y / 290 + side * 40, f.t * 0.75, side * 7) - 0.5;
    var ripple = noise(y / 150 + side * 90, f.t * 1.0, 3 + side * 7) - 0.5;
    /* comes further in as it loads */
    var reach = f.w * 0.5 * (0.46 + 0.16 * f.load) * (1 + roll * 0.8 + ripple * 0.22);
    /* rows arrive and leave a little apart, along the same swell */
    var inn = clamp01(f.enter * 1.25 - (roll + 0.5) * 0.25);
    var out = clamp01(f.exit * 1.3 - (0.5 - roll) * 0.3);
    /* already at the edge on the very first frame, then eases to rest */
    var grow = 0.2 + 0.8 * (1 - Math.pow(1 - inn, 4));
    /* a small breath in before it goes, so the exit reads as a release */
    var leave = 1 + 0.9 * out * out - 1.9 * out * out * out;
    return Math.max(0, reach * grow * leave);
  }

  /* one cell: writes v (0 = empty, 1 = solid), hue (0-1) and lit (opacity) */
  function sample(cx, cy, x, y, shore, side, f, o) {
    var d = Math.min(x, f.w - x);
    var r = hash(cx, cy, 1);
    var s = shore > 1 ? 1 - d / shore : -1;
    var v = 0;

    o.hue = 0;
    o.lit = 0;
    if (s > -0.04) {
      /* folds: the same colour, thinner and thicker, sliding inwards */
      var fx = (side ? f.w - x : x) / 120 - f.t * 0.55;
      var warp = noise(x / 200, y / 200, f.t * 0.5) * 1.6;
      var fold = noise(fx + warp, y / 135 + side * 20, f.t * 0.45) - 0.5;
      var depth = clamp01(s);
      v = 1.12 * Math.pow(depth, 0.72) + fold * 0.95 * (0.4 + 0.6 * (1 - depth));
      /* each cell sits a touch above or below its neighbours, always the same
         way, so the bands break up like grain instead of drawing contour lines */
      v += (r - 0.5) * 0.32 * smooth(0, 0.1, depth);
      v *= smooth(-0.04, 0.14, s);
      v *= 1 - smooth(0.72, 1, f.exit);
    }

    /* loose sparks, mostly just past the shoreline: each one swells up through
       the characters and back down again */
    var life = f.t * 0.8 + r * 9;
    var n = Math.floor(life);
    /* the odds are per spark, not per moment, or one could vanish half-way */
    if (hash(cx, cy, n + 11) < 0.003 + 0.017 * Math.exp(-Math.max(0, d / f.w - 0.2) / 0.07)) {
      var up = Math.sin((life - n) * Math.PI);
      v = Math.max(v, up * up * 0.78 * smooth(0.25, 0.8, f.enter) * (1 - smooth(0, 0.45, f.exit)));
    }

    /* never over the word in the middle */
    var dx = x - f.w / 2, dy = y - f.h / 2;
    v = clamp01(v) * smooth(1, 1.6, Math.sqrt((dx * dx) / 14400 + (dy * dy) / 5776));
    if (v < 0.02) { o.v = 0; return; }

    /* one turn of colour around the screen, drifting; neighbours are split a
       little either side of it, so two colours are always woven together */
    var around = Math.atan2(dy / f.h, dx / f.w) / TAU;
    var weave = (hash(cx, cy, 2) - 0.5) * 0.11;
    var h = around + f.t * 0.11 + weave - s * 0.05;
    o.hue = h - Math.floor(h);
    o.v = v;
    /* a slow glint per cell, and a wide band of light passing through */
    var glint = 0.5 + 0.5 * Math.sin(f.t * 2.4 + r * TAU);
    var sweep = 0.5 + 0.5 * Math.sin(y / 170 + d / 210 - f.t * 3.1);
    o.lit = clamp01((0.36 + 0.95 * v) * (0.72 + 0.16 * glint + 0.22 * sweep));
  }

  /* ---------- drawing ---------- */

  function colours() {
    function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    function gam(c) { c = clamp01(c); return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); }
    var lab = WHEEL.map(function (s) {
      var r = lin(parseInt(s.slice(1, 3), 16)), g = lin(parseInt(s.slice(3, 5), 16)), b = lin(parseInt(s.slice(5, 7), 16));
      var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
      var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
      var q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q];
    });
    var out = [];
    for (var i = 0; i < HUES; i++) {
      var p = (i / HUES) * lab.length, a = lab[Math.floor(p)], b = lab[(Math.floor(p) + 1) % lab.length], k = p % 1;
      var L = a[0] + (b[0] - a[0]) * k, A = a[1] + (b[1] - a[1]) * k, B = a[2] + (b[2] - a[2]) * k;
      var l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3), m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3), q = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
      out.push("rgb(" + gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q) + "," + gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q) + "," + gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q) + ")");
    }
    return out;
  }

  /*
    A row per character, a column per colour. Each character is set as text
    once; the other columns are tinted copies. Setting text is the slow part,
    above all for the scripts, where every letter sends the browser looking for
    a font that has it, so those rows wait until their word comes up.
  */
  function makeAtlas(size, make) {
    var wheel = colours();
    var sets = [RAMP].concat(SCRIPTS), first = [], total = 0, ready = [];
    sets.forEach(function (s, i) { first[i] = total; total += s.length; });
    var image = make(size * HUES, size * total);
    var g = image.getContext("2d");
    function fill(i) {
      ready[i] = true;
      var y = first[i] * size, h = sets[i].length * size, c;
      g.globalCompositeOperation = "source-over";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#000";
      g.font = "600 " + Math.round(size * (i ? 0.72 : 0.92)) + "px " + FONT;
      sets[i].forEach(function (ch, k) {
        /* set by eye: these do not sit in the middle of the line by themselves */
        var drop = ch === "*" ? 0.15 : ch === "." ? -0.24 : 0.04;
        g.save();
        g.beginPath();
        g.rect(0, y + k * size, size, size);
        g.clip();
        g.fillText(ch, size / 2, y + (k + 0.5 + drop) * size);
        g.restore();
      });
      for (c = 1; c < HUES; c++) g.drawImage(image, 0, y, size, h, c * size, y, size, h);
      g.globalCompositeOperation = "source-atop";
      for (c = 0; c < HUES; c++) { g.fillStyle = wheel[c]; g.fillRect(c * size, y, size, h); }
    }
    fill(0);
    return {
      image: image,
      row: function (set, n) {
        if (!ready[set]) fill(set);
        return first[set] + (n % sets[set].length);
      },
    };
  }

  /*
    o: { look: "tide" | "scripts", w, h, dpr, mode }
    mode "run" plays; "first" draws only the opening frame, for the page to show
    until the worker has caught up; "still" draws only a finished one, for
    reduced motion.
  */
  function startAscii(canvas, o, make) {
    var ctx = canvas.getContext("2d");
    var letters = o.look === "scripts";
    var w, h, dpr = 0, cell, size, atlas;
    var born = 0, leaving = 0, first = Infinity, beats = [], stopped = false, raf = 0;
    var out = { v: 0, hue: 0, lit: 0 };

    function draw() {
      var now = epoch();
      if (!born) born = now;
      var t = o.mode === "still" ? 2 : (now - born) / 1000;
      var f = {
        w: w, h: h,
        /* start part-way into the noise, where the two sides already differ */
        t: t + 4,
        enter: o.mode === "still" ? 1 : clamp01(t / ENTER),
        exit: leaving ? clamp01((now - leaving) / 1000 / EXIT) : 0,
        load: o.mode === "still" ? 1 : 1 - Math.exp(-t / 1.1),
      };
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (f.exit >= 1) return;

      var word = -1, age = 0;
      for (var i = 0; i < beats.length; i++) if (now - first >= beats[i]) { word = i; age = now - first - beats[i]; }

      /* the grid is centred, so both edges are cut alike */
      var cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
      var ox = (w - cols * cell) / 2, oy = (h - rows * cell) / 2;
      for (var cy = 0; cy < rows; cy++) {
        var y = oy + (cy + 0.5) * cell;
        var shore = [shoreline(y, 0, f), shoreline(y, 1, f)];
        for (var cx = 0; cx < cols; cx++) {
          var x = ox + (cx + 0.5) * cell, side = x < w / 2 ? 0 : 1;
          sample(cx, cy, x, y, shore[side], side, f, out);
          if (!out.v) continue;
          var row = Math.min(RAMP.length - 1, Math.floor(out.v * 6.6)), lit = out.lit;
          if (letters && out.v > 0.34) {
            /* the new script runs outwards from the word that brought it */
            var lag = Math.abs(x / w - 0.5) * 110 + hash(cx, cy, 3) * 30;
            var set = age >= lag ? word : word - 1;
            row = atlas.row(1 + Math.max(0, set) % SCRIPTS.length, cx + cy * 2);
            if (word > 0) lit *= 0.35 + 0.65 * smooth(0, 60, Math.abs(age - lag));
          }
          ctx.globalAlpha = lit;
          ctx.drawImage(atlas.image, Math.floor(out.hue * HUES) * size, row * size, size, size,
            Math.round((ox + cx * cell) * dpr), Math.round((oy + cy * cell) * dpr), size, size);
        }
      }
    }

    function loop() {
      if (stopped) return;
      draw();
      raf = requestAnimationFrame(loop);
    }

    function resize(nw, nh, nd) {
      w = nw;
      h = nh;
      canvas.width = Math.round(w * nd);
      canvas.height = Math.round(h * nd);
      if (nd !== dpr) {
        dpr = nd;
        cell = letters ? 20 : 15;
        size = Math.round(cell * dpr);
        atlas = makeAtlas(size, make);
      }
      if (o.mode !== "run") draw();
    }

    resize(o.w, o.h, o.dpr);
    if (o.mode === "run") loop();

    return {
      /* at: epoch ms the first word appeared; b: when each follows, ms after */
      sync: function (at, b) { first = at; beats = b; },
      exit: function () { if (!leaving) leaving = epoch(); },
      resize: resize,
      stop: function () { stopped = true; cancelAnimationFrame(raf); },
    };
  }

  scope.startAscii = startAscii;
  scope.asciiMaths = { shoreline: shoreline, sample: sample };

  /* in a worker: play, and say so once the first frame is out */
  if (typeof document === "undefined") {
    var field = null;
    scope.onmessage = function (e) {
      var m = e.data;
      if (m.type === "start") {
        field = startAscii(m.canvas, m.o, function (w, h) { return new OffscreenCanvas(w, h); });
        requestAnimationFrame(function () { scope.postMessage("drawn"); });
      } else if (field) field[m.type].apply(field, m.args);
    };
  }
}
