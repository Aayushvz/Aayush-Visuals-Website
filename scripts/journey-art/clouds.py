"""
The clouds of the journey: one kind of cloud, used for everything.

    python scripts/journey-art/clouds.py [proof.png]

Every cloud is a cumulus grown the way a real one looks: big balls, covered in
smaller ones, covered in smaller ones again, then bent out of round by noise.
It is lit from up and to the right, with the hollows and the side away from
the sun in shade. Only light and shape are kept, both in grey; the colours are
put in by the shaders in components/about/journey/sky.ts, so a cloud is always
the colour of the sky it is in.

fog.webp      the thin fog in front of everything
sky.webp      seven rows of 512, all wrapping round from left to right: the
              light on the far, middle and near banks, the shape of the same
              three, and mist
nimbus.webp   the cloud a pack rides on, four rows of 330: light and shape of
              the half behind it, then of the half in front
"""
import pathlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = pathlib.Path(__file__).resolve().parents[2] / "public/about/journey"
rng = np.random.default_rng(12)
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)


def noise(w, h, size, octaves=3, both=False):
    """smooth noise from about -1 to 1, wrapping round in x (and in y)"""
    out = np.zeros((h, w), np.float32); amp = 1.0
    for _ in range(octaves):
        a = gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), size, mode=("wrap" if both else "nearest", "wrap")); out += amp * a / a.std(); size *= 0.48; amp *= 0.5
    return out / (out.std() * 2)


def cumulus(cx, base, w, h, r):
    """x, y, z and radius of every ball in one cloud"""
    u = np.concatenate([np.linspace(-0.9, 0.9, int(w / r * 1.5)), rng.uniform(-0.85, 0.85, int(w / r * 1.6))])
    crown = h * np.clip(1 - np.abs(u) ** 2.4, 0, 1) * (0.74 + 0.26 * np.sin(u * 4.3 + cx * 0.7))
    q = r * rng.uniform(0.66, 1.08, u.size) * (1 - 0.36 * np.abs(u)); up = np.maximum(crown - q, 0) * np.where(np.arange(u.size) < int(w / r * 1.5), 1, rng.uniform(0.1, 0.9, u.size))
    level = np.stack([cx + u * w / 2, base - up, -up * 0.45 + rng.uniform(-0.3, 0.3, u.size) * r, q], 1); balls = [level]
    for n, small, big in ((15, 0.30, 0.52), (11, 0.28, 0.50)):
        level = level[level[:, 3] > 9]; p = np.repeat(level, n, 0)
        d = unit(rng.standard_normal((len(p), 3)) + np.array([0.10, -0.55, 0.55])); k = p[:, 3] * rng.uniform(small, big, len(p))
        level = np.concatenate([p[:, :3] + d * (p[:, 3:4] * 0.86), k[:, None]], 1); balls.append(level)
    return np.concatenate(balls)


def draw(w, h, balls, bend, wrap=True):
    """-> light, shape"""
    z = np.full((h, w), -1e4, np.float32); on = np.zeros((h, w), np.float32)
    for x, y, f, r in balls:
        for ox in ((-w, 0, w) if wrap else (0,)):
            cx = x + ox; x0, x1 = int(max(0, cx - r - 2)), int(min(w, cx + r + 2)); y0, y1 = int(max(0, y - r - 2)), int(min(h, y + r + 2))
            if x1 <= x0 or y1 <= y0: continue
            gy, gx = np.ogrid[y0:y1, x0:x1]; d2 = (gx - cx) ** 2 + (gy - y) ** 2
            on[y0:y1, x0:x1] = np.maximum(on[y0:y1, x0:x1], np.clip(r - np.sqrt(d2) + 0.5, 0, 1))
            z[y0:y1, x0:x1] = np.maximum(z[y0:y1, x0:x1], np.where(d2 < r * r, f + np.sqrt(np.maximum(r * r - d2, 0)), -1e4))
    mode = ("nearest", "wrap") if wrap else "nearest"; g = lambda a, s: gaussian_filter(a.astype(np.float32), s, mode=mode)
    m = on > 0.5; z = np.where(m, z, 0)
    fill = lambda a, s: g(np.where(m, a, 0), s) / (g(m, s) + 1e-3)
    sun = unit(np.array([0.50, -0.72, 0.48])); lit = 0
    # the same light at every size of ball: the small ones give the texture, the large the mass
    for s, k in ((1.3 * bend, 0.20), (4 * bend, 0.26), (12 * bend, 0.30), (30 * bend, 0.24)):
        gy, gx = np.gradient(fill(z, s)); lit = lit + k * np.clip(unit(np.stack([-gx, -gy, np.full_like(gx, 0.8)], -1)) @ sun, -0.4, 1)
    hollow = np.clip((fill(z, 9 * bend) - fill(z, 1.4 * bend)) / (9 * bend), 0, 1)
    # and what stands between a spot and the sun
    zs = fill(z, 2 * bend); shade = np.zeros_like(z)
    for i in range(1, 22):
        dx, dy = int(i * 2.6 * bend), int(i * 3.4 * bend); far = np.roll(zs, -dx, 1); far = np.vstack([np.zeros((dy, w), np.float32), far[:h - dy]]) if dy < h else 0
        shade = np.maximum(shade, np.clip((far - zs - i * 2.5 * bend) / (12 * bend), 0, 1) * (1 - i / 26))
    t = np.clip((lit - 0.02) / 0.80, 0, 1) - 0.30 * hollow - 0.34 * g(shade, 3 * bend); t = np.clip(t * 1.04 + 0.02, 0, 1); t = t * t * (3 - 2 * t) * 0.6 + t * 0.4
    t = np.where(m, t, fill(t, 3))
    # there is cloud all the way down under every top: what no ball covers is its dark inside
    whole = np.maximum.accumulate(on, axis=0); inside = (whole > 0.5) & ~m; soft = g(inside, 3 * bend)
    t = t * (1 - soft) + 0.10 * soft; t = np.where(inside, 0.10 * soft + t * (1 - soft), t); on = whole; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # nothing in a cloud is perfectly round
    ax = noise(w, h, 15 * bend) * 8 * bend + noise(w, h, 4 * bend, 2) * 2.0 * bend; ay = noise(w, h, 15 * bend) * 8 * bend + noise(w, h, 4 * bend, 2) * 2.0 * bend
    at = lambda a: map_coordinates(a, [np.clip(yy + ay, 0, h - 1), (xx + ax) % w if wrap else np.clip(xx + ax, 0, w - 1)], order=1, mode="nearest")
    side = 1.0 if wrap else np.clip((np.minimum(xx, w - 1 - xx) - 14) / 50, 0, 1)
    return at(t), at(g(on, 0.7)) * side


W, H = 2048, 512
def bank(floor, heaps, r, bend):
    balls = [cumulus(cx, floor, w, h, q) for cx, w, h, q in heaps] + [cumulus(x, floor + r * 0.5, r * 5, r * 1.3, r) for x in np.arange(0, W, r * 3.1) + rng.uniform(-r, r)]
    t, on = draw(W, H, np.concatenate(balls), bend); yy = np.arange(H)[:, None]
    # towards its foot a bank loses its shape in haze
    k = np.clip((yy - floor + r * 0.8) / (r * 2.2), 0, 1); k = k * k * (3 - 2 * k)
    return t * (1 - k) + 0.72 * k, np.maximum(on, np.clip((yy - floor - r * 0.2) / 6, 0, 1))

def grey(rows, name, q, OUT=OUT):
    im = Image.fromarray((np.vstack(rows) * 255 + 0.5).clip(0, 255).astype(np.uint8)).convert("RGB"); im.save(OUT / name, quality=q, method=6)
    print(name, im.size, (OUT / name).stat().st_size // 1024, "KB"); return im

banks = [
    bank(395, [(210, 330, 190, 46), (640, 260, 110, 38), (1010, 460, 290, 60), (1460, 280, 130, 40), (1800, 380, 235, 52)], 30, 0.62),
    bank(400, [(120, 500, 220, 74), (740, 640, 320, 92), (1290, 380, 165, 62), (1740, 540, 275, 82)], 46, 0.95),
    bank(390, [(360, 760, 270, 122), (1120, 520, 165, 88), (1730, 680, 295, 116)], 70, 1.35),
]
mist = np.clip(noise(W, H, 46, 4, True) * 0.36 + 0.5, 0, 1)
sky = grey([b[0] for b in banks] + [b[1] for b in banks] + [mist], "sky.webp", 82, pathlib.Path(__file__).parent)  # climb-art/build.py peaks puts the far mountains under it

# fog to drift across the front: white, thin, and gone at the top
fw, fh = 1600, 200
a = np.clip((noise(fw, fh, 40, 4) * 0.55 + 0.42) * np.linspace(-0.25, 1.25, fh)[:, None].clip(0, 1) ** 1.3, 0, 0.85)
fog = np.full((fh, fw, 4), 255, np.uint8); fog[..., 3] = a * 255; Image.fromarray(fog, "RGBA").save(OUT / "fog.webp", quality=70, alpha_quality=70, method=6); print("fog.webp", (OUT / "fog.webp").stat().st_size // 1024, "KB")

# the one under a pack: the same cloud, long and low. The pack is 1000 wide in it, from 200 to 1200.
w, h = 1400, 330
def half(parts, foot, bend):
    t, on = draw(w, h, np.concatenate([cumulus(*p) for p in parts]), bend, False); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # flat below, and ragged there
    ragged = foot + noise(w, h, 26, 3) * 13; cut = np.clip((ragged - yy) / 34 + 0.5, 0, 1); cut = cut * cut * (3 - 2 * cut)
    return np.clip(t * (1 - 0.40 * np.clip((yy - foot + 80) / 90, 0, 1)), 0, 1), on * cut
back = half([(236, 212, 300, 180, 70), (1168, 216, 310, 190, 74), (700, 215, 900, 120, 70)], 232, 0.95)
front = half([(330, 234, 400, 168, 66), (690, 238, 460, 118, 62), (1060, 234, 380, 146, 64), (500, 242, 900, 84, 52), (900, 242, 800, 80, 50)], 246, 0.9)
nim = grey([back[0], back[1], front[0], front[1]], "nimbus.webp", 86)

if len(sys.argv) > 1:
    o = np.ones((2 * 512 + 700, 2048, 3)) * [0.92, 0.55, 0.52]
    lay = lambda y0, x0, t, a: o.__setitem__((slice(y0, y0 + t.shape[0]), slice(x0, x0 + t.shape[1])), o[y0:y0 + t.shape[0], x0:x0 + t.shape[1]] * (1 - a[..., None]) + (np.array([0.93, 0.62, 0.62]) * (1 - t[..., None]) + np.array([1, 0.96, 0.94]) * t[..., None]) * a[..., None])
    for i, y in enumerate((0, 256, 512)): lay(y, 0, *banks[i])
    lay(1100, 300, *back); o[1010:1290, 500:1500] = [0.81, 0.18, 0.2]; lay(1160, 300, *front)
    Image.fromarray((o.clip(0, 1) * 255).astype(np.uint8)).save(sys.argv[1])
