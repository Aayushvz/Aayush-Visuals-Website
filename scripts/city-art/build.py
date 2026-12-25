"""
python build.py          everything
python build.py ground   the ground only, reusing the last atlas

Writes public/playground/city/*.webp and components/playground/city/world-data.json
"""
import base64, json, pathlib, sys, time
import numpy as np
from numba import njit, prange
from PIL import Image
from scipy.ndimage import gaussian_filter, label
import layout as L
from vox import SUN, render
import models, people

ROOT = pathlib.Path(__file__).resolve().parents[2]
ART = ROOT / "public/playground/city"
DATA = ROOT / "components/playground/city/world-data.json"
ART.mkdir(parents=True, exist_ok=True)
T0 = time.time()
say = lambda *a: print(f"{time.time() - T0:6.1f}s", *a, flush=True)


@njit(parallel=True, cache=True)
def cast(occ, x0, y0, W, D, sx, sy, sz):
    """which ground pixels the model keeps the sun off"""
    w, d, h = occ.shape
    out = np.zeros((D, W), np.uint8)
    for j in prange(D):
        for i in range(W):
            x, y, z = x0 + i + 0.5, y0 + j + 0.5, 0.5
            for _ in range(700):
                xi, yi, zi = int(np.floor(x)), int(np.floor(y)), int(z)
                if zi >= h: break
                if 0 <= xi < w and 0 <= yi < d and occ[xi, yi, zi]:
                    out[j, i] = 1
                    break
                x += sx; y += sy; z += sz
    return out


def anchor(m):
    if m.get("foot"): f = m["foot"]; return (f[0] + f[1]) / 2, f[3]
    if m.get("ref"): return m["ref"]
    return m["v"].w / 2, m["v"].d


def models_in(fr):
    """draws each model as it is made, then keeps only the shape it casts"""
    ms = []
    for m in models.everything():
        if fr is not None:
            r = render(m["v"], levels=5)
            ax, ay = anchor(m)
            fr[m["name"]] = (r, r["ox"] + ax, r["oy"] - m["v"].d + ay)
        m["v"].col = m["v"].glow = None
        ms.append(m)
    say(len(ms), "models")
    return ms


def sprites(fr):
    p = people
    def add(name, b):
        r = p.frame(b)
        r["rgb"] = (np.round(r["rgb"] / 5.0) * 5).clip(0, 255).astype(np.uint8)
        fr[name] = (r, r["ox"] + p.CX, r["oy"] - p.D + p.CY + 2)
    H8 = p.HEADINGS8
    hd = {"d": H8[0], "dr": H8[7], "r": H8[6], "ur": H8[5], "u": H8[4]}
    # headings run clockwise from above, so 6 faces right
    leaps = dict(leg=(1.0, -0.5), knee=(1.5, 1.1), arm=(2.5, -0.9), elbow=(0.3, 0.6), lean=0.2, spread=0.35, lift=4)
    for who, st in (("hero", p.HERO), ("spider", p.SPIDER)):
        for d, a in hd.items():
            add(f"{who}-{d}-idle0", p.person(st, a)); add(f"{who}-{d}-idle1", p.person(st, a, bob=-0.7, arm=(0.05, 0.05)))
            for k in range(8):
                add(f"{who}-{d}-walk{k}", p.person(st, a, **p.gait(k / 8)))
                if who == "spider": add(f"{who}-{d}-run{k}", p.person(st, a, **p.gait(k / 8, 1.0)))
            add(f"{who}-{d}-leap", p.person(st, a, **leaps))
            if who == "hero":
                side = dict(crouch=2.4, spread=0.45, knee=(0.55, 0.55), leg=(0.28, 0.28), head=(0, -1.05))
                add(f"hero-{d}-ride0", p.person(st, a, board=1.25, lean=0.12, arm=(0.3, -0.3), **side)); add(f"hero-{d}-ride1", p.person(st, a, board=1.25, lean=0.2, arm=(0.5, -0.5), **{**side, "crouch": 3.2}))
                add(f"hero-{d}-hop", p.person(st, a, board=1.25, lean=0.05, arm=(-0.6, -0.6), lift=5, **{**side, "crouch": 4.0, "spread": 1.1}))
        add(f"{who}-d-blink", p.person({**st, "blink": True}, 0)); add(f"{who}-d-wave0", p.person(st, 0, arm=(2.6, 0), elbow=(0.5, 0.2))); add(f"{who}-d-wave1", p.person(st, 0, arm=(2.6, 0), elbow=(1.0, 0.2)))
    add("spider-d-crouch", p.person(p.SPIDER, 0, crouch=5.5, spread=0.9, knee=(1.5, 1.5), leg=(1.1, 1.1), arm=(0.9, 0.9), elbow=(0.2, 0.2)))
    for i, s in enumerate(p.STYLES):
        for d in ("d", "r", "u"):
            add(f"npc{i}-{d}-idle0", p.person(s, hd[d]))
            for k in range(8): add(f"npc{i}-{d}-walk{k}", p.person(s, hd[d], **p.gait(k / 8)))
        add(f"npc{i}-d-wave0", p.person(s, 0, arm=(2.6, 0), elbow=(0.5, 0.2))); add(f"npc{i}-d-wave1", p.person(s, 0, arm=(2.6, 0), elbow=(1.0, 0.2)))
    say(len(fr), "frames")
    return fr


def pack(fr):
    W = 2048
    order = sorted(fr, key=lambda n: (-fr[n][0]["a"].shape[0], n))
    # shelves, filling gaps with a simple skyline
    sky = np.zeros(W + 1, int)
    pos = {}
    for n in order:
        h, w = fr[n][0]["a"].shape
        w1, h1 = w + 1, h + 1
        from numpy.lib.stride_tricks import sliding_window_view
        top = sliding_window_view(sky[:W], w1)[::4].max(1)
        i = int(np.argmin(top)); x, y = i * 4, int(top[i])
        pos[n] = (x, y); sky[x : x + w1] = y + h1
    H = int(-(-(sky.max() + 5) // 4) * 4)
    say("atlas", W, "x", H)
    col = np.zeros((H, W, 4), np.uint8); nrm = np.zeros((H, W, 3), np.uint8)
    frames = {}
    for n in order:
        r, ax, ay = fr[n]; x, y = pos[n]; a = r["a"]; h, w = a.shape
        col[y : y + h, x : x + w, :3][a] = r["rgb"][a]; col[y : y + h, x : x + w, 3] = a * 255
        q = lambda v: (np.round((np.clip(v, -1, 1) + 1) * 7).astype(np.uint8) * 16 + 16)
        b = nrm[y : y + h, x : x + w]
        b[..., 0][a] = q(r["n"][..., 0])[a]; b[..., 1][a] = q(r["n"][..., 1])[a]
        s = r["glow"]; b[..., 2][a] = np.where(s > 0, (s >> 4) * 16 + 128 + np.minimum(s & 15, 15), np.where(r["sun"] > 0.5, 64, 0))[a]
        frames[n] = [x, y, w, h, round(ax), round(ay)]
    # one white texel block for sparks and bulbs
    col[H - 4 : H, W - 4 : W] = 255; nrm[H - 4 : H, W - 4 : W] = (128, 128, 64)
    Image.fromarray(col).save(ART / "sprites.webp", lossless=True, quality=100, method=6, exact=False)
    Image.fromarray(nrm).save(ART / "surfaces.webp", lossless=True, quality=100, method=6)
    # the one who swings across the title, cut out on his own
    x, y, w, h = frames["spider-r-leap"][:4]
    Image.fromarray(col[y : y + h, x : x + w]).save(ART / "swinger.webp", lossless=True)
    return frames, W, H


def main():
    old = json.loads(DATA.read_text()) if DATA.exists() else None
    keep = "ground" in sys.argv and old
    fr = {}
    ms = models_in(None if keep else fr)
    by = {m["name"]: m for m in ms}
    if keep: frames, AW, AH = old["frames"], *old["atlas"]
    else: frames, AW, AH = pack(sprites(fr))

    img, water, surf, road, reg = L.paint()
    say("painted")
    shadow = np.zeros((L.H, L.W), np.uint8); foot = np.zeros((L.H, L.W), np.float32)
    solid = np.zeros((L.H, L.W), bool)
    solid |= reg["pond"] | reg["sea"]
    lights = []
    cache = {}
    ALL_SOFT = {"flag"}
    for p in L.P:
        m = by[p["n"]]; v = m["v"]; ax, ay = anchor(m)
        ox, oy = int(round(p["x"] - ax)), int(round(p["y"] - ay))
        h = v.h; ex, ey = int(h * 0.9) + 4, int(h * 0.5) + 4
        if p["n"] not in cache: cache[p["n"]] = cast(v.occ, -2, -ey, v.w + ex + 2, v.d + ey, *SUN.astype(np.float64))
        s = cache[p["n"]]
        x0, y0 = ox - 2, oy - ey
        a, b, c, d = max(0, x0), min(L.W, x0 + s.shape[1]), max(0, y0), min(L.H, y0 + s.shape[0])
        if b > a and d > c: shadow[c:d, a:b] |= s[c - y0 : d - y0, a - x0 : b - x0]
        rects = m.get("posts") or ([m["foot"]] if m.get("foot") else [])
        if p.get("wet") or p["n"] in ALL_SOFT: rects = []
        for (fx0, fx1, fy0, fy1) in rects:
            r = (slice(max(0, int(oy + fy0)), max(0, int(oy + fy1))), slice(max(0, int(ox + fx0)), max(0, int(ox + fx1))))
            solid[r] = True; foot[r] = 1
        if m.get("light"):
            z, col, R, k, *off = m["light"]
            dy = off[0] if off else 0; dx = off[1] if len(off) > 1 else 0
            lights.append([p["x"] + dx, p["y"] + 4 + dy, z, col, R, k])
        if m.get("door"):
            lights.append([round(p["x"] + m["door"] - ax), p["y"] + 12, 22, m.get("neon", 0), 170 if "neon" in m else 84, 1.0 if "neon" in m else 0.6])
    # the bridge carries you over the stream
    bx, by_ = 300, 176
    solid[by_ - 38 : by_ - 5, bx - 64 : bx + 64] = False
    solid[by_ - 44 : by_ - 38, bx - 60 : bx + 60] = True; solid[by_ - 5 : by_, bx - 60 : bx + 60] = True
    solid[:46] = True; solid[:, :14] = True; solid[:, -14:] = True; solid[2150:, 880:] = True; solid[-30:] = True
    ao = gaussian_filter(foot, 5); img *= (1 - np.clip(ao, 0, 1) * 0.42 * (1 - foot))[..., None]
    shadow[(water == 2) & (gaussian_filter(shadow.astype(np.float32), 2) < 0.5)] = 0
    img = (np.round(img / 6) * 6).clip(0, 255).astype(np.uint8)
    Image.fromarray(img).save(ART / "ground.webp", lossless=True, quality=100, method=6)
    half = np.zeros((L.H // 2, L.W // 2, 3), np.uint8)
    half[..., 0] = shadow[::2, ::2] * 255; half[..., 1] = water[::2, ::2] * 120
    Image.fromarray(half).save(ART / "ground-info.webp", lossless=True, quality=100, method=6)
    say("ground saved")

    # collision, at eight pixels a cell
    C = 8
    g = solid[: L.H // C * C, : L.W // C * C].reshape(L.H // C, C, L.W // C, C).mean((1, 3)) > 0.35
    places = []
    for pid, model, at in L.PLACES:
        if at is None:
            q = next(p for p in L.P if p["n"] == model); m = by[model]; ax, ay = anchor(m)
            at = (round(q["x"] + m["door"] - ax), q["y"] + 14)
        places.append(dict(id=pid, x=at[0], y=at[1], area=L.AREAS[pid]))
    grown = g.copy(); grown[:, 1:] |= g[:, :-1]; grown[:, :-1] |= g[:, 1:]
    lab, _ = label(~grown)
    home = lab[L.SPAWN[1] // C, L.SPAWN[0] // C]
    for n, x, y in [(p["id"], p["x"], p["y"]) for p in places] + [("tape", *t) for t in L.TAPES]:
        near = lab[max(0, y // C - 2) : y // C + 3, max(0, x // C - 2) : x // C + 3]
        if home not in near: say("!! cannot reach", n, x, y)
    for f in L.FOLK:
        if g[f[3] // C, f[2] // C]: say("!! stands inside something", f)
    sf = surf[16::32, 16::32]
    items = [[p["n"], p["x"], p["y"]] + ([p["sort"]] if "sort" in p else []) for p in L.P]
    DATA.write_text(json.dumps(dict(
        w=L.W, h=L.H, atlas=[AW, AH], spawn=L.SPAWN, cell=C, solid=base64.b64encode(np.packbits(g)).decode(),
        surface=["".join(map(str, r)) for r in sf], districts=[dict(id=d[0], name=d[1], x0=(0, 960, 1920)[d[2]], y0=(0, 744, 1496)[d[3]], x1=(960, 1920, 2880)[d[2]], y1=(744, 1496, 2240)[d[3]]) for d in L.DISTRICTS],
        places=places, tapes=L.TAPES, folk=[dict(id=f[0], style=f[1], x=f[2], y=f[3], face=f[4]) for f in L.FOLK],
        lanes=L.lanes(), strolls=L.strolls(), poles=L.POLES, strings=L.STRINGS, lights=lights, items=items,
        sway=[m["name"] for m in ms if m.get("sway")], frames=frames), separators=(",", ":")))
    # a small picture of the whole city, for the map screen
    pic = img.astype(np.float32) * (1 - 0.3 * shadow[..., None])
    A = np.array(Image.open(ART / "sprites.webp").convert("RGBA")).astype(np.float32)
    N = np.array(Image.open(ART / "surfaces.webp").convert("RGB"))
    for p in sorted(L.P, key=lambda p: p["y"] + p.get("sort", 0)):
        x, y, w, h, ax, ay = frames[p["n"]]; X, Y = p["x"] - ax, p["y"] - ay
        a, b, c, d = max(0, X), min(L.W, X + w), max(0, Y), min(L.H, Y + h)
        s = A[y + c - Y : y + d - Y, x + a - X : x + b - X]; k = s[..., 3:] / 255
        lit = np.where(N[y + c - Y : y + d - Y, x + a - X : x + b - X, 2] == 0, 0.7, 1.0)[..., None]
        pic[c:d, a:b] = pic[c:d, a:b] * (1 - k) + s[..., :3] * lit * k
    full = Image.fromarray(pic.clip(0, 255).astype(np.uint8))
    full.resize((L.W // 3, L.H // 3), Image.LANCZOS).save(ART / "map.webp", quality=80, method=6)
    if len(sys.argv) > 2: full.save(sys.argv[2])
    for f in sorted(ART.iterdir()): say(f.name, f.stat().st_size // 1024, "KB")
    say("data", DATA.stat().st_size // 1024, "KB")


main()
