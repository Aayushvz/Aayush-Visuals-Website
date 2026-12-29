// @ts-nocheck - plain browser code, handled as text; see the note below
/* eslint-disable */
/*
  The loader's ASCII sides: coloured characters that roll in from both edges
  of the white sheet while the site loads.

  This whole function is turned into text (./inline.ts) and written into the
  page, because it has to be drawing before any of the site's own JavaScript
  has arrived. The page starts playing it, then a worker made from the same
  text carries on from that very moment, so hydrating and compiling three.js
  cannot make it stutter. So: no imports, nothing from outside, old-style syntax.

  How a frame is made. The two sides are drawn as sheets of silk: a flat plane
  bent by a few slow sines, then pleated, so each fold is dense along one crisp
  edge and thins to nothing behind it. Every cell reads one number off that, 0
  to 1, and it picks the character (. : + * #) and the opacity together. The
  characters are tiny and all the shape is in the folds, not in the texture:
  nothing is random and neighbours always share a colour, which is what keeps
  it calm.
*/
export function asciiSides(scope) {
  var RAMP = [".", ":", "+", "*", "#"];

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

  /* Tuned for white paper: warm down one side, cool down the other, and no
     lime or olive between them, so yellow turns back through coral instead.
     Blended in OKLab, where the steps stay bright instead of going grey. */
  var WHEEL = ["#ff3d8b", "#ff6a4d", "#ffa21a", "#ff6a4d", "#ff3d8b", "#b52bff", "#6d3bff", "#2f7bff", "#00b4d8", "#14b8a0", "#00a8e8", "#4b5dff", "#8b2ff5", "#e02bd0"];
  var HUES = 112;
  var FONT = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, "Nirmala UI", "Noto Sans", monospace';

  /* seconds */
  var ENTER = 0.75;
  var EXIT = 0.5;

  /* a 4 x 4 halftone screen: how two characters share the step between them */
  var SCREEN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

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

  /* The size of everything, from the width of the screen. A phone is not a
     narrow desktop: characters and folds both come down, the folds by more, so
     it still shows two or three whole ones on each side. */
  function cellFor(w) { return Math.max(4.4, Math.min(7.5, 3.6 + w * 0.0024), w / 300); }
  function foldFor(w, h) { return 230 * Math.max(0.42, 0.25 + Math.min(w, h * 1.8) * 0.00052); }

  /*
    What only depends on the row and the side, worked out once per row: how far
    in the silk reaches. f = { w, h, t, enter, exit, load } (the last three 0-1).
  */
  function shoreline(y, side, f) {
    var k = foldFor(f.w, f.h), ph = side * 2.6;
    var roll = Math.sin((y / k) * 1.1 + f.t * 0.75 + ph * 1.7);
    var ripple = Math.sin((y / k) * 2.4 - f.t * 0.95 + ph);
    /* comes a little further in as it loads */
    var reach = f.w * 0.5 * (0.58 + 0.1 * f.load) * (1 + roll * 0.3 + ripple * 0.14);
    /* rows arrive and leave a little apart, along the same swell */
    var lag = (0.5 - roll * 0.5) * 0.3;
    var inn = clamp01(f.enter * 1.3 - lag);
    var out = clamp01(f.exit * 1.3 - lag);
    /* already at the edge on the very first frame, then eases to rest */
    var grow = 0.32 + 0.68 * (1 - Math.pow(1 - inn, 4));
    /* a small breath in before it goes, so the exit reads as a release */
    var leave = 1 + 0.9 * out * out - 1.9 * out * out * out;
    return Math.max(0, reach * grow * leave);
  }

  /* Bend the plane: each line pushes one axis along by the other. Slow, and
     smooth enough to work out for one cell in sixteen and blend between. */
  function bend(d, y, side, f, o) {
    var k = foldFor(f.w, f.h), ph = side * 2.6, t = f.t * 0.75;
    var p = d / k, q = y / k + ph;
    p += 0.62 * Math.sin(q * 1.1 + t + ph);
    q += 0.55 * Math.sin(p * 1.25 - t * 0.84);
    p += 0.36 * Math.sin(q * 2.1 - t * 1.1 + 1.3);
    q += 0.3 * Math.sin(p * 2.3 + t + ph);
    p += 0.17 * Math.sin(q * 3.9 + t * 1.2);
    /* where in its fold the silk is. They travel inwards. */
    o[0] = p * 0.62 + q * 0.2 - f.t * 0.2;
    /* how far the colour leans */
    o[1] = Math.sin(p * 2.3 + q * 0.9) * 0.05;
    /* a wide band of light passing through */
    o[2] = 0.92 + 0.08 * Math.sin(y / k + d / k - f.t * 3);
  }

  /* one cell, d in from its own edge, on silk bent to z: writes v (0 = empty,
     1 = solid), hue (0-1) and lit (opacity) */
  function sample(cx, cy, d, y, shore, side, f, z, lean, sheen, o) {
    var s = 1 - d / shore;
    /* pleat it: up slowly, then over the edge */
    var up = z - Math.floor(z);
    var fold = up * up * (1 - smooth(0.86, 1, up));

    var v = smooth(0, 0.62, s) * (0.07 + 1.22 * fold) * (0.62 + 0.38 * s) + 0.34 * Math.pow(s, 2.4);
    /* the faintest tenth is left as white paper */
    v = (v - 0.1) / 0.9 + (SCREEN[(cy & 3) * 4 + (cx & 3)] / 16 - 0.47) * 0.19;
    v *= 1 - smooth(0.72, 1, f.exit);

    /* never over the word in the middle */
    var dx = side ? f.w / 2 - d : d - f.w / 2, dy = y - f.h / 2;
    var clear = (dx * dx) / 14400 + (dy * dy) / 5776;
    v = clamp01(v);
    if (clear < 2.56) v *= smooth(1, 1.6, Math.sqrt(clear));
    if (v < 0.05) { o.v = 0; return; }

    /* one turn of colour around the screen, drifting, and leaning with the
       folds so that each one shades from one colour into the next */
    var h = Math.atan2(dy / f.h, dx / f.w) / TAU + f.t * 0.13 + lean - s * 0.1;
    o.hue = h - Math.floor(h);
    o.v = v;
    o.lit = clamp01((0.64 + 0.4 * v) * sheen);
  }

  /* a whole frame: calls each(cx, cy, cell) for every cell with something in it.
     The grid is centred, so both edges are cut alike. */
  var STEP = 4;
  function layout(w, h, cell) {
    var cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
    return { cols: cols, rows: rows, ox: (w - cols * cell) / 2, oy: (h - rows * cell) / 2 };
  }
  function frame(f, cell, each) {
    var g = layout(f.w, f.h, cell), out = { v: 0, hue: 0, lit: 0 }, at = [0, 0, 0];
    var half = Math.ceil(g.cols / 2), across = Math.ceil(half / STEP) + 1;
    var above = new Float32Array(across * 3), below = new Float32Array(across * 3);
    function bends(gy, side, into) {
      for (var i = 0; i < across; i++) {
        bend(g.ox + (i * STEP + 0.5) * cell, g.oy + (gy * STEP + 0.5) * cell, side, f, at);
        into.set(at, i * 3);
      }
    }
    for (var side = 0; side < 2; side++) {
      bends(0, side, below);
      for (var cy = 0; cy < g.rows; cy++) {
        var ky = (cy % STEP) / STEP, y = g.oy + (cy + 0.5) * cell;
        if (!ky) {
          var swap = above;
          above = below;
          below = swap;
          bends(cy / STEP + 1, side, below);
        }
        var shore = shoreline(y, side, f), n = side ? g.cols - half : half;
        for (var i = 0; i < n; i++) {
          var d = g.ox + (i + 0.5) * cell;
          if (d >= shore) break;
          var a = Math.floor(i / STEP) * 3, kx = (i % STEP) / STEP;
          for (var j = 0; j < 3; j++) {
            var up = above[a + j] + (above[a + j + 3] - above[a + j]) * kx;
            var dn = below[a + j] + (below[a + j + 3] - below[a + j]) * kx;
            at[j] = up + (dn - up) * ky;
          }
          var cx = side ? g.cols - 1 - i : i;
          sample(cx, cy, d, y, shore, side, f, at[0], at[1], at[2], out);
          if (out.v) each(cx, cy, out);
        }
      }
    }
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
      sheet.version++;
      var y = first[i] * size, h = sets[i].length * size, c;
      g.globalCompositeOperation = "source-over";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#000";
      g.font = "600 " + size * (i ? 0.86 : 1.07) + "px " + FONT;
      sets[i].forEach(function (ch, k) {
        /* set by eye: these do not sit in the middle of the line by themselves */
        var drop = ch === "*" ? 0.14 : ch === "." ? -0.24 : 0.04;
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
    var sheet = {
      image: image,
      /* goes up whenever the picture has changed */
      version: 0,
      row: function (set, n) {
        if (!ready[set]) fill(set);
        return first[set] + (n % sets[set].length);
      },
    };
    fill(0);
    return sheet;
  }

  /*
    Two ways to put the characters down, from the same grid: four bytes a cell,
    holding atlas row + 1 (0 = nothing here), hue, opacity, unused.

    There are over ten thousand of them, and stamping them one at a time holds
    the animation to 30 frames a second. So the graphics card does all of them
    in one go: for each pixel, look up its cell, then that cell's character.
  */
  function glPainter(canvas) {
    var gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return null;
    function shader(type, text) {
      var s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, [
      "precision highp float;",
      "uniform sampler2D cells,atlas;",
      "uniform vec2 origin,grid,sheet;",
      "uniform float size,high;",
      "void main(){",
      "  vec2 p=vec2(gl_FragCoord.x,high-gl_FragCoord.y)-origin;",
      "  vec2 c=floor(p/size);",
      "  vec4 t=floor(texture2D(cells,(c+.5)/grid)*255.+.5);",
      "  if(t.r<.5){gl_FragColor=vec4(1.);return;}",
      "  vec4 ink=texture2D(atlas,(vec2(t.g,t.r-1.)*size+p-c*size)/sheet)*(t.b/255.);",
      "  gl_FragColor=ink+vec4(1.-ink.a);",
      "}",
    ].join("\n")));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var corner = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    [0, 1].forEach(function (unit) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    function at(name) { return gl.getUniformLocation(prog, name); }
    gl.uniform1i(at("cells"), 0);
    gl.uniform1i(at("atlas"), 1);
    var shown = null, version = -1;
    return function (cells, g, atlas, size, px, py) {
      if (shown !== atlas || version !== atlas.version) {
        shown = atlas;
        version = atlas.version;
        gl.activeTexture(gl.TEXTURE1);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.image);
        gl.uniform2f(at("sheet"), atlas.image.width, atlas.image.height);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, g.cols, g.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, cells);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at("origin"), px, py);
      gl.uniform2f(at("grid"), g.cols, g.rows);
      gl.uniform1f(at("size"), size);
      gl.uniform1f(at("high"), canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  function plainPainter(canvas) {
    var ctx = canvas.getContext("2d");
    return function (cells, g, atlas, size, px, py) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (var i = 0, n = g.cols * g.rows; i < n; i++) {
        var row = cells[i * 4];
        if (!row) continue;
        ctx.globalAlpha = cells[i * 4 + 2] / 255;
        ctx.drawImage(atlas.image, cells[i * 4 + 1] * size, (row - 1) * size, size, size,
          px + (i % g.cols) * size, py + Math.floor(i / g.cols) * size, size, size);
      }
    };
  }

  /*
    o: { look: "tide" | "scripts", w, h, dpr, mode }
    mode "run" plays; "lead" plays too, on the page, until the worker is up:
    it skips the graphics card, whose set-up would hold back the first paint;
    "still" draws only a finished frame, for reduced motion. All of them paint
    the white as well, so the worker's canvas simply covers the page's.
  */
  function startAscii(canvas, o, make) {
    var paint = (o.mode === "run" && glPainter(canvas)) || plainPainter(canvas);
    var letters = o.look === "scripts";
    var w, h, dpr, cell, size, atlas, grid, cells;
    var clock = 0, last = 0, leaving = 0, first = Infinity, beats = [], stopped = false, raf = 0;

    function draw() {
      var now = epoch();
      /* after a hold-up it carries on from where it was, rather than jumping */
      if (last) clock += Math.min(0.05, (now - last) / 1000);
      last = now;
      var t = o.mode === "still" ? 2 : clock;
      var f = {
        w: w, h: h,
        /* start part-way in, where both sides already hang well */
        t: t + 4,
        enter: o.mode === "still" ? 1 : clamp01(t / ENTER),
        exit: leaving ? clamp01((now - leaving) / 1000 / EXIT) : 0,
        load: o.mode === "still" ? 1 : 1 - Math.exp(-t / 1.1),
      };
      var word = -1, age = 0;
      for (var i = 0; i < beats.length; i++) if (now - first >= beats[i]) { word = i; age = now - first - beats[i]; }

      cells.fill(0);
      if (f.exit < 1) frame(f, cell, function (cx, cy, c) {
        var row = Math.min(RAMP.length - 1, Math.floor(c.v * RAMP.length)), lit = c.lit;
        if (letters && c.v > 0.3) {
          /* the new script runs outwards from the word that brought it */
          var lag = Math.abs((cx + 0.5) / grid.cols - 0.5) * 110 + hash(cx, cy, 3) * 30;
          var set = age >= lag ? word : word - 1;
          row = atlas.row(1 + Math.max(0, set) % SCRIPTS.length, cx + cy * 2);
          /* letters are all about as dark as each other: let the folds show
             in their strength instead */
          lit *= 0.4 + 0.65 * c.v;
          if (word > 0) lit *= 0.35 + 0.65 * smooth(0, 60, Math.abs(age - lag));
        }
        var n = (cy * grid.cols + cx) * 4;
        cells[n] = row + 1;
        cells[n + 1] = Math.floor(c.hue * HUES);
        cells[n + 2] = Math.min(255, lit * 255);
      });
      paint(cells, grid, atlas, size, Math.round(grid.ox * dpr), Math.round(grid.oy * dpr));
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
      dpr = nd;
      /* a whole number of real pixels, so every character lands sharp;
         letters need more room than symbols to stay readable */
      var s = Math.round(cellFor(w) * (letters ? 1.6 : 1) * dpr);
      cell = s / dpr;
      if (s !== size) {
        size = s;
        atlas = makeAtlas(size, make);
      }
      grid = layout(w, h, cell);
      cells = new Uint8Array(grid.cols * grid.rows * 4);
      if (o.mode === "still") draw();
    }

    resize(o.w, o.h, o.dpr);
    if (o.mode === "lead") loop();

    return {
      play: function () { if (!raf) loop(); },
      /* start from this far in, as drawn at this moment */
      from: function (t, at) { if (!raf) { clock = t; last = at; } },
      now: function () { return [clock, last]; },
      /* at: epoch ms the first word appeared; b: when each follows, ms after */
      sync: function (at, b) { first = at; beats = b; },
      /* now, or at a moment to come (epoch ms) */
      exit: function (at) { if (!leaving) leaving = at || epoch(); },
      resize: resize,
      stop: function () { stopped = true; cancelAnimationFrame(raf); },
    };
  }

  scope.startAscii = startAscii;
  scope.asciiMaths = { frame: frame, layout: layout };

  /* in a worker: play, and say so once the first frame is out */
  if (typeof document === "undefined") {
    var field = null;
    scope.onmessage = function (e) {
      var m = e.data;
      if (m.type === "start") {
        field = startAscii(m.canvas, m.o, function (w, h) { return new OffscreenCanvas(w, h); });
        /* a moment later, once it has heard how far the page has got */
        setTimeout(function () {
          field.play();
          requestAnimationFrame(function () { requestAnimationFrame(function () { scope.postMessage("drawn"); }); });
        }, 0);
      } else if (field) field[m.type].apply(field, m.args);
    };
  }
}
