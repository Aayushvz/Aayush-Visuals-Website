"""
Mountains, made the way mountains are: the ground is pushed up, rivers cut it
into valleys, rain cuts the valleys into gullies, and what is too steep falls.
Then a low sun, with the shadows it throws, seen through a lens.

Nothing here has a colour. What comes out are pictures of numbers (how much
sun, how open to the sky, what it is made of), and the page gives them the
colours of whatever hour it is there.
"""
import numpy as np
from numba import njit, prange
from scipy.ndimage import gaussian_filter, zoom

TAU = 2 * np.pi


def hash2(ix, iy, seed):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + seed * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    a = (n ^ (n >> 16)) & 0xFFFFFFFF
    b = (a * 2246822519 + 3266489917) & 0xFFFFFFFF
    b = (b ^ (b >> 15)) & 0xFFFFFFFF
    return a.astype(np.float32) / 4294967296, b.astype(np.float32) / 4294967296


def noise(x, y, seed):
    """gradient noise, about -1 to 1"""
    ix, iy = np.floor(x), np.floor(y)
    fx, fy = (x - ix).astype(np.float32), (y - iy).astype(np.float32)
    ux, uy = fx**3 * (fx * (fx * 6 - 15) + 10), fy**3 * (fy * (fy * 6 - 15) + 10)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            a = hash2(ix + dx, iy + dy, seed)[0] * TAU
            out = out + (np.cos(a) * (fx - dx) + np.sin(a) * (fy - dy)) * (ux if dx else 1 - ux) * (uy if dy else 1 - uy)
    return out * 1.5


def fbm(x, y, seed, octaves=5):
    return sum(noise(x * 2.03**o, y * 2.03**o, seed + o) * 0.5**o for o in range(octaves))


def grid(n, size):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) * (size / n)
    return x, y


@njit(cache=True)
def _rivers(h, up, c, steps, k, m, talus, seed):
    """water spreads over every way down, gathers, and cuts by how much there is of it"""
    np.random.seed(seed)
    n = h.shape[0]
    dy = np.array([-1, -1, -1, 0, 0, 1, 1, 1]); dx = np.array([-1, 0, 1, -1, 1, -1, 0, 1])
    d = np.array([1.41421356, 1, 1.41421356, 1, 1, 1.41421356, 1, 1.41421356]) * c
    s = np.zeros(8); area = np.ones((n, n))
    for it in range(steps):
        order = np.argsort(h.ravel())
        area[:] = c * c
        for q in range(n * n - 1, -1, -1):
            i, j = order[q] // n, order[q] % n
            tot = 0.0
            for e in range(8):
                a, b = i + dy[e], j + dx[e]; s[e] = 0
                if 0 <= a < n and 0 <= b < n and h[a, b] < h[i, j]:
                    s[e] = ((h[i, j] - h[a, b]) / d[e]) ** 1.6; tot += s[e]
            if tot > 0:
                for e in range(8):
                    if s[e] > 0: area[i + dy[e], j + dx[e]] += area[i, j] * s[e] / tot
        for q in range(n * n):
            i, j = order[q] // n, order[q] % n
            top = 0.0; low = h[i, j]; far = c
            for e in range(8):
                a, b = i + dy[e], j + dx[e]
                if 0 <= a < n and 0 <= b < n:
                    g = (h[i, j] - h[a, b]) / d[e] * (0.75 + 0.5 * np.random.random())
                    if g > top: top = g; low = h[a, b]; far = d[e]
            f = k * area[i, j] ** m / far
            v = h[i, j] + up[i, j]
            if top > 0: v = (v + f * low) / (1 + f)
            if v - low > talus * far: v = low + talus * far + (v - low - talus * far) * 0.55
            h[i, j] = v
    return area


@njit(cache=True)
def _rain(h, drops, seed, radius, soft, cap, take, give, dry, keep, life=70):
    """single drops running downhill, picking ground up where they are fast and laying it down where they are slow"""
    np.random.seed(seed); n = h.shape[0]; r = radius; bw = 0.0
    for a in range(-r, r + 1):
        for b in range(-r, r + 1): bw += max(0.0, r + 0.5 - np.sqrt(a * a + b * b))
    for _ in range(drops):
        x, y = np.random.random() * (n - 3) + 1, np.random.random() * (n - 3) + 1
        vx = vy = 0.0; sp = 1.0; w = 1.0; load = 0.0
        for _ in range(life):
            i, j = int(y), int(x); u, v = x - j, y - i
            a, b, cc, dd = h[i, j], h[i, j + 1], h[i + 1, j], h[i + 1, j + 1]
            gx = (b - a) * (1 - v) + (dd - cc) * v; gy = (cc - a) * (1 - u) + (dd - b) * u
            here = a * (1 - u) * (1 - v) + b * u * (1 - v) + cc * (1 - u) * v + dd * u * v
            vx = vx * keep - gx * (1 - keep); vy = vy * keep - gy * (1 - keep)
            l = np.sqrt(vx * vx + vy * vy)
            if l < 1e-9: break
            vx /= l; vy /= l; x += vx; y += vy
            if x < 1 or y < 1 or x >= n - 2 or y >= n - 2: break
            p, q = int(y), int(x); u2, v2 = x - q, y - p
            dh = h[p, q] * (1 - u2) * (1 - v2) + h[p, q + 1] * u2 * (1 - v2) + h[p + 1, q] * (1 - u2) * v2 + h[p + 1, q + 1] * u2 * v2 - here
            room = max(-dh, soft) * sp * w * cap
            if load > room or dh > 0:
                put = min(dh, load) if dh > 0 else (load - room) * give
                load -= put
                h[i, j] += put * (1 - u) * (1 - v); h[i, j + 1] += put * u * (1 - v); h[i + 1, j] += put * (1 - u) * v; h[i + 1, j + 1] += put * u * v
            else:
                get = min((room - load) * take, -dh); load += get
                for a2 in range(-r, r + 1):
                    for b2 in range(-r, r + 1):
                        wt = r + 0.5 - np.sqrt(a2 * a2 + b2 * b2)
                        if wt > 0 and 0 <= i + a2 < n and 0 <= j + b2 < n: h[i + a2, j + b2] -= get * wt / bw
            sp = np.sqrt(max(0.0, sp * sp - dh * 4 / 0.01)) if dh < 0 else sp * 0.9
            sp = min(sp, 3.0); w *= 1 - dry


@njit(parallel=True, cache=True)
def _sun(h, c, dx, dy, tan, blur):
    """1 in the sun, 0 in shadow, and in between at a shadow's edge, more so the further off what throws it is"""
    n = h.shape[0]; out = np.ones((n, n), np.float32); top = h.max()
    for i in prange(n):
        for j in range(n):
            s = 1.5; see = 1.0; base = h[i, j]
            while True:
                y, x = i + dy * s, j + dx * s
                if x < 0 or y < 0 or x >= n - 1 or y >= n - 1: break
                z = base + tan * s * c
                if z > top: break
                p, q = int(y), int(x); v, u = y - p, x - q
                g = h[p, q] * (1 - u) * (1 - v) + h[p, q + 1] * u * (1 - v) + h[p + 1, q] * (1 - u) * v + h[p + 1, q + 1] * u * v
                see = min(see, 0.5 - (g - z) / (blur * s * c + 0.6 * c))
                if see <= 0: see = 0.0; break
                s += 0.8 + s * 0.012
            out[i, j] = see
    return out


def light(h, size, az, el, blur=0.03):
    """-> how much sun lands on it, and how open it is to the sky"""
    n = h.shape[0]; c = size / n
    gy, gx = np.gradient(h, c); l = np.sqrt(gx * gx + gy * gy + 1)
    lit = np.clip((-gx * np.cos(el) * np.cos(az) - gy * np.cos(el) * np.sin(az) + np.sin(el)) / l, 0, 1)
    see = _sun(h.astype(np.float32), c, np.cos(az), np.sin(az), np.tan(el), blur)
    sky = 1 / l**0.35
    for r in (2, 6, 18, 54):
        sky = sky * np.clip(1 - np.clip(gaussian_filter(h, r) - h, 0, None) / (r * c) * 1.1, 0.3, 1)
    return (lit * see).astype(np.float32), sky.astype(np.float32)


@njit(parallel=True, cache=True)
def _lens(h, c, w, t, ex, ey, ez, horizon, fov, near, far, yaw):
    """how far off the ground is behind every point of the picture: 0 is sky"""
    n = h.shape[0]; f = (w / 2) / np.tan(fov / 2); top = h.max()
    where = np.zeros((t, w, 3), np.float32)
    for i in prange(w):
        a = (i + 0.5 - w / 2) / f; row = t - 1; z = near; was = near; oldr = 1e9
        dx = np.cos(yaw) * a + np.sin(yaw); dy = np.cos(yaw) - np.sin(yaw) * a
        while z < far and row >= 0:
            x, y = (ex + dx * z) / c, (ey + dy * z) / c
            if 0 <= x < n - 1 and 0 <= y < n - 1:
                p, q = int(y), int(x); v, u = y - p, x - q
                g = h[p, q] * (1 - u) * (1 - v) + h[p, q + 1] * u * (1 - v) + h[p + 1, q] * (1 - u) * v + h[p + 1, q + 1] * u * v
                r = t * horizon - (g - ez) / z * f
                if oldr > 1e8: # the first of it: what is below that is not in this slice
                    while row >= 0 and row + 0.5 >= r: row -= 1
                while row >= 0 and row + 0.5 >= r:
                    k = 1.0 if oldr <= r or oldr > 1e8 else min(1.0, max(0.0, (oldr - row - 0.5) / (oldr - r)))
                    zz = was + (z - was) * k
                    where[row, i, 0] = zz; where[row, i, 1] = (ex + dx * zz) / c; where[row, i, 2] = (ey + dy * zz) / c
                    row -= 1
                oldr = r
            was = z; z += max(c * 0.35, z / f * 0.8)
    return where


def look(h, size, w, t, eye, horizon=0.5, fov=60, near=0.3, far=9.0, yaw=0.0):
    return _lens(h.astype(np.float32), size / h.shape[0], w, t, *[float(e) for e in eye], horizon, np.radians(fov), near, far, np.radians(yaw))


@njit(parallel=True, cache=True)
def pick(m, where):
    """what a map says at every point of the picture"""
    t, w = where.shape[:2]; n = m.shape[0]; out = np.zeros((t, w), np.float32)
    for i in prange(t):
        for j in range(w):
            if where[i, j, 0] > 0:
                x, y = min(max(where[i, j, 1], 0), n - 1.001), min(max(where[i, j, 2], 0), n - 1.001)
                p, q = int(y), int(x); v, u = y - p, x - q
                out[i, j] = m[p, q] * (1 - u) * (1 - v) + m[p, q + 1] * u * (1 - v) + m[p + 1, q] * (1 - u) * v + m[p + 1, q + 1] * u * v
    return out


def carve(size, seed, up, high, rivers=((192, 260), (384, 110), (640, 30)), talus=1.15):
    """`up(x, y)` is where the ground is pushed up; the result is `high` km at its highest"""
    h = None
    for i, (k, steps) in enumerate(rivers):
        x, y = grid(k, size); u = np.clip(up(x, y), 0.004, None)
        if h is None: h = 0.02 * u + 0.004 * fbm(x * 1.5, y * 1.5, seed)
        else: h = zoom(h, k / h.shape[0], order=3) + 0.006 * fbm(x * k / 60, y * k / 60, seed + 5)
        h = h.astype(np.float64)
        _rivers(h, u * 0.012, size / k, steps, 0.055, 0.45, talus, seed + i)
    return (h * (high / h.max())).astype(np.float32)


def crag(x, y, seed, octaves=4):
    """broken rock: flat faces meeting at sharp edges"""
    out = 0; amp = 1.0; f = 1.0
    for o in range(octaves):
        px, py = x * f + 0.3 * noise(x * f * 0.7, y * f * 0.7, seed + 50 + o), y * f
        ix, iy = np.floor(px), np.floor(py); a = b = 9.0; tilt = 0
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                h1, h2 = hash2(ix + dx, iy + dy, seed + o); rx, ry = px - ix - dx - h1, py - iy - dy - h2
                d = rx * rx + ry * ry; t1, t2 = hash2(ix + dx + 31, iy + dy + 17, seed + o)
                near = d < a; tilt = np.where(near, rx * (t1 - 0.5) + ry * (t2 - 0.5) + 0.5 * t1, tilt); a = np.where(near, d, a)
        out = out + tilt * amp; amp *= 0.5; f *= 2.1
    return out


def rough(h, n, size, seed, rain=0.18, rock=1.0):
    """from the lie of the land to the land: broken rock where it is steep, and gullies the rain left"""
    x, y = grid(n, size); h = zoom(h, n / h.shape[0], order=3); c = size / n
    gy, gx = np.gradient(gaussian_filter(h, n / 300), c); steep = np.clip((np.hypot(gx, gy) - 0.45) / 0.5, 0, 1)
    h = h + rock * steep * (0.050 * (crag(x * 5, y * 5, seed + 20) - 0.5) + 0.012 * fbm(x * 6, y * 6, seed + 30, 3)) + (1 - steep) * 0.006 * fbm(x * 5, y * 5, seed + 31, 4)
    if rain:
        q = (h / c).astype(np.float64) * 0.01 # drops see heights in cells
        _rain(q, int(n * n * rain), seed, 2, 0.0006, 4.0, 0.3, 0.3, 0.02, 0.12)
        h = q * 100 * c
    return h.astype(np.float32)


@njit(parallel=True, cache=True)
def _wood(n, c, per, seed, ok, tall):
    out = np.zeros((n, n), np.float32); kind = np.zeros((n, n), np.float32)
    def r(a, b, s):
        v = (a * 374761393 + b * 668265263 + s * 1274126177) & 0xFFFFFFFF
        v = ((v ^ (v >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((v ^ (v >> 16)) & 0xFFFF) / 65536.0
    for i in prange(n):
        for j in range(n):
            y, x = i * c * per, j * c * per; iy, ix = int(y), int(x); top = 0.0
            for a in range(iy - 1, iy + 2):
                for b in range(ix - 1, ix + 2):
                    h1, h2, h3 = r(b, a, seed), r(b, a, seed + 1), r(b, a, seed + 2)
                    ty, tx = a + h1, b + h2; p, q = int(ty / per / c), int(tx / per / c)
                    if p < 0 or q < 0 or p >= n or q >= n or ok[p, q] < h3: continue
                    size = 0.55 + 0.75 * h1 * h3 + 0.2 * h2; d = np.sqrt((y - ty) ** 2 + (x - tx) ** 2) / (0.42 + 0.22 * size)
                    if d < 1: top = max(top, (1 - d) ** 1.15 * size)
            out[i, j] = top * tall; kind[i, j] = min(1.0, top * 6)
    return out, kind


def forest(h, size, seed, line, per=30, tall=0.036):
    """conifers up to the tree line, thinning out towards it, in stands with clearings between"""
    n = h.shape[0]; x, y = grid(n, size); gy, gx = np.gradient(gaussian_filter(h, 4), size / n)
    ok = np.clip((line + 0.10 * fbm(x * 1.6, y * 1.6, seed + 7) - h) / 0.10, 0, 1) * np.clip((1.35 - np.hypot(gx, gy)) / 0.35, 0, 1)
    ok = ok * np.clip((fbm(x * 0.9, y * 0.9, seed + 8) + 0.30) / 0.14, 0, 1)
    return _wood(n, size / n, per, seed, ok.astype(np.float32), tall)


@njit(parallel=True, cache=True)
def _face(h, solid, c, w, t, px, cp, sp):
    """a mountainside seen from straight ahead and a little above, without
    perspective, so the picture can be as tall as the climb. w, t: its size;
    px: how many of its points go in a kilometre."""
    n, m = h.shape
    where = np.zeros((t, w, 3), np.float32)
    for i in prange(w):
        x = (i + 0.5) / px / c; row = t - 1; j = min(max(int(x), 0), m - 2); u = x - j
        old = -1e9; oldy = 0.0
        y = 0.0
        while y < n - 1 and row >= 0:
            q = int(y); v = y - q
            g = (h[q, j] * (1 - u) + h[q, j + 1] * u) * (1 - v) + (h[q + 1, j] * (1 - u) + h[q + 1, j + 1] * u) * v
            s = (g * cp + y * c * sp) * px
            while row >= 0 and t - row - 0.5 <= s:
                k = 1.0 if old < -1e8 or s <= old else (t - row - 0.5 - old) / (s - old)
                yy = oldy + (y - oldy) * min(1.0, max(0.0, k))
                if solid[int(yy), j] > 0.5:
                    where[row, i, 0] = 1; where[row, i, 1] = x; where[row, i, 2] = yy
                row -= 1
            old = max(old, s); oldy = y; y += 0.4
    return where


def face(h, solid, c, w, t, px, pitch):
    return _face(h.astype(np.float32), solid.astype(np.float32), c, w, t, px, np.cos(np.radians(pitch)), np.sin(np.radians(pitch)))


@njit(parallel=True, cache=True)
def pick2(m, where):
    """pick(), for a map that is not square"""
    t, w = where.shape[:2]; a, b = m.shape; out = np.zeros((t, w), np.float32)
    for i in prange(t):
        for j in range(w):
            if where[i, j, 0] > 0:
                x, y = min(max(where[i, j, 1], 0), b - 1.001), min(max(where[i, j, 2], 0), a - 1.001)
                p, q = int(y), int(x); v, u = y - p, x - q
                out[i, j] = m[p, q] * (1 - u) * (1 - v) + m[p, q + 1] * u * (1 - v) + m[p + 1, q] * (1 - u) * v + m[p + 1, q + 1] * u * v
    return out
