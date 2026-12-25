"""python peek.py out.png people|...  - look at models without building the atlas"""
import sys
import numpy as np
from PIL import Image
from vox import preview


def sheet(rs, cols, path, zoom=4, night=False, pad=4):
    cw = max(max(r["ox"], 0) * 0 + r["a"].shape[1] for r in rs) + pad
    ch = max(r["a"].shape[0] for r in rs) + pad
    rows = -(-len(rs) // cols)
    out = np.zeros((rows * ch, cols * cw, 3), np.uint8)
    out[:] = (52, 56, 66) if night else (136, 150, 128)
    for i, r in enumerate(rs):
        h, w = r["a"].shape
        y, x = (i // cols) * ch + ch - h, (i % cols) * cw + (cw - w) // 2
        im = preview(r, night)
        out[y : y + h, x : x + w][r["a"]] = im[r["a"]]
    Image.fromarray(out).resize((out.shape[1] * zoom, out.shape[0] * zoom), 0).save(path)


if __name__ == "__main__":
    import people as p
    if sys.argv[2:] == ["spider"]:
        rs = [p.frame(p.person(p.SPIDER, h)) for h in p.HEADINGS8] + [p.frame(p.person(p.SPIDER, p.HEADINGS8[6], **p.gait(i / 8, 1))) for i in range(8)]
        rs += [p.frame(p.person(p.SPIDER, h, leg=(1.0, -0.5), knee=(1.5, 1.1), arm=(2.5, -0.9), elbow=(0.3, 0.6), lean=0.2, spread=0.35, lift=4)) for h in p.HEADINGS8]
        rs += [p.frame(p.person(p.SPIDER, 0, crouch=5.5, spread=0.9, knee=(1.5, 1.5), leg=(1.1, 1.1), arm=(0.9, 0.9)))]
        sheet(rs, 8, sys.argv[1], 4); sys.exit()
    rs = [p.frame(p.person(p.HERO, h)) for h in p.HEADINGS8]
    rs += [p.frame(p.person(p.HERO, 0.0, **p.gait(i / 8))) for i in range(8)]
    rs += [p.frame(p.person(p.HERO, p.HEADINGS8[6], **p.gait(i / 8))) for i in range(8)]
    rs += [p.frame(p.person(p.HERO, h, board=1.25, crouch=2.2, spread=0.5, knee=(0.5, 0.5), leg=(0.25, 0.25), lean=0.12, tilt=0.0, head=(0, -1.0), arm=(0.3, -0.3))) for h in p.HEADINGS8]
    sheet(rs, 8, sys.argv[1], 3)
    sheet([p.frame(p.person(s, h)) for h in (0, 5.5) for s in p.STYLES], 10, sys.argv[1].replace(".png", "2.png"), 3)
