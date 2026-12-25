"""Everything in the city that is not a person."""
import math
import numpy as np
from vox import Vox, rgb, mix, h3, WARM, PINK, CYAN, GREEN, AMBER, RED, WHITE, VIOLET

# ── lettering ───────────────────────────────────────────────────────
F = {
 "A": "01110 10001 11111 10001 10001", "B": "11110 10001 11110 10001 11110", "C": "01111 10000 10000 10000 01111",
 "D": "11110 10001 10001 10001 11110", "E": "11111 10000 11110 10000 11111", "F": "11111 10000 11110 10000 10000",
 "G": "01111 10000 10011 10001 01111", "H": "10001 10001 11111 10001 10001", "I": "111 010 010 010 111",
 "K": "10001 10010 11100 10010 10001", "L": "10000 10000 10000 10000 11111", "M": "10001 11011 10101 10001 10001",
 "N": "10001 11001 10101 10011 10001", "O": "01110 10001 10001 10001 01110", "P": "11110 10001 11110 10000 10000",
 "R": "11110 10001 11110 10010 10001", "S": "01111 10000 01110 00001 11110", "T": "11111 00100 00100 00100 00100",
 "U": "10001 10001 10001 10001 01110", "V": "10001 10001 10001 01010 00100", "W": "10001 10001 10101 11011 10001",
 "Y": "10001 01010 00100 00100 00100", " ": "00 00 00 00 00",
}


def text_mask(s, scale=1):
    cols = []
    for ch in s:
        g = np.array([[int(c) for c in r] for r in F[ch].split()], bool)
        cols += [g, np.zeros((5, 1), bool)]
    m = np.concatenate(cols[:-1], 1)
    return np.kron(m, np.ones((scale, scale), bool)).astype(bool)


def letters(v, s, cx, front, ztop, c, glow=None, scale=1, thick=1):
    """standing proud of the wall at y=front, centred on cx"""
    m = text_mask(s, scale)
    h, w = m.shape
    x0 = int(round(cx - w / 2))
    for r in range(h):
        for k in np.nonzero(m[r])[0]:
            v.box(x0 + k, x0 + k + 1, front, front + thick, ztop - r - 1, ztop - r, c, glow)
    return v


# ── surfaces: colour as a function of position ──────────────────────
def brick(c, m=0.72, bw=8, bh=4):
    c = rgb(c)
    def f(x, y, z):
        row = z // bh
        seam = (z % bh == 0) | ((x + (row % 2) * (bw // 2)) % bw == 0)
        t = 0.9 + 0.2 * h3((x + (row % 2) * (bw // 2)) // bw, row, 3)
        return c * np.where(seam, m, t)[:, None]
    return f


def rough(c, amt=0.12, cell=2, s=0):
    c = rgb(c)
    return lambda x, y, z: c * (1 - amt / 2 + amt * h3(x // cell, y // cell, z // cell, s))[:, None]


def planks(c, w=5, vertical=False, amt=0.16):
    c = rgb(c)
    def f(x, y, z):
        k = x if vertical else z + y
        return c * np.where(k % w == 0, 0.7, 1 - amt / 2 + amt * h3(k // w, 0, 7))[:, None]
    return f


def tiles(c, w=6, r=5):
    """roof tiles, in overlapping rows down the slope"""
    c = rgb(c)
    def f(x, y, z):
        row = (z + 200) // r
        return c * np.where((z % r == 0), 0.66, np.where((x + (row % 2) * (w // 2)) % w == 0, 0.8, 0.94 + 0.14 * h3((x + (row % 2) * (w // 2)) // w, row, 1)))[:, None]
    return f


def flat(c, amt=0.05):
    return rough(c, amt, 3)


def stripes(a, b, w=6):
    a, b = rgb(a), rgb(b)
    return lambda x, y, z: np.where(((x // w) % 2 == 0)[:, None], a, b)


GLASS, GLASS2 = "#4d7291", "#6f9ab8"


class Building:
    """a box with a front, and the pieces that go on it"""
    n = 0

    def __init__(self, w, d, h, wall, roof="#6d6a70", margin=10, top=30, trim="#e9dfcc"):
        self.W, self.D, self.Hh = w, d, h
        self.m = margin
        self.v = Vox(w + margin * 2, d + margin + 4, h + top)
        self.f = d + 2  # front plane
        self.trim = trim
        self.doors = []
        self.v.box(margin, margin + w, 2, self.f, 0, h, wall)
        self.v.box(margin, margin + w, 2, self.f, h - 1, h, roof if callable(roof) else rough(roof, 0.1, 3))
        Building.n += 1
        self.seed = Building.n * 31
        self.lights = []

    def parapet(self, c, t=3, h=5):
        v, m, H = self.v, self.m, self.Hh
        v.box(m - 1, m + self.W + 1, 1, 1 + t, H - 2, H + h, c)
        v.box(m - 1, m - 1 + t, 1, self.f + 1, H - 2, H + h, c)
        v.box(m + self.W + 1 - t, m + self.W + 1, 1, self.f + 1, H - 2, H + h, c)
        v.box(m - 1, m + self.W + 1, self.f + 1 - t, self.f + 1, H - 2, H + h, c)
        return self

    def base(self, c, h=6):
        self.v.box(self.m - 1, self.m + self.W + 1, 2, self.f + 1, 0, h, c)
        return self

    def band(self, z, c, t=2, out=1):
        self.v.box(self.m - out, self.m + self.W + out, 1, self.f + out, z, z + t, c)
        return self

    def window(self, x, z, w, h, lit=None, frame=None, col=WARM, sill=True, bars=True, f=None):
        v, f = self.v, self.f if f is None else f
        x += self.m
        frame = frame or self.trim
        v.box(x - 1, x + w + 1, f - 1, f + 1, z - 1, z + h + 1, frame)
        v.box(x, x + w, f - 2, f + 1, z, z + h, only="cut")
        on = h3(int(x), int(z), self.seed) > 0.42 if lit is None else lit
        g = (col, 11 + int(h3(int(x), int(z), 5) * 4)) if on else None
        def pane(X, Y, Z):
            return np.where((((X - x) + (Z - z)) % 11 < 3)[:, None], rgb(GLASS2), rgb(GLASS))
        v.box(x, x + w, f - 3, f - 2, z, z + h, pane, g)
        if bars and w >= 9:
            v.box(x + w // 2, x + w // 2 + 1, f - 2, f, z, z + h, frame)
        if bars and h >= 13:
            v.box(x, x + w, f - 2, f, z + h // 2, z + h // 2 + 1, frame)
        if sill:
            v.box(x - 2, x + w + 2, f, f + 2, z - 2, z, mix(frame, "#000", 0.12))
        return self

    def grid(self, x0, z0, nx, nz, w, h, sx, sz, **k):
        for i in range(nx):
            for j in range(nz):
                self.window(x0 + i * sx, z0 + j * sz, w, h, **k)
        return self

    def door(self, x, w=20, h=32, c="#7a4a34", glass=True, frame=None, double=False, col=WARM):
        v, f = self.v, self.f
        X = x + self.m
        frame = frame or self.trim
        v.box(X - 2, X + w + 2, f - 1, f + 1, 0, h + 2, frame)
        v.box(X, X + w, f - 2, f + 1, 0, h, only="cut")
        v.box(X, X + w, f - 3, f - 2, 0, h, c)
        if glass:
            for a, b in ([(3, w / 2 - 1), (w / 2 + 1, w - 3)] if double else [(4, w - 4)]):
                v.box(X + a, X + b, f - 3, f - 2, 10, h - 4, GLASS, (col, 13))
        if double:
            v.box(X + w / 2 - 0.5, X + w / 2 + 0.5, f - 3, f - 1, 0, h, mix(c, "#000", 0.3))
        v.box(X + w - 4, X + w - 3, f - 2, f - 1, 14, 17, "#f0cf7a")
        v.box(X - 3, X + w + 3, f, f + 3, 0, 1, "#b9b2a6")
        self.doors.append(X + w / 2)
        return self

    def awning(self, x0, x1, z, a, b, out=9, drop=6, w=6):
        v, f = self.v, self.f
        x0, x1 = x0 + self.m, x1 + self.m
        v.shape(x0, x1, f - 1, f + out, z - drop, z + 2, lambda X, Y, Z: np.abs((Z - z) + (Y - f) * drop / out) < 1.3, stripes(a, b, w))
        v.box(x0, x1, f + out - 1, f + out, z - drop - 3, z - drop + 1, stripes(mix(a, "#000", 0.1), mix(b, "#000", 0.1), w))
        return self

    def sign(self, s, cx, z, back, c, glow=None, scale=1, pad=4, frame=None, out=2):
        v, f = self.v, self.f
        m = text_mask(s, scale)
        h, w = m.shape
        cx += self.m
        v.box(cx - w / 2 - pad, cx + w / 2 + pad, f, f + out, z - h - pad + 1, z + pad - 1, back)
        if frame:
            v.box(cx - w / 2 - pad - 1, cx + w / 2 + pad + 1, f, f + out - 1, z - h - pad, z + pad, frame)
        letters(v, s, cx, f + out, z, c, glow, scale)
        return self

    def lamp(self, x, z, col=WARM, out=5):
        v, f = self.v, self.f
        x += self.m
        v.box(x, x + 1, f, f + out, z + 4, z + 5, "#2c2b33")
        v.ball(x + 0.5, f + out - 0.5, z + 1.5, 2.4, 2.4, 2.8, "#fff0c4", (col, 15))
        self.lights.append((x, 0, z, col))
        return self

    def box(self, x0, x1, y0, y1, z0, z1, c, **k):
        self.v.box(x0 + self.m, x1 + self.m, y0 + 2, y1 + 2, z0, z1, c, **k)
        return self

    def done(self, name, **k):
        return dict(name=name, v=self.v, foot=(self.m, self.m + self.W, 2, self.f), door=self.doors[0] if self.doors else None, **k)


def planter_row(b, x0, x1, z, seed=0):
    v, f = b.v, b.f
    v.box(x0 + b.m, x1 + b.m, f, f + 4, z, z + 3, "#8b5a3c")
    for x in range(int(x0), int(x1), 3):
        c = ["#e8577a", "#ffd257", "#5da858", "#5da858", "#f2f0e4"][int(h3(x, seed, 1) * 5)]
        v.ball(x + b.m + 1.5, f + 2, z + 4, 1.9, 1.9, 1.8, c)


def ac(b, x, y, c="#c9ccd0"):
    H = b.Hh
    b.box(x, x + 14, y, y + 11, H, H + 8, c)
    b.v.cyl(x + b.m + 7, y + 7.5, 4, H + 8, H + 9, "#565b63")


def tank(b, x, y):
    v, H, X, Y = b.v, b.Hh, x + b.m, y + 2
    for a in (-6, 5):
        for c in (-5, 5):
            v.box(X + a, X + a + 2, Y + c, Y + c + 1, H, H + 10, "#4b3a33")
    v.cyl(X, Y, 9, H + 10, H + 23, planks("#9a6a48", 4, True))
    v.cyl(X, Y, 10, H + 23, H + 30, "#5e4a43", r1=1)


# ── Old Town ────────────────────────────────────────────────────────
def house(i):
    wall = ["#b5614a", "#d9b27c", "#8fa3a0", "#c98a6b", "#a65a56"][i % 5]
    roofc = ["#4b5a72", "#8c4a3c", "#5b4a5e", "#3f5f63", "#6a4a3a"][i % 5]
    w, d, h = [74, 84, 78, 88, 70][i % 5], 56, [92, 78, 98, 84, 104][i % 5]
    b = Building(w, d, h, brick(wall), margin=9, top=44)
    v, m, f = b.v, b.m, b.f
    b.base("#8a8078", 5)
    if i % 2 == 0:
        v.prism(m - 4, m + w + 4, -2, f + 5, h, h + 34, "x", tiles(roofc))
    else:
        v.prism(m - 4, m + w + 4, 1, f + 5, h, h + 38, "y", tiles(roofc))
        v.prism(m, m + w, f - 1, f + 2, h, h + 33, "y", brick(wall))
        b.window(w // 2 - 6, h + 6, 12, 13)
    v.box(m + w - 20, m + w - 10, 14, 24, h, h + 40, brick("#8e5246", bw=6))
    dx = [10, w - 32, 10, w // 2 - 10, 8][i % 5]
    b.door(dx, 20, 31, ["#2f5d62", "#7b2f39", "#2d4a7a", "#4c6b3c", "#d49a3a"][i % 5])
    b.lamp(dx + 24, 28)
    for x in range(8, w - 14, 21):
        for z in range(45, h - 16, 27):
            b.window(x, z, 12, 16)
    if dx < w / 2:
        b.window(dx + 32, 13, w - dx - 42, 16)
        planter_row(b, dx + 31, w - 9, 9, i)
    else:
        b.window(8, 13, dx - 18, 16)
        planter_row(b, 7, dx - 9, 9, i)
    return b.done(f"house{i}")


def invoice():
    b = Building(134, 72, 92, rough("#e2d6bd", 0.07, 4), margin=12, top=44, trim="#f6efdf")
    v, m, f = b.v, b.m, b.f
    b.base("#b9ab90", 8)
    # portico
    v.box(m + 22, m + 112, f, f + 10, 0, 4, "#cfc3aa")
    v.box(m + 26, m + 108, f, f + 12, 0, 2, "#c3b69c")
    for x in (28, 48, 82, 102):
        v.cyl(m + x + 2, f + 5, 4, 4, 62, "#f7f1e2")
        v.box(m + x - 3, m + x + 7, f, f + 10, 58, 62, "#fffaf0")
        v.box(m + x - 3, m + x + 7, f, f + 10, 4, 7, "#e6dcc6")
    v.box(m + 20, m + 114, f - 1, f + 11, 62, 75, "#f3ead6")
    v.prism(m + 18, m + 116, f - 2, f + 12, 75, 96, "y", "#fff8ea")
    v.prism(m + 28, m + 106, f + 11, f + 13, 77, 92, "y", "#d8c9a8")
    v.cyl(m + 67, f + 12, 0.1, 0, 1, "#fff")
    letters(v, "INVOICES", m + 67, f + 11, 71, "#8a5a1e", (AMBER, 6))
    v.shape(m + 61, m + 73, f + 12, f + 14, 78, 90, lambda X, Y, Z: (X - m - 67) ** 2 + (Z - 83) ** 2 < 26, "#ffcf5a", (AMBER, 9))
    b.door(55, 24, 40, "#5c3a28", double=True)
    for x in (7, 115):
        b.window(x, 20, 12, 24); b.window(x, 58, 12, 18)
    b.parapet("#efe4cb", 4, 6)
    v.cyl(m + 67, 34, 24, 92, 100, "#efe4cb"); v.ball(m + 67, 34, 100, 21, 21, 22, tiles("#4f9486", 5, 4)); v.cyl(m + 67, 34, 3, 120, 128, "#ffcf5a")
    b.lamp(18, 34); b.lamp(115, 34)
    return b.done("invoice")


def contract():
    b = Building(120, 70, 86, brick("#7d4a44"), margin=11, top=110, trim="#efe0c4")
    v, m, f = b.v, b.m, b.f
    b.base("#5e4a48", 6).band(82, "#efe0c4", 3, 2)
    v.prism(m - 4, m + 124, -2, f + 5, 86, 122, "x", tiles("#3d4a63"))
    # clock tower
    v.box(m + 6, m + 42, 24, f + 4, 0, 150, brick("#8a534b"))
    v.box(m + 4, m + 44, 22, f + 6, 146, 151, "#efe0c4")
    v.box(m + 4, m + 44, 22, f + 6, 96, 99, "#efe0c4")
    v.shape(m + 2, m + 46, 20, f + 8, 151, 190, lambda X, Y, Z: (np.abs(X - m - 24) + (Z - 151) * 0.56 < 22) & (np.abs(Y - 24 - (f - 20) / 2) + (Z - 151) * 0.62 < (f - 12) / 2), tiles("#3d4a63"))
    cy = f + 4
    v.shape(m + 10, m + 38, cy, cy + 2, 104, 142, lambda X, Y, Z: (X - m - 24) ** 2 + (Z - 124) ** 2 < 170, "#efe0c4")
    v.shape(m + 10, m + 38, cy + 1, cy + 3, 104, 142, lambda X, Y, Z: (X - m - 24) ** 2 + (Z - 124) ** 2 < 120, "#fff6d8", (WARM, 13))
    v.box(m + 23.5, m + 25, cy + 3, cy + 4, 124, 133, "#33261f"); v.box(m + 24, m + 31, cy + 3, cy + 4, 123, 125, "#33261f")
    b.f = f + 4
    b.door(14, 20, 34, "#2d4a3c")
    b.f = f
    for x in (52, 74, 96):
        b.window(x, 14, 14, 24)
        v.shape(m + x - 1, m + x + 15, f - 1, f + 1, 38, 46, lambda X, Y, Z: (X - m - x - 7) ** 2 + (Z - 38) ** 2 < 60, "#efe0c4")
        b.window(x, 60, 14, 15)
    b.sign("CONTRACTS", 81, 55, "#2d4a3c", "#ffe2a0", (AMBER, 7))
    v.box(m + 98, m + 108, 14, 24, 86, 134, brick("#6a4540", bw=6))
    b.lamp(39, 34)
    b.f = f + 4
    r = b.done("contract"); r["foot"] = (m, m + 120, 2, f + 3)
    return r


def cafe():
    b = Building(86, 54, 60, rough("#f1dfbf", 0.06, 4), roof="#8d7a68", trim="#5e3b2c")
    b.parapet("#c9825a", 3, 5).base("#5e3b2c", 7)
    b.window(6, 14, 36, 22, lit=True); b.door(54, 20, 32, "#8a3d33")
    b.awning(3, 48, 46, "#d9583f", "#fff3dd")
    b.sign("CAFE", 64, 53, "#5e3b2c", "#ffe9bf", (WARM, 9))
    ac(b, 12, 14); planter_row(b, 6, 42, 8, 4); b.lamp(80, 30)
    return b.done("cafe")


# ── Lantern Garden ──────────────────────────────────────────────────
def curved_roof(v, cx, cy, hw, hd, z, h, c, flare=5):
    def f(X, Y, Z):
        t = (Z - z) / h
        k = (1 - t) ** 1.7
        lift = np.maximum(np.abs(X - cx) / hw, np.abs(Y - cy) / hd) ** 6 * flare
        t2 = (Z - z - lift) / h
        k = np.clip(1 - t2, 0, 1.0) ** 1.5
        return (np.abs(X - cx) <= hw * (0.1 + 0.9 * k)) & (np.abs(Y - cy) <= hd * (0.1 + 0.9 * k)) & (t2 >= 0)
    v.shape(cx - hw, cx + hw, cy - hd, cy + hd, z, z + h + flare, f, c)


def tea():
    w, d = 112, 66
    v = Vox(150, 96, 150)
    cx, cy, f = 75, 44, 77
    v.box(cx - 62, cx + 62, cy - 38, cy + 44, 0, 5, planks("#8a6248", 6))
    v.box(cx - 50, cx + 50, cy - 30, f - 6, 5, 48, rough("#f2e6cc", 0.05, 4))
    red = "#b8412f"
    for x in (-50, -26, 22, 46):
        v.box(cx + x, cx + x + 4, f - 6, f - 4, 5, 48, red)
    for x in (-58, 54):
        for y in (cy - 34, f + 4):
            v.box(cx + x, cx + x + 4, y, y + 4, 5, 48, red)
    for a, b in ((-44, -27), (28, 45)):
        v.box(cx + a, cx + b, f - 7, f - 5, 12, 40, lambda x, y, z: np.where((((x - cx) % 6 == 0) | (z % 7 == 0))[:, None], rgb("#7a4a34"), rgb("#ffe9b8")), (WARM, 11))
    v.box(cx - 20, cx + 20, f - 7, f - 5, 5, 40, lambda x, y, z: np.where((((x - cx) % 10 == 0) | (z % 9 == 0))[:, None], rgb("#6b3f2c"), rgb("#ffdf9c")), (WARM, 13))
    curved_roof(v, cx, cy, 72, 46, 48, 30, tiles("#3f6f74", 5, 3))
    v.box(cx - 26, cx + 26, cy - 17, cy + 17, 68, 92, rough("#f2e6cc", 0.05, 4))
    for x in (-26, -9, 7, 23):
        v.box(cx + x, cx + x + 3, cy + 16, cy + 18, 68, 92, red)
    v.box(cx - 21, cx + 21, cy + 16, cy + 17, 74, 88, "#ffe9b8", (WARM, 10))
    curved_roof(v, cx, cy, 42, 32, 92, 26, tiles("#3f6f74", 5, 3))
    v.cyl(cx, cy, 2.5, 116, 130, "#f0c35a"); v.ball(cx, cy, 131, 4, c="#f0c35a")
    for x in (-34, 34):
        v.rod((cx + x, f + 6, 48), (cx + x, f + 6, 44), 0.8, "#222")
        v.ball(cx + x, f + 6, 37, 6, 6, 7, "#ff7a4a", (RED, 12)); v.box(cx + x - 3, cx + x + 3, f + 3, f + 9, 29, 31, "#3a2a26")
    v.box(cx - 12, cx + 12, cy + 44, cy + 50, 0, 3, planks("#a2775a", 4))
    return dict(name="tea", v=v, foot=(cx - 62, cx + 62, cy - 38, cy + 44), door=None)


def torii():
    v = Vox(96, 16, 90)
    r = "#cf4632"
    for x in (18, 78):
        v.cyl(x, 8, 5, 0, 70, r); v.cyl(x, 8, 6, 0, 8, "#2f2a30")
    v.box(12, 84, 5, 11, 50, 56, r)
    v.shape(0, 96, 2, 14, 66, 84, lambda X, Y, Z: (Z > 68 + ((X - 48) / 48) ** 4 * 5) & (Z < 75 + ((X - 48) / 48) ** 4 * 6), r)
    v.shape(0, 96, 1, 15, 74, 88, lambda X, Y, Z: (Z > 75 + ((X - 48) / 48) ** 4 * 6) & (Z < 79 + ((X - 48) / 48) ** 4 * 6), "#2f2a30")
    v.box(43, 53, 4, 12, 55, 69, "#2f2a30"); v.box(45, 51, 12, 13, 58, 66, "#f0c35a")
    return dict(name="torii", v=v, foot=None, ref=(48, 13), posts=[(13, 23, 3, 13), (73, 83, 3, 13)])


def stone_lantern():
    v = Vox(24, 24, 40)
    s = rough("#a3a8a2", 0.14, 2)
    v.cyl(12, 12, 8, 0, 4, s); v.cyl(12, 12, 4, 4, 16, s); v.cyl(12, 12, 8, 16, 19, s)
    v.box(7, 17, 7, 17, 19, 27, s); v.box(9, 15, 16, 18, 20, 26, "#ffe6a8", (WARM, 15))
    v.cyl(12, 12, 11, 27, 35, s, r1=2); v.ball(12, 12, 36, 2.4, c=s)
    return dict(name="stonelantern", v=v, foot=(5, 19, 8, 18), light=(22, WARM, 74, 0.8))


def bridge(part):
    # crosses the stream left to right
    L, D = 132, 44
    v = Vox(L, D, 46)
    arch = lambda X: 15 * np.clip(1 - ((X - L / 2) / (L / 2)) ** 2, 0, 1)
    if part == "deck": v.shape(0, L, 5, D - 5, 0, 20, lambda X, Y, Z: (Z < arch(X) + 2) & (Z > arch(X) - 4), planks("#b06a45", 5, True))
    for y in ((2,) if part == "deck" else (D - 5,)):
        v.shape(0, L, y, y + 3, 0, 40, lambda X, Y, Z: (np.abs(Z - arch(X) - 17) < 1.6) | (np.abs(Z - arch(X) - 9) < 1.0) | (np.abs(Z - arch(X)) < 3.2), "#cf4632")
        for x in range(3, L, 21):
            z = float(arch(np.array(x + 2.0)))
            v.box(x, x + 4, y - 0.5, y + 3.5, max(0, z - 3), z + 20, "#cf4632"); v.box(x - 0.5, x + 4.5, y - 1, y + 4, z + 20, z + 23, "#f0c35a")
    return dict(name="bridge" + part, v=v, foot=None, ref=(L / 2, D))


def foliage(v, blobs, a, b, seed=1, flowers=None):
    a, b = rgb(a), rgb(b)
    def c(x, y, z):
        n = h3(x // 2, y // 2, z // 2, seed)
        col = a * (1 - n)[:, None] + b * n[:, None]
        if flowers:
            m = h3(x // 2, y // 2, z // 2, seed + 9) > 0.9
            col[m] = rgb(flowers)
        return col
    for i, (x, y, z, r) in enumerate(blobs):
        def f(X, Y, Z, x=x, y=y, z=z, r=r):
            d = np.sqrt((X - x) ** 2 + (Y - y) ** 2 + ((Z - z) / 0.82) ** 2)
            bump = 1.6 * np.sin(X * 0.62 + i) * np.sin(Y * 0.58) + 1.5 * np.sin(Z * 0.7 + X * 0.3)
            return d < r + bump - 1.0
        v.shape(x - r - 3, x + r + 3, y - r - 3, y + r + 3, z - r - 3, z + r + 3, f, c)


def tree(name, trunk, a, b, blobs, W=76, H=100, tr=4, flowers=None, seed=1, lean=0):
    v = Vox(W, W, H)
    c = W / 2
    v.rod((c, c, 0), (c + lean, c, H * 0.52), tr, rough(trunk, 0.2, 2), r1=tr * 0.7)
    v.cyl(c, c, tr + 3, 0, 4, rough(trunk, 0.2, 2), r1=tr)
    for (x, y, z, r) in blobs[1:4]:
        v.rod((c + lean * 0.6, c, H * 0.34), (c + x, c + y, z - r * 0.4), 2.2, trunk, r1=1.3)
    foliage(v, [(c + x, c + y, z, r) for x, y, z, r in blobs], a, b, seed, flowers)
    return dict(name=name, v=v, foot=(c - 6, c + 6, c - 4, c + 6), sway=True)


def trees():
    big = [(0, 0, 62, 21), (-15, 5, 53, 15), (15, 3, 55, 16), (2, 11, 50, 15), (-6, -6, 70, 14), (9, -4, 69, 13)]
    small = [(0, 0, 44, 16), (-9, 3, 37, 11), (9, 4, 38, 11), (1, -3, 52, 10)]
    out = [
        tree("oak", "#6b4a36", "#4f8f45", "#77b552", big),
        tree("oak2", "#5d4234", "#3f7d4e", "#5fa363", big, seed=4),
        tree("maple", "#5a3b30", "#d9782f", "#f0a83c", big, seed=6),
        tree("cherry", "#5b3b3a", "#ef8fb0", "#ffc4d6", big, seed=3, lean=4),
        tree("cherry2", "#5b3b3a", "#e67ea4", "#ffb2cb", small, W=60, H=76, seed=5, lean=-3),
        tree("sapling", "#6b4a36", "#5b9a48", "#8cc45c", small, W=60, H=76, tr=3),
    ]
    v = Vox(56, 56, 104)  # a pine
    v.cyl(28, 28, 4, 0, 20, "#5a4032")
    for i, (z, r) in enumerate(((12, 25), (28, 21), (44, 17), (58, 13), (72, 9))):
        v.shape(0, 56, 0, 56, z, z + 26, lambda X, Y, Z, z=z, r=r: np.sqrt((X - 28) ** 2 + (Y - 28) ** 2) < (r * (1 - (Z - z) / 27) + 1.6 * np.sin(np.arctan2(Y - 28, X - 28) * 9 + i)), rough(["#2f6b52", "#37785a"][i % 2], 0.25, 2))
    out.append(dict(name="pine", v=v, foot=(22, 34, 24, 34), sway=True))
    v = Vox(90, 90, 100)  # a palm
    top = np.array([49.0, 45, 72])
    for i in range(12):
        t = i / 12
        v.cyl(43 + 6 * t * t, 45, 4 - t * 1.3, 6 * i, 6 * i + 6, ["#a57c52", "#8f6a45"][i % 2])
    for k in range(9):
        a = k * 2 * math.pi / 9 + 0.2
        p = top.copy()
        for j in range(9):
            t = j / 8
            q = top + np.array([math.cos(a) * 34 * t, math.sin(a) * 34 * t, 12 * t - 30 * t * t])
            v.rod(p, q, 3.4 * (1 - t) + 1.2, ["#3f9a5a", "#57b567"][(k + j) % 2]); p = q
    for a in range(3):
        v.ball(49 + 4 * math.cos(a * 2), 45 + 4 * math.sin(a * 2), 67, 3.2, c="#7a4c2c")
    out.append(dict(name="palm", v=v, foot=(38, 48, 41, 50), sway=True))
    v = Vox(34, 30, 86)  # bamboo
    for i in range(9):
        x, y, h = 6 + h3(i, 1, 0) * 22, 6 + h3(i, 2, 0) * 18, 52 + h3(i, 3, 0) * 30
        v.cyl(x, y, 1.6, 0, h, lambda X, Y, Z: np.where((Z % 9 == 0)[:, None], rgb("#4f7f3a"), rgb("#8fbf55")))
        for j in range(5):
            v.ball(x + (h3(i, j, 5) - 0.5) * 9, y + (h3(i, j, 6) - 0.5) * 6, h - j * 7, 4.4, 2.2, 1.6, "#6fae4a")
    out.append(dict(name="bamboo", v=v, foot=(4, 30, 8, 26), sway=True))
    for name, a, b, fl in (("bush", "#4c8a44", "#6eab50", None), ("bushpink", "#4c8a44", "#6eab50", "#ff8fb4"), ("bushgold", "#4a7f42", "#69a34d", "#ffd35c")):
        v = Vox(40, 30, 28)
        foliage(v, [(20, 15, 9, 11), (11, 16, 7, 8), (29, 16, 7, 8)], a, b, 7, fl)
        out.append(dict(name=name, v=v, foot=(5, 35, 8, 24)))
    v = Vox(44, 34, 24)
    for x, y, r, s in ((20, 16, 13, 1), (32, 21, 8, 2), (9, 22, 6, 3)):
        v.shape(x - r - 2, x + r + 2, y - r - 2, y + r + 2, 0, r + 4, lambda X, Y, Z, x=x, y=y, r=r, s=s: np.sqrt((X - x) ** 2 + (Y - y) ** 2 * 1.3 + (Z * 1.25) ** 2) < r + 1.4 * np.sin(X * 0.5 + s) * np.sin(Y * 0.6 + Z * 0.4), rough("#8d938f", 0.2, 3))
    out.append(dict(name="rock", v=v, foot=(5, 40, 8, 28)))
    return out


def frog():
    v = Vox(40, 34, 30)
    v.cyl(20, 19, 15, 0, 2, rough("#3f8f5a", 0.15, 3))
    g, l = "#63b84a", "#d8ecA0"
    v.ball(20, 17, 9, 9, 8, 7, g); v.ball(20, 22, 7, 7, 4.5, 5, l)
    for s in (-1, 1):
        v.ball(20 + s * 9, 17, 6, 4, 6, 4, "#4fa33c"); v.ball(20 + s * 8, 24, 3, 3, 2.5, 1.6, "#4fa33c")
        v.ball(20 + s * 5, 18, 16, 3.4, 3.4, 3.4, g); v.ball(20 + s * 5, 20.6, 16, 2, 1.6, 2.2, "#1a1e22"); v.box(20 + s * 5, 20 + s * 5 + 1, 21, 23, 17, 18, "#fff")
    v.box(15, 25, 24, 26, 9, 10, "#2f6b2a")
    return dict(name="frog", v=v, foot=None)


# ── The Yard ────────────────────────────────────────────────────────
Y, K = "#f5b921", "#2b2a2e"


def cat():
    b = Building(118, 66, 118, rough("#d9d5cb", 0.06, 5), margin=12, top=60, trim=K)
    v, m, f = b.v, b.m, b.f
    b.base(K, 8).parapet(Y, 4, 6)
    for z in (44, 72, 100):
        b.window(8, z, 102, 17, lit=True, bars=False, sill=False)
        for x in range(8, 110, 17):
            v.box(m + x, m + x + 2, f - 2, f + 1, z, z + 17, K)
    b.door(48, 26, 34, K, double=True)
    v.box(m + 38, m + 84, f, f + 11, 38, 41, Y)
    b.sign("OPERATOR", 61, 94, Y, K, None, 1, 4, K)
    b.window(8, 13, 30, 20, lit=True); b.window(84, 13, 26, 20)
    v.box(m, m + 118, f, f + 1, 8, 11, lambda x, y, z: np.where((((x + z) // 5) % 2 == 0)[:, None], rgb(Y), rgb(K)))
    ac(b, 12, 12); ac(b, 34, 12)
    for x, z in ((86, 44), (92, 52)):  # mast
        v.box(m + x, m + x + 1, 20, 21, 118, 118 + z, K)
    v.shape(m + 78, m + 100, 14, 30, 124, 142, lambda X, Yy, Z: ((X - m - 89) ** 2 + (Yy - 22) ** 2 + (Z - 134) ** 2 < 64) & (Yy > 20), "#eef0f2")
    b.lamp(42, 34, AMBER); b.lamp(80, 34, AMBER)
    return b.done("cat")


def crane():
    v = Vox(260, 46, 300)
    cx, cy = 74, 23
    def lat(x0, x1, y0, y1, z0, z1, ax):
        def f(X, Yy, Z):
            if ax == "z":
                e = ((X < x0 + 3) | (X > x1 - 3)) & ((Yy < y0 + 3) | (Yy > y1 - 3))
                t = (Z - z0) % 20
                g = (np.abs(t - (X - x0) * 20 / (x1 - x0)) < 1.6) | (np.abs(20 - t - (X - x0) * 20 / (x1 - x0)) < 1.6)
                return e | (g & ((Yy > y1 - 2) | (Yy < y0 + 2)))
            e = ((Z < z0 + 3) | (Z > z1 - 3)) & ((Yy < y0 + 2.5) | (Yy > y1 - 2.5))
            t = (X - x0) % 18
            g = (np.abs(t - (Z - z0) * 18 / (z1 - z0)) < 1.5) | (np.abs(18 - t - (Z - z0) * 18 / (z1 - z0)) < 1.5)
            return e | (g & (Yy > y1 - 2))
        v.shape(x0, x1, y0, y1, z0, z1, f, Y)
    v.box(cx - 22, cx + 22, 3, 43, 0, 8, rough("#a8a49b", 0.1, 3))
    lat(cx - 9, cx + 9, cy - 9, cy + 9, 8, 240, "z")
    v.box(cx - 13, cx + 13, cy - 12, cy + 12, 238, 246, K)
    v.box(cx + 4, cx + 22, cy + 2, cy + 18, 226, 246, "#f5f0e4"); v.box(cx + 7, cx + 20, cy + 17, cy + 19, 231, 243, GLASS2, (WARM, 9))
    lat(4, 256, cy - 7, cy + 7, 246, 260, "x")
    lat(cx - 6, cx + 6, cy - 6, cy + 6, 260, 290, "z")
    v.rod((cx, cy, 290), (190, cy, 260), 0.9, K); v.rod((cx, cy, 290), (14, cy, 260), 0.9, K)
    v.box(6, 32, cy - 9, cy + 9, 232, 248, rough("#8d8a84", 0.1, 3))
    v.rod((206, cy, 246), (206, cy, 150), 0.7, K); v.box(202, 211, cy - 4, cy + 4, 143, 150, Y)
    v.box(182, 230, cy - 5, cy + 5, 120, 126, "#b5523e"); v.rod((206, cy, 144), (184, cy, 126), 0.6, K); v.rod((206, cy, 144), (228, cy, 126), 0.6, K)
    v.ball(252, cy, 262, 2.5, c="#ff6b5a", glow=(RED, 15)); v.ball(cx, cy, 292, 2.5, c="#ff6b5a", glow=(RED, 15))
    return dict(name="crane", v=v, foot=(cx - 22, cx + 22, 3, 43))


def digger():
    v = Vox(130, 56, 84)
    for y in (4, 36):
        v.shape(18, 82, y, y + 15, 0, 17, lambda X, Yy, Z: (np.maximum(np.abs(X - 50) - 23, 0) ** 2 + (Z - 8.5) ** 2 < 72), lambda x, yy, z: np.where(((x % 6) < 2)[:, None], rgb("#17171a"), rgb("#3b3a40")))
        for x in (28, 43, 58, 72):
            v.shape(x - 5, x + 5, y + 14, y + 16, 3, 14, lambda X, Yy, Z, x=x: (X - x) ** 2 + (Z - 8.5) ** 2 < 18, "#66656c")
    v.box(24, 78, 14, 42, 14, 20, K)
    v.box(14, 74, 7, 49, 20, 38, Y); v.box(12, 30, 7, 49, 22, 44, Y); v.box(14, 40, 48, 50, 24, 34, K)
    v.box(46, 76, 26, 50, 38, 64, Y); v.box(49, 74, 49, 51, 41, 61, GLASS2, (WARM, 7)); v.box(44, 78, 24, 52, 64, 67, "#f7f0dc")
    v.box(20, 34, 14, 30, 38, 46, K)
    v.rod((72, 18, 32), (104, 18, 74), 5, Y, r1=4); v.rod((104, 18, 74), (120, 18, 40), 4, Y, r1=3); v.rod((84, 18, 34), (100, 18, 62), 2, "#c9ccd0")
    v.shape(104, 130, 8, 28, 16, 44, lambda X, Yy, Z: ((X - 116) ** 2 + (Z - 30) ** 2 < 150) & ~(((X - 113) ** 2 + (Z - 33) ** 2 < 100) & (Yy > 10) & (Yy < 26)), "#4b4a50")
    return dict(name="digger", v=v, foot=(14, 122, 8, 52))


def container(i):
    c = ["#c94f3d", "#3d7ea6", "#4a9a6a", "#e0a234"][i]
    v = Vox(100, 42, 44)
    r = rgb(c)
    v.box(2, 98, 2, 40, 0, 40, lambda x, y, z: r * np.where((x // 3) % 2 == 0, 1.0, 0.8)[:, None])
    for x in (2, 95):
        v.box(x, x + 3, 38, 41, 0, 41, mix(c, "#000", 0.25))
    v.box(2, 98, 38, 41, 37, 41, mix(c, "#000", 0.2)); v.box(2, 98, 38, 41, 0, 3, mix(c, "#000", 0.2))
    return dict(name=f"container{i}", v=v, foot=(2, 98, 4, 40))


def yard_bits():
    out = []
    v = Vox(16, 16, 20); v.box(2, 14, 2, 14, 0, 2, "#d95a26"); v.cyl(8, 8, 5, 2, 17, lambda x, y, z: np.where(((z > 6) & (z < 11))[:, None], rgb("#fff4e4"), rgb("#f26b2d")), r1=1.4)
    out.append(dict(name="cone", v=v, foot=(3, 13, 4, 13)))
    v = Vox(62, 12, 30)
    for x in (6, 52): v.box(x, x + 4, 4, 8, 0, 26, "#d8d3c8"); v.box(x - 3, x + 7, 1, 11, 0, 3, K); v.ball(x + 2, 6, 28, 2.6, c="#ffc04a", glow=(AMBER, 15))
    v.box(1, 61, 6, 9, 13, 22, lambda x, y, z: np.where((((x + z) // 7) % 2 == 0)[:, None], rgb("#fff4e4"), rgb("#e8542c")))
    out.append(dict(name="barrier", v=v, foot=(2, 60, 3, 10), light=(28, AMBER, 46, 0.5)))
    v = Vox(74, 40, 34)
    for x, z in ((13, 9), (33, 9), (53, 9), (23, 24), (43, 24)):
        v.shape(x - 10, x + 10, 2, 38, z - 10, z + 10, lambda X, Yy, Z, x=x, z=z: ((X - x) ** 2 + (Z - z) ** 2 < 90) & ((X - x) ** 2 + (Z - z) ** 2 > 40), rough("#a9a59c", 0.12, 3))
    out.append(dict(name="pipes", v=v, foot=(3, 66, 4, 38)))
    v = Vox(80, 62, 36)
    v.shape(0, 80, 0, 62, 0, 36, lambda X, Yy, Z: Z < 30 * np.clip(1 - np.sqrt(((X - 40) / 38) ** 2 + ((Yy - 31) / 29) ** 2), 0, 1) ** 0.85 + 1.6 * np.sin(X * 0.4) * np.sin(Yy * 0.5), rough("#b98a55", 0.2, 2))
    out.append(dict(name="dirt", v=v, foot=(10, 70, 14, 54)))
    v = Vox(56, 36, 26)
    for z in range(3):
        for i in range(4 - z): v.box(4 + i * 12 + z * 6, 15 + i * 12 + z * 6, 4, 32, z * 8, z * 8 + 7, brick("#b5614a", bw=6))
    out.append(dict(name="bricks", v=v, foot=(4, 52, 6, 32)))
    return out


# ── Sports Quarter ──────────────────────────────────────────────────
def pavilion():
    b = Building(180, 62, 58, rough("#f5efe0", 0.05, 4), roof="#7d8a86", margin=12, top=70, trim="#2f6b52")
    v, m, f = b.v, b.m, b.f
    b.base("#2f6b52", 8)
    for x in range(8, 172, 23):
        if not 70 < x < 100: b.window(x, 14, 14, 18, lit=True)
    b.door(78, 26, 34, "#2f6b52", double=True)
    v.box(m - 4, m + 184, f - 2, f + 14, 42, 45, "#fffaf0")
    for x in range(0, 181, 30): v.box(m + x - 1, m + x + 2, f + 10, f + 13, 0, 42, "#fffaf0")
    for x in range(-3, 184, 6): v.box(m + x, m + x + 1, f + 12, f + 13, 45, 54, "#2f6b52")
    v.box(m - 4, m + 184, f + 12, f + 13, 53, 55, "#2f6b52")
    v.box(m + 6, m + 174, 8, f - 4, 58, 82, rough("#f5efe0", 0.05, 4))
    b.f = f - 4
    for x in range(12, 166, 20): b.window(x, 62, 13, 14, lit=True)
    b.f = f
    v.prism(m - 4, m + 184, 0, f + 4, 82, 108, "x", tiles("#b3513f"))
    v.box(m + 72, m + 108, 20, f - 8, 88, 118, rough("#f5efe0", 0.05, 4)); v.prism(m + 67, m + 113, 16, f - 2, 118, 128, "y", tiles("#b3513f"))
    v.shape(m + 78, m + 102, f - 8, f - 6, 94, 118, lambda X, Yy, Z: (X - m - 90) ** 2 + (Z - 106) ** 2 < 90, "#fff6d8", (WARM, 12))
    b.sign("CRICKET", 91, 42, "#2f6b52", "#fff6dc", (WARM, 9))
    r = b.done("pavilion"); r["foot"] = (m - 2, m + 182, 2, f + 2)
    return r


def gym():
    b = Building(140, 74, 84, brick("#7b3b35"), roof="#4b464c", margin=12, top=80, trim="#2a2327")
    v, m, f = b.v, b.m, b.f
    b.base("#2a2327", 8).parapet("#5c2d2a", 4, 6).band(50, "#2a2327", 2)
    for x in (8, 100):
        b.window(x, 14, 32, 24, lit=True); b.window(x, 58, 32, 17)
    b.window(56, 58, 28, 17)
    b.door(56, 28, 36, "#3a3035", double=True)
    b.sign("TYSON", 70, 51, "#1f1a1d", "#ff5d4a", (RED, 14), 1, 5)
    # a pair of gloves on the roof
    for s, x in ((-1, 52), (1, 90)):
        X, H = m + x, 90
        v.box(X - 1, X + 1, 40, 42, 84, 92, "#222")
        v.ball(X, 41, 112, 14, 12, 16, "#d8372c"); v.ball(X - s * 12, 44, 106, 6, 7, 10, "#c42e25"); v.box(X - 9, X + 9, 32, 50, 90, 99, "#f6efe2"); v.box(X - 10, X + 10, 31, 51, 97, 100, "#d8372c")
    v.cyl(m + 14, 20, 7, 84, 140, brick("#8a4a40", bw=5)); v.cyl(m + 14, 20, 8, 136, 141, "#2a2327")
    b.lamp(50, 38, RED); b.lamp(88, 38, RED)
    return b.done("gym")


def ring():
    v = Vox(124, 104, 60)
    v.box(8, 116, 8, 98, 0, 14, stripes("#23202a", "#2c2834", 9)); v.box(6, 118, 6, 100, 14, 17, rough("#e9e2d3", 0.05, 4)); v.box(6, 118, 99, 101, 9, 16, "#d8372c")
    v.shape(40, 84, 30, 76, 16, 17, lambda X, Yy, Z: (X - 62) ** 2 + (Yy - 53) ** 2 < 420, "#d8372c")
    for x in (10, 111):
        for y in (10, 93): v.box(x, x + 4, y, y + 4, 17, 48, "#d8372c" if x < 50 else "#2f6fc4"); v.ball(x + 2, y + 2, 49, 3, c="#f2c14e")
    for z, c in ((26, "#fff"), (35, "#d8372c"), (44, "#fff")):
        for y in (11, 95): v.box(12, 113, y, y + 1.4, z, z + 1.4, c)
        for x in (11, 112): v.box(x, x + 1.4, 12, 95, z, z + 1.4, c)
    return dict(name="ring", v=v, foot=(8, 116, 10, 98))


def sports_bits():
    out = []
    v = Vox(66, 26, 190)
    v.rod((26, 13, 0), (30, 13, 160), 3.4, "#c9d0d4", r1=2.2); v.rod((40, 13, 0), (36, 13, 160), 3.4, "#c9d0d4", r1=2.2)
    for z in range(16, 150, 22): v.rod((27, 13, z), (38, 13, z + 14), 1, "#aab2b7")
    v.box(4, 62, 9, 15, 152, 184, "#3c444a")
    for i in range(5):
        for j in range(3): v.ball(10.5 + i * 11, 16, 158 + j * 10, 4, 2, 4, "#fffbe8", (WHITE, 15))
    out.append(dict(name="floodlight", v=v, foot=(22, 44, 8, 18), light=(120, WHITE, 230, 0.9, 40)))
    v = Vox(110, 20, 84)
    for x in (12, 92): v.box(x, x + 6, 8, 14, 0, 30, "#4a3b33")
    v.box(4, 106, 6, 14, 26, 78, "#20382f"); v.box(2, 108, 6, 16, 76, 80, "#f5efe0"); v.box(2, 108, 6, 16, 24, 28, "#f5efe0")
    letters(v, "DESIGN", 55, 14, 71, "#ffe7a6", (AMBER, 10)); letters(v, "PREMIER", 55, 14, 60, "#ffe7a6", (AMBER, 10)); letters(v, "LEAGUE", 55, 14, 49, "#ffe7a6", (AMBER, 10))
    for i in range(5): v.ball(25 + i * 15, 15, 36, 3.4, 1.5, 3.4, ["#d8372c", "#fff6dc"][i % 2], (AMBER, 8))
    out.append(dict(name="scoreboard", v=v, foot=(8, 102, 6, 16)))
    v = Vox(16, 8, 26)
    for x in (3, 7, 11): v.cyl(x + 0.5, 4, 1.3, 0, 21, "#f2d49a")
    v.box(3, 13, 3, 5, 21, 23, "#f2d49a")
    out.append(dict(name="stumps", v=v, foot=(3, 13, 2, 6)))
    v = Vox(120, 54, 46)  # terraces
    for i in range(4): v.box(3, 117, 4 + i * 0, 52 - i * 12, 0, 10 + i * 9, rough("#b9b4a8", 0.08, 3)); v.box(5, 115, 44 - i * 12, 50 - i * 12, 10 + i * 9, 13 + i * 9, stripes("#e2573d", "#f3b33f", 12) if i % 2 else stripes("#3f8f6f", "#f3efe2", 12))
    out.append(dict(name="stand", v=v, foot=(3, 117, 4, 52)))
    return out


# ── Fountain Square and street furniture ────────────────────────────
def fountain():
    v = Vox(150, 126, 84)
    cx, cy = 75, 63
    s = rough("#d8cfbd", 0.08, 3)
    e = lambda r, k=0.82: (lambda X, Yy, Z: (X - cx) ** 2 + ((Yy - cy) / k) ** 2 < r * r)
    v.shape(0, 150, 0, 126, 0, 4, e(73), s); v.shape(0, 150, 0, 126, 4, 15, e(64), s); v.shape(0, 150, 0, 126, 12, 17, e(66), "#efe7d6")
    v.shape(0, 150, 0, 126, 11, 17, e(56), only="cut"); v.shape(0, 150, 0, 126, 9, 12, e(56), rough("#54b4d0", 0.18, 3), (CYAN, 4))
    v.cyl(cx, cy, 12, 9, 28, s, r1=7); v.cyl(cx, cy, 28, 28, 34, "#efe7d6"); v.cyl(cx, cy, 24, 32, 35, only="cut"); v.cyl(cx, cy, 24, 31, 33, "#66c3dc", (CYAN, 5))
    v.cyl(cx, cy, 6, 32, 52, s); v.cyl(cx, cy, 15, 52, 57, "#efe7d6"); v.cyl(cx, cy, 11, 56, 58, "#7fd2e6", (CYAN, 6)); v.cyl(cx, cy, 3, 57, 66, "#f0c35a"); v.ball(cx, cy, 69, 5, c="#ffd977", glow=(AMBER, 8))
    return dict(name="fountain", v=v, foot=(6, 144, 8, 118), light=(30, CYAN, 120, 0.55))


def street():
    out = []
    v = Vox(22, 16, 74); m = "#2f3a3c"
    v.cyl(11, 8, 5, 0, 4, m); v.cyl(11, 8, 3, 4, 10, m); v.cyl(11, 8, 1.7, 10, 54, m); v.cyl(11, 8, 4, 52, 55, m)
    v.shape(3, 19, 0, 16, 55, 68, lambda X, Yy, Z: np.maximum(np.abs(X - 11), np.abs(Yy - 8)) < 3.6 + (Z - 55) * 0.18, "#fff1c2", (WARM, 15))
    v.cyl(11, 8, 7, 67, 72, m, r1=2); v.ball(11, 8, 72, 1.6, c=m)
    out.append(dict(name="lamp", v=v, foot=(7, 15, 5, 11), light=(60, WARM, 118, 1.0)))
    v = Vox(40, 18, 82); m = "#37364a"
    v.cyl(9, 9, 2.4, 0, 74, m); v.cyl(9, 9, 4, 0, 5, m); v.box(8, 34, 8, 11, 72, 75, m); v.box(20, 37, 6, 13, 68, 72, "#f4f6ff", (WHITE, 15))
    out.append(dict(name="lampmodern", v=v, foot=(6, 13, 6, 12), light=(66, WHITE, 124, 0.9, 0, 20)))
    v = Vox(20, 14, 84)
    v.cyl(10, 7, 1.7, 0, 80, "#5a4438"); v.ball(10, 7, 80, 2.4, c="#f0c35a")
    out.append(dict(name="pole", v=v, foot=(7, 13, 4, 10)))
    v = Vox(44, 20, 24)
    for x in (4, 36): v.box(x, x + 4, 4, 16, 0, 10, "#33383c"); v.box(x, x + 4, 4, 6, 8, 23, "#33383c")
    for y in (7, 11, 15): v.box(1, 43, y - 1, y + 2, 9, 11, planks("#b57a4c", 30))
    for z in (14, 19): v.box(1, 43, 3, 5, z, z + 3, "#b57a4c")
    out.append(dict(name="bench", v=v, foot=(1, 43, 3, 17)))
    v = Vox(16, 16, 24); v.cyl(8, 8, 6, 0, 17, stripes("#3f6257", "#365549", 2)); v.cyl(8, 8, 7, 17, 20, "#28403a"); v.cyl(8, 8, 4, 19, 21, "#141a1a")
    out.append(dict(name="bin", v=v, foot=(3, 13, 4, 13)))
    v = Vox(16, 16, 24); v.cyl(8, 8, 5.5, 0, 3, "#c93a2e"); v.cyl(8, 8, 4, 3, 15, "#e24a3a"); v.ball(8, 8, 15, 4.6, c="#e24a3a"); v.cyl(8, 8, 1.6, 18, 21, "#f2c14e"); v.box(2, 14, 7, 10, 9, 12, "#f2c14e")
    out.append(dict(name="hydrant", v=v, foot=(3, 13, 4, 12)))
    v = Vox(20, 18, 34); v.box(8, 12, 7, 11, 0, 14, "#33383c"); v.box(3, 17, 4, 15, 14, 25, "#2f6fc4"); v.shape(3, 17, 4, 15, 25, 32, lambda X, Yy, Z: (X - 10) ** 2 + (Z - 25) ** 2 < 49, "#2f6fc4"); v.box(6, 14, 15, 16, 24, 26, "#13263f"); v.box(7, 13, 15, 16, 17, 21, "#fff")
    out.append(dict(name="mailbox", v=v, foot=(3, 17, 5, 15)))
    v = Vox(30, 24, 50); v.box(2, 28, 3, 21, 0, 48, "#d63f4f"); v.box(5, 20, 21, 22, 16, 44, "#bdeaff", (CYAN, 13))
    for i in range(3):
        for j in range(3): v.box(6 + i * 5, 9 + i * 5, 21, 23, 19 + j * 9, 25 + j * 9, ["#f2b134", "#5cc26a", "#f3f3f3", "#e8577a"][(i + j * 2) % 4], (WHITE, 7))
    v.box(22, 26, 21, 22, 26, 38, "#7d1f2b"); v.box(5, 20, 21, 22, 6, 12, "#3a1016")
    out.append(dict(name="vending", v=v, foot=(2, 28, 4, 21), light=(26, CYAN, 62, 0.6)))
    v = Vox(52, 24, 24); v.box(2, 50, 3, 21, 0, 11, rough("#c4b8a2", 0.08, 3)); v.box(5, 47, 6, 18, 10, 12, "#5c4433")
    foliage(v, [(13, 12, 13, 7), (26, 12, 14, 8), (39, 12, 13, 7)], "#4f8f45", "#72b050", 3, "#ff9d5c")
    out.append(dict(name="planter", v=v, foot=(2, 50, 4, 21)))
    v = Vox(100, 40, 62)  # bus shelter
    for x in (6, 90): v.box(x, x + 3, 6, 9, 0, 50, "#3b4653"); v.box(x, x + 3, 30, 33, 0, 50, "#3b4653")
    v.box(6, 93, 6, 8, 8, 46, "#8fb8cf"); v.box(2, 98, 3, 36, 50, 54, "#2f7dd1"); v.box(24, 74, 12, 22, 10, 13, "#b57a4c"); v.box(28, 31, 13, 20, 0, 10, "#3b4653"); v.box(68, 71, 13, 20, 0, 10, "#3b4653")
    v.box(78, 90, 9, 11, 14, 42, "#fff4cf", (WARM, 12))
    out.append(dict(name="shelter", v=v, foot=(4, 95, 5, 24), light=(40, WARM, 60, 0.6)))
    v = Vox(70, 14, 66)  # signpost
    v.cyl(35, 7, 2.2, 0, 62, "#5a4438"); v.ball(35, 7, 62, 3.4, c="#f0c35a")
    for z, s, c in ((48, 1, "#d9583f"), (38, -1, "#2f8f6f"), (28, 1, "#3f6fc4")):
        v.shape(35 - 26, 35 + 26, 9, 11, z, z + 8, lambda X, Yy, Z, s=s, z=z: (s * (X - 35) > -7) & (s * (X - 35) < 24 - np.abs(Z - z - 4) * 1.3), c)
        v.box(35 + (0 if s > 0 else -16), 35 + (16 if s > 0 else 0), 11, 12, z + 3, z + 5, "#fff6e4")
    out.append(dict(name="signpost", v=v, foot=(31, 39, 4, 11)))
    v = Vox(64, 50, 74)  # kiosk
    v.box(8, 56, 10, 40, 0, 44, planks("#d99a4e", 6, True)); v.box(12, 52, 38, 41, 20, 40, only="cut"); v.box(12, 52, 32, 34, 20, 40, "#ffe7ae", (WARM, 13)); v.box(8, 56, 38, 45, 18, 21, "#fff3dd")
    v.shape(2, 62, 4, 50, 44, 62, lambda X, Yy, Z: (np.abs(X - 32) / 30 + (Z - 44) / 26 < 1) & (np.abs(Yy - 27) / 23 + (Z - 44) / 26 < 1), stripes("#2f8f8a", "#fff3dd", 7)); v.ball(32, 27, 63, 3, c="#f0c35a")
    for i in range(5): v.ball(17 + i * 7.5, 42, 23, 2.6, c=["#e8577a", "#f2b134", "#7fc45c"][i % 3])
    out.append(dict(name="kiosk", v=v, foot=(8, 56, 10, 42), light=(30, WARM, 70, 0.7)))
    v = Vox(16, 12, 14)  # tape
    v.box(1, 15, 5, 8, 1, 11, "#ffd257", (AMBER, 9)); v.box(3, 13, 8, 9, 5, 9, "#2b2836")
    for x in (5, 10): v.box(x, x + 2, 9, 10, 6, 8, "#fff")
    out.append(dict(name="tape", v=v, foot=None))
    return out


# ── Festival Grounds ────────────────────────────────────────────────
def yantra():
    v = Vox(196, 120, 190)
    cx, cy = 98, 60
    a, b = "#e8472f", "#ffd9a0"
    sg = lambda A, B, n: (lambda x, y, z: np.where((np.floor((np.arctan2(y - cy, x - cx) / math.pi + 1) * n) % 2 == 0)[:, None], rgb(A), rgb(B)))
    v.cyl(cx, cy + 0, 1, 0, 1, a)
    e = lambda r0, r1, z0, z1: (lambda X, Yy, Z: (X - cx) ** 2 + ((Yy - cy) / 0.64) ** 2 < (r0 + (r1 - r0) * ((Z - z0) / (z1 - z0)) ** 0.62) ** 2)
    v.shape(0, 196, 0, 120, 0, 46, e(82, 82, 0, 46), sg(a, b, 11))
    v.shape(0, 196, 0, 120, 46, 106, e(94, 20, 46, 106), sg("#6d35c9", "#ffb531", 11))
    v.shape(0, 196, 0, 120, 41, 47, e(94, 94, 41, 47), sg("#ffb531", "#6d35c9", 22))
    v.shape(0, 196, 0, 120, 106, 124, e(24, 22, 106, 124), sg(a, b, 9))
    v.shape(0, 196, 0, 120, 124, 152, e(30, 2, 124, 152), sg("#6d35c9", "#ffb531", 9))
    v.cyl(cx, cy, 1.4, 150, 178, "#f0c35a"); v.shape(cx, cx + 26, cy - 1, cy + 1, 162, 176, lambda X, Yy, Z: np.abs(Z - 169) < 7 * (1 - (X - cx) / 26), "#e8472f")
    for i in range(23):
        t = math.pi * (0.04 + 0.92 * i / 22)
        v.ball(cx + 94 * math.cos(t), cy + 60 * math.sin(t), 42, 2.6, c="#fff0b8", glow=([AMBER, PINK, CYAN][i % 3], 15))
    fy = cy + 52
    v.shape(cx - 22, cx + 22, fy - 14, fy + 3, 0, 40, lambda X, Yy, Z: np.abs(X - cx) < 20 - np.maximum(Z - 22, 0) * 0.9, "#3a1750")
    v.shape(cx - 14, cx + 14, fy - 14, fy + 4, 0, 34, lambda X, Yy, Z: np.abs(X - cx) < 13 - np.maximum(Z - 20, 0) * 0.8, "#ffcf7a", (AMBER, 13))
    v.box(cx - 32, cx + 32, fy + 2, fy + 6, 46, 61, "#3a1750"); v.box(cx - 34, cx + 34, fy + 1, fy + 5, 44, 63, "#ffb531")
    letters(v, "YANTRA", cx, fy + 6, 56, "#fff2c8", (AMBER, 14))
    return dict(name="yantra", v=v, foot=(cx - 80, cx + 80, 14, cy + 50), door=cx)


CZ, R = 116, 84  # the wheel's hub height and size


def wheel(part):
    """back legs, the turning rim, and front legs: the game spins the middle one"""
    cx, cz = 100, CZ
    if part == "rim":
        v = Vox(2 * R + 12, 8, 2 * R + 12)
        cx = cz = R + 6
        for r, t, c in ((R, 2.4, "#ff5f7e"), (R * 0.55, 1.5, "#ffb531")):
            v.shape(0, v.w, 2, 5, 0, v.h, lambda X, Yy, Z: np.abs(np.hypot(X - cx, Z - cz) - r) < t, c)
        for i in range(12):
            c, s = math.cos(i * math.pi / 6), math.sin(i * math.pi / 6)
            v.rod((cx, 3.5, cz), (cx + R * c, 3.5, cz + R * s), 1.2, "#f3efe6")
            v.ball(cx + R * c, 5, cz + R * s, 2.6, c="#fff0b8", glow=(PINK, 15)); v.ball(cx + R * 0.55 * c, 5, cz + R * 0.55 * s, 1.8, c="#fff0b8", glow=(AMBER, 14))
        return dict(name="wheelrim", v=v, foot=None, ref=(cx, 5))
    v = Vox(200, 44, 150)
    y = 6 if part == "stand" else 36
    if part == "stand": v.box(cx - 56, cx + 56, 3, 42, 0, 6, rough("#7d6a9a", 0.08, 3))
    for s in (-1, 1): v.rod((cx, y, cz), (cx + s * 46, y, 3), 3.4, "#f3efe6")
    if part == "front":
        v.shape(cx - 12, cx + 12, 30, 40, cz - 12, cz + 12, lambda X, Yy, Z: (X - cx) ** 2 + (Z - cz) ** 2 < 110, "#8a63d2"); v.shape(cx - 8, cx + 8, 39, 42, cz - 8, cz + 8, lambda X, Yy, Z: (X - cx) ** 2 + (Z - cz) ** 2 < 40, "#fff0b8", (AMBER, 15))
    return dict(name="wheel" + part, v=v, foot=(cx - 56, cx + 56, 4, 42))


def gondola(i):
    v = Vox(22, 18, 24)
    c = ["#ffb531", "#4fc3c8", "#e8577a", "#8a63d2"][i]
    v.box(3, 19, 2, 16, 0, 9, c); v.box(2, 20, 1, 17, 15, 18, c); v.box(10, 12, 8, 10, 8, 23, "#5a4438"); v.box(4, 18, 15, 16, 9, 15, "#ffe9b0", (AMBER, 9))
    return dict(name=f"gondola{i}", v=v, foot=None, ref=(11, 16))


def stall(i):
    a = ["#e8577a", "#2f9e9a", "#f2a03a"][i]
    v = Vox(70, 50, 66)
    v.box(8, 62, 26, 40, 0, 20, planks("#a8744c", 5, True)); v.box(6, 64, 24, 43, 20, 23, "#e9cfa4")
    for x in (8, 59):
        for y in (8, 38): v.box(x, x + 3, y, y + 3, 0, 48, "#6b4a36")
    v.box(8, 62, 8, 10, 0, 46, planks("#8a5d3e", 5, True)); v.box(14, 56, 10, 11, 26, 44, "#ffe2a0", (WARM, 9))
    v.shape(2, 68, 2, 50, 44, 64, lambda X, Yy, Z: np.abs(Z - 60 + np.abs(Yy - 18) * 0.42) < 1.6, stripes(a, "#fff3dd", 8))
    v.shape(2, 68, 48, 50, 40, 48, lambda X, Yy, Z: Z > 43 + 1.8 * np.cos(X * 0.785), stripes(a, "#fff3dd", 8))
    for k in range(6):
        c = [["#fff", "#ff9ec0", "#ffd257"], ["#7fd0e0", "#fff", "#5cc26a"], ["#e8472f", "#ffd257", "#7a4bd0"]][i][k % 3]
        v.ball(15 + k * 8, 34, 26, 3, c=c)
    for k in range(5): v.ball(12 + k * 11.5, 47, 41, 1.7, c="#fff0b8", glow=([AMBER, PINK, CYAN][k % 3], 15))
    return dict(name=f"stall{i}", v=v, foot=(7, 63, 8, 43), light=(34, AMBER, 84, 0.8))


def stage():
    v = Vox(176, 76, 116)
    v.box(8, 168, 10, 66, 0, 14, planks("#59406e", 7, True)); v.box(6, 170, 8, 68, 13, 16, planks("#8b6a4e", 6))
    for x in (12, 158): v.box(x, x + 6, 12, 18, 16, 104, "#3b3650"); v.box(x, x + 6, 56, 62, 16, 104, "#3b3650")
    v.box(14, 162, 12, 14, 16, 92, lambda x, y, z: np.where((np.hypot(x - 88, z - 50) // 8 % 2 == 0)[:, None], rgb("#4a2a80"), rgb("#e8577a")), (PINK, 5))
    v.box(6, 170, 8, 66, 98, 106, "#3b3650")
    for i in range(7): v.ball(28 + i * 20, 62, 94, 4.4, 4, 5, "#fff", ([CYAN, PINK, AMBER][i % 3], 15))
    for x in (18, 138): v.box(x, x + 20, 48, 62, 16, 50, "#1d1a26"); v.shape(x, x + 20, 61, 63, 16, 50, lambda X, Yy, Z, x=x: ((X - x - 10) ** 2 + (Z - 26) ** 2 < 52) | ((X - x - 10) ** 2 + (Z - 41) ** 2 < 22), "#5a5668")
    v.box(80, 82, 48, 50, 16, 38, "#d0d3da"); v.ball(81, 50, 39, 2.4, c="#2a2a30")
    return dict(name="stage", v=v, foot=(6, 170, 8, 68), light=(60, PINK, 170, 0.9))


# ── Neon Row ────────────────────────────────────────────────────────
def arcade(name, label, wall, a, b, deco):
    b1 = Building(126, 68, 96, brick(wall, 0.8), roof="#2c2838", margin=12, top=64, trim="#17131f")
    v, m, f = b1.v, b1.m, b1.f
    A, ac_ = a
    b1.base("#17131f", 7).parapet("#1d1828", 4, 6)
    for x in (7, 87):
        b1.window(x, 12, 32, 26, lit=True, col=ac_, sill=False)
        for k in range(2): v.box(m + x + 4 + k * 14, m + x + 14 + k * 14, f - 3, f - 1, 12, 32, "#17131f"); v.box(m + x + 5 + k * 14, m + x + 13 + k * 14, f - 2, f, 20, 29, A, (ac_, 15))
    b1.door(49, 28, 36, "#17131f", double=True, col=ac_)
    v.box(m + 2, m + 124, f, f + 12, 41, 45, "#1d1828")
    for i in range(20): v.ball(m + 5 + i * 6.1, f + 12, 43, 1.7, c="#fff", glow=((ac_ if i % 2 else b), 15))
    v.box(m + 6, m + 120, f, f + 3, 50, 78, "#120e1a")
    for z in (49, 78): v.box(m + 5, m + 121, f + 1, f + 4, z, z + 1.6, A, (ac_, 15))
    for x in (5, 120): v.box(m + x, m + x + 1.6, f + 1, f + 4, 49, 79, A, (ac_, 15))
    letters(v, label, m + 63, f + 3, 69, "#fff", (ac_, 15), 2 if len(label) < 8 else 1)
    deco(v, m, f)
    ac(b1, 96, 14, "#4b4658")
    r = b1.done(name); r["neon"] = ac_
    return r


def arcades():
    def web(v, m, f):
        cx, cz, y = m + 63, 126, 40
        v.box(cx - 2, cx + 2, y - 2, y, 96, 106, "#333")
        v.shape(cx - 30, cx + 30, y, y + 3, 98, 156, lambda X, Yy, Z: (np.abs((np.hypot(X - cx, Z - cz) + 2.4 * np.cos(np.arctan2(Z - cz, X - cx) * 8)) % 9 - 4) < 0.9) & (np.hypot(X - cx, Z - cz) < 29) | ((np.abs(np.sin(np.arctan2(Z - cz, X - cx) * 4)) * np.hypot(X - cx, Z - cz) < 2.4) & (np.hypot(X - cx, Z - cz) < 30)), "#b7ffd0", (GREEN, 15))
    def bricks(v, m, f):
        cs = [("#ff5a6e", RED), ("#ffae45", AMBER), ("#6fe6ff", CYAN), ("#b58bff", VIOLET)]
        for r in range(4):
            for i in range(5 - (r == 3)):
                if (r, i) in ((3, 2), (2, 4)): continue
                x = m + 22 + i * 17 + (r % 2) * 5
                v.box(x, x + 15, 36, 43, 100 + r * 11, 109 + r * 11, cs[r][0], (cs[r][1], 12))
        v.ball(m + 104, 40, 128, 4.4, c="#fff", glow=(WHITE, 15))
    def rocket(v, m, f):
        cx = m + 63
        v.box(cx - 2, cx + 2, 38, 41, 96, 104, "#333")
        v.shape(cx - 14, cx + 14, 28, 52, 104, 158, lambda X, Yy, Z: np.hypot(X - cx, Yy - 40) < 11 * np.sqrt(np.clip((158 - Z) / 40, 0, 1)), "#f3efff", (VIOLET, 6))
        for s in (-1, 1): v.shape(cx - 26, cx + 26, 37, 44, 102, 128, lambda X, Yy, Z, s=s: (s * (X - cx) > 8) & (s * (X - cx) < 24 - (Z - 102) * 0.6), "#ff6ad5", (PINK, 13))
        v.shape(cx - 6, cx + 6, 47, 53, 128, 142, lambda X, Yy, Z: (X - cx) ** 2 + (Z - 135) ** 2 < 22, "#9ff0ff", (CYAN, 15)); v.cyl(cx, 40, 6, 96, 104, "#ffcf6a", (AMBER, 15))
    return [
        arcade("webline", "WEBLINE", "#3b4a52", ("#6dffa0", GREEN), CYAN, web),
        arcade("brickfall", "BRICKFALL", "#5b3a48", ("#ffb04a", AMBER), RED, bricks),
        arcade("skyward", "SKYWARD", "#403a63", ("#c48bff", VIOLET), PINK, rocket),
    ]


def ramen():
    b = Building(84, 52, 56, planks("#5a3a30", 7), roof="#3a2c2c", trim="#2a1d1c", top=50)
    v, m, f = b.v, b.m, b.f
    b.window(6, 16, 46, 22, lit=True); b.door(58, 18, 32, "#8a2f2a")
    curved_roof(v, m + 42, 30, 50, 36, 56, 20, tiles("#8a2f2a", 5, 3), 4)
    for i in range(4): v.box(m + 8 + i * 11, m + 17 + i * 11, f + 2, f + 3, 30, 42, "#d8372c" if i % 2 else "#fff3dd")
    for x in (4, 54, 80): v.ball(m + x, f + 6, 40, 4.6, 4.6, 6, "#ff6a4a", (RED, 14))
    v.box(m + 6, m + 52, f, f + 8, 13, 16, "#a8744c")
    for x in (12, 28, 44): v.cyl(m + x, f + 11, 3, 0, 8, "#d8372c")
    b.sign("RAMEN", 42, 52, "#1d1414", "#ffd27a", (AMBER, 13))
    return b.done("ramen")


def noodle_tower():
    b = Building(92, 60, 150, rough("#4a4560", 0.06, 5), roof="#2c2838", trim="#26223a", top=46)
    v, m, f = b.v, b.m, b.f
    b.base("#1d1828", 8).parapet("#26223a", 4, 6)
    b.grid(8, 48, 4, 4, 14, 14, 21, 24, sill=False)
    b.window(6, 12, 50, 22, lit=True, col=PINK); b.door(64, 18, 32, "#26223a")
    b.awning(4, 60, 42, "#7a4bd0", "#ff7ec4", 8)
    v.box(m + 88, m + 98, f - 4, f + 2, 56, 138, "#17131f"); v.box(m + 87, m + 99, f - 3, f + 1, 55, 139, "#ff6ad5", (PINK, 13))
    for i, ch in enumerate("PLAY"): letters(v, ch, m + 93, f + 2, 130 - i * 18, "#fff", (PINK, 15))
    tank(b, 26, 22); ac(b, 56, 14, "#4b4658")
    return b.done("neonflat")


# ── Downtown ────────────────────────────────────────────────────────
def tower(i):
    if i == 0:  # Swingline
        b = Building(112, 80, 236, rough("#8fa6b8", 0.05, 4), roof="#5a6470", trim="#dfe8ee", top=78, margin=11)
        v, m, f = b.v, b.m, b.f
        b.base("#46525e", 9)
        for x in range(0, 113, 16): v.box(m + x - 1, m + x + 2, f, f + 2, 9, 236, "#c3d2dc")
        for z in range(52, 222, 21):
            for x in range(3, 108, 16): b.window(x, z, 11, 14, sill=False, frame="#6c8496")
        b.parapet("#dfe8ee", 5, 7)
        v.box(m + 28, m + 84, 18, 64, 236, 262, rough("#8fa6b8", 0.05, 4)); v.box(m + 26, m + 86, 16, 66, 260, 265, "#dfe8ee")
        v.cyl(m + 56, 41, 3, 265, 304, "#c3d2dc", r1=1.2); v.ball(m + 56, 41, 305, 3, c="#ff6b5a", glow=(RED, 15))
        b.door(44, 26, 36, "#2f3a45", double=True); v.box(m + 32, m + 82, f, f + 12, 41, 45, "#2f3a45")
        b.sign("SWINGLINE", 57, 56, "#1f2a36", "#ffffff", (CYAN, 14), 1, 5, None, 4)
        b.window(6, 12, 26, 22, lit=True); b.window(80, 12, 26, 22, lit=True)
        return b.done("swing")
    specs = [None, ("#c9b79c", 104, 70, 176, "#f1e5cf"), ("#58708c", 92, 70, 210, "#8fb0cc"), ("#a9695a", 100, 64, 138, "#ecd9c0")]
    c, w, d, h, t = specs[i]
    b = Building(w, d, h, brick(c, 0.86) if i == 3 else rough(c, 0.05, 4), roof="#62605f", trim=t, top=46)
    v, m = b.v, b.m
    b.base(mix(c, "#000", 0.45), 9).band(43, t, 3, 2).parapet(t, 4, 6)
    if i == 2:
        for z in range(52, h - 14, 20): b.window(6, z, w - 12, 13, bars=False, sill=False); [v.box(m + x, m + x + 2, b.f - 2, b.f + 1, z, z + 13, t) for x in range(6, w - 6, 13)]
    else: b.grid(9, 54, w // 21, (h - 66) // 25, 13, 16, 21, 25)
    b.door(w // 2 - 11, 22, 34, "#33302f", double=True); b.window(8, 12, w // 2 - 26, 22, lit=True); b.window(w // 2 + 19, 12, w // 2 - 27, 22, lit=True)
    tank(b, w - 24, 24) if i != 2 else ac(b, 50, 14); ac(b, 12, 12); ac(b, 14, 34)
    return b.done(f"tower{i}")


def dropby():
    b = Building(108, 62, 74, rough("#fff4e6", 0.03, 5), roof="#d9c6b2", trim="#1f1d2b", top=56)
    v, m, f = b.v, b.m, b.f
    b.base("#1f1d2b", 6).parapet("#ff5c39", 5, 8)
    b.window(7, 11, 42, 28, lit=True, sill=False); b.door(60, 24, 36, "#ff5c39"); b.window(91, 11, 11, 28, lit=True, sill=False)
    b.awning(3, 105, 49, "#ff5c39", "#ff5c39", 11, 5)
    letters(v, "DROPBY", m + 54, f, 68, "#1f1d2b", None, 2, 2)
    X, Y0 = m + 78, 34  # a map pin on the roof
    v.ball(X, Y0, 112, 14, 9, 14, "#ff5c39", (RED, 6)); v.shape(X - 13, X + 13, 28, 40, 82, 104, lambda A, B, C: np.hypot(A - X, B - Y0) < (C - 80) * 0.5, "#ff5c39", (RED, 6)); v.shape(X - 7, X + 7, 40, 45, 106, 120, lambda A, B, C: (A - X) ** 2 + (C - 113) ** 2 < 34, "#fff4e6", (WARM, 9))
    ac(b, 12, 14)
    return b.done("dropby")


def metro():
    v = Vox(120, 92, 84)
    s = rough("#8c99a6", 0.07, 3)
    v.box(8, 112, 6, 78, 0, 8, s); v.box(22, 98, 20, 82, 1, 9, only="cut")
    for i in range(6): v.box(22, 98, 20 + i * 10, 30 + i * 10, 0, 1 + i * 1.2, rough("#5e6975", 0.1, 3))
    v.box(22, 98, 18, 22, 0, 40, "#12161e"); v.box(30, 90, 21, 23, 4, 34, "#ffe7a8", (WARM, 12))
    for x in (10, 104): v.box(x, x + 6, 10, 16, 8, 56, "#2f7dd1"); v.box(x, x + 6, 68, 74, 8, 56, "#2f7dd1"); v.box(x + 2, x + 4, 16, 68, 8, 26, "#a9cbe0")
    v.shape(2, 118, 4, 82, 50, 72, lambda X, Yy, Z: np.abs(Z - 52 - 15 * np.sqrt(np.clip(1 - ((X - 60) / 57) ** 2, 0, 1))) < 2.2, lambda x, y, z: np.where((y % 13 < 2)[:, None], rgb("#2f7dd1"), rgb("#a9d4ea")))
    v.box(24, 96, 82, 86, 50, 68, "#1b2f4f"); letters(v, "METRO", 60, 86, 65, "#fff", (WHITE, 14), 1); v.box(26, 94, 86, 87, 53, 56, "#ffcc3d", (AMBER, 12))
    return dict(name="metro", v=v, foot=(8, 112, 6, 60), door=60, light=(30, WARM, 90, 0.8))


def undercity():
    v = Vox(96, 72, 74)
    s = brick("#5f6b5c", bw=10, bh=6)
    v.box(8, 88, 6, 62, 0, 44, s); v.shape(26, 70, 40, 64, 0, 40, lambda X, Yy, Z: ((X - 48) ** 2 + np.maximum(Z - 16, 0) ** 2 < 330), only="cut")
    v.shape(22, 74, 58, 64, 0, 44, lambda X, Yy, Z: ((X - 48) ** 2 + np.maximum(Z - 16, 0) ** 2 < 480) & ((X - 48) ** 2 + np.maximum(Z - 16, 0) ** 2 >= 330), rough("#8e9a86", 0.12, 3))
    v.box(26, 70, 38, 41, 0, 38, "#0d1411"); v.box(34, 62, 41, 42, 1, 20, "#1b4a37", (GREEN, 8))
    for i in range(4): v.box(30, 66, 44 + i * 5, 49 + i * 5, 0, 1 + i, "#4c5649")
    v.box(5, 91, 3, 65, 44, 49, rough("#8e9a86", 0.12, 3))
    foliage(v, [(18, 40, 49, 8), (80, 28, 50, 9), (10, 58, 40, 5)], "#3f7d4e", "#5fa363", 2)
    for x in (16, 80): v.rod((x, 63, 26), (x, 66, 30), 1.2, "#3a2f28"); v.ball(x, 67, 33, 3.4, 3, 4.6, "#ffc46a", (AMBER, 15))
    v.box(24, 72, 64, 67, 47, 58, "#2b332a"); letters(v, "UNDERCITY", 48, 67, 55, "#aaff9c", (GREEN, 13))
    return dict(name="undercity", v=v, foot=(8, 88, 6, 56), door=48, light=(24, GREEN, 86, 0.7))


# ── Seaside ─────────────────────────────────────────────────────────
def lighthouse():
    v = Vox(110, 80, 210)
    cx, cy = 40, 42
    v.cyl(cx, cy, 34, 0, 6, rough("#b9b2a4", 0.12, 3))
    v.cyl(cx, cy, 23, 6, 150, lambda x, y, z: np.where(((z // 24) % 2 == 0)[:, None], rgb("#f8f2e6"), rgb("#e14b3b")), r1=14)
    v.cyl(cx, cy, 21, 150, 154, "#2c3a48"); v.cyl(cx, cy, 11, 154, 174, "#ffeeb0", (WARM, 15)); v.cyl(cx, cy, 14, 174, 190, "#e14b3b", r1=2); v.ball(cx, cy, 191, 3, c="#f0c35a")
    for a in range(12): v.box(cx + 19 * math.cos(a * math.pi / 6), cx + 19 * math.cos(a * math.pi / 6) + 1, cy + 19 * math.sin(a * math.pi / 6), cy + 19 * math.sin(a * math.pi / 6) + 1, 154, 162, "#2c3a48")
    for z in (60, 108): v.box(cx - 4, cx + 4, cy + 14, cy + 22, z, z + 13, "#ffe7ae", (WARM, 12))
    v.box(60, 104, 22, 64, 0, 34, rough("#f8f2e6", 0.05, 4)); v.prism(56, 108, 17, 68, 34, 54, "x", tiles("#e14b3b")); v.box(74, 88, 63, 65, 0, 26, "#2c5a78"); v.box(92, 100, 63, 65, 12, 24, "#ffe7ae", (WARM, 12))
    return dict(name="lighthouse", v=v, foot=(8, 104, 14, 66), light=(160, WARM, 200, 0.7, -10, -15))


def golf():
    v = Vox(120, 76, 130)
    cx, cy = 60, 40
    v.shape(20, 100, 10, 72, 0, 74, lambda X, Yy, Z: np.maximum(np.abs(X - cx), (np.abs(X - cx) + np.abs(Yy - cy) * 1.0) * 0.72) < 29 - Z * 0.13, planks("#f3e7cf", 7)); v.box(cx - 31, cx + 31, cy - 26, cy + 28, 0, 6, rough("#9a8f7e", 0.12, 3))
    v.ball(cx, cy, 72, 22, 22, 20, tiles("#c8503c", 5, 3)); v.box(cx - 10, cx + 10, cy + 20, cy + 30, 0, 30, "#6b4a36"); v.box(cx - 7, cx + 7, cy + 29, cy + 31, 0, 26, "#ffd98c", (WARM, 12))
    v.box(cx - 5, cx + 5, cy + 20, cy + 26, 40, 50, "#ffe7ae", (WARM, 12)); v.box(cx - 17, cx + 17, cy + 30, cy + 33, 31, 40, "#2f6b52"); letters(v, "GOLF", cx, cy + 33, 38, "#fff6dc", (WARM, 10))
    v.rod((cx, cy + 16, 70), (cx, cy + 34, 70), 2.6, "#3a2f28")
    return dict(name="golf", v=v, foot=(cx - 31, cx + 31, cy - 26, cy + 28), door=cx)


def sails(phase):
    v = Vox(120, 8, 120)
    for k in range(4):
        a = phase * math.pi / 2 + k * math.pi / 2 + 0.4
        c, s = math.cos(a), math.sin(a)
        def f(X, Yy, Z):
            u, w = (X - 60) * c + (Z - 60) * s, -(X - 60) * s + (Z - 60) * c
            return ((np.abs(w) < 1.3) & (u > 0) & (u < 56)) | ((u > 13) & (u < 55) & (w > 0) & (w < 12) & ((np.floor(u) % 7 == 0) | (np.abs(w - 11) < 1.1) | (np.abs(w - 6) < 0.7)))
        def g(X, Yy, Z):
            u, w = (X - 60) * c + (Z - 60) * s, -(X - 60) * s + (Z - 60) * c
            return (u > 13) & (u < 55) & (w > 0) & (w < 12)
        v.shape(0, 120, 2, 4, 0, 120, g, "#fdf3df"); v.shape(0, 120, 3, 6, 0, 120, f, "#8a5d3e")
    v.ball(60, 5, 60, 4, 3, 4, "#3a2f28")
    return v


def seaside_bits():
    out = []
    for i, c in enumerate(("#2f9e9a", "#f2a03a", "#e8577a")):
        v = Vox(46, 44, 70); v.box(4, 42, 6, 38, 4, 42, stripes(c, "#fff6e8", 5)); v.prism(1, 45, 3, 42, 42, 60, "y", tiles(mix(c, "#000", 0.2))); v.box(15, 31, 37, 39, 4, 32, "#fff6e8"); v.box(17, 29, 38, 40, 4, 30, mix(c, "#000", 0.3)); v.box(4, 42, 4, 42, 0, 4, planks("#a8744c", 5))
        out.append(dict(name=f"hut{i}", v=v, foot=(4, 42, 6, 40)))
    for i, c in enumerate(("#e8472f", "#2f7dd1")):
        v = Vox(64, 60, 56); v.cyl(28, 26, 1.4, 0, 48, "#f3efe6")
        v.shape(0, 58, 0, 54, 30, 52, lambda X, Yy, Z: (np.abs(np.sqrt((X - 28) ** 2 + (Yy - 26) ** 2 + ((Z - 24) * 1.0) ** 2) - 26) < 1.8) & (Z > 32), lambda x, y, z, c=c: np.where((np.floor((np.arctan2(y - 26, x - 28) / math.pi + 1) * 4) % 2 == 0)[:, None], rgb(c), rgb("#fff6e8")))
        v.box(34, 62, 30, 46, 0, 2, stripes(c, "#fff6e8", 4))
        out.append(dict(name=f"umbrella{i}", v=v, foot=(25, 31, 23, 30)))
    v = Vox(110, 44, 100)
    v.shape(0, 110, 0, 44, 0, 18, lambda X, Yy, Z: (np.abs(Yy - 22) < (18 * (1 - ((X - 50) / 58) ** 4)) * (0.6 + Z / 45)) & (X < 104 - (18 - Z) * 0.6) & (X > 4), lambda x, y, z: np.where((z > 13)[:, None], rgb("#e14b3b"), rgb("#fbf6ea")))
    v.shape(8, 92, 8, 36, 13, 19, lambda X, Yy, Z: np.abs(Yy - 22) < 13 * (1 - ((X - 48) / 50) ** 4), only="cut"); v.shape(8, 92, 6, 38, 10, 14, lambda X, Yy, Z: np.abs(Yy - 22) < 14, planks("#b57a4c", 4))
    v.cyl(48, 22, 1.6, 10, 96, "#8a5d3e"); v.shape(50, 100, 21, 23, 24, 94, lambda X, Yy, Z: (X - 50) / 46 + (Z - 24) / 70 < 1, "#fff6e8"); v.shape(10, 47, 21, 23, 24, 84, lambda X, Yy, Z: (47 - X) / 36 + (Z - 24) / 60 < 1, "#ffcf6a")
    out.append(dict(name="boat", v=v, foot=None))
    v = Vox(14, 12, 60); v.cyl(6, 6, 1.1, 0, 56, "#f3efe6"); v.shape(6, 14, 5, 7, 44, 56, lambda X, Yy, Z: (X - 6) / 8 + np.abs(Z - 50) / 6 < 1, "#e8472f"); v.cyl(6, 6, 4, 0, 1, "#27452f")
    out.append(dict(name="flag", v=v, foot=None))
    return out


# ── what stands on the forecourts ───────────────────────────────────
def yard_props():
    out = []
    v = Vox(26, 22, 52); v.cyl(13, 11, 4, 0, 3, "#5a3a2a"); v.cyl(13, 11, 1.5, 3, 30, "#7a4a34")
    v.ball(13, 11, 38, 9, 8.5, 9.5, c=lambda x, y, z: np.where((z % 4 == 0)[:, None], rgb("#e8a24a"), rgb("#ffe2a0")), glow=(WARM, 14)); v.cyl(13, 11, 4.5, 46, 49, "#3a2620"); v.cyl(13, 11, 4.5, 27, 30, "#3a2620")
    out.append(dict(name="paperlamp", v=v, foot=(9, 17, 8, 15), light=(38, WARM, 74, 0.9)))

    v = Vox(40, 34, 40)
    for x, y, n in ((12, 10, 9), (27, 13, 6), (18, 23, 4)):
        for k in range(n): v.cyl(x + 0.7 * math.sin(k * 2.4 + x), y, 7.4, k * 3.4, k * 3.4 + 3, "#f2bf45" if k % 2 else "#dda02f", (AMBER, 3)); v.cyl(x + 0.7 * math.sin(k * 2.4 + x), y, 5, k * 3.4 + 2.4, k * 3.4 + 3.2, "#ffdf86")
    out.append(dict(name="coins", v=v, foot=(5, 34, 4, 29), light=(24, AMBER, 60, 0.5)))

    v = Vox(46, 34, 118)  # a fountain pen, planted nib down
    v.cyl(23, 17, 14, 0, 5, "#8d7f72"); v.cyl(23, 17, 11, 5, 12, "#2a2f45"); v.cyl(23, 17, 8, 11, 13, "#2b3f8f", (CYAN, 3))
    v.rod((23, 17, 12), (25, 17, 32), 0.8, "#f0c35a", r1=5.6); v.rod((25, 17, 32), (26, 17, 44), 5.6, "#20253a", r1=6.6); v.rod((26, 17, 44), (26.6, 17, 48), 7.4, "#f0c35a"); v.rod((26.6, 17, 48), (31, 17, 100), 7.4, "#2b3f8f", r1=6.8); v.rod((31, 17, 100), (31.5, 17, 104), 7, "#f0c35a"); v.rod((31.5, 17, 104), (32.4, 17, 112), 6.2, "#20253a", r1=4)
    v.rod((28, 25, 74), (31, 25, 102), 1.4, "#f0c35a")
    out.append(dict(name="pen", v=v, foot=(10, 36, 6, 29)))

    v = Vox(46, 22, 62)  # the cab screen, on a post
    v.box(6, 40, 4, 18, 0, 4, "#26262a"); v.box(20, 26, 8, 13, 4, 24, "#3b3c42"); v.box(2, 44, 8, 14, 22, 56, "#f5b921"); v.box(4, 42, 13, 15, 24, 54, "#15161a")
    v.box(6, 40, 14, 16, 48, 52, "#f5b921", (AMBER, 12)); v.box(6, 17, 14, 16, 37, 46, "#58d08a", (GREEN, 12)); v.box(19, 40, 14, 16, 42, 46, "#f4f6ff", (WHITE, 9)); v.box(19, 34, 14, 16, 37, 40, "#8e929e", (WHITE, 6))
    for i, h in enumerate((4, 7, 5, 9, 6)): v.box(7 + i * 7, 11 + i * 7, 14, 16, 26, 26 + h, "#f5b921", (AMBER, 11))
    out.append(dict(name="console", v=v, foot=(6, 40, 5, 18), light=(38, AMBER, 66, 0.6)))

    v = Vox(44, 30, 74)
    v.box(6, 38, 5, 25, 0, 6, "#2f6b52"); v.box(4, 40, 3, 27, 0, 3, "#fffaf0"); v.rod((16, 14, 6), (19, 14, 44), 5.4, planks("#e6bf86", 3, True), r1=6.2); v.rod((19, 14, 44), (20, 14, 50), 5, "#e6bf86", r1=2); v.rod((20, 14, 50), (22, 14, 70), 2, "#2f6b52")
    v.ball(31, 17, 13, 7.4, c="#c9362c"); v.shape(30, 32, 8, 26, 5, 22, lambda X, Yy, Z: (Yy - 17) ** 2 + (Z - 13) ** 2 < 62, "#fff1d8")
    out.append(dict(name="batball", v=v, foot=(5, 39, 5, 26)))

    v = Vox(16, 72, 34)
    for y in (8, 34, 60): v.cyl(8, y, 5, 0, 3, "#a9781f"); v.cyl(8, y, 1.8, 3, 27, "#f0c35a"); v.ball(8, y, 28, 3.2, c="#ffdf86", glow=(AMBER, 5))
    for a in (8, 34):
        for k in range(26): v.ball(8, a + k, 23 - 8 * math.sin(math.pi * k / 26), 1.9, c="#c0242c")
    out.append(dict(name="rope", v=v, foot=(5, 12, 5, 64)))

    v = Vox(28, 24, 70)
    for s in (-1, 0, 1): v.rod((14 + s * 8, 12 + abs(s) * 5 - 3, 0), (14, 12, 34), 1.6, "#5a3a2a")
    v.shape(3, 25, 1, 23, 32, 44, lambda X, Yy, Z: np.hypot(X - 14, Yy - 12) < 4 + (Z - 32) * 0.5, "#c98a2b"); v.cyl(14, 12, 8.5, 42, 45, "#ff8a2a", (AMBER, 13))
    v.shape(4, 24, 3, 21, 44, 66, lambda X, Yy, Z: np.hypot(X - 14 - 1.4 * np.sin(Z * 0.5), Yy - 12) < 7 * (1 - (Z - 44) / 22) ** 0.7, lambda x, y, z: np.where((z < 54)[:, None], rgb("#ffd257"), rgb("#ff8a3a")), (AMBER, 15))
    out.append(dict(name="torch", v=v, foot=(7, 21, 6, 19), light=(48, AMBER, 118, 1.1)))

    v = Vox(52, 44, 66)
    v.cyl(26, 20, 6, 0, 2, "#3a2f2c"); v.cyl(26, 20, 1.4, 2, 58, "#f3efe6"); v.cyl(26, 20, 11, 17, 20, "#fff6ee")
    v.shape(2, 50, 0, 42, 40, 62, lambda X, Yy, Z: (np.abs(np.sqrt((X - 26) ** 2 + ((Yy - 20) * 1.1) ** 2 + ((Z - 36) * 1.1) ** 2) - 22) < 1.8) & (Z > 43), lambda x, y, z: np.where((np.floor((np.arctan2(y - 20, x - 26) / math.pi + 1) * 4) % 2 == 0)[:, None], rgb("#ff5a36"), rgb("#fff6ee")))
    for x in (8, 44): v.cyl(x, 24, 5, 9, 11, "#ff5a36"); v.cyl(x, 24, 1.2, 0, 9, "#3a2f2c")
    v.cyl(23, 23, 2, 20, 24, "#fff"); v.cyl(30, 21, 2, 20, 23, "#ff8a6a")
    out.append(dict(name="table", v=v, foot=(14, 38, 12, 30)))

    v = Vox(34, 30, 44); v.cyl(17, 15, 8, 0, 2, "#3f7d3a"); v.cyl(17, 15, 1.6, 2, 13, "#e8472f", r1=4.4)
    v.ball(17, 15, 24, 11.5, c=lambda x, y, z: np.where((((x // 2 + z // 2) % 2 == 0) & ((y // 2 + x // 2) % 2 == 0))[:, None], rgb("#d5dadd"), rgb("#ffffff")))
    out.append(dict(name="teeball", v=v, foot=(9, 26, 8, 23)))

    for i, (c, g) in enumerate((("#4fe58d", GREEN), ("#ffa63d", AMBER), ("#b77bff", VIOLET))):
        v = Vox(26, 26, 54); d = "#1b1730"
        v.box(3, 23, 4, 20, 0, 50, d); v.box(3, 5, 4, 22, 0, 50, c); v.box(21, 23, 4, 22, 0, 50, c); v.box(5, 21, 18, 24, 18, 21, c); v.box(5, 21, 18, 23, 0, 18, mix(c, "#000", 0.55))
        v.box(5, 21, 19, 21, 24, 39, "#0a0c1e"); v.box(5, 21, 19, 22, 41, 49, "#fff6dc", (g, 15))
        for k, (a, b) in enumerate(((7, 27), (11, 33), (15, 29), (9, 36), (17, 35), (12, 26))): v.box(a, a + 2, 21, 22, b, b + 2, ["#fff", c][k % 2], (g, 14))
        v.cyl(9, 22, 1, 21, 25, "#fff"); v.ball(9, 22, 25, 1.7, c="#ff4d5e"); v.box(14, 16, 21, 23, 21, 22, "#ffd257"); v.box(17, 19, 21, 23, 21, 22, "#5be3ff")
        out.append(dict(name=f"cab{i}", v=v, foot=(3, 23, 6, 22), light=(34, g, 60, 0.7)))

    v = Vox(38, 16, 66)
    for x in (5, 30): v.box(x, x + 3, 6, 9, 0, 62, "#20242f")
    v.box(2, 36, 5, 10, 22, 62, "#20242f"); v.box(4, 34, 10, 11, 24, 56, "#f7f8fb", (WHITE, 9)); v.box(4, 34, 10, 11, 57, 61, "#2f7dd1", (CYAN, 9))
    v.box(6, 32, 11, 12, 44, 46, "#e2413f", (RED, 10)); v.box(12, 14, 11, 12, 27, 52, "#35a86b", (GREEN, 10)); v.shape(6, 32, 11, 12, 26, 54, lambda X, Yy, Z: np.abs(X - 6 - (Z - 27)) < 1.3, "#2f7dd1", (CYAN, 9)); v.box(20, 32, 11, 12, 32, 34, "#8a55d6", (VIOLET, 10))
    for x, z in ((13, 45), (24, 45), (13, 34), (24, 33)): v.ball(x, 12, z, 1.8, 1, 1.8, "#20242f")
    out.append(dict(name="routes", v=v, foot=(4, 34, 5, 11), light=(40, WHITE, 60, 0.5)))

    v = Vox(34, 28, 46)
    v.shape(3, 31, 4, 26, 0, 8, lambda X, Yy, Z: ((X - 17) / 14) ** 2 + ((Yy - 15) / 10) ** 2 + (Z / 8) ** 2 < 1, rough("#5a665a", 0.2, 3))
    for x, y, lx, h, r in ((17, 14, 2, 40, 5.4), (9, 16, -4, 25, 3.8), (25, 17, 4, 28, 4), (18, 21, 0, 16, 3)):
        v.shape(0, 34, 0, 28, 2, h + 1, lambda X, Yy, Z, x=x, y=y, lx=lx, h=h, r=r: np.maximum(np.abs(X - x - lx * Z / h), np.abs(Yy - y) * 1.1) + np.abs(X - x - lx * Z / h) * 0.35 < r * np.clip((h - Z) / (h * 0.34), 0, 1), lambda x, y, z: np.where(((x + z // 5) % 5 < 2)[:, None], rgb("#c9ffe0"), rgb("#59e39a")), (GREEN, 13))
    out.append(dict(name="crystal", v=v, foot=(6, 28, 8, 24), light=(22, GREEN, 90, 1.0)))
    return out


# ── traffic ─────────────────────────────────────────────────────────
def car(name, body, d, kind="sedan", roof=None):
    """d: 0 drives right, 1 drives down, 2 drives up"""
    L, Wd, H = {"sedan": (66, 32, 30), "van": (72, 34, 42), "bus": (128, 38, 56), "sport": (68, 32, 25)}[kind]
    lng = Vox(L + 4, Wd + 4, H + 14)
    v = lng
    c = body
    def put(x0, x1, y0, y1, z0, z1, col, **k): v.box(x0 + 2, x1 + 2, y0 + 2, y1 + 2, z0, z1, col, **k)
    def rnd(x0, x1, y0, y1, z0, z1, r, col, **k):
        def f(X, Yy, Z):
            q = [np.maximum(np.abs(A - (p + s) / 2 - o) - ((s - p) / 2 - r), 0) for A, p, s, o in ((X, x0, x1, 2), (Yy, y0, y1, 2))]
            t = np.maximum(Z - (z1 - r), 0)
            return q[0] ** 2 + q[1] ** 2 + t ** 2 <= r * r
        v.shape(x0 + 2, x1 + 2, y0 + 2, y1 + 2, z0, z1, f, col, **k)
    wheels = (13, L - 14) if kind != "bus" else (22, L - 24)
    hood = 17 if kind != "bus" else H - 6
    rnd(0, L, 1, Wd - 1, 4, hood if kind in ("sedan", "sport") else hood, 4, c)
    if kind == "sedan" or kind == "sport":
        a, b_ = (15, L - 19) if kind == "sedan" else (14, L - 24)
        rnd(a, b_, 3, Wd - 3, hood - 2, H, 5, "#27303c"); rnd(a + 5, b_ - 6, 3, Wd - 3, H - 4, H + 1, 3, roof or c)
        put(a + (b_ - a) / 2 - 1, a + (b_ - a) / 2 + 1, 2.4, Wd - 2.4, hood - 1, H, c)
        gl = [(a + 4, b_ - 5)]
    elif kind == "van":
        rnd(0, L - 14, 1, Wd - 1, hood - 6, H, 4, c); rnd(L - 24, L - 5, 2, Wd - 2, hood - 2, H - 7, 6, "#27303c"); gl = []
        put(8, L - 26, Wd - 2, Wd - 0.6, 20, 32, roof or "#fff")
    else:
        gl = [(6, L - 8)]
        rnd(0, L, 0, Wd, 4, H, 5, c); put(5, L - 4, Wd - 1, Wd + 0.6, 28, 44, "#27303c", glow=(WARM, 7)); put(5, L - 4, -0.6, 1, 28, 44, "#27303c")
        for x in range(5, L, 17): put(x, x + 2, Wd - 1, Wd + 1, 28, 44, c)
        put(L - 1, L + 1, 4, Wd - 4, 24, 46, "#27303c"); put(2, L - 2, Wd - 1, Wd + 0.6, 18, 22, roof or "#fff"); put(20, 50, 8, Wd - 8, H, H + 4, "#dfe3e6"); put(80, 105, 8, Wd - 8, H, H + 4, "#dfe3e6")
    for x in wheels:
        for y in (0, Wd - 5):
            v.shape(x - 5, x + 9, y + 1.4, y + 7.6, 0, 13, lambda X, Yy, Z, x=x: (X - x - 2) ** 2 + (Z - 6) ** 2 < 36, "#1b1b20"); v.shape(x - 5, x + 9, y + (1 if y == 0 else 6), y + (2 if y == 0 else 8), 0, 13, lambda X, Yy, Z, x=x: (X - x - 2) ** 2 + (Z - 6) ** 2 < 9, "#c9ccd2")
    for y in (3, Wd - 9):
        put(L - 2, L + 1, y, y + 6, 9, 13, "#fff6d8", glow=(WHITE, 15)); put(-1, 2, y, y + 6, 9, 13, "#ff4a3d", glow=(RED, 14))
    put(1, L - 1, 0.6, Wd - 0.6, 4, 6, "#33343b")
    if name == "taxi":
        put(L / 2 - 9, L / 2 + 5, 9, Wd - 9, H + 1, H + 7, "#fff4cf", glow=(AMBER, 15)); put(6, L - 6, Wd - 1.4, Wd - 0.4, 11, 14, lambda x, y, z: np.where((((x // 3) + (z // 2)) % 2 == 0)[:, None], rgb("#1b1b20"), rgb("#fff")))
    if d:
        n = Vox(Wd + 4, L + 4, H + 14)
        k = 3 if d == 1 else 1
        for a in ("occ", "col", "glow"): setattr(n, a, np.rot90(getattr(v, a), k if d == 1 else k, (0, 1)).copy())
        # rot90 turns +x towards +y or -y; pick by where the headlights end up
        ys = np.nonzero((n.glow >> 4 == WHITE) & (n.glow & 15 == 15))[1]
        if (ys.mean() > n.d / 2) != (d == 1):
            for a in ("occ", "col", "glow"): setattr(n, a, getattr(n, a)[:, ::-1].copy())
        v = n
    return dict(name=f"{name}{d}", v=v, foot=(2, v.w - 2, 2, v.d - 2))


CARS = [("taxi", "#ffc02e", "sedan", None), ("red", "#d8433a", "sport", None), ("teal", "#2f9e9a", "sedan", "#f3efe6"), ("cream", "#efe3cb", "sedan", "#b5614a"), ("van", "#5a7fb5", "van", "#f3efe6"), ("bus", "#e2573d", "bus", "#fff3dd")]


def everything():
    """one at a time, so a caller can draw a model and let it go"""
    yield from (house(i) for i in range(5))
    yield invoice()
    yield contract()
    yield cafe()
    yield tea()
    yield torii()
    yield stone_lantern()
    yield bridge("deck")
    yield bridge("rail")
    yield from trees()
    yield frog()
    yield cat()
    yield crane()
    yield digger()
    yield from (container(i) for i in range(4))
    yield from yard_bits()
    yield pavilion()
    yield gym()
    yield ring()
    yield from sports_bits()
    yield fountain()
    yield from street()
    yield from (wheel(p) for p in ("stand", "rim", "front"))
    yield from (gondola(i) for i in range(4))
    yield dict(name="sails", v=sails(0), foot=None, ref=(60, 6))
    yield yantra()
    yield from (stall(i) for i in range(3))
    yield stage()
    yield from arcades()
    yield ramen()
    yield noodle_tower()
    yield from (tower(i) for i in range(4))
    yield dropby()
    yield metro()
    yield undercity()
    yield lighthouse()
    yield golf()
    yield from seaside_bits()
    yield from yard_props()
    yield from (car(n, c, d, k, r) for n, c, k, r in CARS for d in range(3))


if __name__ == "__main__":
    import sys, time
    from vox import render
    from peek import sheet
    t = time.time()
    al = list(everything())
    print(len(al), "models", round(time.time() - t, 1), "s")
    want = sys.argv[2:] 
    rs = [render(m["v"]) for m in al if not want or any(m["name"].startswith(w) for w in want)]
    print(round(time.time() - t, 1), "s", sum(r["a"].size for r in rs) / 1e6, "MP")
    big = [r for r in rs if r["a"].shape[0] > 100 or r["a"].shape[1] > 90]
    small = [r for r in rs if not (r["a"].shape[0] > 100 or r["a"].shape[1] > 90)]
    for n, l, c in (("big", big, 9), ("small", small, 14)):
        if l:
            sheet(l, c, f"{sys.argv[1]}/{n}.png", 1); sheet(l, c, f"{sys.argv[1]}/{n}-night.png", 1, night=True)
