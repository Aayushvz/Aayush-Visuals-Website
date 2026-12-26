"""The key for the sound on the title of the city.

    python scripts/city-art/sound.py           (from the project's folder)

writes public/playground/city/sound.webp  36 x 18: on, off
"""
import numpy as np
from PIL import Image, ImageDraw

WHITE = "#ffffff"

def sheet(w, h):
    im = Image.new("RGBA", (w, h)); return im, ImageDraw.Draw(im)

def around(im):
    """a line of ink round whatever is drawn"""
    a = np.array(im); s = a[..., 3] > 0; g = np.zeros_like(s)
    g[1:] |= s[:-1]; g[:-1] |= s[1:]; g[:, 1:] |= s[:, :-1]; g[:, :-1] |= s[:, 1:]
    a[g & ~s] = (0x24, 0x08, 0x5C, 255); return Image.fromarray(a)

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
