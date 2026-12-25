"""
The postcard on the contact page: its picture side and the paper of its back.

    python scripts/contact-art/build.py     (after scripts/journey-art/clouds.py)

Writes public/contact/front.webp and paper.webp
"""
import pathlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public/contact"; OUT.mkdir(exist_ok=True)
W, H = 1320, 880
pic = np.asarray(Image.open(ROOT / "public/about/journey/sky.webp").convert("L"), np.float32) / 255
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u, v = xx / W, yy / H

def mix(a, b, k): return np.asarray(a, np.float32) * (1 - k) + np.asarray(b, np.float32) * k
# dusk: violet overhead, down through pink to a warm horizon, and a low sun
c = mix((0.27, 0.12, 0.72), (0.66, 0.26, 0.86), np.clip(v / 0.42, 0, 1)[..., None]); c = mix(c, (1.0, 0.56, 0.70), np.clip((v - 0.30) / 0.34, 0, 1)[..., None]); c = mix(c, (1.0, 0.80, 0.60), np.clip((v - 0.58) / 0.30, 0, 1)[..., None])
d = np.hypot((u - 0.80) * 1.5, v - 0.25); c = mix(c, (1.0, 0.86, 0.74), (0.75 * np.exp(-(d / 0.26) ** 2))[..., None]); c = mix(c, (1.0, 0.97, 0.90), np.clip((0.115 - d) * H / 2 + 0.5, 0, 1)[..., None])
for row, tall, foot, slide, lit, dim in ((0, 0.62, 0.92, 900, (1.0, 0.78, 0.80), (0.86, 0.42, 0.70)), (1, 0.74, 1.12, 380, (1.0, 0.88, 0.85), (0.80, 0.38, 0.72)), (2, 0.72, 1.24, 1500, (1.0, 0.96, 0.92), (0.74, 0.36, 0.78))):
    y = np.clip(((v - foot + tall) / tall) * 511, 0, 511); x = (xx * 512 / (tall * H) + slide) % 2048; inside = (v > foot - tall)
    from scipy.ndimage import map_coordinates as at
    t = at(pic[row * 512:(row + 1) * 512], [y, x], order=1, mode="grid-wrap"); on = at(pic[(row + 3) * 512:(row + 4) * 512], [y, x], order=1, mode="nearest") * inside
    c = mix(c, mix(dim, lit, t[..., None]), on[..., None])
rng = np.random.default_rng(3); c = c + rng.standard_normal((H, W, 1)) * 0.008
Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(OUT / "front.webp", quality=84, method=6)

# card stock: a soft tooth and a few stray fibres, wrapping round at 512
n = 512; wrap = lambda a, s: gaussian_filter(a, s, mode="wrap"); g = lambda s: (lambda a: a / a.std())(wrap(rng.standard_normal((n, n)), s))
f = np.zeros((n, n), np.float32)
for _ in range(150):
    x, y, a, L = *rng.uniform(0, n, 2), rng.uniform(0, 6.3), rng.uniform(5, 16); b = rng.uniform(-0.08, 0.08)
    for s in np.arange(0, L, 0.5): a += b * 0.5; x += np.cos(a) * 0.5; y += np.sin(a) * 0.5; f[int(y) % n, int(x) % n] = rng.choice([-1, 0.7])
p = 0.965 + 0.010 * g(0.7) + 0.005 * g(1.8) + 0.05 * wrap(f, 0.7)
Image.fromarray((np.clip(p[..., None] * np.array([1.012, 0.982, 0.935]), 0, 1) * 255).astype(np.uint8)).save(OUT / "paper.webp", quality=80, method=6)
for q in OUT.iterdir(): print(q.name, q.stat().st_size // 1024, "KB")
