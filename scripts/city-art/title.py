"""The word on the title of the city: every letter a building, seen as the rest
of the town is, from above and a little to the south. The roofs are the site's
own typeface, set small and without greys.

    python scripts/city-art/title.py            (from the project's folder)

writes public/playground/city/letters.webp and components/playground/letters.ts.
The sheet has four rows: the shade each building throws, the building, the
same with other people home, and with every light on.
"""
import io, random
from pathlib import Path
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

WORD, SIZE, TRACK = "experiments", 60, 2
TOP, PAD, SHADE = 48, 2, 10            # room over the base line, round a letter, and for its shade
f = TTFont("public/fonts/aeonik/aeonik-bold.woff2"); f.flavor = None
b = io.BytesIO(); f.save(b); b.seek(0)
font = ImageFont.truetype(b, SIZE)

#        roof edge        wall            wall in shade    window dark
WALLS = [((226, 209, 255), (122, 62, 236), (86, 34, 190), (58, 16, 140)),
         ((255, 205, 226), (222, 62, 140), (170, 34, 116), (112, 16, 86)),
         ((206, 214, 255), (78, 84, 232), (50, 48, 184), (32, 24, 128)),
         ((255, 214, 200), (240, 98, 92), (190, 58, 84), (124, 26, 70))]
#        wall, storeys of each letter: no two neighbours the same
PLAN = [(0, 4), (2, 3), (1, 5), (0, 3), (3, 4), (2, 5), (1, 3), (0, 5), (2, 4), (1, 3), (3, 5)]
STOREY = 4
DEEP = 5 * STOREY + 2
ROOF, INK = (255, 255, 255), (36, 8, 92)
WARM = [(255, 226, 122), (255, 201, 84), (255, 240, 190)]
rnd = random.Random(11)

def glyph(c):
    w = int(font.getlength(c)) + 12
    im = Image.new("L", (w * 4, 90 * 4)); big = font.font_variant(size=SIZE * 4)
    ImageDraw.Draw(im).text((16, TOP * 4), c, fill=255, font=big, anchor="ls")
    m = np.asarray(im.resize((w, 90), Image.BOX)) > 118
    if c == "i":                                            # its dot stands clear of the wall below it
        gap = next(y for y in range(np.where(m.any(1))[0][0], 90) if not m[y].any())
        m[:gap - 2] = m[2:gap].copy(); m[gap - 2:gap] = False
    xs = np.where(m.any(0))[0]; m = m[:, xs[0]:xs[-1] + 1]
    return m

def shift(m, dy, dx=0):
    o = np.zeros_like(m); h, w = m.shape
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)]
    return o

def build(c, wall, storeys):
    g = glyph(c); H = 90
    g = np.pad(g, ((0, 0), (PAD, PAD + SHADE)))
    edge, lit, dim, dark = WALLS[wall]
    deep = storeys * STOREY + 2
    # the foot stands where the letter is in the line; the roof is that much higher
    foot = shift(g, DEEP)
    roof = shift(foot, -deep)
    W = g.shape[1]; img = np.zeros((H, W, 4), np.uint8)
    k = np.full((H, W), 99)                                  # how far under the edge of the roof
    for d in range(deep, 0, -1): k[shift(roof, d)] = d
    body = (k < 99) & ~roof
    img[body] = (*lit, 255)
    # a wall in its own shade on the right of every run, and at the foot
    right = body & ~shift(body, 0, -1); img[right | (body & ~shift(body, 0, -2))] = (*dim, 255)
    img[body & (k == 1)] = (*dim, 255)
    img[body & (k >= deep - 0)] = (*INK, 255)
    frames = []
    spots = [(y, x) for y in range(H) for x in range(1, W - 1) if body[y, x] and (k[y, x] - 3) % STOREY == 0 and k[y, x] < deep - 1 and x % 4 == 1
             and all(body[y + j, x + i] and k[y + j, x + i] > 1 for j in (0, 1) for i in (-1, 0, 1)) and k[y + 1, x] == k[y, x] + 1 and abs(int(k[y, x + 1]) - int(k[y, x])) < 2
             and k[y:y + 2, x:x + 2].max() < deep]
    home = {s: rnd.random() < 0.55 for s in spots}; tint = {s: rnd.choice(WARM) for s in spots}
    late = {s: (not v if rnd.random() < 0.3 else v) for s, v in home.items()}
    # the roof: a parapet that catches the light above, and is in shade below
    img[roof] = (*ROOF, 255)
    inner = roof & shift(roof, 1) & shift(roof, -1) & shift(roof, 0, 1) & shift(roof, 0, -1)
    deepin = inner & shift(inner, 1) & shift(inner, -1) & shift(inner, 0, 1) & shift(inner, 0, -1)
    img[inner & ~deepin] = (*edge, 255)
    # a line round it all, so it stands off the street
    solid = roof | body
    ring = (shift(solid, 1) | shift(solid, -1) | shift(solid, 0, 1) | shift(solid, 0, -1)) & ~solid
    img[ring] = (*INK, 255)
    for which in (home, late, {s: True for s in spots}):
        o = img.copy()
        for (y, x), on in which.items(): o[y:y + 2, x:x + 2] = (*(tint[(y, x)] if on else dark), 255)
        frames.append(o)
    sh = np.zeros((H, W, 4), np.uint8); s = np.zeros((H, W), bool)
    for d in range(1, SHADE): s |= shift(foot, -d // 3, d)
    sh[s | foot] = (28, 4, 78, 120)
    return [sh, *frames], g, roof, deepin

cells, x, at, meta = [], 0, 0, []
prev = None
for c, (wall, storeys) in zip(WORD, PLAN):
    fr, g, roof, inner = build(c, wall, storeys)
    w = fr[0].shape[1]
    cells.append(fr); solid = w - 2 * PAD - SHADE
    meta.append((at, w, x - PAD)); at += w; x += solid + TRACK
wide = x - TRACK
used = np.concatenate([np.concatenate([f[..., 3] for f in fr], 1) for fr in cells], 1).any(1)
ys = np.where(used)[0]; y0, y1 = ys[0], ys[-1] + 1; tall = int(y1 - y0)
sheet = np.concatenate([np.concatenate([fr[r][y0:y1] for fr in cells], 1) for r in range(4)], 0)
Image.fromarray(sheet).save("public/playground/city/letters.webp", lossless=True, method=6, quality=100)
six = meta[6][2]
Path("components/playground/letters.ts").write_text(
    "/* written by scripts/city-art/title.py, with the picture */\n"
    f"export const SHEET = {{ w: {at}, h: {tall} }};\n"
    "/** a letter, where it is in the sheet, how wide, and where it stands in the word */\n"
    "export const LETTERS: [letter: string, from: number, w: number, x: number][] = [\n"
    + "".join(f'  ["{c}", {a}, {w}, {px}],\n' for c, (a, w, px) in zip(WORD, meta)) + "];\n"
    f"/** how wide the word is, and its first and second half when it stands in two rows */\n"
    f"export const WIDE = {{ all: {wide}, first: {six - TRACK + PAD}, second: {wide - six - PAD} }};\n", encoding="utf8", newline="\n")
print("sheet", at, tall * 4, "word", wide, tall, WALLS and Path("public/playground/city/letters.webp").stat().st_size, "bytes")

if __import__("sys").argv[1:]:
    o = Image.new("RGBA", (wide + 40, tall + 20), (92, 40, 170, 255))
    for r in (0, 1):
        for a, w, px in meta: o.alpha_composite(Image.fromarray(sheet[r * tall:(r + 1) * tall, a:a + w]), (px + 20, 10)) if r else o.alpha_composite(Image.fromarray(sheet[:tall, a:a + w]), (px + 20, 10))
    o.resize((o.width * 4, o.height * 4), Image.NEAREST).save(__import__("sys").argv[1])
