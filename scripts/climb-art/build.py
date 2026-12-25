"""
Every picture of the climb:  python build.py [part ...]
Each is four grey pictures stacked: sun, sky, kind, shape (see terrain.py and
components/about/climb/shaders.ts). kind: 0 forest and meadow, .5 rock, 1 snow.
"""
import json
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom
from person import person
from terrain import _rain, _rivers, _sun, carve, crag, face, fbm, forest, grid, light, look, noise, pick, pick2, rough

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
        for kind, how in (("avif", dict(quality=max(38, q - 14) if q > 45 else q - 4 if q > 44 else 38, speed=3)), ("webp", dict(quality=q, method=6))):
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


# ---- a range on the horizon ----------------------------------------------------

def far():
    """the same land from further west, which nobody will know it by"""
    slice_(kept("valley", valley), "far", 3.0, 8.8, (0.30, 0.66), 56, 2400, eye=(2.6, 0.5, 0.95), fov=88)
    # nothing on the page draws it: it is only what peaks() is made of
    os.replace(os.path.join(OUT, "far.webp"), os.path.join(KEEP, "far.webp"))
    for f in ("far.avif", "far-s.avif", "far-s.webp"): os.remove(os.path.join(OUT, f))


# ---- the trail up the mountain -------------------------------------------------

FROM = 1.5  # which part of the flank is ours
# where each camp is: across, and up the slope, in heights of the screen
CAMPS = [(0.66, 0.46), (0.98, 1.04), (0.62, 1.62), (1.0, 2.20), (0.66, 2.78), (1.0, 3.36), (0.72, 3.94)]
PER, PITCH, SLOPE, CELL = 860, 18, 1.05, 1 / 840


def trail_land():
    """a flank of the mountain, cut by its own water like the peaks of the valley, with ledges in it for the camps"""
    wide, high = int(1.5 / CELL), int(4.5 / CELL)
    n = 600; x, y = grid(n, 4.5); q = x + 0.16 * fbm(x * 1.1, y * 1.1, 3, 3)
    h = SLOPE * y + 0.05 * fbm(x * 1.3, y * 1.3, 30, 4) + (1 - np.abs(noise(q * 1.5 + 0.25 * y, y * 0.55, 21))) ** 2 * 0.30 + (1 - np.abs(noise(q * 3.4 - 0.3 * y, y * 1.1, 22))) ** 2 * 0.09
    h = h.astype(np.float64); _rivers(h, np.full((n, n), 0.0022), 4.5 / n, 46, 0.055, 0.45, 1.75, 4)
    # only the shapes are kept, not how far down it was worn: the way up is as steep everywhere
    c = 4.5 / n; h = h - gaussian_filter(h, 0.17 / c, mode="nearest"); h = h / np.sqrt(gaussian_filter(h * h, 0.34 / c, mode="nearest") + 1e-4) * 0.056
    h = SLOPE * y + 0.17 * np.tanh(h / 0.17) + 0.10 * noise(x * 0.9, y * 0.7, 25)
    h = zoom(h, high / n, order=3)[:high, int(FROM / CELL) : int(FROM / CELL) + wide].astype(np.float32)
    y, x = np.mgrid[0:high, 0:wide].astype(np.float32) * CELL
    edge = 0.30 + 0.13 * fbm(y * 1.1, y * 0 + 0.5, 9, 3) + 0.05 * fbm(x * 0 + 2.5, y * 4.2, 11, 3) + 0.016 * fbm(x * 0 + 1.5, y * 17, 12, 2)
    # it turns away round the corner on the left
    h = h - 0.20 * np.clip((edge + 0.20 - x) / 0.20, 0, None) ** 1.8
    steep = np.clip((np.hypot(*np.gradient(gaussian_filter(h, 9), CELL)) - 1.15) / 0.9, 0, 1)
    # beds of harder rock stand out as ledges, broken across by cracks
    bed = h + 0.10 * x + 0.05 * fbm(x * 1.7, y * 1.7, 41, 3); f = bed * 9.5 % 1.0; h = h + steep * 0.020 * (np.clip(f / 0.72, 0, 1) ** 1.6 - f)
    h = h + steep * (0.034 * (crag(x * 6.5, y * 6.5, 40, 4) - 0.5) + 0.006 * fbm(x * 15, y * 15, 45, 3)) + (1 - steep) * 0.004 * fbm(x * 7, y * 7, 46, 3)
    sq = np.pad((h / CELL).astype(np.float64) * 0.01, ((0, 0), (0, high - wide)), mode="edge")
    _rain(sq, int(high * wide * 0.12), 7, 2, 0.0006, 4.0, 0.3, 0.3, 0.02, 0.12)
    h = (sq[:, :wide] * 100 * CELL).astype(np.float32); del sq
    # from camp to camp in hairpins
    way = [(1.25, -0.05)]
    for i, (a, b) in enumerate(CAMPS):
        if i:
            a0, b0 = CAMPS[i - 1]; s = 1 if a > a0 else -1
            way += [(min(max(a0 + s * 0.42, 0.46), 1.36), b0 + 0.13), (min(max(a - s * 0.44, 0.46), 1.36), b0 + 0.30), (min(max(a + s * 0.22, 0.46), 1.36), b0 + 0.46)]
        way.append((a, b))
    way = np.array(way + [(1.0, 4.55)])
    for _ in range(3):
        cut = [way[0]]
        for a, b in zip(way[:-1], way[1:]): cut += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
        way = np.array(cut + [way[-1]])
    pts = np.concatenate([a + (b - a) * np.linspace(0, 1, max(2, int(np.hypot(*(b - a)) / CELL / 1.5)))[:, None] for a, b in zip(way[:-1], way[1:])])
    ix = np.clip((pts / CELL).astype(int), 0, [wide - 1, high - 1]); soft = gaussian_filter(h, 6); broad = gaussian_filter(h, 50)
    level = gaussian_filter(soft[np.clip(ix[:, 1] - 15, 0, None), ix[:, 0]], 60)
    off = np.ones((high, wide), bool); hold = np.zeros((high, wide), np.float32); off[ix[:, 1], ix[:, 0]] = False; hold[ix[:, 1], ix[:, 0]] = level
    d, (iy, jx) = distance_transform_edt(off, return_indices=True); d = d * CELL + 0.006 * fbm(x * 18, y * 18, 77, 3)
    ease = lambda t: t * t * (3 - 2 * t)
    path = ease(np.clip((0.044 - d) / 0.030, 0, 1)); h = h * (1 - path) + hold[iy, jx] * path
    worn = np.clip((0.0125 - d) / 0.006, 0, 1); flat = np.zeros_like(h); feet = []
    for a, b in CAMPS:
        k = ease(np.clip((0.165 - np.hypot((x - a) / 1.35, y - b) - 0.02 * fbm(x * 6, y * 6, 78, 3)) / 0.075, 0, 1)); z = float(broad[int((b - 0.03) / CELL), int(a / CELL)])
        h = h * (1 - k) + (z + 0.03 * (y - b) + 0.004 * fbm(x * 9, y * 9, 79, 3)) * k; flat = np.maximum(flat, k); feet.append((a, b, z))
    level = gaussian_filter(h, 2)[ix[:, 1], ix[:, 0]]
    slope = np.hypot(*np.gradient(gaussian_filter(h, 4), CELL)); hollow = np.clip(gaussian_filter(h, 24) - h, -0.012, 0.03)
    # snow lies where it can: thick in the gullies and on ledges, blown off the ribs, fallen from the walls
    snow = np.clip((1.62 + 0.34 * fbm(x * 2.6, y * 2.6, 12, 4) + 0.10 * fbm(x * 14, y * 14, 13, 2) + 0.05 * y - slope + hollow * 26) / 0.34, 0, 1)
    flat = np.maximum(flat, path); snow = np.maximum(snow, flat * np.clip((1.9 - slope) / 0.4, 0, 1)); snow = snow * snow * (3 - 2 * snow)
    rock = np.clip((slope - 0.9) / 0.5, 0, 1) * (1 - 0.9 * snow)
    drift = snow * (0.0016 * fbm(x * 9 + y * 3, y * 26, 71, 3) + 0.0006 * noise(x * 40 + y * 12, y * 120, 72))
    fine = gaussian_filter(h, 2.2) * snow + h * (1 - snow) + drift + rock * (0.0042 * crag(x * 34, y * 34, 60, 3) + 0.0024 * noise(x * 3, (h + 0.12 * x) * 60, 61)) - worn * 0.0045
    gy, gx = np.gradient(fine, CELL); l = np.sqrt(gx * gx + gy * gy + 1); az, el = np.radians(202), np.radians(33)
    see = _sun(np.pad(gaussian_filter(fine, 1), ((0, 0), (0, high - wide)), mode="edge").astype(np.float32), CELL, np.cos(az), np.sin(az), np.tan(el), 0.05)[:, :wide]
    sun = np.clip((-gx * np.cos(el) * np.cos(az) - gy * np.cos(el) * np.sin(az) + np.sin(el)) / l, 0, 1) * see
    sky = 1 - 0.40 * worn
    for r in (3, 9, 27, 75): sky = sky * np.clip(1 - np.clip(gaussian_filter(fine, r) - fine, 0, None) / (r * CELL) * 0.95, 0.35, 1)
    return dict(h=h, solid=(x > edge - 0.04).astype(np.float32), sun=sun, sky=sky, kind=np.clip(0.5 + 0.5 * snow, 0, 1) * (1 - 0.2 * worn), steep=np.clip((slope - 1.6) / 1.6, 0, 1), feet=np.array(feet), way=np.stack([pts[:, 0], pts[:, 1], level], 1))


def trail():
    g = kept("trail-5", trail_land); w = 1290; cp, sp = np.cos(np.radians(PITCH)), np.sin(np.radians(PITCH))
    t = int((SLOPE * cp + sp) * 4.35 * PER) // 6 * 6
    where = face(g["h"], g["solid"], CELL, w * 2, t * 2, PER * 2, PITCH); on = half(where[..., 0])
    sun, sky, kind, steep = [half(pick2(g[m].astype(np.float32), where)) / np.maximum(on, 0.01) for m in ("sun", "sky", "kind", "steep")]; sun = sun * 0.88  # snow in full sun is not quite white
    # where it is steep, one row of the ground is stretched over several of the picture: no streaks from that
    sun, sky, kind = [m * (1 - 0.7 * steep) + gaussian_filter(m, (0.6, 1.3)) * 0.7 * steep for m in (sun, sky, kind)]
    # and a wall is seen from the front, so its finest cracks are drawn from the front as well
    yy, xx = np.mgrid[0:t, 0:w].astype(np.float32) / PER; bare = np.clip(2 - 2 * kind, 0, 1) * np.clip(steep * 1.6, 0, 1)
    crack = crag(xx * 26, yy * 13 + xx * 4, 91, 3); seam = noise(xx * 4, (yy + 0.10 * xx) * 60, 92)
    k = bare * np.clip(0.62 - crack * 0.8 - 0.14 * seam, 0, 0.5); sun = sun * (1 - k); sky = 0.16 + 0.84 * sky * (1 - 0.7 * k)
    third = t // 3
    for i in range(3): save(f"trail-{i + 1}", *[m[t - (i + 1) * third : t - i * third] for m in (sun, sky, kind, on)], q=44)
    camps = [[round(float(a), 4), round(float(z * cp + (b - 0.02) * sp), 4)] for a, b, z in g["feet"]]
    # the way up, for the footprints: a point every fiftieth of a screen
    line = np.stack([g["way"][:, 0], g["way"][:, 2] * cp + g["way"][:, 1] * sp], 1); far_ = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    even = np.arange(0, far_[-1], 0.04); way = [round(float(v), 3) for q in even for v in (np.interp(q, far_, line[:, 0]), np.interp(q, far_, line[:, 1]))]
    with open(os.path.join(HERE, "../../components/about/climb/ridge.ts"), "w", newline="\n") as f:
        f.write("/* Made by scripts/climb-art/build.py: how tall and wide the trail's picture is,\n   where on it the camps are (across, and up from the bottom), and the path\n   between them, as across, up, across, up; all in screens. */\nexport const RIDGE = " + json.dumps(dict(tall=round(t / PER, 4), wide=round(w / PER, 4), camps=camps, way=way)) + ";\n")
    print(camps, t / PER)


# ---- the summit, and who is on it ----------------------------------------------

def summit_land():
    n, size = 1536, 3.0; x, y = grid(n, size)
    d = np.hypot((x - 1.55) * (1 + 0.25 * (x < 1.55)), (y - 1.35) * 0.9)
    h = 1.0 - d * 0.95 - 0.16 * np.sqrt(d) + (1 - np.abs(noise(x * 2.2 + y, y * 2.0, 5))) ** 2 * 0.16 * np.clip(d * 3, 0, 1) + 0.04 * fbm(x * 5, y * 5, 6, 4) * np.clip(d * 5, 0.1, 1)
    h = h + 0.045 * (crag(x * 6, y * 6, 7) - 0.5) * np.clip(d * 7, 0.05, 1)
    q = (h / (size / n)).astype(np.float64) * 0.01; _rain(q, int(n * n * 0.1), 3, 2, 0.0006, 4.0, 0.3, 0.3, 0.02, 0.12); h = (q * 100 * size / n).astype(np.float32)
    # the very top is worn down to a place somebody can stand on
    near = np.hypot((x - 1.55) / 0.052, (y - 1.35) / 0.052); level = float(np.median(h[(near > 0.92) & (near < 1.08)])); over = np.clip(h - level, 0, None)
    h = h - over + 0.10 * over / (1 + over * 9) + np.exp(-near**2 * 0.7) * (0.004 * crag(x * 30, y * 30, 8, 2) + 0.003)
    slope = np.hypot(*np.gradient(gaussian_filter(h, 3), size / n))
    snow = np.clip((1.15 + 0.4 * fbm(x * 5, y * 5, 12, 4) - slope + 14 * (gaussian_filter(h, 14) - h)) / 0.2, 0, 1)
    fine = h + (1 - snow) * (0.006 * crag(x * 22, y * 22, 60, 3) + 0.003 * noise(x * 3, (h + 0.12 * x) * 60, 61))
    sun, sky = light(fine, size, np.radians(4), np.radians(19))
    return dict(top=h, sun=sun, sky=sky, kind=(0.5 + 0.5 * snow).astype(np.float32))


def summit():
    g = kept("summit-3", summit_land); size, w, t = 3.0, 1700, 900
    where = look(g["top"], size, w * 2, t * 2, (1.5, 0.12, 0.93), 0.31, 62, 0.25, 1.75); on = half((where[..., 0] > 0).astype(np.float32))
    sun, sky, kind = [half(pick(g[m], where)) / np.maximum(on, 0.01) for m in ("sun", "sky", "kind")]
    top = np.argmax(on > 0.5, 0); top[on.max(0) < 0.5] = t; x = 900; foot = int(np.max(top[x - 24 : x + 30])) + 3; print(top[840:970:8])
    print("the place to stand is", x, foot, "of", w, t)
    # with the shade of whoever stands on it (person.py), who is a picture of his own
    yy, xx = np.mgrid[0:t, 0:w].astype(np.float32)
    dark = np.exp(-(((xx - x + 6) / 46) ** 2 + ((yy - foot - 7) / 11) ** 2)); sun, sky = sun * (1 - 0.9 * dark), sky * (1 - 0.55 * dark)
    save("summit", sun, sky, kind, on, q=60)


def person_():
    sun, sky, kind, on = person(2); t, w = on.shape[0] // 2 * 2, on.shape[1] // 2 * 2
    save("person", *[m[:t, :w] for m in (sun, sky, kind, on)], q=66)


def tent():
    """red: how light the cloth is; green: where it is cloth, and takes a colour; blue: shadow on the snow"""
    k = 3; w, t = 520, 300; p = lambda *v: [(a * k, b * k) for a, b in v]; new = lambda: Image.new("L", (w * k, t * k), 0)
    tone, cloth, shade = new(), new(), new(); a, b, c = [ImageDraw.Draw(i) for i in (tone, cloth, shade)]
    c.polygon(p((120, 262), (250, 268), (470, 246), (505, 226), (400, 214)), 210); shade = shade.filter(ImageFilter.GaussianBlur(7 * k))
    left, right = p((60, 262), (150, 70), (330, 52), (262, 268)), p((262, 268), (330, 52), (424, 236))
    for poly, v in ((left, 236), (right, 118)): a.polygon(poly, v); b.polygon(poly, 255)
    a.polygon(p((292, 262), (330, 78), (372, 250)), 34); b.polygon(p((292, 262), (330, 78), (372, 250)), 90)   # the way in
    a.polygon(p((292, 262), (330, 78), (318, 256)), 176); b.polygon(p((292, 262), (330, 78), (318, 256)), 255)  # and its flap, tied back
    for f in (0.33, 0.66): a.line(p((60 + 202 * f, 262 + 6 * f), (150 + 180 * f, 70 - 18 * f)), 205, 2 * k)
    a.line(p((60, 262), (150, 70), (330, 52), (424, 236)), 252, int(1.6 * k), joint="curve")
    for v in ((150, 70, 22, 268), (330, 52, 470, 262), (150, 70, 96, 276)): a.line(p(v[:2], v[2:]), 70, k)
    tone = np.asarray(tone, np.float32) / 255; yy, xx = np.mgrid[0 : t * k, 0 : w * k] / k
    tone = tone * (1 + 0.10 * noise(xx / 38, yy / 60, 4) + 0.05 * noise(xx / 9, yy / 14, 5) - 0.10 * np.clip((yy - 200) / 70, 0, 1))
    solid = np.asarray(Image.fromarray(((tone > 0.02) * 255).astype(np.uint8)), np.float32) / 255
    r, g, b2, s = half2(tone, k), half2(np.asarray(cloth, np.float32) / 255, k), half2(np.asarray(shade, np.float32) / 255, k), half2(solid, k)
    save("tent", np.where(s > 0.05, r / np.maximum(s, 0.05), 0), g, b2 * (1 - s), s, q=60)


def half2(a, k):
    return a.reshape(a.shape[0] // k, k, a.shape[1] // k, k).mean((1, 3))


def peaks():
    """three far peaks for the journey's sky, light over shape, put under its seven rows of cloud"""
    d = os.path.join(HERE, "../../public/about/journey"); rows = np.asarray(Image.open(os.path.join(HERE, "../journey-art/sky.webp")).convert("L"), np.float32)[: 7 * 512]
    if not os.path.exists(os.path.join(KEEP, "far.webp")): far()
    a = np.asarray(Image.open(os.path.join(KEEP, "far.webp")).convert("L"), np.float32) / 255; n = a.shape[0] // 4; sun, sky, kind, on = [a[i * n : (i + 1) * n] for i in range(4)]
    tone = np.clip(sun * 0.75 + sky * 0.25, 0, 1) * (0.72 + 0.28 * np.clip(kind * 2 - 1, 0, 1)); light_, shape = np.zeros((256, 2048), np.float32), np.zeros((256, 2048), np.float32)
    # each peak on its own: from where in the picture, how wide it comes out, where its middle stands
    for x0, x1, wide, mid in ((0.40, 0.60, 560, 320), (0.635, 0.86, 900, 1080), (0.865, 1.0, 460, 1790)):
        c = slice(int(x0 * a.shape[1]), int(x1 * a.shape[1])); k = wide / (c.stop - c.start); t = int(n * k); put = lambda m: np.asarray(Image.fromarray(m[:, c]).resize((wide, t), Image.LANCZOS)); l = mid - wide // 2
        t = min(t, 256); light_[-t:, l : l + wide] = put(tone)[-t:]; shape[-t:, l : l + wide] = np.maximum(shape[-t:, l : l + wide], put(on)[-t:])
    all_ = np.vstack([rows, np.clip(light_, 0, 1) * 255, np.clip(shape, 0, 1) * 255]).astype(np.uint8)
    Image.fromarray(all_).save(os.path.join(d, "sky-peaks.webp"), quality=84, method=6); print("peaks", all_.shape, os.path.getsize(os.path.join(d, "sky-peaks.webp")) // 1024, "KB")


def logos():
    """the companies' marks, each as one ink on black, one under the other. The first row is left for one that has no mark."""
    pub = os.path.join(HERE, "../../public"); w, t = 512, 288; out = Image.new("L", (w, t * 6), 0)
    for i, f in enumerate(("projects/layover-logo", "projects/riviera-logo", "projects/mike-tyson-logo", "logos/elevation-capital", "logos/kpmg")):
        a = np.asarray(Image.open(os.path.join(pub, f + ".webp")).convert("RGBA"), np.float32) / 255; m = a[..., 3]
        if f.endswith("kpmg"): m = m * np.clip((0.95 - a[..., :3].mean(-1)) / 0.5, 0, 1)  # its letters are drawn over its boxes
        ys, xs = np.where(m > 0.3); m = Image.fromarray((m[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1] * 255).astype(np.uint8)); k = min(w * 0.76 / m.width, t * 0.60 / m.height)
        m = m.resize((int(m.width * k), int(m.height * k)), Image.LANCZOS); out.paste(m, ((w - m.width) // 2, t * (i + 1) + (t - m.height) // 2))
    out.convert("RGB").save(os.path.join(OUT, "logos.webp"), quality=80, method=6); print("logos", os.path.getsize(os.path.join(OUT, "logos.webp")) // 1024, "KB")


PARTS = dict(logos=logos, peaks=peaks, opening=opening, frame=frame, far=far, trail=trail, summit=summit, person=person_, tent=tent)
if __name__ == "__main__":
    for p in sys.argv[1:] or PARTS: PARTS[p]()
