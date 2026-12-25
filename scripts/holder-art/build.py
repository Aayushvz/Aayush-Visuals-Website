"""
The glass card holder in the Skills section.

    python scripts/holder-art/build.py

The blur of the frosted glass is live (backdrop-filter in globals.css), so the
cards show through it as they move. What is drawn here is everything glass does
to light at its edges: polished bevels, the bright line where two faces meet,
a little colour in the corners, and the name polished clear in the frost.
Measurements are in card widths and match HOLDER in components/skills/deck.ts.

Writes public/skills/glass-{back,rear,front}.webp
"""
import pathlib, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from fontTools.svgLib.path import parse_path
from fontTools.pens.basePen import BasePen

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public/skills"
C, PAD = 640, 40
W, H, RAD, REAR, FRONT = 1.24, 0.80, 0.075, 0.665, 0.475
w, h = int(W * C) + 2 * PAD, int(H * C) + 2 * PAD
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
X, Y = (xx - w / 2 + 0.5) / C, (h - PAD - yy - 0.5) / C


def rrect(hw, y0, y1, r):
    qx, qy = np.abs(X) - hw + r, np.abs(Y - (y0 + y1) / 2) - (y1 - y0) / 2 + r
    return r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)

def both(a, b, k):
    """where two edges meet, with the corner eased by k"""
    q = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return a * q + b * (1 - q) - k * q * (1 - q)

svg = (ROOT / "components/LogoMark.tsx").read_text(encoding="utf8"); SS = 4
vw = 0.30; sc = vw / 302 * C * SS
im = Image.new("L", (int(302 * sc) + 8, int(119 * sc) + 8)); 
class Poly(BasePen):
    def __init__(s): super().__init__(None); s.c = []; s.p = None
    def _moveTo(s, p): s.p = [p]
    def _lineTo(s, p): s.p.append(p)
    def _curveToOne(s, a, b, c):
        o = np.array(s.p[-1]); a, b, c = map(np.array, (a, b, c))
        for t in np.linspace(0, 1, 13)[1:]: s.p.append(tuple((1-t)**3*o + 3*(1-t)**2*t*a + 3*(1-t)*t*t*b + t**3*c))
    def _closePath(s): s.c.append(s.p)
    _endPath = _closePath
acc = np.zeros((im.size[1], im.size[0]), bool)
for dd in re.findall(r'\sd="([^"]+)"', svg):
    pen = Poly(); parse_path(dd, pen); one = np.zeros_like(acc)
    for poly in pen.c:
        t = Image.new("L", im.size); ImageDraw.Draw(t).polygon([(x * sc + 4, y * sc + 4) for x, y in poly], fill=255); one ^= np.array(t) > 127
    acc |= one
mk = np.array(Image.fromarray((acc * 255).astype(np.uint8)).resize((im.size[0] // SS, im.size[1] // SS), Image.LANCZOS)) / 255
press = np.zeros((h, w), np.float32); py, px = int(h - PAD - 0.235 * C), int((w - mk.shape[1]) / 2); press[py : py + mk.shape[0], px : px + mk.shape[1]] = mk
press = gaussian_filter(press, 0.8)

def slab(name, d, bevel, tint, mark=None):
    """d: how far inside the edge, in card widths"""
    px = d * C; on = np.clip(px + 0.5, 0, 1)
    t = np.clip(px / bevel, 0, 1); z = bevel * 0.9 * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
    if mark is not None: z = z - 2.2 * mark
    z = gaussian_filter(z, 1.0); gy, gx = np.gradient(z); n = np.stack([-gx, -gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    r = 2 * n[..., 2:3] * n - [0, 0, 1]
    # a tall window up and to the left, a strip on the right, and light coming up from below
    key = np.exp(-(((r[..., 0] + 0.55) / 0.30) ** 2 + ((r[..., 1] + 0.62) / 0.34) ** 2))
    side = np.exp(-(((r[..., 0] - 0.80) / 0.20) ** 2 + ((r[..., 1] + 0.05) / 0.60) ** 2)) * 0.55
    foot = np.exp(-(((r[..., 1] - 0.78) / 0.24) ** 2 + (r[..., 0] / 0.8) ** 2)) * 0.5
    line = np.exp(-((px - 1.3) / 1.0) ** 2) * (0.38 + 0.5 * np.clip(-n[..., 1] * 0.8 - n[..., 0] * 0.6, 0, 1))
    seam = np.exp(-((px - bevel) / 1.5) ** 2) * 0.20
    # the sheen across the face
    u = (X + 0.62) / 1.24 + (1 - Y / H) * 0.34
    face = np.clip((px - bevel) / 5, 0, 1)
    sheen = (np.clip(1 - np.abs(u - 0.26) / 0.13, 0, 1) ** 0.6 * 0.10 + np.clip(1 - np.abs(u - 0.47) / 0.03, 0, 1) ** 0.6 * 0.07) * face
    frost = np.random.default_rng(5).standard_normal((h, w)); frost = gaussian_filter(frost, 0.55); frost = frost / frost.std() * 0.012 * face
    body = tint * (0.75 + 0.5 * Y / H) + frost
    hi = np.clip(key * 0.95 + side + foot + line + seam + sheen + np.clip(body, 0, 1), 0, 1)
    dark = np.clip(np.exp(-((px - bevel * 0.55) / (bevel * 0.42)) ** 2) * 0.30 * np.clip(0.35 + n[..., 0] * 0.6 + n[..., 1] * 0.5, 0, 1), 0, 0.5)
    if mark is not None: hi = np.clip(hi + mark * 0.52, 0, 1)
    # white where it is bright, with a breath of colour towards the corners
    k = np.clip((X + 0.62) / 1.24, 0, 1)[..., None]; v = np.clip(1 - Y / H, 0, 1)[..., None]
    hue = (1 - k) * np.array([0.90, 0.84, 1.0]) + k * np.array([0.72, 0.92, 1.0]); hue = hue * (1 - v * 0.7) + np.array([1.0, 0.76, 0.92]) * v * 0.7
    strong = np.clip(key + line * 1.2, 0, 1)[..., None]; col = hue * (1 - strong) + strong
    if mark is not None: col = col * (1 - mark[..., None]) + mark[..., None]
    A = (hi + dark * (1 - hi)); rgb = (col * hi[..., None] + np.array([0.07, 0.02, 0.18]) * (dark * (1 - hi))[..., None]) / np.maximum(A, 1e-4)[..., None]
    im = Image.fromarray((np.dstack([rgb, A * on]) * 255 + 0.5).clip(0, 255).astype(np.uint8), "RGBA")
    im.save(OUT / f"{name}.webp", quality=86, method=6, alpha_quality=92); print(name, im.size, round((OUT / f"{name}.webp").stat().st_size / 1024), "KB")


body = rrect(W / 2, 0, H, RAD)
notch = np.hypot(X, Y - FRONT + 0.004) - 0.088
slab("glass-back", body, 13, 0.07)
slab("glass-rear", np.minimum(body, REAR - Y), 10, 0.07)
slab("glass-front", np.minimum(body, both(FRONT - Y, notch, 0.03)), 13, 0.11, press)
