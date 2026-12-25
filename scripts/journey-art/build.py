"""
What the Journey section's packs are made of.

    python scripts/journey-art/build.py

- public/about/journey/<year>.webp and <year>-figure.webp: the artwork, cropped
  to the bubble. Where the drawing has a clean outline the figure is lifted
  off its background, so it can stand in front of it.
- public/about/journey/bubble.webp: the clear plastic, as light and shade.
- public/about/journey/dots.webp: the printed halftone.
"""
import pathlib, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIR = ROOT / "public/about/journey"
BW, BH = 620, 720  # the bubble

# source, where to crop it (centre x, centre y, height, as shares), lift the figure?
ART = {
    "2020": ("journey/luffy", 0.50, 0.50, 1.0, True), "2021": ("journey/naruto", 0.50, 0.50, 1.0, True), "2022": ("journey/sasuke", 0.50, 0.50, 1.0, True),
    "2023": ("journey/poster", 0.52, 0.5, 0.82, False), "2024": ("journey/suitcase", 0.5, 0.5, 0.93, False), "2025": ("journey/signs", 0.52, 0.42, 0.86, False),
    "2026": ("journey/zoro", 0.50, 0.50, 1.0, True), "today": ("portrait-suit", 0.52, 0.52, 0.96, False),
}


def figure(im):
    """everything inside the drawing's own dark outline"""
    a = np.asarray(im.convert("RGB")).astype(np.float32); lum = a @ [0.3, 0.59, 0.11]
    ink = nd.binary_closing(lum < 92, iterations=3)
    lab, n = nd.label(~ink)
    size = nd.sum(np.ones_like(lab), lab, np.arange(n + 1))
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    out = np.isin(lab, list(edge))
    # what shows between legs and arms is background too: same colour as the outside
    bg = np.median(a[out], 0)
    for k in range(1, n + 1):
        if k in edge or size[k] < 60: continue
        if np.abs(np.median(a[lab == k], 0) - bg).max() < 16 and size[k] > 150: out |= lab == k
    m = ~out
    lab, n = nd.label(m); sz = nd.sum(m, lab, np.arange(1, n + 1)); m = lab == (np.argmax(sz) + 1)
    return nd.binary_dilation(m, iterations=1)


def crop(im, cx, cy, hh):
    H = im.height * hh; W = H * BW / BH
    if W > im.width: W = im.width; H = W * BH / BW
    x = min(max(im.width * cx - W / 2, 0), im.width - W); y = min(max(im.height * cy - H / 2, 0), im.height - H)
    return im.crop((round(x), round(y), round(x + W), round(y + H))).resize((BW, BH), Image.LANCZOS)


for year, (src, cx, cy, hh, lift) in ART.items():
    im = Image.open(ROOT / f"public/about/{src}.webp").convert("RGB")
    if lift:
        m = figure(im); a = np.asarray(im).copy()
        far = nd.binary_dilation(m, iterations=5)
        idx = nd.distance_transform_edt(far, return_distances=False, return_indices=True)
        back = nd.gaussian_filter(a[tuple(idx)].astype(np.float32), (2, 2, 0)); back = np.where(far[..., None], back, a).astype(np.uint8)
        crop(Image.fromarray(back), cx, cy, hh).save(DIR / f"{year}.webp", quality=84, method=6)
        al = nd.gaussian_filter(m.astype(np.float32), 0.8); al = np.clip((al - 0.35) / 0.5, 0, 1)
        fig = crop(Image.fromarray(np.dstack([a, (al * 255).astype(np.uint8)]), "RGBA"), cx, cy, hh)
        # its shadow on the card behind it is part of the picture: worked out by the browser, it would be again for every frame
        f = np.asarray(fig, np.float32) / 255; on = f[..., 3]; sh = 0.34 * nd.shift(nd.gaussian_filter(on, 8), (17, 9)); both = on + sh * (1 - on)
        rgb = (f[..., :3] * on[..., None] + np.array([20, 8, 24]) / 255 * (sh * (1 - on))[..., None]) / np.maximum(both, 1e-3)[..., None]
        Image.fromarray((np.dstack([rgb, both]) * 255 + 0.5).clip(0, 255).astype(np.uint8), "RGBA").save(DIR / f"{year}-figure.webp", quality=86, method=6)
    else:
        crop(im, cx, cy, hh).save(DIR / f"{year}.webp", quality=84, method=6)

# ── the bubble: a formed tray of clear plastic, seen by what it does to the light ──
w, h, pad = BW + 60, BH + 60, 30
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
def box(px, r):
    qx, qy = np.abs(xx - w / 2) - (w / 2 - px) + r, np.abs(yy - h / 2) - (h / 2 - px) + r
    return r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)
d = box(pad, 54); fl = box(4, 40)
wall = 26.0
t = np.clip(d / wall, 0, 1); z = np.where(d > 0, 26 * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)), 0)
z += np.where(d > wall, 5 * (1 - ((xx - w / 2) / (w / 2)) ** 2) * (1 - ((yy - h / 2) / (h / 2)) ** 2), 0)
rng = np.random.default_rng(3)
wob = nd.gaussian_filter(rng.standard_normal((h, w)), 46); z += wob / wob.std() * 1.1 * np.clip(d / 60, 0, 1)
z = nd.gaussian_filter(z, 1.4); gy, gx = np.gradient(z); n = np.stack([-gx, -gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
rf = 2 * n[..., 2:3] * n - [0, 0, 1]
# a long soft light up and to the left, and a fainter one low on the right
lit = np.exp(-(((rf[..., 0] + 0.62) / 0.20) ** 2 + ((rf[..., 1] + 0.52) / 0.34) ** 2)) + 0.55 * np.exp(-(((rf[..., 0] - 0.66) / 0.16) ** 2 + ((rf[..., 1] - 0.4) / 0.4) ** 2))
rim = np.exp(-((d - 3) / 2.0) ** 2) * 0.50 + np.exp(-((d - wall) / 3.2) ** 2) * 0.16
u = (xx - pad) / BW + (yy - pad) / BH * 0.42
sheet = (np.clip(1 - np.abs(u - 0.33) / 0.10, 0, 1) ** 0.5 * 0.13 + np.clip(1 - np.abs(u - 0.50) / 0.028, 0, 1) ** 0.5 * 0.09) * np.clip((d - wall) / 6, 0, 1)
fr = np.exp(-((fl - 2.5) / 1.6) ** 2) * 0.35 * (fl > 0) + 0.05 * ((fl > 0) & (d < 0))
hi = np.clip(lit * 0.95 + rim + sheet + fr, 0, 1)
sh = np.clip(np.exp(-((d - 11) / 9) ** 2) * (0.10 + 0.34 * np.clip((n[..., 0] * 0.6 + n[..., 1] * 0.8), 0, 1)) + np.exp(-((d + 3) / 3.5) ** 2) * 0.16, 0, 0.6)
A = hi + sh * (1 - hi); c = np.where(A > 1e-3, hi / np.maximum(A, 1e-3), 1) * 255
Image.fromarray(np.dstack([c, c, c, A * 255]).clip(0, 255).astype(np.uint8), "RGBA").save(DIR / "bubble.webp", quality=84, method=6, alpha_quality=90)

# ── printed dots, growing towards the bubble ──
W, H = 1100, 640; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); p = 17.0
u, v = (xx + yy) / p / 1.4142, (xx - yy) / p / 1.4142
r = np.hypot(((u % 1) - 0.5), ((v % 1) - 0.5))
f = np.clip(1 - np.hypot((xx - W * 0.78) / (W * 0.62), (yy - H * 0.5) / (H * 0.95)), 0, 1)
a = np.clip((0.62 * f ** 0.8 - r) * p / 1.2 + 0.5, 0, 1) * (f > 0.02)
# fading out towards the words: sideways on a card that lies, downwards on one that stands
def dots(name, a, size): Image.fromarray(np.dstack([np.zeros((*a.shape, 3)), a * 255]).astype(np.uint8), "RGBA").resize(size, Image.LANCZOS).save(DIR / name, quality=60, method=6, alpha_quality=60)
dots("dots.webp", a * np.clip((xx / W - 0.46) / 0.28, 0, 1), (880, 512))
dots("dots-tall.webp", (a * np.clip((yy / H - 0.50) / 0.26, 0, 1))[:, 368:732], (364, 640))
for q in sorted(DIR.glob("*.webp")): print(q.name, round(q.stat().st_size / 1024), "KB")

if len(sys.argv) > 1:
    o = Image.new("RGBA", (8 * 340, 2 * 400), "#d63a37")
    b = Image.open(DIR / "bubble.webp").resize((340, 390))
    for i, y in enumerate(ART):
        im = Image.open(DIR / f"{y}.webp").convert("RGBA").resize((310, 360)); o.paste(im, (i * 340 + 15, 15))
        f = DIR / f"{y}-figure.webp"
        if f.exists():
            g = Image.open(f).resize((310, 360)); o.alpha_composite(g, (i * 340 + 15, 415)); o.alpha_composite(g, (i * 340 + 21, 15))
        o.alpha_composite(b, (i * 340, 0))
    o.convert("RGB").save(sys.argv[1])
