"""
The photographs on the article posters:  python scripts/article-art/covers.py [slug ...]

The scenes in this folder were generated (Z-Image Turbo, on this laptop) with a
plain green screen on every device. This puts the project's own screen there:
it finds the green, works out its four corners, lays the screenshot in at that
angle and lets anything in front of it (a thumb, an edge) stay in front.

Writes public/articles/<slug>.webp, and <slug>-share.webp at 1200 x 630 for link
previews.
"""
import os
import sys
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "../..")
OUT = os.path.join(ROOT, "public/articles")
WIDTH = 1600  # the scene is enlarged first, so the screens in it stay sharp

# the project's own screen, from public/projects or from screens/ here. The cab's
# is the running app at the tablet's shape: aayushvz.github.io/cat-operator-assistant
SCREENS = {
    "cpgrams-voice-chatbot": "public/projects/cpgrams/m-voice-2.webp",
    "excavator-cab-dashboard-design": "scripts/article-art/screens/cab.webp",
    "airport-food-app-design": "public/projects/layover/app-onboarding.webp",
    "college-fest-website-design": "scripts/article-art/screens/fest.webp",
}

# a plain wall, painted the poster's colour: what it is in the photograph, what it becomes
WALLS = {"cpgrams-voice-chatbot": ((221, 149, 98), (243, 130, 46))}


def paint(rgb, was, now):
    """Only what is about the wall's own colour. Skin, thread and cloth are further off and stay."""
    lab = cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    ref = cv2.cvtColor(np.float32([[was]]) / 255, cv2.COLOR_RGB2LAB)[0, 0]
    d = (lab - ref) * np.float32([0.55, 1.6, 1.0])
    a = np.exp(-((np.linalg.norm(d, axis=2) / 15) ** 4))
    n, part, st, _ = cv2.connectedComponentsWithStats((a > 0.35).astype(np.uint8), connectivity=4)
    wall = (part == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    a = a * cv2.dilate(wall, np.ones((7, 7)))  # a sunlit palm is the same colour, but it is not the wall
    a = cv2.GaussianBlur(cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((9, 9))), (0, 0), 1.6)[..., None]
    f = rgb.astype(np.float32)
    return np.clip(f * (1 - a) + f * (np.float32(now) / np.float32(was)) * a, 0, 255).astype(np.uint8)


# a polished table under the phone, which mirrors the green
MIRRORS = {"airport-food-app-design"}


def unmirror(clean, rgb, quad):
    """Below the phone the red is still the table's own: the other two follow it, as they do beside it."""
    f = rgb.astype(np.float32)
    top, left, right = int(quad[2:, 1].min()), quad[:, 0].min(), quad[:, 0].max()
    wide = right - left
    at = np.zeros(f.shape[:2], np.float32)
    at[top:, int(max(0, left - wide * 0.5)) : int(right + wide * 0.5)] = 1
    lead = f[..., 1] - 0.5 * (f[..., 0] + f[..., 2])
    wood = (at > 0) & (lead < 8) & (f[..., 0] > 90) & (f[..., 0] > f[..., 2] + 20)
    hue = np.median(f[wood] / f[wood][:, :1], axis=0)
    a = cv2.GaussianBlur(np.clip((lead - 6) / 14, 0, 1) * at, (0, 0), 3)[..., None]
    return clean * (1 - a) + f[..., :1] * hue * a


def green(rgb):
    """0..1, how much of each pixel is screen."""
    f = rgb.astype(np.float32)
    lead = f[..., 1] - np.maximum(f[..., 0], f[..., 2])
    return np.clip((lead - 30) / 70, 0, 1)


def corners(mask):
    """Straight lines through the middle of each side: rounded corners and a thumb do not pull them."""
    m = (mask > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    hull = cv2.convexHull(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0][0])
    box = cv2.boxPoints(cv2.minAreaRect(hull))
    s, d = box.sum(1), box[:, 1] - box[:, 0]
    rough = np.array([box[s.argmin()], box[d.argmin()], box[s.argmax()], box[d.argmax()]])
    edge = np.argwhere(cv2.morphologyEx(m, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)))[:, ::-1].astype(np.float32)
    lines = []
    for i in range(4):
        a, b = rough[i], rough[(i + 1) % 4]
        u = (b - a) / np.linalg.norm(b - a)
        t = (edge - a) @ u / np.linalg.norm(b - a)
        off = np.abs((edge - a) @ np.array([-u[1], u[0]]))
        p = edge[(t > 0.12) & (t < 0.88) & (off < 0.06 * np.linalg.norm(b - a) + 6)]
        vx, vy, x, y = cv2.fitLine(p, cv2.DIST_HUBER, 0, 0.01, 0.01).ravel()
        lines.append(np.array([vy, -vx, vx * y - vy * x]))
    hit = [np.cross(lines[i - 1], lines[i]) for i in range(4)]
    return np.float32([[h[0] / h[2], h[1] / h[2]] for h in hit])


def fit(shot, quad):
    side = lambda a, b: np.linalg.norm(quad[a] - quad[b])
    want = (side(0, 3) + side(1, 2)) / (side(0, 1) + side(3, 2))
    h, w = shot.shape[:2]
    if abs(h / w / want - 1) < 0.08:
        return shot  # near enough: better a hair squashed than a button cut in half
    return shot[: round(w * want)] if h / w > want else shot[:, : round(h / want)]


def compose(slug):
    rgb = np.array(Image.open(os.path.join(HERE, slug + ".webp")).convert("RGB"))
    k = WIDTH / rgb.shape[1]
    rgb = cv2.resize(rgb, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4)
    if slug in WALLS:
        rgb = paint(rgb, *WALLS[slug])
    if slug not in SCREENS:
        return rgb
    mask = green(rgb)
    quad = corners(mask)
    c = quad.mean(0)
    quad = c + (quad - c) * 1.006
    shot = fit(np.array(Image.open(os.path.join(ROOT, SCREENS[slug])).convert("RGB")), quad)
    h, w = shot.shape[:2]
    small = np.linalg.norm(quad[1] - quad[0]) / w
    if small < 0.7:
        shot = cv2.GaussianBlur(shot, (0, 0), 0.32 / small)
    m = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), quad)
    laid = cv2.warpPerspective(shot, m, (rgb.shape[1], rgb.shape[0]), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    # the light that fell on the green falls on the screen too, gently
    g = rgb[..., 1].astype(np.float32)
    inside = mask > 0.95
    light = np.where(inside, g / np.median(g[inside]), 1)
    light = cv2.GaussianBlur(light, (0, 0), 18)
    laid = np.clip(laid * (0.5 + 0.5 * light)[..., None] * 0.96, 0, 255)
    # what is not screen loses the green it picked up from it
    clean = rgb.astype(np.float32)
    near = cv2.dilate(mask, np.ones((61, 61)))
    spill = np.maximum(0, clean[..., 1] - np.maximum(clean[..., 0], clean[..., 2])) * near
    clean[..., 1] -= spill
    if slug in MIRRORS:
        clean = unmirror(clean, rgb, quad)
    # only the screen itself: a green stage light further off is not one
    on = np.zeros(mask.shape, np.uint8)
    cv2.fillConvexPoly(on, np.int32(c + (quad - c) * 1.05), 1)
    mask = mask * on
    a = cv2.GaussianBlur(cv2.dilate(mask, np.ones((3, 3))), (0, 0), 0.8)[..., None]
    return (laid * a + clean * (1 - a)).astype(np.uint8)


def share(rgb):
    """The part with the device in it, as wide as a link preview."""
    small = cv2.resize(rgb, (1200, round(1200 * rgb.shape[0] / rgb.shape[1])), interpolation=cv2.INTER_AREA)
    y = round((small.shape[0] - 630) * 0.72)
    return small[y : y + 630]


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for slug in sys.argv[1:] or [f[:-5] for f in sorted(os.listdir(HERE)) if f.endswith(".webp")]:
        rgb = compose(slug)
        for name, img, q in ((slug, rgb, 80), (slug + "-share", share(rgb), 84)):
            p = os.path.join(OUT, name + ".webp")
            Image.fromarray(img).save(p, quality=q, method=6)
            print(name, img.shape[1::-1], os.path.getsize(p) // 1024, "KB")
