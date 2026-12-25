"""
Whoever stands on the summit: a small sculpture, seen from behind.

It is built of round-ended limbs and soft boxes that melt into each other,
in metres, with creases in the cloth, and lit by the sun it looks at, which
is low, ahead and to the right. person(k) gives sun, sky, kind and shape as
the rest of the pictures have them, k points to a centimetre and a half.
"""
import numpy as np
from numba import njit, prange

X0, X1, Y0, Y1 = -0.52, 0.56, -0.06, 1.86  # what of the world is in the picture
UP = 1 / 150  # a metre is 150 points of the summit's picture


@njit(cache=True)
def _h(x, y, z):
    n = (x * 374761393 + y * 668265263 + z * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


@njit(cache=True)
def _n(x, y, z):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); u, v, w = x - i, y - j, z - k
    u, v, w = u * u * (3 - 2 * u), v * v * (3 - 2 * v), w * w * (3 - 2 * w); s = 0.0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): s += _h(i + a, j + b, k + c) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return s * 2 - 1


@njit(cache=True)
def _limb(px, py, pz, ax, ay, az, bx, by, bz, ra, rb):
    dx, dy, dz = bx - ax, by - ay, bz - az; t = ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / (dx * dx + dy * dy + dz * dz); t = min(1.0, max(0.0, t))
    return np.sqrt((px - ax - dx * t) ** 2 + (py - ay - dy * t) ** 2 + (pz - az - dz * t) ** 2) - (ra + (rb - ra) * t)


@njit(cache=True)
def _box(px, py, pz, cx, cy, cz, hx, hy, hz, r):
    x, y, z = abs(px - cx) - hx + r, abs(py - cy) - hy + r, abs(pz - cz) - hz + r
    return np.sqrt(max(x, 0) ** 2 + max(y, 0) ** 2 + max(z, 0) ** 2) + min(max(x, max(y, z)), 0.0) - r


@njit(cache=True)
def _egg(px, py, pz, cx, cy, cz, rx, ry, rz):
    x, y, z = (px - cx) / rx, (py - cy) / ry, (pz - cz) / rz; k = np.sqrt(x * x + y * y + z * z)
    return (k - 1) * min(rx, min(ry, rz))


@njit(cache=True)
def _melt(a, b, k):
    h = max(k - abs(a - b), 0.0) / k
    return min(a, b) - h * h * k * 0.25


@njit(cache=True)
def _world(x, y, z):
    """how far to the nearest part, and which: 0 skin, 1 hair, 2 jacket, 3 pack, 4 trousers, 5 boots, 6 pole, 7 mat, 8 scarf"""
    # trousers: they hang, and fold over the boots
    fold = 0.004 * _n(x * 9, y * 14 + x * 14, z * 9) + 0.0045 * np.sin(y * 62 + x * 25 + 3 * _n(x * 6, y * 6, z * 6)) * np.exp(-((y - 0.20) / 0.10) ** 2)
    legs = _melt(_limb(x, y, z, -0.092, 0.92, 0.0, -0.125, 0.50, -0.02, 0.104, 0.076), _limb(x, y, z, -0.125, 0.50, -0.02, -0.140, 0.12, 0.015, 0.076, 0.066), 0.03)
    legs = min(legs, _melt(_limb(x, y, z, 0.092, 0.92, 0.0, 0.148, 0.51, -0.09, 0.104, 0.077), _limb(x, y, z, 0.148, 0.51, -0.09, 0.168, 0.13, -0.05, 0.077, 0.066), 0.03))
    legs = _melt(legs, _egg(x, y, z, 0.0, 0.93, 0.01, 0.175, 0.12, 0.125), 0.06) + fold
    best, which = legs, 4
    d = min(min(_limb(x, y, z, -0.142, 0.055, 0.03, -0.152, 0.045, -0.13, 0.056, 0.050), _limb(x, y, z, -0.140, 0.13, 0.02, -0.142, 0.06, 0.02, 0.056, 0.058)), min(_limb(x, y, z, 0.170, 0.065, -0.040, 0.192, 0.055, -0.19, 0.056, 0.050), _limb(x, y, z, 0.168, 0.14, -0.050, 0.170, 0.07, -0.050, 0.056, 0.058)))
    d = min(d, min(_box(x, y, z, -0.147, 0.012, -0.045, 0.060, 0.018, 0.125, 0.012), _box(x, y, z, 0.180, 0.022, -0.115, 0.060, 0.018, 0.125, 0.012)))
    if d < best: best, which = d, 5
    # the jacket, a little big, gathered at the hem
    crease = 0.010 * _n(x * 7 + 3, y * 13 + x * 9, z * 7) + 0.005 * _n(x * 17, y * 30 + x * 22, z * 15)
    zz = z * 1.32; body = _melt(_limb(x, y, zz, 0.0, 0.90, 0.0, 0.0, 1.30, 0.0, 0.178, 0.196), _limb(x, y, zz, -0.150, 1.385, 0.0, 0.150, 1.385, 0.0, 0.082, 0.082), 0.10)
    arm = _melt(_limb(x, y, z, -0.205, 1.375, 0.0, -0.300, 1.105, 0.035, 0.080, 0.064), _limb(x, y, z, -0.300, 1.105, 0.035, -0.215, 0.930, -0.075, 0.064, 0.054), 0.04)
    arm = min(arm, _melt(_limb(x, y, z, 0.205, 1.375, 0.0, 0.300, 1.135, -0.02, 0.080, 0.064), _limb(x, y, z, 0.300, 1.135, -0.02, 0.350, 1.060, -0.16, 0.064, 0.050), 0.04))
    body = _melt(body, arm, 0.045); hem = 0.010 * np.exp(-((y - 0.80) / 0.018) ** 2)
    # the hood, down
    hood = _melt(_limb(x, y, z, -0.085, 1.475, 0.045, 0.085, 1.475, 0.045, 0.058, 0.058), _egg(x, y, z, 0.0, 1.430, 0.095, 0.115, 0.075, 0.060), 0.05)
    d = _melt(max(body, 0.775 + 0.02 * _n(x * 8, 1.0, z * 8) - y), hood, 0.03) + crease - hem
    if d < best: best, which = d, 2
    # the pack: a tall sack with a lid, a pocket, a bottle at its side and a mat rolled up under it
    sag = 0.006 * _n(x * 8, y * 11, z * 8 + 5) + 0.003 * _n(x * 24, y * 20, z * 20)
    pack = _box(x, y, z, 0.0, 1.165, 0.205, 0.158 - 0.03 * (y - 1.1), 0.225, 0.095, 0.070); pack = min(pack, _box(x, y, z, 0.0, 1.415, 0.195, 0.150, 0.050, 0.100, 0.045)); pack = _melt(pack, _box(x, y, z, 0.0, 1.085, 0.300, 0.112, 0.115, 0.030, 0.028), 0.012)
    d = pack + sag
    if d < best: best, which = d, 3
    d = min(_limb(x, y, z, 0.182, 1.00, 0.20, 0.182, 1.19, 0.20, 0.037, 0.037), _limb(x, y, z, 0.182, 1.19, 0.20, 0.182, 1.235, 0.20, 0.018, 0.020))
    if d < best: best, which = d, 6
    d = _limb(x, y, z, -0.185, 0.880, 0.205, 0.185, 0.880, 0.205, 0.064, 0.064) + 0.0025 * np.sin(np.sqrt((y - 0.88) ** 2 + (z - 0.205) ** 2) * 700)
    if d < best: best, which = d, 7
    # head, hair, neck
    head = _egg(x, y, z, 0.012, 1.640, -0.015, 0.079, 0.108, 0.092); head = _melt(head, _limb(x, y, z, 0.0, 1.48, 0.0, 0.006, 1.58, -0.005, 0.056, 0.052), 0.03)
    head = min(head, min(_egg(x, y, z, -0.072, 1.632, -0.005, 0.014, 0.030, 0.020), _egg(x, y, z, 0.094, 1.632, -0.010, 0.014, 0.030, 0.020))); head = min(head, _melt(_egg(x, y, z, 0.378, 1.062, -0.215, 0.040, 0.050, 0.044), _limb(x, y, z, 0.352, 1.058, -0.17, 0.375, 1.062, -0.21, 0.034, 0.036), 0.02))
    if head < best: best, which = head, 0
    lock = 0.020 * _n(x * 26 + 0.7 * y * 26, y * 15, z * 26) + 0.010 * _n(x * 55 + y * 30, y * 30, z * 55)
    hair = _melt(_egg(x, y, z, 0.006, 1.692, -0.002, 0.098, 0.088, 0.108), _egg(x, y, z, 0.004, 1.630, 0.035, 0.080, 0.070, 0.072), 0.05) + lock
    if hair < best: best, which = hair, 1
    d = _limb(x, y, z, 0.372, 1.115, -0.225, 0.440, 0.015, -0.16, 0.010, 0.008); d = min(d, _limb(x, y, z, 0.372, 1.120, -0.225, 0.376, 1.040, -0.222, 0.017, 0.015))
    if d < best: best, which = d, 6
    # the scarf, wound round twice
    q = np.sqrt(x * x + ((z - 0.005) * 0.95) ** 2) - 0.082; d = min(np.sqrt(q * q + ((y - 1.512 - 0.10 * x) * 0.85) ** 2), np.sqrt((q - 0.004) ** 2 + ((y - 1.470 + 0.12 * x) * 0.85) ** 2)) - 0.030 + 0.005 * np.sin(np.arctan2(z, x) * 11 + y * 40)
    if d < best: best, which = d, 8
    return best, which


@njit(parallel=True, cache=True)
def _see(w, t, lx, ly, lz):
    out = np.zeros((t, w, 4), np.float32)
    for i in prange(t):
        for j in range(w):
            x, y, z = X0 + (j + 0.5) / w * (X1 - X0), Y1 - (i + 0.5) / t * (Y1 - Y0), 0.6; hit = -1
            for _ in range(140):
                d, m = _world(x, y, z)
                if d < 0.0009: hit = m; break
                z -= d * 0.62
                if z < -0.6: break
            if hit < 0: continue
            e = 0.0022; nx = _world(x + e, y, z)[0] - _world(x - e, y, z)[0]; ny = _world(x, y + e, z)[0] - _world(x, y - e, z)[0]; nz = _world(x, y, z + e)[0] - _world(x, y, z - e)[0]
            l = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9; nx /= l; ny /= l; nz /= l
            see = 1.0; s = 0.02
            for _ in range(40):
                d = _world(x + nx * 0.004 + lx * s, y + ny * 0.004 + ly * s, z + nz * 0.004 + lz * s)[0]; see = min(see, 9 * d / s)
                if see <= 0.01: see = 0.0; break
                s += max(0.008, d * 0.8)
                if s > 1.0: break
            open_ = 1.0
            for q in (0.015, 0.04, 0.09, 0.17): open_ -= max(0.0, q - _world(x + nx * q, y + ny * q, z + nz * q)[0]) * (0.028 / q) ** 0.5 * 5.0
            open_ = min(1.0, max(0.12, open_)); face = nx * lx + ny * ly + nz * lz
            # cloth and hair let a little of a low sun through at their edges
            edge = (1 - max(0.0, nz)) ** 1.7 * max(0.0, 0.18 + 0.95 * nx + 0.42 * ny) * (0.35 + 0.65 * see)
            sun = max(0.0, face) * see * 0.9 + edge * 1.35; sky = open_ * (0.86 + 0.40 * ny + 0.26 * nx)
            back, kind = 0.70, 0.45
            if hit == 0: back, kind = 0.95, 0.50
            elif hit == 1: back, kind = 0.42, 0.40
            elif hit == 2: back, kind = 1.12, 0.50 + 0.02 * _n(x * 60, y * 60, z * 60)
            elif hit == 3:
                back, kind = 0.86, 0.06
                # its straps, its seams and the zip of the pocket
                if abs(abs(x) - 0.088) < 0.0085 and z > 0.22: back, kind = 0.30, 0.3
                if abs(y - 1.362) < 0.005 or (abs(y - 1.165) < 0.004 and abs(x) < 0.10 and z > 0.31): back *= 0.45
            elif hit == 4: back, kind = 0.66, 0.20
            elif hit == 5: back, kind = 0.60, 0.44
            elif hit == 6: back, kind = 0.75, 0.40
            elif hit == 7:
                back, kind = 0.85, 0.52
                if abs(abs(x) - 0.105) < 0.010: back, kind = 0.32, 0.3
            elif hit == 8: back, kind = 1.0, 0.50
            out[i, j, 0] = sun * back; out[i, j, 1] = sky * back; out[i, j, 2] = kind; out[i, j, 3] = 1.0 if hit != 8 else 1.0
    return out


def person(k):
    w, t = int(round((X1 - X0) / UP)) * k, int(round((Y1 - Y0) / UP)) * k
    sun = np.array([0.86, 0.30, -0.42]); sun /= np.linalg.norm(sun)
    out = _see(w * 2, t * 2, *sun); out = out.reshape(t, 2, w, 2, 4).mean((1, 3)); on = out[..., 3]
    return [out[..., i] / np.maximum(on, 1e-3) for i in range(3)] + [on]
