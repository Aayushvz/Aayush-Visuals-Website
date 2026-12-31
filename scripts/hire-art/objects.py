"""The glass objects on the hiring page, and the paper plane in the contact
section, from the cut-outs beside this file.

Each is squared up with its shadow under it, and saved twice: clear, and as it
looks through frosted glass (small and blurred, stretched back up on the page).

  python scripts/hire-art/objects.py      writes public/hire/*.webp and public/contact/plane*.webp
"""
import os
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, "..", "..", "public")
SIDE = 720

def blur(im, r):
    """with the colour weighted by how solid it is, so edges do not go dark"""
    a = np.asarray(im, np.float32) / 255
    pre = cv2.GaussianBlur(np.dstack([a[..., :3] * a[..., 3:], a[..., 3:]]), (0, 0), r)
    pre[..., :3] /= np.clip(pre[..., 3:], 1e-4, 1)
    return Image.fromarray((np.clip(pre, 0, 1) * 255).astype("uint8"))

for name in ("phone", "cursor", "window", "brand", "play", "letter", "answer", "rough", "done", "talk", "plane"):
    out = f"{PUBLIC}/{'contact' if name == 'plane' else 'hire'}/{name}"
    cut = Image.open(f"{HERE}/{name}.webp").convert("RGBA")
    cut = cut.crop(cut.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox())
    k = SIDE * 0.86 / max(cut.size)
    cut = cut.resize((round(cut.width * k), round(cut.height * k)), Image.LANCZOS)
    at = ((SIDE - cut.width) // 2, (SIDE - cut.height) // 2 - 12)
    full = Image.new("RGBA", (SIDE, SIDE))
    dark = Image.new("RGBA", cut.size, (18, 8, 36, 0))
    dark.putalpha(cut.getchannel("A").point(lambda v: v * 38 // 100))
    full.paste(dark, (at[0], at[1] + 30))
    full = blur(full, 20)
    full.alpha_composite(cut, at)
    full.save(f"{out}.webp", quality=86, method=6)
    blur(full, 15).resize((90, 90), Image.LANCZOS).save(f"{out}-soft.webp", quality=88, method=6)
    print(name, os.path.getsize(f"{out}.webp") // 1024, "KB")
