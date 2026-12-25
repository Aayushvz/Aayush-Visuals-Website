"""
Every picture of the climb:  python build.py [part ...]
Each is four grey pictures stacked: sun, sky, kind, shape (see terrain.py and
components/about/climb/shaders.ts). kind: 0 forest and meadow, .5 rock, 1 snow.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter
from terrain import carve, crag, fbm, forest, grid, light, look, noise, pick, rough

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../../public/about/climb")
KEEP = os.path.join(HERE, ".cache")
os.makedirs(OUT, exist_ok=True); os.makedirs(KEEP, exist_ok=True)


def kept(name, make):
    p = os.path.join(KEEP, name + ".npz")
    if not os.path.exists(p): np.savez(p, **make())
    return dict(np.load(p))


def half(a):
    t, w = a.shape[:2]
    return a.reshape(t // 2, 2, w // 2, 2).mean((1, 3))


def save(name, sun, sky, kind, shape, q=80):
    """spread what is solid outwards, so no edge picks up what is behind it, and stack the four"""
    far = distance_transform_edt(shape < 0.6, return_distances=False, return_indices=True)
    rows = [a[tuple(far)] for a in (sun, sky, kind)]
    rows = [np.where(shape >= 0.6, a, gaussian_filter(r, 1.5)) for a, r in zip((sun, sky, kind), rows)] + [shape]
    img = Image.fromarray((np.clip(np.vstack(rows), 0, 1) * 255 + 0.5).astype(np.uint8))
    for tag, k in (("", 1), ("-s", 2)):
        pic = (img if k == 1 else img.resize((img.width // 2, img.height // 2), Image.LANCZOS)).convert("RGB")
        # the first is a third smaller; the second is for browsers that cannot read it
        for kind, how in (("avif", dict(quality=q - 14 if q > 50 else q - 4, speed=3)), ("webp", dict(quality=q, method=6))):
            p = os.path.join(OUT, f"{name}{tag}.{kind}"); pic.save(p, **how)
            print(name + tag, kind, pic.width, pic.height, os.path.getsize(p) // 1024, "KB")


# ---- the valley at sunrise ---------------------------------------------------

SIZE, N = 9.0, 2560


def valley():
    g = lambda x, y, a, b, r, s: np.exp(-((x - a) ** 2 / r + (y - b) ** 2 / s))

    def up(x, y):
        q, w = x + 0.5 * fbm(x * 0.6, y * 0.6, 70, 3), y + 0.5 * fbm(x * 0.6, y * 0.6, 80, 3)
        return (1.5 * g(q, w, 5.6, 6.2, 1.0, 1.4) + 1.0 * g(q, w, 2.2, 6.8, 0.9, 1.2) + 0.8 * g(q, w, 8.2, 7.0, 1.1, 1.2) + 0.35 * g(q, w, 4.5, 7.6, 9, 1) + 0.05) * (1 + 0.5 * fbm(x * 1.1, y * 1.1, 3, 4))
    return dress(rough(carve(SIZE, 5, up, 1.9) * 0.86, N, SIZE, 5, rain=0.10), 5)


def dress(h, seed, az=186, el=19, line=0.56, treeline=0.52):
    """snow, forest and light on the bare ground"""
    n = h.shape[0]; x, y = grid(n, SIZE)
    gy, gx = np.gradient(gaussian_filter(h, 3), SIZE / n); slope = np.hypot(gx, gy); hollow = gaussian_filter(h, 16) - h
    snow = np.clip((h - line - 0.16 * fbm(x * 1.7, y * 1.7, 2) + hollow * 2.5) / 0.07, 0, 1)
    snow = snow * np.clip((2.05 + 0.6 * np.clip(h - 0.9, 0, 1) + 0.4 * fbm(x * 9, y * 9, 12, 3) - slope + hollow * 9) / 0.22, 0, 1)
    trees, wood = forest(h, SIZE, seed, treeline, per=58, tall=0.024)
    meadow = np.clip((0.55 - h + 0.1 * fbm(x * 3, y * 3, 3)) / 0.12, 0, 1) * np.clip((0.95 - slope) / 0.2, 0, 1)
    rock = np.clip((slope - 0.5) / 0.4, 0, 1) * (1 - 0.85 * snow)
    top = h + trees
    sun, sky = light(top + rock * (0.0045 * crag(x * 26, y * 26, 60, 3) + 0.0026 * noise(x * 2, (h + 0.12 * x) * 46, 61)), SIZE, np.radians(az), np.radians(el))
    kind = np.clip(0.5 * (1 - np.maximum(meadow, wood)) + 0.5 * snow * (1 - wood), 0, 1)
    # meadows are lighter than trees, and that is told by the light on them
    sky = sky * (1 - 0.42 * wood) * (1 + 0.25 * meadow * (1 - wood)); sun = sun * (1 - 0.35 * wood)
    return {k: v.astype(np.float32) for k, v in dict(top=top, sun=sun, sky=np.clip(sky, 0, 1), kind=kind).items()}


EYE, FOV = (4.6, 1.6, 0.66), 66
W, T, HORIZON = 2400, 1000, 0.66  # the picture is 2.4 screens' heights wide


def slice_(g, name, near, far, crop, q, w=W, eye=EYE, fov=74.6):
    k = w / W
    t = int(T * max(1, crop[1])) # a picture may reach below the screen
    where = look(g["top"], SIZE, int(w) * 2, t * 2, eye, HORIZON * T / t, 2 * np.degrees(np.arctan(np.tan(np.radians(fov) / 2) * k)), near, far)
    on = half((where[..., 0] > 0).astype(np.float32))
    sun, sky, kind = [half(pick(g[m], where)) / np.maximum(on, 0.01) for m in ("sun", "sky", "kind")]
    a, b = int(crop[0] * T) // 2 * 2, int(crop[1] * T) // 2 * 2
    save(name, *[m[a:b] for m in (sun, sky, kind, on)], q=q)


def opening():
    g = kept("valley", valley)
    # the same land cut across at several distances, so it can come apart in depth
    # at several distances, each reaching in under the one before it
    slice_(g, "peak", 2.1, 7.35, (0.28, 0.90), 56)
    slice_(g, "hills", 1.25, 2.9, (0.60, 1.06), 56, 2440)
    slice_(g, "wood", 0.75, 1.7, (0.70, 1.16), 50, 2440)


def pines(name, w, t, spots, seed):
    """conifers close by: a stem, and tier on tier of drooping branches, each a fan of needles"""
    rng = np.random.default_rng(seed); k = 2
    sun, sky, shape = [Image.new("L", (w * k, t * k), 0) for _ in range(3)]; ds, dk, dm = [ImageDraw.Draw(i) for i in (sun, sky, shape)]
    for x, foot, tall, lean in spots:
        x, foot, tall = x * k, foot * k, tall * k
        px = lambda f: x + lean * tall * f * f
        ds.line([(x, foot), (px(1), foot - tall)], fill=60, width=max(2, int(tall * 0.012))); dk.line([(x, foot), (px(1), foot - tall)], fill=70, width=max(2, int(tall * 0.012))); dm.line([(x, foot), (px(1), foot - tall)], fill=255, width=max(2, int(tall * 0.012)))
        tiers = int(26 + tall / k / 26)
        for depth in (0, 1):
            for i in range(tiers):
                f = 0.05 + 0.95 * (i + rng.random() * 0.7) / tiers; y0 = foot - tall * f
                reach = tall * 0.235 * (1 - f) ** 0.78 * (0.72 + 0.5 * rng.random()) + tall * 0.006
                for side in (-1, 1):
                    r = reach * (0.75 + 0.4 * rng.random()) * (1 if depth == 0 else 0.72); drop = r * (0.30 + 0.35 * (1 - f)) * (0.8 + 0.4 * rng.random())
                    n = max(5, int(r / k / 1.7))
                    for j in range(n):
                        u = (j + rng.random()) / n; bx = px(f) + side * r * u; by = y0 + drop * u * u
                        ln = tall * 0.030 * (1.15 - 0.75 * u) * (0.6 + 0.8 * rng.random()); a = np.pi / 2 + side * (-0.55 - 0.5 * u) + rng.normal(0, 0.28)
                        ex, ey = bx + np.cos(a) * ln, by + np.sin(a) * ln
                        # the side towards the sun and the ends of the branches catch it
                        lit = max(0, (0.85 if side < 0 else 0.10) * (0.35 + 0.65 * u) * (0.55 + 0.6 * rng.random())) * (1 if depth else 0.55)
                        amb = 0.22 + 0.34 * u + 0.10 * rng.random() + 0.12 * depth
                        wd = max(1, int(tall / k / 190 * k))
                        for d, v in ((ds, lit), (dk, amb), (dm, 1)): d.line([(bx, by), (ex, ey)], fill=int(min(1, v) * 255), width=wd)
    a = [np.asarray(i, np.float32) / 255 for i in (sun, sky, shape)]; on = half(a[2])
    save(name, half(a[0]) / np.maximum(on, 0.05), half(a[1]) / np.maximum(on, 0.05), np.zeros_like(on), on, q=46)


def frame():
    pines("pines-left", 900, 1100, [(90, 1120, 830, 0.0), (330, 1130, 600, 0.01), (-10, 1110, 1010, 0.01), (215, 1150, 720, -0.01), (520, 1160, 420, 0.0), (430, 1150, 500, 0), (640, 1160, 300, 0)], 1)
    pines("pines-right", 900, 1100, [(820, 1120, 760, -0.01), (610, 1130, 520, 0.0), (905, 1110, 930, 0), (720, 1140, 640, 0.01), (500, 1160, 380, 0), (400, 1160, 280, 0)], 2)


PARTS = dict(opening=opening, frame=frame)
if __name__ == "__main__":
    for p in sys.argv[1:] or PARTS: PARTS[p]()
