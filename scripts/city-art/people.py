"""The people: one rig, dressed differently, posed in every direction."""
import math
import numpy as np
from vox import Vox, rgb, render, WARM, CYAN, VIOLET, PINK, WHITE

W, D, H = 46, 40, 56
CX, CY = 23, 21
SQUASH = 0.6  # people are seen from a little lower down than the streets, so faces show


def rot(ax, a):
    c, s = math.cos(a), math.sin(a)
    m = np.eye(4)
    i, j = {"x": (1, 2), "y": (2, 0), "z": (0, 1)}[ax]
    m[i, i], m[i, j], m[j, i], m[j, j] = c, -s, s, c
    return m


def mov(x, y, z):
    m = np.eye(4)
    m[:3, 3] = x, y, z
    return m


class Body(Vox):
    """shapes placed through a matrix, and coloured in their own space"""

    def __init__(self):
        super().__init__(W, D, H)
        g = np.meshgrid(np.arange(W) + 0.5, np.arange(D) + 0.5, np.arange(H) + 0.5, indexing="ij")
        self.P = np.stack([*g, np.ones_like(g[0])], 0).reshape(4, -1)

    def add(self, M, fn, c, glow=None, only=None):
        l = np.linalg.inv(M) @ self.P
        m = fn(l[0], l[1], l[2])
        if only == "paint":
            m = m & self.occ.reshape(-1)
        i = np.nonzero(m)[0]
        self.occ.reshape(-1)[i] = True
        self.col.reshape(-1, 3)[i] = c(l[0][i], l[1][i], l[2][i]) if callable(c) else rgb(c)
        self.glow.reshape(-1)[i] = 0 if glow is None else glow[0] << 4 | glow[1]

    def ell(self, M, r, c, **k):
        self.add(M, lambda x, y, z: (x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2 <= 1, c, **k)

    def block(self, M, r, c, soft=2.0, **k):
        """a box with rounded edges, r = half sizes"""
        def f(x, y, z):
            q = [np.maximum(np.abs(v) - (h - soft), 0) for v, h in zip((x, y, z), r)]
            return (q[0] ** 2 + q[1] ** 2 + q[2] ** 2 <= soft * soft)
        self.add(M, f, c, **k)

    def limb(self, M, L, r0, r1, c, **k):
        """hangs down local -z from the joint"""
        def f(x, y, z):
            t = np.clip(-z / L, 0, 1)
            return x * x + y * y + (z + t * L) ** 2 <= (r0 + (r1 - r0) * t) ** 2
        self.add(M, f, c, **k)


def person(st, heading=0.0, leg=(0, 0), knee=(0, 0), arm=(0, 0), elbow=(0.2, 0.2), bob=0.0, lean=0.0, twist=0.0, tilt=0.0, spread=0.12, board=None, head=(0, 0), crouch=0.0, lift=0.0):
    """
    heading: 0 faces the viewer, quarter turns clockwise seen from above.
    leg/arm: swing forward (+) in radians, left then right.
    """
    b = Body()
    s = st.get("size", 1.0)
    root = mov(CX, CY, lift) @ np.diag([1, SQUASH, 1.0, 1]) @ rot("z", heading)
    if board is not None:
        bz = 3.6
        roll = tilt * 0.8
        B = root @ rot("y", roll) @ mov(0, 0, bz)
        # the deck lies along the way it is going (local y)
        b.block(B, (4.3, 14, 1.0), st["deck"], soft=0.9)
        b.block(B @ mov(0, 0, 1.0), (3.6, 12.6, 0.6), "#2b2836", soft=0.5)
        for yy in (-9, 9):
            for xx in (-3.4, 3.4):
                b.ell(root @ mov(xx, yy, 1.5), (1.4, 1.9, 1.6), "#f3ead8")
        root = root @ mov(0, 0, bz + 1.2)
        root = root @ rot("z", board)  # stand side-on

    hipz = (11.2 - crouch) * s
    hip = root @ mov(0, 0, hipz + bob)
    pant, shoe, sole = st["pants"], st["shoes"], st.get("sole", "#f4efe6")
    skirt = st.get("skirt")
    for i, sx in enumerate((1, -1)):
        J = hip @ mov(sx * 3.5 * s, 0, 0) @ rot("y", -sx * (spread * 0.5 + (0.28 if board is not None else 0))) @ rot("x", leg[i])
        b.limb(J, 5.2 * s, 3.1 * s, 2.7 * s, pant if not skirt else st["skin"])
        K = J @ mov(0, 0, -5.2 * s) @ rot("x", -knee[i])
        b.limb(K, 4.0 * s, 2.7 * s, 2.5 * s, pant if not skirt else st["skin"])
        F = K @ mov(0, 1.3 * s, -4.9 * s) @ rot("x", -leg[i] * 0.45 + knee[i] * 0.55)
        b.block(F, (2.9 * s, 4.4 * s, 2.0 * s), shoe, soft=1.7)
        b.add(F, lambda x, y, z: (np.abs(x) < 3.4) & (np.abs(y) < 5) & (z < -1.0) & (z > -2.6), sole, only="paint")
        if st.get("sock"):
            b.limb(K @ mov(0, 0, -3.0 * s), 0.8, 2.9 * s, 2.8 * s, st["sock"])

    torso = hip @ rot("z", twist) @ rot("x", -lean) @ mov(0, 0, 6.6 * s)
    top, dark = st["top"], st.get("dark", st["top"])

    def cloth(x, y, z):
        c = np.tile(rgb(top), (x.size, 1))
        c[z < -4.6 * s] = rgb(dark)  # hem
        if "stripe" in st:
            m = np.abs(z - 0.6) < 1.5
            c[m] = rgb(st["stripe"])
        if "check" in st:
            m = ((np.floor(x / 2.4) + np.floor(z / 2.4)) % 2 == 0)
            c[m] = rgb(st["check"])
        if "open" in st:  # an open jacket over a shirt
            c[(np.abs(x) < 2.2) & (y > 1)] = rgb(st["open"])
        if "bib" in st:
            c[(np.abs(x) < 4.0) & (z < 1.8)] = rgb(st["bib"])
            c[(np.abs(np.abs(x) - 3.2) < 0.9)] = rgb(st["bib"])
        if "zip" in st:
            c[(np.abs(x) < 0.7) & (y > 1)] = rgb(st["zip"])
        if st.get("spider"):
            c[(np.abs(x) > 4.6) | ((z < -1.2) & (np.abs(x) > 2.6)) | ((y < -1) & (z < 1.5))] = rgb("#2348b8")
            c[(np.abs(z + 4.6) < 1.0)] = rgb("#d5202f")
            web = ((np.floor(z) % 3 == 0) | (np.abs(x) < 0.4)) & (np.abs(x) < 4.6) & (z > -1.2) & (y > -1)
            c[web] = rgb("#a31623")
            c[(np.abs(x) < 1.4) & (np.abs(z - 2.0) < 1.9)] = rgb("#14141c")
            c[(np.abs(np.abs(x) - 2.6) < 0.9) & (np.abs(z - 2.0 - (np.abs(x) - 2.6)) < 2.3) & (np.floor(z) % 2 == 0)] = rgb("#14141c")
        if "vest" in st:
            c[np.abs(z - 0.5) < 1.2] = rgb(st["vest"])
        return c

    wd = st.get("wide", 1.0)
    b.block(torso, (6.5 * s * wd, 4.5 * s * wd, 7.2 * s), cloth, soft=3.4)
    if skirt:
        b.add(hip, lambda x, y, z: (z > -5.5) & (z < 2.4) & ((x / (6.4 - z * 0.45)) ** 2 + (y / (5.0 - z * 0.4)) ** 2 <= 1), skirt)
    if "pocket" in st:
        b.add(torso, lambda x, y, z: (np.abs(x) < 3.8) & (y > 2) & (np.abs(z + 3) < 1.7), st["pocket"], only="paint")
    if "logo" in st:
        b.add(torso, lambda x, y, z: (np.abs(x) < 1.6) & (y > 2) & (np.abs(z - 1.6) < 1.5), st["logo"], only="paint")

    for i, sx in enumerate((1, -1)):
        S = torso @ mov(sx * (6.3 * s * wd), 0, 4.2 * s) @ rot("y", -sx * (0.16 + spread)) @ rot("x", arm[i])
        b.limb(S, 5.0 * s, 2.9 * s, 2.5 * s, st.get("sleeve", top))
        E = S @ mov(0, 0, -5.0 * s) @ rot("x", elbow[i])
        long = st.get("long", True)
        b.limb(E, 3.8 * s, 2.5 * s, 2.3 * s, st.get("sleeve", top) if long else st["skin"])
        if "cuff" in st:
            b.limb(E @ mov(0, 0, -3.2 * s), 0.9, 2.6 * s, 2.6 * s, st["cuff"])
        b.ell(E @ mov(0, 0, -5.4 * s), (2.4 * s, 2.4 * s, 2.4 * s), st["skin"])

    if "bag" in st:
        b.block(torso @ mov(-1, -5.6, -1.6), (5.2, 2.8, 5.2), st["bag"], soft=1.6)
        b.add(torso, lambda x, y, z: (np.abs(x * 0.72 + z * 0.7) < 1.0), st["strap"], only="paint")

    # ── head ────────────────────────────────────────────────────────
    hz = 6.4 * s + 7.9
    HD = torso @ mov(0, 0.3, hz) @ rot("x", lean * 0.8 + head[0]) @ rot("z", head[1] - twist * 0.7)
    skin = st["skin"]
    b.limb(torso @ mov(0, 0, 9.4 * s), 3.5, 2.5, 2.7, skin)
    b.block(HD, (8.6, 7.9, 7.0), skin, soft=6.2)
    b.ell(HD @ mov(8.3, -0.6, -1.0), (1.5, 1.8, 2.1), skin)
    b.ell(HD @ mov(-8.3, -0.6, -1.0), (1.5, 1.8, 2.1), skin)

    # the face is drawn on the front, as pixels
    if st.get("spider"):
        # webbing over the mask, then the eyes: white, slanted, rimmed in black
        b.add(HD, lambda x, y, z: (y > -7) & ((np.abs(np.sin(np.arctan2(z + 1.2, x) * 4)) * np.hypot(x, z + 1.2) < 0.55) | (np.abs(np.hypot(x, z + 1.2) % 4.2 - 2.1) < 0.34)), "#9c1420", only="paint")
        def lens(x, y, z, g):
            u, w = np.abs(x) - 4.1, z + 0.6 - (np.abs(x) - 4.1) * 0.42
            return (y > 1.5) & ((u / (3.0 + g)) ** 2 + (w / (2.5 + g)) ** 2 < 1)
        b.add(HD, lambda x, y, z: lens(x, y, z, 1.1), "#14141c", only="paint")
        if st.get("blink"): b.add(HD, lambda x, y, z: lens(x, y, z, 0) & (np.abs(z + 0.6) < 1.0), "#f4f8ff", only="paint")
        else: b.add(HD, lambda x, y, z: lens(x, y, z, 0), "#f4f8ff", only="paint")
        return b
    eye = st.get("eye", "#2a1c18")
    f = lambda x0, x1, z0, z1: (lambda x, y, z: (np.abs(x) >= x0) & (np.abs(x) < x1) & (y > 3.6) & (z >= z0) & (z < z1))
    if not st.get("blink"):
        b.add(HD, f(2.3, 4.6, -3.2, 1.0), eye, only="paint")
        b.add(HD, lambda x, y, z: (((x > 2.9) & (x < 4.0)) | ((x < -2.9) & (x > -4.0))) & (y > 3.6) & (z > -0.6) & (z < 0.7), "#ffffff", only="paint")
    else:
        b.add(HD, f(2.2, 4.8, -1.9, -0.9), eye, only="paint")
    b.add(HD, f(4.9, 6.5, -4.3, -2.9), st.get("blush", "#e58a78"), only="paint")
    b.add(HD, f(2.2, 5.0, 1.8, 2.8), st.get("brow", st["hair"]), only="paint")
    if st.get("beard"):
        b.add(HD, lambda x, y, z: (y > 1.0) & (z < -3.6) & (z > -8), st["hair"], only="paint")
        b.block(HD @ mov(0, 5.0, -5.6), (5.2, 3.0, 2.2), st["hair"], soft=1.6)
    if st.get("glasses"):
        g = st["glasses"]
        b.add(HD, lambda x, y, z: (y > 3.2) & (np.abs(np.abs(x) - 3.6) < 2.7) & (np.abs(z + 1.0) < 2.7) & ~((np.abs(np.abs(x) - 3.6) < 1.8) & (np.abs(z + 1.0) < 1.9)), g, only="paint")

    hair, hl = st["hair"], st.get("hairlite", st["hair"])
    # a sheen band round the crown rather than stripes
    tone = lambda x, y, z: np.where(((z > 4.2 + np.sin(x * 1.3) * 0.7) & (z < 6.2 + np.sin(x * 1.3 + 1) * 0.6) & (y > -1))[:, None], rgb(hl), rgb(hair))
    hat = any(k in st for k in ("helmet", "beanie", "cap"))
    kind = st.get("cut", "short")
    if kind != "bald":
        # the cap of hair, open over the face
        brow = {"short": 3.6, "messy": 3.4, "bob": 3.2, "long": 3.4, "bun": 4.2, "curly": 3.8, "buzz": 4.6}[kind]
        nape = {"short": -2.5, "messy": -3.2, "bob": -7.4, "long": -8.4, "bun": -2.5, "curly": -4.5, "buzz": -1.0}[kind]
        fat = 0.4 if hat else {"buzz": 0.5, "short": 1.1, "curly": 1.8}.get(kind, 1.3)
        def cap(x, y, z):
            r = (8.6 + fat, 7.9 + fat, 7.0 + fat)
            soft = 6.4
            q = [np.maximum(np.abs(v) - (h - soft), 0) for v, h in zip((x, y, z), r)]
            inside = q[0] ** 2 + q[1] ** 2 + q[2] ** 2 <= soft * soft
            edge = brow + 0.9 * np.sin(x * 1.1 + 0.6)
            front = np.where(y > 2.4, z > edge, z > nape + np.clip(y, -4, 2.4) * 0.5)
            return inside & front
        b.add(HD, cap, tone)
    if kind == "messy" and not hat:
        for (x, y, z, r) in ((-4, 4.5, 6.6, 3.6), (1.5, 6.2, 6.0, 3.8), (5.5, 3, 6.6, 3.2), (0, -1, 9.0, 4.2), (-5, -3, 7.6, 3.6), (4.5, -4, 7.8, 3.6), (3.8, 7.0, 5.4, 2.2), (-2.2, 7.2, 5.6, 2.2)):
            b.ell(HD @ mov(x, y, z), (r, r, r * 0.82), tone)
    if kind == "curly":
        for k in range(26):
            a, e = k * 2.399, math.acos(1 - (k + 0.5) / 26 * 1.25)
            p = (9.2 * math.sin(e) * math.cos(a), 8.6 * math.sin(e) * math.sin(a) - 0.6, 8.2 * math.cos(e) + 0.6)
            if p[1] > 3.5 and p[2] < 3.6:
                continue
            b.ell(HD @ mov(*p), (2.8, 2.8, 2.6), tone)
    if kind == "bun":
        b.ell(HD @ mov(0, -3.5, 9.6), (4.2, 4.0, 3.8), tone)
    if kind == "long":
        b.block(HD @ mov(0, -5.2, -8), (7.6, 3.6, 7.5), tone, soft=3)
    if "cap" in st:
        c = st["cap"]
        b.add(HD, lambda x, y, z: ((x / 11) ** 2 + (y / 10.4) ** 2 + ((z - 2.6) / 7.6) ** 2 <= 1) & (z > 2.6), c)
        b.block(HD @ mov(0, 9.4, 3.2), (6.0, 4.2, 0.9), st.get("brim", c), soft=0.8)
    if "helmet" in st:
        c = st["helmet"]
        b.add(HD, lambda x, y, z: ((x / 11.2) ** 2 + (y / 10.8) ** 2 + ((z - 2.2) / 8.4) ** 2 <= 1) & (z > 2.2), c)
        b.add(HD, lambda x, y, z: ((x / 12.2) ** 2 + (y / 12.2) ** 2 <= 1) & (z > 1.8) & (z < 3.4), c)
        b.add(HD, lambda x, y, z: (np.abs(x) < 1.4) & (z > 4), mix_(c, "#ffffff", 0.35), only="paint")
    if "beanie" in st:
        c = st["beanie"]
        b.add(HD, lambda x, y, z: ((x / 10.8) ** 2 + (y / 10.4) ** 2 + ((z - 2.4) / 8.4) ** 2 <= 1) & (z > 2.4), lambda x, y, z: np.where((np.floor(x) % 2 == 0)[:, None], rgb(c), rgb(c) * 0.86))
        b.add(HD, lambda x, y, z: ((x / 11.2) ** 2 + (y / 10.8) ** 2 <= 1) & (z > 1.8) & (z < 4.4), rgb(c) * 0.8)
    if "phones" in st:
        c = st["phones"]
        b.add(HD, lambda x, y, z: (np.abs(y + 0.8) < 1.5) & (((x / 11.0) ** 2 + (z / 10.9) ** 2) <= 1) & (((x / 9.7) ** 2 + (z / 9.6) ** 2) > 1) & (z > -1), c)
        for sx in (1, -1):
            b.ell(HD @ mov(sx * 9.9, -0.8, -0.8), (2.2, 3.7, 4.1), c)
            b.ell(HD @ mov(sx * 11.7, -0.8, -0.8), (1.0, 2.0, 2.3), st.get("phonelite", "#fff"), glow=(VIOLET, 12) if st.get("hero") else None)
    if "hood" in st:
        # down, bunched behind the neck
        b.ell(torso @ mov(0, -3.6, 7.0), (7.6, 4.6, 3.6), st["hood"])
    return b


def mix_(a, b, t):
    return rgb(a) * (1 - t) + rgb(b) * t


HERO = dict(
    hero=True, skin="#c98b62", blush="#d9745c", hair="#2a1d2e", hairlite="#43304a", cut="messy", eye="#1d1420",
    top="#7c3aed", dark="#5b25bd", sleeve="#7c3aed", cuff="#5b25bd", pocket="#6a2ed6", stripe="#ffe9c9", hood="#6a2ed6",
    pants="#2c3350", shoes="#ff7a45", sole="#fff6e8", sock="#fff0d8",
    phones="#ffe9c9", phonelite="#ff7a45", bag="#ffb83d", strap="#ffb83d", deck="#ff7a45",
)

SPIDER = dict(
    hero=True, spider=True, skin="#dc2433", hair="#dc2433", cut="bald", top="#dc2433", dark="#2348b8", sleeve="#dc2433",
    pants="#2348b8", shoes="#dc2433", sole="#9c1420", sock="#dc2433", cuff="#a31623",
)

STYLES = [
    dict(skin="#8d5a3c", hair="#1c1418", hairlite="#33262b", cut="curly", top="#1fa38a", dark="#157a67", pants="#ece2cf", shoes="#c9503f", stripe="#f6e7bf"),
    dict(skin="#f0c39a", hair="#6b3d22", hairlite="#8a5530", cut="long", top="#f2b544", dark="#d3942a", pants="#f0c39a", skirt="#3e5fa8", shoes="#ffffff", long=False),
    dict(skin="#dba077", hair="#22222c", hairlite="#383846", cut="short", top="#3d4a6b", dark="#2d3852", open="#f3efe6", pants="#b9a183", shoes="#5b3a2a", glasses="#20202a"),
    dict(skin="#6d4430", hair="#17120f", cut="buzz", top="#e4573d", dark="#bd4029", pants="#30384e", shoes="#f3efe6", wide=1.08, zip="#f3efe6", beard=True),
    dict(skin="#eec4a4", hair="#c65a7c", hairlite="#e07c9b", cut="bob", top="#383349", dark="#2a2637", pants="#6f6a8c", shoes="#e8c84b", check="#4a4460"),
    dict(skin="#c58a5e", hair="#3a2519", cut="short", helmet="#ffc21a", top="#ff8a2b", dark="#e06f14", vest="#fff2b0", pants="#33507a", shoes="#6a4a30", long=False, wide=1.06),
    dict(skin="#e8b98f", hair="#d9d4cc", hairlite="#f2eee7", cut="bun", top="#8a5a86", dark="#6d4469", pants="#51485f", shoes="#3b3342", glasses="#a8433b", skirt="#6d4469"),
    dict(skin="#a96f49", hair="#241a16", cut="short", cap="#2f7dd1", brim="#1f5c9f", top="#f1ede4", dark="#d8d1c3", stripe="#2f7dd1", pants="#3f4657", shoes="#e4573d", long=False),
    dict(skin="#f3cfae", hair="#e0a94e", hairlite="#f1c678", cut="messy", beanie="#c94b4b", top="#5f8f5a", dark="#4a7246", pants="#4d3d33", shoes="#e9dfcb", hood="#4a7246"),
    dict(skin="#7d5038", hair="#15100f", cut="bun", top="#e783a6", dark="#cc6489", pants="#f4ecdf", shoes="#7a4bd0", pocket="#cc6489"),
]


def gait(p, run=0.0):
    """a stride at phase p (0-1): opposite arm and leg, weight dropping on each step"""
    a = 2 * math.pi * p
    A = 0.62 + run * 0.32
    s = math.sin(a)
    kn = lambda q: max(0.0, math.sin(q + 0.9)) * (0.85 + run * 0.5)
    return dict(
        leg=(A * s, -A * s), knee=(kn(a + math.pi), kn(a)), arm=(-A * 0.85 * s, A * 0.85 * s),
        elbow=(0.35 + run * 0.7, 0.35 + run * 0.7), bob=abs(math.cos(a)) * 1.5 - 0.9, lean=0.05 + run * 0.16, twist=-0.13 * s, spread=0.08,
    )


R = dict(ao=0.34, outline=0.45, bevel=7)


def frame(b):
    return render(b, **R)


HEADINGS8 = [i * math.pi / 4 for i in range(8)]  # down, then clockwise from above
