"""
A very small voxel sculptor and renderer for the playground city.

One voxel is one pixel of the finished art. Models are seen from the south
and above, with the ground plane undistorted: x runs right, y runs down the
screen (towards the viewer), z runs straight up it. So a box D deep and H
high is D rows of roof over H rows of wall.

For every pixel the renderer writes
  colour   the model's own colour, darkened a little in the creases
  normal   which way the surface faces, for the lamps in the game
  sun      whether the afternoon sun reaches it
  glow     which of eight coloured lights it gives off, and how strongly
"""
import numpy as np
from numba import njit, prange
from scipy.ndimage import uniform_filter

SUN = np.array([-0.62, 0.34, 0.70])
SUN = SUN / np.linalg.norm(SUN)

# glow colours by index; the game holds the actual values
WARM, PINK, CYAN, GREEN, AMBER, RED, WHITE, VIOLET = range(8)


def rgb(c):
    if isinstance(c, str):
        c = c.lstrip("#")
        c = "".join(k * 2 for k in c) if len(c) == 3 else c
        return np.array([int(c[i : i + 2], 16) for i in (0, 2, 4)], np.float32)
    return np.array(c, np.float32)


def mix(a, b, t):
    return rgb(a) * (1 - t) + rgb(b) * t


def h3(x, y, z, s=0):
    """a repeatable random number for a place"""
    x, y, z = (v.astype(np.int64) if isinstance(v, np.ndarray) else v for v in (x, y, z))
    n = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFFFF) / 4294967295.0


class Vox:
    def __init__(self, w, d, h):
        self.w, self.d, self.h = int(w), int(d), int(h)
        s = (self.w, self.d, self.h)
        self.occ = np.zeros(s, bool)
        self.col = np.zeros(s + (3,), np.float32)
        self.glow = np.zeros(s, np.uint8)  # index << 4 | strength 0-15
        self.X, self.Y, self.Z = np.ogrid[0 : self.w, 0 : self.d, 0 : self.h]

    # ── shapes ──────────────────────────────────────────────────────
    def _put(self, sl, m, c, glow, only):
        """fill mask m inside slice sl with c (a colour, or a function of x, y, z)"""
        if only == "paint":
            m = m & self.occ[sl]
        elif only == "cut":
            self.occ[sl] &= ~m
            return self
        else:
            self.occ[sl] |= m
        if callable(c):
            xs, ys, zs = np.nonzero(m)
            v = c(xs + sl[0].start, ys + sl[1].start, zs + sl[2].start)
            self.col[sl][xs, ys, zs] = v
        else:
            self.col[sl][m] = rgb(c)
        self.glow[sl][m] = 0 if glow is None else (glow[0] << 4 | int(glow[1]))
        return self

    def _sl(self, x0, x1, y0, y1, z0, z1):
        f = lambda a, n: int(max(0, min(n, a)))
        return (
            slice(f(np.floor(x0), self.w), f(np.ceil(x1), self.w)),
            slice(f(np.floor(y0), self.d), f(np.ceil(y1), self.d)),
            slice(f(np.floor(z0), self.h), f(np.ceil(z1), self.h)),
        )

    def box(self, x0, x1, y0, y1, z0, z1, c="#fff", glow=None, only=None):
        sl = self._sl(round(x0), round(x1), round(y0), round(y1), round(z0), round(z1))
        m = np.ones([s.stop - s.start if s.stop > s.start else 0 for s in sl], bool)
        if m.size == 0:
            return self
        return self._put(sl, m, c, glow, only)

    def shape(self, x0, x1, y0, y1, z0, z1, fn, c="#fff", glow=None, only=None):
        """fn(x, y, z) -> bool, at voxel centres"""
        sl = self._sl(x0, x1, y0, y1, z0, z1)
        X = self.X[sl[0]] + 0.5
        Y = self.Y[:, sl[1]] + 0.5
        Z = self.Z[:, :, sl[2]] + 0.5
        if X.size == 0 or Y.size == 0 or Z.size == 0:
            return self
        m = np.broadcast_to(fn(X, Y, Z), (X.size, Y.size, Z.size))
        return self._put(sl, np.array(m), c, glow, only)

    def ball(self, x, y, z, rx, ry=None, rz=None, c="#fff", glow=None, only=None):
        ry = rx if ry is None else ry
        rz = rx if rz is None else rz
        return self.shape(x - rx, x + rx, y - ry, y + ry, z - rz, z + rz,
            lambda X, Y, Z: ((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2 + ((Z - z) / rz) ** 2 <= 1, c, glow, only)

    def cyl(self, x, y, r, z0, z1, c="#fff", glow=None, only=None, r1=None):
        r1 = r if r1 is None else r1
        rm = max(r, r1)
        return self.shape(x - rm, x + rm, y - rm, y + rm, z0, z1,
            lambda X, Y, Z: (X - x) ** 2 + (Y - y) ** 2 <= (r + (r1 - r) * (Z - z0) / max(1e-6, z1 - z0)) ** 2, c, glow, only)

    def rod(self, a, b, r, c="#fff", glow=None, only=None, r1=None):
        """a round bar from a to b, r at a and r1 at b"""
        a, b = np.array(a, float), np.array(b, float)
        r1 = r if r1 is None else r1
        rm = max(r, r1)
        lo, hi = np.minimum(a, b) - rm, np.maximum(a, b) + rm
        ab = b - a
        L = max(1e-9, float(ab @ ab))

        def fn(X, Y, Z):
            t = np.clip(((X - a[0]) * ab[0] + (Y - a[1]) * ab[1] + (Z - a[2]) * ab[2]) / L, 0, 1)
            d2 = (X - a[0] - ab[0] * t) ** 2 + (Y - a[1] - ab[1] * t) ** 2 + (Z - a[2] - ab[2] * t) ** 2
            return d2 <= (r + (r1 - r) * t) ** 2

        return self.shape(lo[0], hi[0], lo[1], hi[1], lo[2], hi[2], fn, c, glow, only)

    def prism(self, x0, x1, y0, y1, z0, z1, axis="x", c="#fff", glow=None, only=None, over=0):
        """a pitched roof: the ridge runs along axis"""
        if axis == "x":
            m, half = (y0 + y1) / 2, (y1 - y0) / 2
            f = lambda X, Y, Z: (np.abs(Y - m) / half + (Z - z0) / (z1 - z0) <= 1) & (X > 0)
        else:
            m, half = (x0 + x1) / 2, (x1 - x0) / 2
            f = lambda X, Y, Z: (np.abs(X - m) / half + (Z - z0) / (z1 - z0) <= 1) & (Y > 0)
        return self.shape(x0, x1, y0, y1, z0, z1, f, c, glow, only)

    def stamp(self, o, x, y, z):
        """another model, set into this one"""
        x, y, z = int(x), int(y), int(z)
        a = [max(0, -x), max(0, -y), max(0, -z)]
        b = [min(o.w, self.w - x), min(o.d, self.d - y), min(o.h, self.h - z)]
        if any(q <= p for p, q in zip(a, b)):
            return self
        so = tuple(slice(p, q) for p, q in zip(a, b))
        st = (slice(x + a[0], x + b[0]), slice(y + a[1], y + b[1]), slice(z + a[2], z + b[2]))
        m = o.occ[so]
        self.occ[st] |= m
        self.col[st][m] = o.col[so][m]
        self.glow[st][m] = o.glow[so][m]
        return self


@njit(cache=True)
def _trace(occ):
    W, D, H = occ.shape
    R = D + H
    hit = np.full((R, W, 3), -1, np.int32)
    top = np.zeros((R, W), np.uint8)
    for sx in range(W):
        for r in range(R):
            v = r - H
            for z in range(H - 1, -1, -1):
                y = v + 1 + z
                if 0 <= y < D and occ[sx, y, z]:
                    hit[r, sx, 0], hit[r, sx, 1], hit[r, sx, 2] = sx, y, z
                    top[r, sx] = 1
                    break
                y = v + z
                if 0 <= y < D and occ[sx, y, z]:
                    hit[r, sx, 0], hit[r, sx, 1], hit[r, sx, 2] = sx, y, z
                    break
    return hit, top


@njit(cache=True, parallel=True)
def _sun(occ, hit, nx, ny, nz, sx_, sy_, sz_):
    R, W, _ = hit.shape
    w, d, h = occ.shape
    out = np.zeros((R, W), np.float32)
    for r in prange(R):
        for c in range(W):
            if hit[r, c, 0] < 0:
                continue
            # start clear of the surface, or it shadows itself
            x = hit[r, c, 0] + 0.5 + nx[r, c] * 1.7
            y = hit[r, c, 1] + 0.5 + ny[r, c] * 1.7
            z = hit[r, c, 2] + 0.5 + nz[r, c] * 1.7
            lit = 1.0
            for _i in range(400):
                xi, yi, zi = int(np.floor(x)), int(np.floor(y)), int(np.floor(z))
                if zi >= h or xi < 0 or xi >= w or yi < 0 or yi >= d:
                    break
                if zi >= 0 and occ[xi, yi, zi]:
                    lit = 0.0
                    break
                x += sx_
                y += sy_
                z += sz_
            out[r, c] = lit
    return out


def render(m: Vox, levels=0, ao=0.62, outline=0.0, bevel=5, flat=False):
    """-> dict of arrays, cropped, with the anchor (ground, front edge centre)"""
    pad = 12
    occ = np.zeros((m.w + pad * 2, m.d + pad * 2, m.h + pad), bool)
    occ[pad : pad + m.w, pad : pad + m.d, : m.h] = m.occ
    hit, top = _trace(m.occ)
    ok = hit[..., 0] >= 0
    solid = np.pad(occ, ((0, 0), (0, 0), (pad, 0)), constant_values=not flat)  # the ground is there too
    f = solid.astype(np.float32)
    hx, hy, hz = (np.where(ok, hit[..., i], 0) for i in range(3))
    P = (hx + pad, hy + pad, hz + pad)

    d = uniform_filter(f, bevel, mode="nearest")
    g = [np.gradient(d, axis=i)[P] for i in range(3)]
    n = -np.stack(g, -1)
    # lean it towards the face actually seen, so flat walls stay flat
    face = np.where(top[..., None] == 1, [0, 0, 1.0], [0, 1.0, 0])
    L = np.linalg.norm(n, axis=-1, keepdims=True)
    n = np.where(L > 1e-5, n / np.maximum(L, 1e-5), face)
    n = n + face * 0.55
    n /= np.linalg.norm(n, axis=-1, keepdims=True)

    # creases: how full the air just off the surface is, near and wide
    occl = np.zeros(ok.shape, np.float32)
    lim = [s - 1 for s in f.shape]
    for size, k in ((5, 0.4), (13, 0.75)):
        b = uniform_filter(f, size, mode="nearest")
        q = tuple(np.clip(np.round(P[i] + n[..., i] * size * 0.5).astype(int), 0, lim[i]) for i in range(3))
        occl += np.clip(b[q] - 0.12, 0, 1) * k
    shade = 1 - np.clip(occl, 0, 1) * ao

    sun = _sun(m.occ, hit, n[..., 0], n[..., 1], n[..., 2], *SUN.astype(np.float64))
    col = m.col[hx, hy, hz] * shade[..., None]
    if outline:
        # where one part stands in front of another, a darker line
        depth = np.where(ok, hy + hz, -99)
        e = np.zeros(ok.shape, bool)
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
            nb = np.roll(depth, s, ax)
            e |= (nb - depth > 5)
        col = np.where((e & ok)[..., None], col * (1 - outline), col)
    if levels:
        col = np.round(col / levels) * levels
    glow = np.where(ok, m.glow[hx, hy, hz], 0).astype(np.uint8)

    rows, cols = np.nonzero(ok)
    r0, r1, c0, c1 = rows.min(), rows.max() + 1, cols.min(), cols.max() + 1
    cut = (slice(r0, r1), slice(c0, c1))
    a = ok[cut]
    return {
        "rgb": np.clip(col[cut], 0, 255).astype(np.uint8),
        "a": a,
        "n": np.where(a[..., None], n[cut], 0),
        "sun": sun[cut],
        "glow": glow[cut],
        # the model's own origin (x=0, front edge y=d, z=0) in the cropped image
        "ox": -c0,
        "oy": m.d + m.h - r0,
    }


GLOWS = np.array([[255, 206, 130], [255, 84, 170], [84, 226, 255], [110, 255, 150], [255, 170, 70], [255, 70, 70], [255, 250, 235], [170, 110, 255]], np.float32)


def preview(r, night=False, bg=(120, 128, 120)):
    """roughly what the game's light does, for looking at a model on its own"""
    n, c = r["n"], r["rgb"].astype(np.float32) / 255
    nl = np.clip((n * SUN).sum(-1), 0, 1) * r["sun"]
    if night:
        amb = 0.30 + 0.12 * n[..., 2]
        lit = c * amb[..., None] * np.array([0.62, 0.7, 1.15])
    else:
        amb = 0.50 + 0.14 * n[..., 2]
        lit = c * (amb[..., None] * np.array([0.86, 0.94, 1.1]) + nl[..., None] * np.array([0.78, 0.7, 0.56]))
    k = (r["glow"] & 15).astype(np.float32) / 15
    e = GLOWS[r["glow"] >> 4] / 255
    s = k * (1.0 if night else 0.35)
    lit = lit * (1 - s[..., None] * 0.6) + e * s[..., None]
    out = np.where(r["a"][..., None], lit * 255, np.array(bg, np.float32) * (0.45 if night else 1))
    return np.clip(out, 0, 255).astype(np.uint8)
