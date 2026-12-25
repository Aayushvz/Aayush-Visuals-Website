"""The two buttons on the title of the city: a cab that says PLAY, and a key
for the sound.

    python scripts/city-art/taxi.py            (from the project's folder)

writes public/playground/city/taxi.webp   72 x 180: the cab, the same with its
                                          lamps on, its wheels twice, its shade
   and public/playground/city/sound.webp  36 x 18: on, off
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

W, H = 72, 36
INK, YEL, TOP, LOW, DEEP = "#24085c", "#ffd23f", "#ffec9a", "#f5a623", "#cf7a1c"
GLASS, SHINE, WHITE, RED = "#4a2bb8", "#8f7bff", "#ffffff", "#ff3d6e"

FONT = {  # nine tall, two thick
    "P": ["111110", "111111", "110011", "110011", "111111", "111110", "110000", "110000", "110000"],
    "L": ["110000", "110000", "110000", "110000", "110000", "110000", "110000", "111111", "111111"],
    "A": ["011110", "111111", "110011", "110011", "111111", "111111", "110011", "110011", "110011"],
    "Y": ["110011", "110011", "110011", "111111", "011110", "001100", "001100", "001100", "001100"],
}

def sheet(w=W, h=H):
    im = Image.new("RGBA", (w, h)); return im, ImageDraw.Draw(im)

def around(im):
    """a line of ink round whatever is drawn"""
    a = np.array(im); s = a[..., 3] > 0; g = np.zeros_like(s)
    g[1:] |= s[:-1]; g[:-1] |= s[1:]; g[:, 1:] |= s[:, :-1]; g[:, :-1] |= s[:, 1:]
    a[g & ~s] = (0x24, 0x08, 0x5C, 255); return Image.fromarray(a)

def cab(lit):
    im, d = sheet()
    # the cabin
    d.polygon([(22, 6), (49, 6), (57, 14), (15, 14)], fill=YEL); d.line([22, 6, 49, 6], fill=TOP)
    for x0, x1, x2, x3 in ((23, 34, 34, 18), (37, 48, 54, 37)):
        d.polygon([(x0, 8), (x1, 8), (x2, 14), (x3, 14)], fill=GLASS)
    d.line([25, 8, 21, 13], fill=SHINE); d.line([26, 8, 22, 13], fill=SHINE); d.line([41, 8, 40, 13], fill=SHINE)
    # the body
    d.rectangle([3, 15, 68, 28], fill=YEL); d.rectangle([2, 17, 69, 27], fill=YEL)
    d.line([4, 14, 67, 14], fill=TOP); d.line([3, 15, 68, 15], fill=TOP)
    d.rectangle([2, 26, 69, 28], fill=LOW); d.line([3, 28, 68, 28], fill=DEEP)
    # its name
    x = 22
    for c in "PLAY":
        for j, r in enumerate(FONT[c]):
            for i, v in enumerate(r):
                if v == "1": d.point([x + i, 16 + j], fill=INK)
        x += 7 if c != "A" else 7
    # the chequers under the doors
    for i in range(11):
        d.rectangle([24 + i * 2, 26, 25 + i * 2, 26], fill=INK if i % 2 else WHITE); d.rectangle([24 + i * 2, 27, 25 + i * 2, 27], fill=WHITE if i % 2 else INK)
    # lamps and bumpers
    d.rectangle([67, 17, 69, 21], fill="#ffffff" if lit else "#ffeeb0"); d.rectangle([2, 17, 3, 21], fill=RED)
    if lit: d.rectangle([68, 18, 69, 20], fill="#fff7d0")
    d.rectangle([0 + 1, 24, 6, 25], fill="#cbbcf2"); d.rectangle([65, 24, 70, 25], fill="#cbbcf2")
    # the arches the wheels sit in
    for cx in (14, 57): d.ellipse([cx - 7, 20, cx + 7, 34], fill=INK)
    im = im.crop((0, 0, W, 29)); full = Image.new("RGBA", (W, H)); full.paste(im, (0, 2)); d = ImageDraw.Draw(full)
    # the sign on the roof
    d.rectangle([28, 1, 43, 7], fill="#fff3b8" if lit else WHITE); d.rectangle([28, 7, 43, 7], fill="#ffc44d" if lit else "#d9ccff")
    for i, r in enumerate((2, 1, 1, 0)): d.line([34 + i, 4 - r, 34 + i, 4 + r], fill="#e5327c")
    return around(full)

def down(im):
    out, _ = sheet(); out.paste(im, (0, 2)); return out

def wheels(turned):
    im, d = sheet()
    for cx in (14, 57):
        d.ellipse([cx - 6, 21, cx + 6, 33], fill="#170536"); d.ellipse([cx - 3, 24, cx + 3, 30], fill="#cbbcf2")
        d.point([cx, 27], fill=INK)
        for a, b in ((-2, -2), (2, 2), (2, -2), (-2, 2)) if turned else ((0, -3), (0, 3), (-3, 0), (3, 0)):
            d.point([cx + a, 27 + b], fill="#6a4fd0")
    return down(im)

def shade():
    im, d = sheet(); d.rectangle([4, 30, 67, 33], fill=(28, 4, 78, 130)); d.rectangle([2, 31, 69, 32], fill=(28, 4, 78, 130)); return down(im)

out = Image.new("RGBA", (W, H * 5))
for i, f in enumerate((cab(False), cab(True), wheels(False), wheels(True), shade())): out.paste(f, (0, i * H))
out.save("public/playground/city/taxi.webp", lossless=True, method=6)

def key(on):
    im, d = sheet(18, 18)
    d.rectangle([2, 1, 15, 15], fill="#6a35e0"); d.rectangle([1, 2, 16, 14], fill="#6a35e0"); d.line([2, 1, 15, 1], fill="#a98bff")
    d.rectangle([1, 13, 16, 14], fill="#4516a8"); d.rectangle([2, 15, 15, 16], fill="#4516a8")
    d.rectangle([4, 6, 5, 9], fill=WHITE)
    for i, r in enumerate((2, 3, 4)): d.line([6 + i, 7.5 - r + .5, 6 + i, 7.5 + r - .5], fill=WHITE)
    if on:
        d.line([10, 6, 10, 9], fill=WHITE); d.point([11, 4], fill=WHITE); d.line([12, 5, 12, 10], fill=WHITE); d.point([11, 11], fill=WHITE)
    else:
        for i in range(4): d.point([10 + i, 6 + i], fill="#ffc4dc"); d.point([13 - i, 6 + i], fill="#ffc4dc")
    return around(im)
o = Image.new("RGBA", (36, 18)); o.paste(key(True), (0, 0)); o.paste(key(False), (18, 0)); o.save("public/playground/city/sound.webp", lossless=True, method=6)

if sys.argv[1:]:
    b = Image.new("RGBA", (170, 80), (92, 40, 170, 255))
    for i, l in enumerate((0, 1)):
        for k in (4, l, 2 + l): b.alpha_composite(out.crop((0, k * H, W, (k + 1) * H)), (6 + i * 82, 4))
    b.alpha_composite(o, (6, 50)); b.resize((170 * 7, 80 * 7), Image.NEAREST).save(sys.argv[1])
