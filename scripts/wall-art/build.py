"""
The names and things pressed into the wall behind the Curiosity Stack.

    python scripts/wall-art/build.py

Every name is on one of the lists in data/curiosity-stack.ts. Each block is
drawn as a height map (letters and objects sunk into the plaster), lit from
the upper left like the boxes are, and saved as shade and highlight only, so
it takes the colour of whatever wall it is laid on.

Writes public/stack/wall-*.webp
"""
import io, math, pathlib
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter, shift

ROOT = pathlib.Path(__file__).resolve().parents[2]
f = TTFont(ROOT / "public/fonts/aeonik/aeonik-bold.woff2")
f.flavor = None
_b = io.BytesIO(); f.save(_b)
font = lambda s: ImageFont.truetype(io.BytesIO(_b.getvalue()), int(s))
SS = 4  # drawn at four times the size, then taken down


def ink(text, size, track=-0.045):
    """tight text as a mask, cropped to its ink"""
    F = font(size)
    im = Image.new("L", (int(size * len(text)), int(size * 1.7)))
    d = ImageDraw.Draw(im); x = size * 0.2
    for i, ch in enumerate(text):
        d.text((x, 0), ch, 255, font=F)
        nxt = text[i : i + 2]
        x += F.getlength(nxt) - F.getlength(nxt[1:]) + size * track if len(nxt) == 2 else 0
    a = np.array(im) > 127
    # keep the ascender and descender rows of the whole line, so lines sit on a common rhythm
    c = np.nonzero(a.any(0))[0]; r = np.nonzero(a.any(1))[0]
    return a[r[0] : r[-1] + 1, c[0] : c[-1] + 1]


# ── things, drawn on a square of side n ──
def canvas(n, w=1.0):
    im = Image.new("L", (int(n * w), int(n))); return im, ImageDraw.Draw(im)


def record(n):
    im, d = canvas(n); c = n / 2
    e = lambda r, v: d.ellipse([c - r * n, c - r * n, c + r * n, c + r * n], fill=v)
    e(0.5, 255)
    for r in (0.445, 0.395, 0.345, 0.295): e(r, 0); e(r - 0.011, 255)
    e(0.2, 0); e(0.165, 255); e(0.035, 0)
    return np.array(im) > 127


def pad(n):
    im, d = canvas(n, 1.55); w = n * 1.55
    d.rounded_rectangle([w * 0.05, n * 0.12, w * 0.95, n * 0.7], n * 0.28, 255)
    d.polygon([(w * 0.055, n * 0.4), (w * 0.0, n * 0.86), (w * 0.08, n * 0.98), (w * 0.17, n * 0.95), (w * 0.33, n * 0.62)], 255)
    d.polygon([(w * 0.945, n * 0.4), (w * 1.0, n * 0.86), (w * 0.92, n * 0.98), (w * 0.83, n * 0.95), (w * 0.67, n * 0.62)], 255)
    k, x, y = n * 0.055, w * 0.27, n * 0.38
    d.rounded_rectangle([x - k * 3, y - k, x + k * 3, y + k], k * 0.4, 0); d.rounded_rectangle([x - k, y - k * 3, x + k, y + k * 3], k * 0.4, 0)
    x = w * 0.73
    for a, b in ((0, -1), (0, 1), (-1, 0), (1, 0)): d.ellipse([x + a * k * 2.3 - k, y + b * k * 2.3 - k, x + a * k * 2.3 + k, y + b * k * 2.3 + k], fill=0)
    return np.array(im) > 127


def reel(n):
    im, d = canvas(n); c = n / 2
    e = lambda x, y, r, v: d.ellipse([x - r * n, y - r * n, x + r * n, y + r * n], fill=v)
    e(c, c, 0.5, 255); e(c, c, 0.455, 0); e(c, c, 0.43, 255); e(c, c, 0.045, 0)
    for i in range(5):
        a = i * math.tau / 5 - math.pi / 2; e(c + math.cos(a) * n * 0.255, c + math.sin(a) * n * 0.255, 0.115, 0)
    return np.array(im) > 127


def camera(n):
    im, d = canvas(n, 1.6); w = n * 1.6
    d.rounded_rectangle([0, n * 0.2, w, n], n * 0.12, 255); d.rounded_rectangle([w * 0.08, n * 0.1, w * 0.24, n * 0.26], n * 0.03, 255); d.rounded_rectangle([w * 0.62, n * 0.02, w * 0.84, n * 0.26], n * 0.04, 255)
    x, y = w * 0.44, n * 0.62
    for r, v in ((0.33, 0), (0.3, 255), (0.215, 0), (0.185, 255), (0.09, 0)): d.ellipse([x - r * n, y - r * n, x + r * n, y + r * n], fill=v)
    d.rounded_rectangle([w * 0.76, n * 0.34, w * 0.92, n * 0.47], n * 0.03, 0); d.ellipse([w * 0.08, n * 0.36, w * 0.145, n * 0.46], fill=0)
    return np.array(im) > 127


def row(parts, width, gap):
    """parts side by side, scaled together to fill the width exactly"""
    H = 900
    ms = []
    for p in parts:
        m = ink(p, H) if isinstance(p, str) else p(int(H * 0.86))
        ms.append(m)
    cap = max(m.shape[0] for m, p in zip(ms, parts) if isinstance(p, str))
    out = []
    for m, p in zip(ms, parts):
        if not isinstance(p, str): m = np.array(Image.fromarray(m).resize((int(m.shape[1] * cap / m.shape[0]), cap)))
        if out: out.append(np.zeros((cap, int(H * 0.2)), bool))
        t = np.zeros((cap, m.shape[1]), bool); t[cap - m.shape[0] :] = m; out.append(t)
    m = np.concatenate(out, 1)
    k = width / m.shape[1]
    return np.array(Image.fromarray((m * 255).astype(np.uint8)).resize((width, int(m.shape[0] * k)), Image.LANCZOS)) > 127


def block(rows, w, gap, name, tall=None):
    W = w * SS; G = gap * SS; pad_ = 26 * SS
    rs = [row(r, W, G) for r in rows]
    # one block can be made as tall as another, by opening its lines a little
    if tall: G = (tall * SS - sum(r.shape[0] for r in rs)) // (len(rs) - 1)
    H = sum(r.shape[0] for r in rs) + G * (len(rs) - 1)
    m = np.zeros((H + pad_ * 2, W + pad_ * 2), bool); y = pad_
    for r in rs: m[y : y + r.shape[0], pad_ : pad_ + W] = r; y += r.shape[0] + G
    relief(m, name)
    return H // SS


def relief(m, name):
    k = SS
    depth = np.clip(distance_transform_edt(m) / (4.2 * k), 0, 1)
    depth = gaussian_filter(depth * depth * (3 - 2 * depth), 0.7 * k)      # a softened edge, as if cast
    gy, gx = np.gradient(-depth)
    slope = (gx * -0.62 + gy * -0.78) * 4.2 * k                             # + faces the lamp
    f_ = m.astype(np.float32)
    cast = np.clip(f_ - gaussian_filter(shift(f_, (7 * k, 5 * k), order=0), 3.6 * k), 0, 1)
    lip = np.clip(gaussian_filter(shift(f_, (2.0 * k, 1.6 * k), order=0), 0.9 * k) - f_, 0, 1)   # light on the lower rim
    dark = np.clip(-slope, 0, 1) * 0.30 + cast * 0.34 + f_ * 0.05
    lite = np.clip(slope, 0, 1) * 0.75 + lip * 0.95
    a = np.maximum(dark, lite); t = np.where(a > 1e-4, lite / np.maximum(dark + lite, 1e-4), 0)
    rgb = np.array([74, 56, 36])[None, None] * (1 - t[..., None]) + 255 * t[..., None]
    out = np.dstack([rgb, np.clip(np.abs(lite - dark) + np.minimum(lite, dark) * 0.4, 0, 1) * 255]).astype(np.uint8)
    im = Image.fromarray(out, "RGBA"); im = im.resize((im.width // SS, im.height // SS), Image.LANCZOS)
    p = ROOT / f"public/stack/wall-{name}.webp"; im.save(p, quality=60, alpha_quality=70, method=6)
    print(p.name, im.size, p.stat().st_size // 1024, "KB")


tall = block([["The Weeknd"], ["Adele", record], ["Blade Runner"], ["Seedhe Maut"]], 1000, 44, "left")
block([["San Andreas"], [pad, "Valorant"], ["Dieter Rams"], ["Leica M", camera]], 1000, 44, "right", tall)
# a phone has no wall beside the boxes, only above them
block([["Vice City", reel], [record, "The Weeknd"]], 1000, 40, "top")
