"""
The forecourt in front of every door.

Each place owns a rectangle of ground. It is laid in the place's own
materials here, and the same rectangle is what the game listens to: step on
it and the place opens, step off and it closes.
"""
import math
import numpy as np
from vox import rgb, h3

AREAS = {  # x0, x1, y0, y1
    "pond": (332, 468, 476, 550), "invoice": (1106, 1266, 506, 574), "contract": (1346, 1534, 214, 298), "cat": (2098, 2250, 400, 472),
    "dpl": (246, 396, 1010, 1080), "mike-tyson-invitational": (690, 846, 1056, 1148), "yantra": (2080, 2260, 1108, 1192), "dropby": (2502, 2626, 1950, 2032),
    "golf": (626, 752, 1836, 1904), "webline": (1050, 1170, 1884, 1954), "brickfall": (1206, 1326, 1884, 1954), "skyward": (1362, 1482, 1884, 1954),
    "metro": (2664, 2776, 1880, 1952), "swing": (2008, 2126, 1980, 2052), "undercity": (2738, 2842, 2090, 2146),
}

PROPS = [  # model, x, y
    ("paperlamp", 345, 494), ("paperlamp", 455, 494), ("coins", 1126, 530), ("coins", 1248, 530), ("pen", 1512, 266), ("console", 2228, 440),
    ("batball", 266, 1052), ("rope", 722, 1132), ("rope", 814, 1132), ("torch", 2110, 1140), ("torch", 2230, 1140), ("table", 2524, 1996), ("table", 2608, 2020),
    ("teeball", 644, 1870), ("cab0", 1062, 1908), ("cab0", 1158, 1908), ("cab1", 1218, 1908), ("cab1", 1314, 1908), ("cab2", 1374, 1908), ("cab2", 1470, 1908),
    ("routes", 2758, 1912), ("crystal", 2752, 2122), ("crystal", 2828, 2122),
]


def lay(img, surf, water, n2, n6):
    """paints every forecourt; returns the ones that stand over water"""
    H, W = surf.shape
    Yg, Xg = np.mgrid[0:H, 0:W].astype(np.int32)
    deck = np.zeros((H, W), bool)

    class Yard:
        """drawing in one rectangle, measured from its middle"""
        def __init__(s, k, pad=0):
            x0, x1, y0, y1 = AREAS[k]
            s.sl = (slice(y0 - pad, y1 + pad), slice(x0 - pad, x1 + pad))
            s.px, s.py = Xg[s.sl], Yg[s.sl]
            s.cx, s.cy = (x0 + x1) / 2, (y0 + y1) / 2
            s.X, s.Y = s.px - s.cx + 0.5, s.py - s.cy + 0.5
            s.w, s.h = (x1 - x0) / 2, (y1 - y0) / 2
            s.all = (np.abs(s.X) < s.w) & (np.abs(s.Y) < s.h)
            s.n2, s.n6 = n2[s.sl], n6[s.sl]

        def ink(s, m, c, k=None):
            v = img[s.sl]; m = m & s.all
            v[m] = rgb(c) if k is None else rgb(c) * k[m][:, None]

        def slabs(s, c, w, h, gap=0.84, var=0.1, m=None):
            r = s.py // h; x = s.px + (r % 2) * (w // 2)
            seam = (s.py % h == 0) | (x % w == 0); hi = (s.py % h == 1) | (x % w == 1)
            t = 1 - var / 2 + var * h3(x // w, r, 3, 21)
            s.ink(s.all if m is None else m, c, np.where(seam, gap, np.where(hi, t * 1.05, t)) * (0.98 + 0.04 * (s.n2 > 0.6)))

        def boards(s, c, h=7, m=None, w=46):
            r = s.py // h; x = s.px + (h3(0, r, 0, 5) * w).astype(int)
            s.ink(s.all if m is None else m, c, np.where(s.py % h == 0, 0.66, np.where(x % w == 0, 0.76, 0.92 + 0.15 * h3(x // w, r, 0, 2))))

        def rim(s, c, a=0, b=3):
            e = np.minimum(s.w - np.abs(s.X), s.h - np.abs(s.Y)); s.ink((e >= a) & (e < b), c)

        def set(s, what, wet=0): surf[s.sl][s.all] = what; water[s.sl][s.all] = wet

    # the frog's landing: boards out over the edge of the water
    y = Yard("pond"); m = (np.abs(y.X) < 66) & (y.Y < 20)
    y.boards("#b98a5c", 7, m); y.ink(m & (np.abs(y.X) > 63), "#8a5f3c"); y.ink(m & (y.Y > 17), "#8a5f3c"); y.ink(m & (y.Y < -y.h + 3), "#e0b98a")
    for sx in (-1, 1): y.ink((np.hypot(y.X - sx * 40, (y.Y + 2) * 1.25) < 11), "#c8463a"); y.ink((np.hypot(y.X - sx * 40, (y.Y + 2) * 1.25) < 7), "#e2614f")  # cushions
    surf[y.sl][m] = 3; water[y.sl][m] = 0; deck[y.sl] |= m
    under = Yard("pond", 10); v = img[under.sl]; k = (np.abs(under.X) < 66) & (under.Y < -under.h) & (under.Y > -under.h - 8) & (water[under.sl] == 2); v[k] = rgb("#24565f")

    # the counting house: marble, a gold border and a coin let into the floor
    y = Yard("invoice"); y.slabs("#efe8da", 20, 20, 0.88, 0.05); chk = ((y.px // 20 + y.py // 20) % 2 == 0); y.ink(chk & (y.px % 20 > 0) & (y.py % 20 > 0), "#d8d3cc")
    y.rim("#c9992f", 5, 8); y.rim("#f6f0e4", 0, 5)
    r = np.hypot(y.X, (y.Y - 2) * 1.15); y.ink(r < 25, "#a87a1f"); y.ink(r < 23, "#f0be4a"); y.ink(r < 18, "#d99f2c"); y.ink(r < 16.5, "#f5cb62")
    y.ink((np.abs(y.X + 3 + (y.Y - 6) * 0) < 0), "#fff"); tick = ((np.abs(y.Y - 4 - (y.X + 4)) < 2.6) & (y.X > -9) & (y.X < -1)) | ((np.abs(y.Y - 4 + (y.X + 4) * 0.9 - 3) < 2.6) & (y.X >= -3) & (y.X < 9)); y.ink(tick, "#8a5f12")
    y.set(0)

    # under the clock: a sheet of paper in stone, signed along the dotted line
    y = Yard("contract"); y.slabs("#8d7f72", 16, 10, 0.8, 0.12)
    p = (np.abs(y.X) < 82) & (np.abs(y.Y - 4) < 32); y.ink((np.abs(y.X - 2) < 82) & (np.abs(y.Y - 6) < 33), "#5f5348"); y.slabs("#f3ead4", 41, 32, 0.95, 0.03, p)
    for k in range(3): y.ink(p & (np.abs(y.Y + 18 - k * 8) < 1.2) & (np.abs(y.X + (6 if k < 2 else 26)) < (64 if k < 2 else 44)), "#cfc2a3")
    line = p & (np.abs(y.Y - 25) < 1) & (np.abs(y.X) < 62) & (y.px % 7 < 4); y.ink(line, "#a99a7c")
    t = (y.X + 52) / 96; sig = 14 + 9 * np.sin(t * 25) * np.exp(-((t - 0.25) / 0.34) ** 2) - 5 * np.sin(t * 9 + 1); y.ink(p & (t > 0) & (t < 1) & (np.abs(y.Y - sig) < 2.3), "#2b3f8f")
    y.set(0)

    # a machine bay, numbered nothing, arrows showing the way in
    y = Yard("cat"); y.slabs("#5b5c60", 38, 38, 0.86, 0.05); y.ink(y.all & (y.n6 > 0.72), "#4f5054")
    e = np.minimum(y.w - np.abs(y.X), y.h - np.abs(y.Y)); hz = ((y.px + y.py) // 9) % 2 == 0; y.ink((e < 7) & hz, "#f5b921"); y.ink((e < 7) & ~hz, "#26262a")
    for k in range(3): a = np.abs(y.X) * 0.8 + (k * 15 - 18); y.ink((np.abs(y.Y - a) < 3.2) & (np.abs(y.X) < 20), "#f5b921")
    for sx in (-1, 1): y.ink(np.abs(y.X - sx * 34) < 1.6, "#f5b921")
    y.set(0)

    # the players' walk, from the pavilion steps over the rope
    y = Yard("dpl"); m = np.abs(y.X) < 30 + np.maximum(0, -y.Y - 18) * 3
    y.slabs("#e6d9ba", 14, 10, 0.88, 0.08, m); y.ink(m & (np.abs(np.abs(y.X) - (28 + np.maximum(0, -y.Y - 18) * 3)) < 2), "#2f6b52")
    for k in range(4): y.ink((np.abs(y.X) < 24) & (np.abs(y.Y + 14 - k * 14) < 1.4), "#fffdf3")
    y.ink(np.hypot(y.X, (y.Y - 7) * 1.1) < 11, "#fffdf3"); y.ink(np.hypot(y.X, (y.Y - 7) * 1.1) < 9.5, "#c23a2e"); y.ink((np.hypot(y.X, (y.Y - 7) * 1.1) < 9.5) & (np.abs(y.X) < 1.2), "#fff3dc")
    surf[y.sl][m & y.all] = 0

    # fight night: a red carpet edged in gold, a star where you stand
    y = Yard("mike-tyson-invitational"); m = np.abs(y.X) < 46
    y.ink(m, "#b3262b", 0.94 + 0.09 * (y.n2 > 0.5) + 0.05 * ((y.px + y.py) % 4 == 0)); y.ink(m & (np.abs(y.X) > 41), "#f0bd4a"); y.ink(m & (np.abs(y.X) > 44), "#a9781f"); y.ink(m & (y.Y > y.h - 4), "#a9781f")
    ang, r = np.arctan2(y.X, -(y.Y - 4) * 1.1), np.hypot(y.X, (y.Y - 4) * 1.1); f = np.abs(((ang / (math.tau / 5)) + 0.5) % 1 - 0.5) * 2; star = r < 11.5 + 14 * (1 - f); y.ink(star & m, "#f5c95c"); y.ink((r < 8 + 11 * (1 - f)) & m, "#ffdf86")
    surf[y.sl][m & y.all] = 1

    # yantra means exactly this: a figure drawn to stand on
    y = Yard("yantra"); r = np.hypot(y.X, y.Y * 1.95); ang = np.arctan2(y.Y * 1.95, y.X); m = r < 82
    y.ink(m, "#5b2aa8", 0.95 + 0.08 * (y.n2 > 0.5)); y.ink((r < 82) & (r > 78), "#ffb531"); y.ink((r < 74) & (r > 71.5), "#ffd98a")
    pet = np.abs(np.sin(ang * 6)); y.ink((r < 46 + 23 * pet) & (r > 42), "#e8472f"); y.ink((r < 44 + 18 * pet ** 1.4) & (r > 42), "#ffb531")
    y.ink(r < 42, "#3a1750"); y.ink((r < 42) & (r > 39), "#ffd98a")
    for q, c in ((0, "#ffb531"), (math.pi, "#ff7ab0")):
        d = np.max([np.cos(ang - q - math.pi / 2 - k * math.tau / 3) * r for k in range(3)], 0); y.ink(np.abs(d - 18) < 1.8, c)
    y.ink(r < 5, "#fff1c4"); surf[y.sl][m & y.all] = 0

    # a drop on the map, and the call going out from it
    y = Yard("dropby"); y.slabs("#f3ece2", 18, 18, 0.92, 0.04); y.rim("#ff5a36", 0, 3)
    r = np.hypot(y.X + 4, (y.Y + 4) * 1.2)
    for q, c in ((52, "#ffd6c8"), (38, "#ffb39c"), (24, "#ff8a6a")): y.ink((r < q) & (r > q - 4.5), c)
    y.ink(r < 11, "#ff5a36"); y.ink(r < 4.5, "#fff6ee"); y.set(0)

    # a putting mat in front of the mill
    y = Yard("golf"); m = (np.abs(y.X) < 25) & (y.Y > -22) & (y.Y < 31); y.ink(m, "#f6f3e6"); m = (np.abs(y.X) < 22) & (y.Y > -22) & (y.Y < 28); y.ink(m, "#3f9a55", 0.96 + 0.08 * ((y.py // 6) % 2 == 0)); y.ink((np.hypot(y.X, (y.Y - 18) * 1.2) < 5), "#173a22"); y.ink(m & (np.abs(y.X) < 0.9) & (y.py % 8 < 4) & (y.Y < 10), "#dff3cf")

    # three pads on Neon Row, each with a picture of its game
    for k, c, dim, pic in (("webline", "#4fe58d", "#1f5a43", "1000001 0100010 0011100 1111111 0011100 0100010 1000001"), ("brickfall", "#ffa63d", "#6a431c", "1101011 0000000 1011101 0000000 0001000 0000000 0111110"), ("skyward", "#b77bff", "#49318a", "0001000 0011100 0011100 0111110 1111111 1101011 1000001")):
        y = Yard(k); y.slabs("#322d47", 12, 12, 0.72, 0.16); lit = h3(y.px // 12, y.py // 12, 7, 9) > 0.82; y.ink(lit & (y.px % 12 > 1) & (y.py % 12 > 1), dim); y.rim(c, 0, 3); y.rim(dim, 3, 6)
        g = np.array([[int(v) for v in r] for r in pic.split()], bool); i, j = np.floor((y.X + 21) / 6).astype(int), np.floor((y.Y - 2 + 21) / 6).astype(int); ok = (i >= 0) & (i < 7) & (j >= 0) & (j < 7)
        on = np.zeros_like(ok); on[ok] = g[j[ok], i[ok]]; y.ink((np.abs(y.X) < 27) & (np.abs(y.Y - 2) < 27), "#17142a"); y.ink(on & ((y.X + 21) % 6 > 0.9) & ((y.Y + 19) % 6 > 0.9), c); y.set(0, 1)

    # four lines meeting, stops and all
    y = Yard("metro"); y.slabs("#dfe3ea", 22, 22, 0.9, 0.04)
    y.ink(np.abs(y.Y - 27) < 2.6, "#f5c63c"); y.ink((np.abs(y.Y - 27) < 2.6) & (y.px % 6 < 2), "#d9a520")
    for c, d in (("#e2413f", np.abs(y.X + 26)), ("#2f7dd1", np.abs(y.X - (y.Y + 4) * 0.9)), ("#35a86b", np.abs(y.Y + 4)), ("#8a55d6", np.abs(y.X + y.Y - 14))): y.ink((d < 3) & (y.Y < 22), c)
    for a, b in ((-26, -4), (0, -4), (18, -4), (-26, 14), (12.5, 9.9)): r = np.hypot(y.X - a, y.Y - b); y.ink(r < 6, "#20242f"); y.ink(r < 4, "#ffffff")
    y.set(0)

    # he has been here
    y = Yard("swing"); y.slabs("#2b3350", 20, 20, 0.82, 0.08); y.rim("#e3202f", 0, 3)
    r, ang = np.hypot(y.X, (y.Y - 2) * 1.45), np.arctan2((y.Y - 2) * 1.45, y.X); f = np.abs(((ang / (math.tau / 12)) + 0.5) % 1 - 0.5) * 2
    y.ink((r < 58) & (np.abs(((ang / (math.tau / 12)) + 0.5) % 1 - 0.5) * r * 0.52 < 0.8), "#e9eefc")
    for q in (14, 26, 39, 52): y.ink(np.abs(r - q + 4.5 * (1 - (1 - f) ** 1.5) * 0 + 5 * (1 - (2 * np.abs(f - 0.5)) ** 2) * 0 - 5 * (f - 1) * 0 - (-4.5 * (1 - f))) < 1.1, "#c9d3f2")
    y.ink((np.abs(y.X) / 4 + np.abs(y.Y - 1) / 6 < 1), "#e3202f"); y.ink((np.abs(y.X) / 3 + np.abs(y.Y + 6) / 3 < 1), "#e3202f")
    for sx in (-1, 1):
        for a in (-9, -4, 2, 7): y.ink((np.abs(y.Y - 1 - a * np.clip(np.abs(y.X) / 7, 0, 1.3)) < 1) & (y.X * sx > 2) & (y.X * sx < 11), "#e3202f")
    y.set(0)

    # what is under here is trying to get out
    y = Yard("undercity"); y.slabs("#4c5a4c", 26, 18, 0.7, 0.2); y.ink(y.all & (y.n6 > 0.66), "#5f7a4d")
    crack = np.abs(y.Y - 6 * np.sin(y.X / 9) - 3 * np.sin(y.X / 3.1)) < 1.8 - np.abs(y.X) / 60; y.ink(crack, "#7dffb0")
    crack = (np.abs(y.X - 5 * np.sin(y.Y / 6) - 8) < 1.4) & (y.Y > -20) & (y.Y < 20); y.ink(crack, "#7dffb0")
    r = np.hypot(y.X, y.Y * 1.3); y.ink((np.abs(r - 26) < 1.3) & (h3(((np.arctan2(y.Y, y.X) + 4) * 6).astype(int), 0, 0, 4) > 0.3), "#59d68c"); y.set(0)
    return deck
