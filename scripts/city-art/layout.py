"""Where everything stands, and the ground it stands on."""
import math
import numpy as np
from scipy.ndimage import gaussian_filter, zoom, distance_transform_edt
from vox import rgb, mix, h3
import yards
from yards import AREAS

W, H = 2880, 2240
RX, RY, HALF, WALK = (960, 1920), (744, 1496), 56, 44
SPAWN = (1440, 1296)

DISTRICTS = [
    ("garden", "Lantern Garden", 0, 0), ("oldtown", "Old Town", 1, 0), ("yard", "The Yard", 2, 0),
    ("sports", "Sports Quarter", 0, 1), ("square", "Fountain Square", 1, 1), ("festival", "Festival Grounds", 2, 1),
    ("seaside", "Seaside", 0, 2), ("neon", "Neon Row", 1, 2), ("downtown", "Downtown", 2, 2),
]

P = []  # placements: name, x (centre of footprint), y (front edge)


def put(name, *spots, **k):
    for x, y in spots:
        P.append(dict(n=name, x=x, y=y, **k))


# ── Lantern Garden ──
POND = (400, 372, 205, 112)
put("tea", (690, 262))
put("bridgedeck", (300, 176), sort=-60); put("bridgerail", (300, 176))
put("torii", (400, 634))
put("frog", (400, 462), wet=True)
put("stonelantern", (330, 560), (470, 560), (560, 300), (590, 470), (200, 200), (820, 400), (150, 520))
put("cherry", (120, 300), (250, 520), (545, 560), (760, 480), (470, 170), (820, 600), (60, 600))
put("cherry2", (180, 420), (620, 380), (690, 590), (420, 120), (300, 610))
put("pine", (60, 150), (140, 120), (560, 110), (840, 160), (840, 290))
put("bamboo", (30, 260), (30, 330), (28, 400), (30, 470), (420, 60), (470, 60), (520, 62), (220, 60), (170, 58))
put("rock", (205, 300), (610, 420), (250, 480), (520, 262))
put("bush", (100, 640), (190, 640), (610, 640), (740, 635)); put("bushpink", (145, 642), (560, 642), (660, 642), (835, 520))

# ── Old Town ──
put("house0", (1082, 196)); put("house1", (1176, 196)); put("house2", (1272, 196)); put("contract", (1440, 214))
put("house3", (1600, 196)); put("house4", (1692, 196)); put("cafe", (1786, 200))
put("invoice", (1186, 506)); put("house2", (1620, 500)); put("house4", (1704, 500)); put("house1", (1794, 500))
put("maple", (1440, 424), (1350, 600), (1530, 600)); put("oak", (1088, 330), (1810, 330))
put("bench", (1376, 440), (1504, 440), (1700, 588)); put("lamp", (1330, 270), (1550, 270), (1330, 530), (1550, 530), (1072, 620), (1808, 620), (1200, 250), (1700, 250))
put("planter", (1360, 330), (1520, 330), (1120, 610), (1260, 610), (1620, 612), (1760, 612)); put("mailbox", (1290, 520)); put("bin", (1575, 536)); put("hydrant", (1056, 596))

# ── The Yard ──
put("cat", (2180, 400)); put("crane", (2520, 330)); put("digger", (2390, 560)); put("dirt", (2520, 600), (2580, 560), (2310, 470))
put("container0", (2790, 150)); put("container1", (2790, 200)); put("container2", (2790, 330)); put("container3", (2680, 150)); put("container0", (2690, 440)); put("container1", (2800, 440)); put("container3", (2060, 150)); put("container2", (2170, 150))
put("pipes", (2790, 560), (2700, 560), (2330, 190)); put("bricks", (2420, 200), (2080, 560), (2650, 260))
put("barrier", (2060, 632), (2300, 634), (2460, 634), (2620, 634), (2780, 634), (2690, 634)); put("cone", (2264, 470), (2130, 636), (2380, 636), (2540, 640), (2450, 470), (2340, 610), (2600, 470))
put("lampmodern", (2030, 430), (2300, 330), (2620, 400)); put("floodlight", (2860, 300))

# ── Sports Quarter ──
OVAL = (320, 1206, 276, 176)
put("pavilion", (320, 1010)); put("scoreboard", (130, 1006)); put("stand", (512, 1012))
put("floodlight", (44, 1060), (600, 1060), (44, 1400), (600, 1400)); put("stumps", (252, 1212), (388, 1212))
put("gym", (768, 1056)); put("ring", (768, 1262)); put("bench", (672, 1330), (842, 1330)); put("lamp", (668, 1090), (868, 1090), (760, 1392)); put("vending", (656, 1010)); put("bin", (650, 1082))
put("oak2", (30, 960), (640, 930), (30, 1250), (640, 1290)); put("bush", (190, 1392), (320, 1396), (450, 1392)); put("sapling", (866, 960))

# ── Fountain Square ──
put("fountain", (1440, 1180)); put("kiosk", (1170, 940), (1710, 940)); put("signpost", (1360, 1300))
put("oak", (1080, 1010), (1800, 1010), (1090, 1350), (1790, 1350), (1330, 930), (1550, 930)); put("oak2", (1150, 1080), (1730, 1080), (1160, 1390), (1720, 1390)); put("cherry", (1240, 930), (1640, 930))
put("bench", (1330, 1110), (1550, 1110), (1300, 1220), (1580, 1220), (1440, 1010)); put("lamp", (1290, 1060), (1590, 1060), (1290, 1290), (1590, 1290), (1014, 900), (1866, 900), (1014, 1230), (1866, 1230))
put("planter", (1220, 1130), (1660, 1130), (1230, 1330), (1650, 1330)); put("bin", (1260, 1080)); put("mailbox", (1626, 1296)); put("shelter", (1330, 1396)); put("bushgold", (1072, 1100), (1808, 1100), (1072, 1384), (1808, 1384)); put("bushpink", (1390, 920), (1490, 920))

# ── Festival Grounds ──
put("yantra", (2170, 1108)); put("wheelstand", (2620, 1090)); put("stage", (2750, 1390))
put("stall0", (2350, 1080)); put("stall1", (2440, 1080)); put("stall2", (2060, 1350)); put("stall0", (2150, 1350)); put("stall1", (2240, 1350))
POLES = [(2030, 1200), (2268, 1238), (2330, 1240), (2480, 1230), (2630, 1200), (2400, 1400), (2560, 1400), (2830, 1180)]
put("pole", *POLES)
STRINGS = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 7), (2, 5), (5, 6), (3, 6)]
put("lamp", (2010, 1100), (2840, 960)); put("maple", (2820, 900), (2030, 910)); put("oak", (2840, 1270)); put("bushgold", (2310, 1400), (2026, 1392)); put("bin", (2300, 1346)); put("bench", (2480, 1330), (2540, 1310))

# ── Seaside ──
GREEN = (690, 1880, 170, 74)
put("lighthouse", (120, 1870)); put("golf", (690, 1836)); put("flag", (780, 1900), (610, 1900), wet=True)
put("hut0", (292, 1730)); put("hut1", (346, 1730)); put("hut2", (400, 1730)); put("umbrella0", (300, 1880), (520, 1960)); put("umbrella1", (400, 1910), (240, 1980))
put("palm", (60, 1700), (210, 1720), (480, 1740), (860, 1740), (850, 1980), (500, 1860), (30, 1960), (590, 1700)); put("rock", (180, 1940), (60, 2020), (110, 1990)); put("boat", (560, 2150), (150, 2150), (740, 2196), wet=True)
put("lamp", (440, 1640), (820, 1650), (180, 1650)); put("bench", (640, 1650), (260, 1650)); put("bushgold", (560, 1800), (820, 1830))

# ── Neon Row ──
put("webline", (1110, 1884)); put("brickfall", (1266, 1884)); put("skyward", (1422, 1884)); put("neonflat", (1580, 1884)); put("ramen", (1730, 1884))
put("vending", (1190, 1880), (1344, 1880), (1500, 1880), (1638, 1880), (1798, 1880)); put("lampmodern", (1026, 2010), (1280, 2070), (1560, 2070), (1800, 2010)); put("bench", (1180, 2060), (1420, 2060), (1680, 2060)); put("planter", (1110, 2130), (1350, 2130), (1500, 2130), (1740, 2130)); put("bin", (1240, 2056), (1620, 2056)); put("sapling", (1068, 1720), (1812, 1720))

# ── Downtown ──
put("swing", (2066, 1980)); put("tower1", (2196, 1970)); put("tower2", (2316, 1974)); put("tower3", (2434, 1966)); put("dropby", (2562, 1950)); put("metro", (2720, 1880)); put("undercity", (2790, 2090)); put("tower3", (2826, 1800))
put("oak2", (2130, 2120), (2260, 2120), (2390, 2120), (2520, 2120)); put("lampmodern", (2320, 2080), (2656, 2090)); put("bench", (2190, 2110), (2455, 2110)); put("hydrant", (2010, 1900)); put("mailbox", (2494, 1976)); put("bin", (2250, 1996), (2640, 1960)); put("shelter", (2140, 1622)); put("planter", (2620, 2120), (2802, 1912)); put("vending", (2376, 1974))
# the quay ends of the streets are for parking
put("cream1", (922, 1700)); put("teal2", (998, 1880)); put("red1", (922, 1960)); put("van1", (1882, 1720)); put("taxi2", (1958, 1900)); put("cream2", (1958, 2010)); put("barrier", (930, 2150), (992, 2150), (1890, 2150), (1952, 2150))
put("oak2", (2010, 1716), (2480, 1716), (2700, 1700)); put("oak", (2590, 1720), (2370, 1700)); put("bench", (2535, 1712), (2420, 1704)); put("kiosk", (1420, 1700)); put("sapling", (1250, 1700), (1330, 1706), (1520, 1706), (1620, 1700)); put("bushgold", (1160, 1690), (1710, 1690)); put("bench", (1470, 1712))
# street trees and lamps along the pavements
for x in (1100, 1300, 1580, 1780): put("lamp", (x, 686), (x, 1604))
for x in (2060, 2260, 2460, 2660, 2830): put("lampmodern", (x, 1604))
for x in (100, 300, 500, 700): put("lamp", (x, 686), (x, 808))

for _n, _x, _y in yards.PROPS: put(_n, (_x, _y))

PLACES = [  # id, model it belongs to, the door
    ("pond", None, (400, 512)), ("invoice", "invoice", None), ("contract", "contract", None), ("cat", "cat", None),
    ("dpl", "pavilion", None), ("mike-tyson-invitational", "gym", None), ("yantra", "yantra", None), ("dropby", "dropby", None),
    ("golf", "golf", None), ("webline", "webline", None), ("brickfall", "brickfall", None), ("skyward", "skyward", None),
    ("metro", "metro", None), ("swing", "swing", None), ("undercity", "undercity", None),
]
TAPES = [(612, 176), (1790, 420), (2660, 330), (70, 1130), (1440, 860), (2850, 1100), (330, 2150), (1010, 1960), (2850, 1960)]
FOLK = [  # who, style, x, y, facing (0 down, 1 left, 2 up, 3 right)
    ("keeper", 6, 640, 288, 0), ("clerk", 2, 1270, 536, 0), ("foreman", 5, 2262, 430, 0), ("umpire", 7, 300, 1250, 3), ("coach", 3, 700, 1300, 3), ("guide", 1, 1396, 1330, 0),
    ("vendor", 9, 2396, 1100, 0), ("caddie", 8, 760, 1860, 1), ("player", 4, 1345, 1912, 0), ("commuter", 0, 2648, 1934, 0), ("cook", 3, 1712, 1914, 0), ("sailor", 7, 318, 2040, 0),
    ("fan", 4, 2690, 1420, 2), ("fan", 0, 2740, 1424, 2), ("fan", 9, 2790, 1420, 2),
]


def block(i, j):
    xs = [(0, RX[0] - HALF), (RX[0] + HALF, RX[1] - HALF), (RX[1] + HALF, W)]
    ys = [(0, RY[0] - HALF), (RY[0] + HALF, RY[1] - HALF), (RY[1] + HALF, H)]
    return (*xs[i], *ys[j])


def lanes():
    """one path for each block, keeping to the right, never crossing another"""
    L = 28
    x = {(0, 1): RX[0] - L, (1, 0): RX[0] + L, (1, 1): RX[1] - L, (2, 0): RX[1] + L}  # (block column, its left 0 / right 1 side)
    y = {(0, 1): RY[0] - L, (1, 0): RY[0] + L, (1, 1): RY[1] - L, (2, 0): RY[1] + L}
    o = 180
    out = []
    A, B, C, D = x[0, 1], x[1, 0], x[1, 1], x[2, 0]
    a, b, c, d = y[0, 1], y[1, 0], y[1, 1], y[2, 0]
    out.append(dict(loop=True, p=[(B, b), (C, b), (C, c), (B, c)]))
    out.append(dict(loop=False, p=[(A, -o), (A, a), (-o, a)]))
    out.append(dict(loop=False, p=[(C, -o), (C, a), (B, a), (B, -o)]))
    out.append(dict(loop=False, p=[(W + o, a), (D, a), (D, -o)]))
    out.append(dict(loop=False, p=[(W + o, c), (D, c), (D, b), (W + o, b)]))
    out.append(dict(loop=False, p=[(-o, d), (W + o, d)]))  # the southern streets end at the quay
    out.append(dict(loop=False, p=[(-o, b), (A, b), (A, c), (-o, c)]))
    return out


def strolls():
    """round each block, on the pavement"""
    out = []
    for j in range(3):
        for i in range(3):
            x0, x1, y0, y1 = block(i, j)
            k = 14
            L = x0 + k if i else 30
            R = x1 - k if i < 2 else W - 30
            T = y0 + 28 if j else None
            B = (y1 - 28, y1 - 14)[j] if j < 2 else None
            if T is None: out.append([(L, B), (R, B)] if i == 0 else [(L, 90), (L, B), (R, B)] + ([(R, 90)] if i == 1 else []))
            elif B is None: out.append([(L, T), (R, T)] if i != 1 else [(L, 2100), (L, T), (R, T), (R, 2100)])
            else: out.append([(L, T), (R, T), (R, B), (L, B), (L, T)] if i == 1 else ([(L, T), (R, T), (R, B), (L, B)] if i == 0 else [(R, T), (L, T), (L, B), (R, B)]))
    return out


# ── paint ───────────────────────────────────────────────────────────
rng = np.random.default_rng(7)


def noise(cell, seed):
    r = np.random.default_rng(seed)
    g = r.random((H // cell + 3, W // cell + 3))
    n = zoom(g, cell, order=1 if cell < 4 else 3)[:H, :W]
    return np.clip(n, 0, 1).astype(np.float32)


def shore(x):
    """where the sand meets the sea"""
    return np.where(x < 880, 2030 + 26 * np.sin(x / 90) + 10 * np.sin(x / 31), 2172.0) + 0 * x


def paint():
    Yg, Xg = np.mgrid[0:H, 0:W].astype(np.int32)
    X, Y = Xg.astype(np.float32), Yg.astype(np.float32)
    n2, n6, n24, n90 = noise(2, 1), noise(6, 2), noise(24, 3), noise(90, 4)
    img = np.zeros((H, W, 3), np.float32)
    water = np.zeros((H, W), np.uint8)  # 2 water, 1 wet and shiny
    surf = np.zeros((H, W), np.uint8)   # 0 stone, 1 grass, 2 sand, 3 wood, 4 dirt

    def fill(m, c): img[m] = rgb(c)
    def tone(m, cols, v):
        """a few flat tones picked by a noise value, so it stays pixel art"""
        k = np.clip((v[m] * len(cols)).astype(int), 0, len(cols) - 1)
        img[m] = np.array([rgb(c) for c in cols])[k]

    def grass(m, cols, tuft):
        tone(m, cols, np.clip(n24 * 0.55 + n90 * 0.45 + (n6 - 0.5) * 0.3, 0, 1))
        t = m & (h3(Xg // 2, Yg // 3, 0, 5) > 0.93); img[t] = rgb(tuft)
        t = m & (h3(Xg // 2, Yg // 2, 0, 11) > 0.997); img[t] = np.array([rgb(c) for c in ("#fff3c9", "#ffd257", "#ff9ec0")])[(h3(Xg // 2, Yg // 2, 0, 12)[t] * 3).astype(int)]
        surf[m] = 1

    def slabs(m, a, w, h, gap=0.86, var=0.09, off=True, s=0):
        r = Yg // h
        x = Xg + (r % 2) * (w // 2 if off else 0)
        seam = (Yg % h == 0) | (x % w == 0)
        hi = ((Yg % h == 1) | (x % w == 1)) & ~seam
        t = 1 - var / 2 + var * h3(x // w, r, s, 21)
        k = np.where(seam, gap, np.where(hi, t * 1.05, t)) * (0.98 + 0.04 * (n2 > 0.6))
        img[m] = rgb(a) * k[m][:, None]
        surf[m] = 0

    def cobbles(m, a, s=0):
        r = Yg // 7
        x = Xg + (h3(0, r, 0, 3) * 9).astype(int)
        e = (Yg % 7 == 0) | (x % 9 == 0) | ((Yg % 7 == 1) & (x % 9 == 1))
        t = 0.88 + 0.2 * h3(x // 9, r, s, 4)
        img[m] = rgb(a) * np.where(e, 0.72, t)[m][:, None]
        surf[m] = 0

    B = [[None] * 3 for _ in range(3)]
    for i in range(3):
        for j in range(3):
            x0, x1, y0, y1 = block(i, j)
            m = np.zeros((H, W), bool); m[y0:y1, x0:x1] = True
            B[i][j] = m

    # roads first, everything else over them
    img[:] = rgb("#4a4d58")
    img *= (0.95 + 0.07 * (n2 > 0.55) + 0.05 * (n24 - 0.5))[..., None]
    pat = h3(Xg // 40, Yg // 26, 0, 40) > 0.975
    img[pat] *= 0.93

    ell = lambda e, k=1.0: ((X - e[0]) / (e[2] * k)) ** 2 + ((Y - e[1]) / (e[3] * k)) ** 2

    # Lantern Garden
    grass(B[0][0], ["#5d8f4a", "#669a4e", "#70a453"], "#7fb45c")
    wob = (n24 - 0.5) * 0.16
    pond = B[0][0] & (ell(POND) + wob < 1)
    stream = B[0][0] & (np.abs(X - 300 - 16 * np.sin(Y / 46)) < 30 + n24 * 7) & (Y < 330)
    wet = pond | stream
    path = np.zeros((H, W), bool)
    def trail(pts, w):
        nonlocal path
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            dx, dy = bx - ax, by - ay
            t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
            path |= (X - ax - t * dx) ** 2 + (Y - ay - t * dy) ** 2 < (w + (n24 - 0.5) * 8) ** 2
    trail([(400, 690), (400, 530), (240, 540), (120, 460), (110, 230), (170, 158), (440, 158), (560, 210), (690, 285)], 21); trail([(400, 530), (600, 540), (720, 420), (690, 285)], 21); trail([(720, 420), (910, 430)], 21)
    m = path & B[0][0] & ~wet
    tone(m, ["#d8cba6", "#e2d6b2", "#e9dfbf"], n6 * 0.7 + n2 * 0.3); surf[m] = 0
    st = m & (((Xg + 3 * np.sin(Y / 9)).astype(int) % 5) == 0); img[st] *= 0.93
    # raked gravel in front of the tea house
    g = B[0][0] & (ell((560, 210, 74, 44)) < 1) & ~path
    ring = (np.hypot(X - 548, (Y - 214) * 1.3) % 6) < 2
    img[g] = np.where(ring[g][:, None], rgb("#d5cfbd"), rgb("#ece7d6"))
    edge = distance_transform_edt(~wet) if wet.any() else None
    rim = B[0][0] & ~wet & (edge < 7) & ~((np.abs(X - 300) < 62) & (Y > 130) & (Y < 184))
    tone(rim, ["#7d8478", "#929a8c", "#a7ae9f"], h3(Xg // 6, Yg // 5, 0, 8))
    inn = distance_transform_edt(wet)
    tone(wet, ["#4fa39b", "#3f918f", "#347f84", "#2c6f78"], np.clip(inn / 60 + (n24 - 0.5) * 0.3, 0, 0.99)); water[wet] = 2
    for k in range(34):  # lily pads
        a, r = h3(k, 1, 1) * 6.28, 0.45 + 0.45 * h3(k, 2, 1)
        x, y, q = POND[0] + POND[2] * r * math.cos(a), POND[1] + POND[3] * r * math.sin(a), 5 + 5 * h3(k, 3, 1)
        d = ((X - x) / q) ** 2 + ((Y - y) / (q * 0.8)) ** 2
        p = (d < 1) & ~((np.abs(Y - y) < (X - x) * 0.4)) & wet
        img[p] = rgb(["#4d9a50", "#5fae58"][k % 2]); img[p & (d > 0.7)] = rgb("#3d8245"); water[p] = 0
        if k % 4 == 0:
            f = ((X - x) ** 2 + (Y - y + 1) ** 2 < 11); img[f] = rgb("#ffb6d0"); img[(X - x) ** 2 + (Y - y + 1) ** 2 < 3] = rgb("#fff1c2")
    petals = B[0][0] & (h3(Xg // 2, Yg // 2, 0, 70) > 0.993); img[petals] = rgb("#ffc4d6")

    # Old Town
    cobbles(B[1][0], "#b3a693")
    sq = B[1][0] & (ell((1440, 420, 150, 96)) < 1); slabs(sq, "#d2c4a8", 18, 12)
    r = ell((1440, 420, 150, 96)); img[B[1][0] & (r < 1) & (r > 0.93)] = rgb("#a08e74")
    lawn = B[1][0] & (ell((1440, 414, 44, 28)) < 1); grass(lawn, ["#6c9a4c", "#77a653"], "#8bb963"); r = ell((1440, 414, 44, 28)); img[(r > 1) & (r < 1.2)] = rgb("#8f7c62")

    # The Yard
    m = B[2][0]; tone(m, ["#b18c5f", "#b99467", "#c39f70"], np.clip(n24 * 0.6 + n6 * 0.4, 0, 1)); surf[m] = 4
    spk = m & (h3(Xg // 2, Yg // 2, 0, 31) > 0.95); img[spk] *= 0.86
    for tx in (2300, 2326, 2650, 2676):  # tyre tracks
        t = m & (np.abs(X - tx - 26 * np.sin(Y / 120)) < 7); img[t & (Yg % 6 < 3)] *= 0.86
    pad = m & (X < 2290) & (Y > 200) & (Y < 480); slabs(pad, "#aeaca6", 40, 40, 0.88, 0.05, False)
    hz = pad & ((X > 2280) | (Y > 470)); img[hz] = np.where((((Xg + Yg) // 9) % 2 == 0)[hz][:, None], rgb("#f5b921"), rgb("#2b2a2e"))
    pit = m & (np.abs(X - 2520) < 90) & (np.abs(Y - 320) < 60); slabs(pit, "#97958f", 30, 30, 0.86, 0.05, False)

    # Sports Quarter
    m = B[0][1]; grass(m, ["#5b9a45", "#65a54b"], "#79b95a")
    o = ell(OVAL)
    band = (Xg // 34) % 2 == 0
    img[m & (o < 1)] = np.where(band[m & (o < 1)][:, None], rgb("#6fb04c"), rgb("#7cbd55")); img[m & (o < 1) & (h3(Xg // 2, Yg // 2, 0, 6) > 0.93)] *= 0.96
    img[m & (o > 0.955) & (o < 0.985)] = rgb("#fff9e8")
    i2 = ell((320, 1206, 150, 104)); img[m & (np.abs(i2 - 1) < 0.02) & ((np.arctan2(Y - 1206, X - 320) * 14).astype(int) % 2 == 0)] = rgb("#e8f3d0")
    pt = (np.abs(X - 320) < 84) & (np.abs(Y - 1208) < 17); tone(pt, ["#d9bf85", "#e3cc95"], n6)
    for x in (256, 262, 378, 384): img[(np.abs(X - x) < 1) & (np.abs(Y - 1208) < 13)] = rgb("#fffdf3")
    court = m & (X > 636) & (Y > 1010); slabs(court, "#a7756a", 26, 26, 0.88, 0.07, False)
    rr = m & (np.abs(X - 768) < 92) & (np.abs(Y - 1240) < 88); img[rr] = rgb("#5d3a45"); img[rr & ((np.abs(np.abs(X - 768) - 88) < 2) | (np.abs(np.abs(Y - 1240) - 84) < 2))] = rgb("#f2c14e")

    # Fountain Square
    m = B[1][1]; slabs(m, "#d9cbb0", 24, 24, 0.89, 0.07, False)
    cx, cy = 1440, 1140
    rad, ang = np.hypot(X - cx, (Y - cy) * 1.2), np.arctan2((Y - cy) * 1.2, X - cx)
    for r0, r1, c in ((120, 128, "#b5614a"), (196, 208, "#b5614a"), (208, 212, "#8a4a3c")): img[m & (rad > r0) & (rad < r1)] = rgb(c)
    star = m & (rad > 128) & (rad < 196) & (np.abs(((ang / (math.pi / 4)) + 0.5) % 1 - 0.5) < (196 - rad) / 68 * 0.32); img[star] = rgb("#c98a5e")
    for sx in (-1, 1):
        for sy in (-1, 1):
            q = m & (np.abs(X - cx - sx * 292) < 112) & (np.abs(Y - 1120 - sy * 178) < 98) & (rad > 236)
            grass(q, ["#69a04c", "#74ab53", "#7eb65a"], "#93c968")
            k = distance_transform_edt(~q[760:1480, 990:1890]); e = np.zeros((H, W), bool); e[760:1480, 990:1890] = (k > 0) & (k < 5); img[e & m] = rgb("#a08e74")
    lawn = m & (np.abs(X - 1440) < 150) & (Y > 880) & (Y < 950) & (np.abs(X - 1440) > 24); grass(lawn, ["#69a04c", "#74ab53"], "#93c968")

    # Festival Grounds
    m = B[2][1]; grass(m, ["#8a9a4a", "#93a450", "#9dad57"], "#aebd66")
    path[:] = False; trail([(1970, 1210), (2170, 1170), (2420, 1170), (2640, 1190), (2890, 1200)], 42); trail([(2420, 1170), (2420, 1300), (2640, 1350)], 34); trail([(2420, 1300), (2130, 1390), (2130, 1450)], 28); trail([(2170, 1170), (2170, 1110)], 26); trail([(2620, 1190), (2620, 1090)], 34)
    p = m & path; tone(p, ["#c9a26c", "#d3ad76", "#dcb982"], n6 * 0.6 + n24 * 0.4); surf[p] = 4
    cf = m & (h3(Xg // 3, Yg // 2, 0, 90) > 0.9965); img[cf] = np.array([rgb(c) for c in ("#ff5f7e", "#ffb531", "#4fc3c8", "#8a63d2")])[(h3(Xg // 3, Yg // 2, 0, 91)[cf] * 4).astype(int)]
    dk = m & (np.abs(X - 2620) < 78) & (np.abs(Y - 1078) < 34); img[dk] = (rgb("#8a6a86") * np.where((Yg % 7 == 0), 0.78, 1.0)[dk][:, None])

    # Seaside
    m = B[0][2]; S = shore(X)
    tone(m, ["#e8cf96", "#eed8a4", "#f3e0b2"], np.clip(n24 * 0.6 + n6 * 0.4, 0, 1)); surf[m] = 2
    rp = m & (((Y + 5 * np.sin(X / 23) + 3 * np.sin(X / 9)).astype(int) % 13) == 0) & (n24 > 0.45); img[rp] *= 0.95
    up = m & (Y < 1690 + 16 * np.sin(X / 70)) ; grass(up, ["#86ad58", "#90b75f"], "#a5c871")
    pr = m & (Y > 1628) & (Y < 1668); slabs(pr, "#c7a57d", 12, 40, 0.8, 0.1, False)
    gn = ell(GREEN) + (n90 - 0.5) * 0.4
    q = m & (gn < 1.35); grass(q, ["#69a84a", "#72b250"], "#84c25e"); q = m & (gn < 0.8); img[q] = np.where(((Xg + Yg) // 12 % 2 == 0)[q][:, None], rgb("#86cc62"), rgb("#92d76c"))
    for bx, by in ((590, 1870), (806, 1868)):
        q = m & (((X - bx) / 25) ** 2 + ((Y - by) / 13) ** 2 < 1); tone(q, ["#f3e0b2", "#fbeec9"], n6)
    for hx, hy in ((780, 1899), (610, 1899)): img[(X - hx) ** 2 + (Y - hy) ** 2 < 12] = rgb("#1f3a24")
    trail_m = np.zeros((H, W), bool)
    for (ax, ay), (bx, by) in (((690, 1552), (690, 1720)), ((690, 1720), (560, 1760)), ((560, 1760), (560, 1850)), ((560, 1850), (690, 1862)), ((345, 1660), (345, 1960)), ((345, 1800), (120, 1890)), ((345, 1800), (560, 1780))):
        dx, dy = bx - ax, by - ay; t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
        trail_m |= (X - ax - t * dx) ** 2 + (Y - ay - t * dy) ** 2 < 17 ** 2
    q = m & trail_m & ~(gn < 0.8); img[q] = rgb("#c39a6b") * np.where(Yg % 8 == 0, 0.74, 0.94 + 0.12 * h3(0, Yg // 8, 0, 2))[q][:, None]; surf[q] = 3

    # Neon Row
    m = B[1][2]; slabs(m, "#5a5570", 32, 16, 0.8, 0.12); water[m & (n90 * 0.6 + n24 * 0.4 > 0.42)] = 1
    for k, (x, c) in enumerate(((1110, "#4fe58d"), (1266, "#ffa63d"), (1422, "#b77bff"))):
        q = m & (np.abs(X - x) < 34) & (Y > 1884) & (Y < 2040); w = q & ((np.abs(X - x) > 31) | ((((Yg + np.abs(Xg - x)) // 1) % 26) < 4)); img[w] = rgb(c)
    # Downtown
    m = B[2][2]; slabs(m, "#a9adb8", 28, 28, 0.88, 0.08, False); water[m & (n90 * 0.6 + n24 * 0.4 > 0.6)] = 1
    q = m & (np.abs(Y - 2060) < 5) | (m & (np.abs(Y - 2008) < 2)); img[q] = rgb("#7d8494")
    for x in (2130, 2260, 2390, 2520): img[(np.abs(X - x) < 15) & (np.abs(Y - 2116) < 11)] = rgb("#6b5646"); img[(np.abs(X - x) < 13) & (np.abs(Y - 2116) < 9)] = rgb("#5a7d44")

    # the water along the south
    sea = (Y > S)
    d = Y - S
    deep = np.where(X < 880, d, d + 90 * np.clip((X - 880) / 90, 0, 1) * 0 + 118)
    tone(sea, ["#5cc4c9", "#48b3c2", "#389fb8", "#2d8bab", "#27799c"], np.clip(deep / 190 + (n24 - 0.5) * 0.18, 0, 0.99)); water[sea] = 2
    foam = m0 = (d > 0) & (d < 4 + 3 * np.sin(X / 13)) & (X < 880); img[foam] = rgb("#f3fbf6")
    wsand = (d < 0) & (d > -15) & (X < 880); img[wsand] *= np.array([0.86, 0.86, 0.88])
    quay = (X >= 880) & (d <= 0) & (d > -26); slabs(quay, "#b9b4aa", 30, 13, 0.84, 0.06); img[(X >= 880) & (d <= 0) & (d > -4)] = rgb("#8d8880")
    wallq = (X >= 880) & (d > 0) & (d < 9); img[wallq] = rgb("#6a6760"); water[wallq] = 0
    # pier
    pier = (np.abs(X - 330) < 26) & (Y > 1960) & (Y < 2176) | ((np.abs(X - 330) < 56) & (Y > 2110) & (Y < 2176))
    img[pier] = rgb("#b98f63") * np.where(Yg % 9 == 0, 0.7, 0.93 + 0.14 * h3(0, Yg // 9, 0, 3))[pier][:, None]; water[pier] = 0; surf[pier] = 3
    under = ((np.abs(X - 330) < 56) & (Y >= 2176) & (Y < 2184)); img[under] = rgb("#5e4631"); water[under] = 0

    # pavements, kerbs and markings
    road = np.zeros((H, W), bool)
    for x in RX: road |= np.abs(X - x) < HALF
    for y in RY: road |= np.abs(Y - y) < HALF
    road &= Y < 2172
    near = distance_transform_edt(~road)
    pave = (near > 0) & (near < WALK) & (Y < 2160)
    slabs(pave, "#c3bdb2", 22, 22, 0.88, 0.06, False)
    img[(near > 0) & (near < 4) & (Y < 2172)] = rgb("#e3ddd0"); img[(near >= 4) & (near < 5) & pave] = rgb("#8f8a82"); img[(near >= WALK - 2) & (near < WALK) & pave] = rgb("#9d978c")
    water[pave] = 0; water[road & (n90 > 0.72) & (Y > 1440) & (X > 940)] = 1
    ins = distance_transform_edt(road); img[road & (ins < 4)] *= 0.8
    junction = np.zeros((H, W), bool)
    for x in RX:
        for y in RY: junction |= (np.abs(X - x) < HALF + 40) & (np.abs(Y - y) < HALF + 40)
    line = np.zeros((H, W), bool)
    for x in RX: line |= (np.abs(X - x) < 1.6) & (Yg % 34 < 19)
    for y in RY: line |= (np.abs(Y - y) < 1.6) & (Xg % 34 < 19)
    img[line & road & ~junction] = rgb("#f2d27a")
    for x in RX:
        for y in RY:
            for s in (-1, 1):
                z = (np.abs(Y - (y + s * (HALF + 20))) < 14) & (np.abs(X - x) < HALF - 5) & ((Xg - x + 400) % 16 < 9); img[z] = rgb("#ece7da")
                z = (np.abs(X - (x + s * (HALF + 20))) < 14) & (np.abs(Y - y) < HALF - 5) & ((Yg - y + 400) % 16 < 9); img[z] = rgb("#ece7da")
    for x, y in ((1040, 760), (1700, 1476), (2200, 760), (500, 1480), (944, 300), (1936, 1000), (944, 1900)):
        dd = np.hypot(X - x, Y - y); img[dd < 9] = rgb("#3a3c46"); img[(dd < 7) & ((Xg + Yg) % 4 == 0)] = rgb("#5b5e6a")
    surf[pave | road] = 0
    deck = yards.lay(img, surf, water, n2, n6)
    return img, water, surf, road, dict(pond=wet & ~deck, sea=sea & ~pier, pier=pier)
