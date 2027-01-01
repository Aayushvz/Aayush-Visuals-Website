"""
Every picture of the lake in the footer:  python scripts/lake-art/build.py [part ...]

Made with the climb's own tools (../climb-art/terrain.py): ground pushed up, cut
by rivers and rain, and seen through a lens. Each file is six grey pictures
stacked: the sun from the left, from above and from the right, then the shape,
how open it is to the sky, and what it is made of (0 forest and grass, .5 rock,
1 snow). components/footer/lake.ts mixes the three suns by the hour, so the
shadows go round as the day does.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../climb-art"))
from terrain import _wood, carve, crag, fbm, forest, grid, light, look, noise, pick, rough  # noqa: E402

OUT = os.path.join(HERE, "../../public/footer")
KEEP = os.path.join(HERE, "../climb-art/.cache")
os.makedirs(OUT, exist_ok=True); os.makedirs(KEEP, exist_ok=True)
SUNS = ((203, 20), (262, 50), (337, 20))  # which way, and how high


def kept(name, make):
    p = os.path.join(KEEP, name + ".npz")
    if not os.path.exists(p): np.savez(p, **make())
    return dict(np.load(p))


def half(a):
    t, w = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2
    return a[:t, :w].reshape(t // 2, 2, w // 2, 2).mean((1, 3))


def save(name, suns, sky, kind, shape, q=52, small=2):
    """spread what is solid outwards, so no edge picks up what is behind it, and stack the six"""
    far = distance_transform_edt(shape < 0.6, return_distances=False, return_indices=True)
    def out(a):
        r = a[tuple(far)]
        return np.where(shape >= 0.6, a, gaussian_filter(r, 1.5))
    rows = [out(s) for s in suns] + [shape, out(sky), out(kind)]
    img = Image.fromarray((np.clip(np.vstack(rows), 0, 1) * 255 + 0.5).astype(np.uint8))
    for tag, k in (("", 1), ("-s", small)):
        w, h = img.width // k, img.height // 6 // k * 6
        pic = (img if k == 1 else img.resize((w, h), Image.LANCZOS)).convert("RGB")
        for ext, how in (("avif", dict(quality=q - 8, speed=3)), ("webp", dict(quality=q, method=6))):
            p = os.path.join(OUT, f"{name}{tag}.{ext}"); pic.save(p, **how)
            print(name + tag, ext, pic.width, pic.height, os.path.getsize(p) // 1024, "KB")


# ---- the mountains over the lake -------------------------------------------------

SIZE, N = 9.0, 2560


def land():
    g = lambda x, y, a, b, r, s: np.exp(-((x - a) ** 2 / r + (y - b) ** 2 / s))

    def up(x, y):
        q, w = x + 0.5 * fbm(x * 0.6, y * 0.6, 170, 3), y + 0.45 * fbm(x * 0.6, y * 0.6, 180, 3)
        # one great peak right of the middle, a broad one to the left, and shoulders between and beyond
        return (1.55 * g(q, w, 5.5, 6.0, 0.8, 1.1) + 0.95 * g(q, w, 2.3, 6.5, 1.0, 1.0) + 0.75 * g(q, w, 8.1, 6.6, 0.9, 1.0) + 0.5 * g(q, w, 4.0, 7.2, 1.2, 0.8) + 0.34 * g(q, w, 4.5, 7.4, 12, 0.9) + 0.04) * (1 + 0.5 * fbm(x * 1.1, y * 1.1, 103, 4))
    h = rough(carve(SIZE, 11, up, 2.0) * 0.86, N, SIZE, 11, rain=0.10)
    n = h.shape[0]; x, y = grid(n, SIZE)
    gy, gx = np.gradient(gaussian_filter(h, 3), SIZE / n); slope = np.hypot(gx, gy); hollow = gaussian_filter(h, 16) - h
    snow = np.clip((h - 0.42 - 0.16 - 0.16 * fbm(x * 1.7, y * 1.7, 2) + hollow * 2.5) / 0.07, 0, 1)
    snow = snow * np.clip((2.75 + 0.7 * np.clip(h - 0.9, 0, 1) + 0.4 * fbm(x * 9, y * 9, 12, 3) - slope + hollow * 9) / 0.22, 0, 1)
    trees, wood = forest(h, SIZE, 11, 0.50, per=58, tall=0.024)
    rock = np.clip((slope - 0.5) / 0.4, 0, 1) * (1 - 0.85 * snow)
    top = h + trees
    fine = top + rock * (0.0045 * crag(x * 26, y * 26, 60, 3) + 0.0026 * noise(x * 2, (h + 0.12 * x) * 46, 61))
    out = {}
    for i, (az, el) in enumerate(SUNS):
        s, sky = light(fine, SIZE, np.radians(az), np.radians(el)); out[f"sun{i}"] = s * (1 - 0.35 * wood)
    out.update(top=top, sky=np.clip(sky * (1 - 0.42 * wood), 0, 1), kind=np.clip(0.5 * (1 - wood) + 0.5 * snow * (1 - wood), 0, 1))
    return {k: v.astype(np.float32) for k, v in out.items()}


W, T, HORIZON = 2400, 1000, 0.62


def slice_(g, name, near, far, crop, q, eye=(4.6, 0.25, 0.16), fov=74.6):
    where = look(g["top"], SIZE, W * 2, T * 2, eye, HORIZON, fov, near, far)
    on = half((where[..., 0] > 0).astype(np.float32)); a, b = [int(c * T) // 2 * 2 for c in crop]
    tops = np.argmax(on > 0.5, 0); print(name, "from", tops[on.max(0) > 0.5].min() / T, "at", int(np.argmin(np.where(on.max(0) > 0.5, tops, T))) / W)
    maps = [half(pick(g[m], where)) / np.maximum(on, 0.01) for m in ("sun0", "sun1", "sun2", "sky", "kind")]
    s0, s1, s2, sky, kind = [m[a:b] for m in maps]
    save(name, (s0, s1, s2), sky, kind, on[a:b], q=q)


def mountains():
    g = kept("lake-land", land)
    slice_(g, "range", 2.7, 8.8, (0.18, 0.64), 50)


# ---- the wood on the far shore ----------------------------------------------------

def shore():
    """conifers down to the water, the nearest last: they stand in front of the letters' feet"""
    w, t, k = 2400, 120, 4; rng = np.random.default_rng(4)
    ims = [Image.new("L", (w * k, t * k), 0) for _ in range(5)]; d0, d1, d2, dk, dm = [ImageDraw.Draw(i) for i in ims]
    water = t - 8
    lie = lambda x: 0.5 + 0.5 * np.sin(x / 173 + 1) * np.sin(x / 71) + 0.35 * np.sin(x / 411 + 2)
    # the bank they stand on, with the odd pale stone
    xs = np.arange(0, w + 8, 8); edge = [(x * k, (water - 6 - 4 * lie(x)) * k) for x in xs]
    for d, v in ((d0, 40), (d1, 74), (d2, 40), (dk, 92), (dm, 255)): d.polygon(edge + [(w * k, water * k), (0, water * k)], fill=v)
    for _ in range(520):
        x, r = rng.random() * w, 0.8 + 2.4 * rng.random() ** 3; y = water - rng.random() * 3; c = rng.random()
        box = [(x - r * 1.5) * k, (y - r) * k, (x + r * 1.5) * k, (y + r * 0.6) * k]
        for d, v in ((d0, 110 + 60 * c), (d1, 170), (d2, 110 + 60 * c), (dk, 170), (dm, 255)): d.ellipse(box, fill=int(v))
    trees = []
    for row in range(3):
        x = -20.0
        while x < w + 20:
            thick = np.clip(lie(x * 1.3 + row * 300) + 0.25, 0, 1.2)
            x += (3.4 + 9 * rng.random()) * (1.7 - thick)
            tall = (26 + 40 * rng.random() ** 1.6) * (0.55 + 0.62 * thick) * (1 - 0.12 * row)
            trees.append((row, x, water - 9 + row * 3 - 2 * rng.random(), tall))
    for row, x, foot, tall in trees:
        x, foot, tall = x * k, foot * k, tall * k; fat = 0.185 + 0.06 * rng.random(); shade = 0.70 + 0.15 * row
        dm.line([(x, foot), (x, foot - tall)], fill=255, width=k); dk.line([(x, foot), (x, foot - tall)], fill=60, width=k)
        tiers = int(9 + tall / k / 7)
        for i in range(tiers):
            f = 0.06 + 0.94 * (i + rng.random() * 0.6) / tiers; y0 = foot - tall * f; reach = tall * fat * (1 - f) ** 0.8 * (0.7 + 0.5 * rng.random()) + k * 0.7; drop = reach * 0.55
            for side in (-1, 1):
                poly = [(x, y0 - tall * 0.045), (x + side * reach, y0 + drop), (x + side * reach * 0.45, y0 + drop * 0.55), (x, y0 + drop * 0.8)]
                own = 0.7 + 0.5 * rng.random(); amb = (0.30 + 0.25 * f) * own * shade
                for d, v in ((d0, (0.62 if side < 0 else 0.05) * own * shade), (d1, (0.34 + 0.2 * f) * own * shade), (d2, (0.62 if side > 0 else 0.05) * own * shade), (dk, amb), (dm, 1)):
                    d.polygon(poly, fill=int(np.clip(v, 0, 1) * 255))
    a = [np.asarray(i.resize((w, t), Image.LANCZOS), np.float32) / 255 for i in ims]; on = a[4]; solid = np.maximum(on, 0.05)
    a[3] = np.clip(a[3], 0, 1)
    kind = np.zeros_like(on); kind[water - 5 : water] = 0.22
    save("shore", [np.clip(m / solid, 0, 1) for m in a[:3]], np.clip(a[3] / solid, 0, 1), kind, on, q=50)


# ---- the near bank -----------------------------------------------------------------

# in metres, x across with 18 the middle of the picture, y away from the eye, which is EYE up
AT, FIELD, EYE, LENS = (23.0, 13.0), 13.0, 4.0, 1200 / np.tan(np.radians(74.6 / 2))
FIRE, CAMP = (28.75, 18.9), (28.6, 20.0)
seen = lambda x, y, h: (W / 2 + (x - 18) / y * LENS, T * 0.60 + (EYE - h) / y * LENS)


def bank_land():
    """a spit of grass and stones running out into the water from the right"""
    n = 2304; x, y = grid(n, FIELD); x, y = x + AT[0], y + AT[1]; per_m = FIELD / n
    far = 23.0 + 0.7 * fbm(x * 0.30, x * 0 + 0.5, 3, 3); left = 25.5 + 0.17 * np.clip(y - 15, 0, None) + 0.8 * fbm(y * 0.36, y * 0 + 1.5, 5, 3)
    inside = np.minimum((x - left) * 0.85, far - y) + 0.22 * fbm(x * 1.1, y * 1.1, 8, 3)
    h = np.where(inside > 0, 0.46 * (1 - np.exp(-np.clip(inside, 0, None) / 1.5)), inside * 0.35)
    h = h + 0.07 * fbm(x * 0.6, y * 0.6, 9, 4) * np.clip(inside, 0, 1)
    ring = np.hypot(x - FIRE[0], y - FIRE[1]); camp = np.clip(1.5 - np.hypot((x - CAMP[0]) / 1.7, (y - CAMP[1]) / 1.25), 0, 1)
    h = h * (1 - 0.6 * camp) + 0.40 * 0.6 * camp
    # stones, thick at the water's edge and thinning out behind it, and a ring of them round the fire
    stone = np.zeros_like(h)
    for per, tall, lo, hi, much, s in ((5.0, 0.085, -0.35, 0.95, 0.75, 21), (1.7, 0.24, -0.4, 0.8, 0.30, 22), (11.0, 0.04, -0.2, 1.6, 0.7, 23)):
        ok = np.clip(1 - np.abs((inside - (lo + hi) / 2) / ((hi - lo) / 2)) ** 3, 0, 1) * much
        m, _ = _wood(n, per_m, per, s, ok.astype(np.float32), 1.0); stone = np.maximum(stone, np.clip(m, 0, 1) ** 0.42 * tall)
    for i in range(10):
        a = i / 10 * 2 * np.pi + 0.2; r = 0.09 + 0.02 * np.sin(i * 7.1)
        d = np.hypot(x - FIRE[0] - 0.36 * np.cos(a), y - FIRE[1] - 0.36 * np.sin(a)) / r; stone = np.maximum(stone, np.sqrt(np.clip(1 - d * d, 0, 1)) * r * 1.2)
    stone = stone * (1 + 0.45 * (crag(x * 5, y * 5, 31, 3) - 0.5)); rock = stone > 0.014
    top = h + stone + 0.010 * fbm(x * 6, y * 6, 46, 4) - 0.05 * np.clip(1 - ring / 0.3, 0, 1)
    out = {}
    for i, (az, el) in enumerate(SUNS):
        s, sky = light(top, FIELD, np.radians(az), np.radians(el + 6), blur=0.12); out[f"sun{i}"] = s * np.where(rock, 1, 0.75)
    soot = np.clip(1.25 - ring / 0.36, 0, 1)
    out.update(top=top, sky=sky * (1 - 0.7 * soot * ~rock), kind=np.where(rock, 0.40, 0.10 + 0.08 * camp), grass=np.clip((inside - 0.45) / 0.7, 0, 1) * np.clip(0.62 + 0.9 * fbm(x * 0.8, y * 0.8, 41, 3), 0.05, 1) * (1 - camp) * ~rock)
    return {k: v.astype(np.float32) for k, v in out.items()}


def bank():
    g = kept("lake-bank", bank_land); n = g["top"].shape[0]; right, w, t = 2300, 900, 300
    where = look(g["top"], FIELD, W * 2, T * 2, (18 - AT[0], -AT[1], EYE), 0.60, 74.6, 13.1, 25.9)
    on = half((where[..., 0] > 0).astype(np.float32) * (pick(g["top"], where) > 0.0))
    maps = [half(pick(g[m], where)) for m in ("sun0", "sun1", "sun2", "sky", "kind")]
    cut = (slice(T - t, T), slice(right - w, right)); on = on[cut]; maps = [m[cut] for m in maps]
    # the grass is drawn blade by blade, the furthest first
    k = 3; rng = np.random.default_rng(9)
    big = [Image.fromarray(np.clip(m, 0, 1).astype(np.float32)).resize((w * k, t * k), Image.BICUBIC) for m in maps + [on]]; big = [Image.fromarray((np.clip(np.asarray(m), 0, 1) * 255).astype(np.uint8)) for m in big]; pens = [ImageDraw.Draw(m) for m in big]
    xs, ys = rng.random(150000) * FIELD, rng.random(150000) * FIELD; i, j = (ys / FIELD * n).astype(int), (xs / FIELD * n).astype(int)
    keep = rng.random(xs.size) < g["grass"][i, j]; order = np.argsort(-ys[keep]); xs, ys, i, j = [v[keep][order] for v in (xs, ys, i, j)]
    print("blades", xs.size)
    for a, b, p, q in zip(xs, ys, i, j):
        h = g["top"][p, q]; px, py = seen(a + AT[0], b + AT[1], h); px, py = (px - right + w) * k, (py - T + t) * k; much = g["grass"][p, q]
        tall = (0.07 + 0.16 * rng.random() ** 2) * (0.6 + 0.7 * much) / (b + AT[1]) * LENS * k; lean = rng.normal(0.12, 0.34) * tall
        own = 0.65 + 0.7 * rng.random(); s0, s1, s2 = [g[f"sun{e}"][p, q] for e in range(3)]
        for f0, f1 in ((0, 0.5), (0.5, 1)):
            line = [(px + lean * f0 * f0, py - tall * f0), (px + lean * f1 * f1, py - tall * f1)]; tip = 0.35 + 0.65 * f1
            for pen, v in zip(pens, (s0 * 0.75 * own * tip + 0.10 * f1, (0.25 + s1 * 0.55) * own * tip, s2 * 0.75 * own * tip + 0.10 * f1, (0.18 + 0.42 * f1) * own, 0.02, 1)):
                pen.line(line, fill=int(np.clip(v, 0, 1) * 255), width=2 if f0 else 3)
    done = [np.asarray(m.resize((w, t), Image.LANCZOS), np.float32) / 255 for m in big]
    save("bank", done[:3], done[3], done[4], done[5], q=54)
    for name, (x, y) in dict(fire=FIRE, camp=CAMP).items():
        h = g["top"][int((y - AT[1]) / FIELD * n), int((x - AT[0]) / FIELD * n)]; c, r = seen(x, y, h)
        print(name, "stands", round((right - c) / T, 4), "from the right,", round(r / T, 4), "down; a metre there is", round(LENS / y / T, 4))


PARTS = dict(mountains=mountains, shore=shore, bank=bank)
if __name__ == "__main__":
    for p in sys.argv[1:] or PARTS: PARTS[p]()
