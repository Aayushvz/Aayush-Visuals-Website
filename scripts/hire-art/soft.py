"""The frosted copy of every picture on the hiring page's boards.

A blur the browser works out is worked out again for every frame it moves in.
These are the same pictures at 40px, already blurred: stretched to full size
they look like glass is in front of them, and they cost what a picture costs.

  python scripts/hire-art/soft.py      writes app/hire/soft.json
"""
import base64, io, json, os, re
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
data = open(f"{ROOT}/app/hire/hire.data.ts", encoding="utf8").read()
projects = open(f"{ROOT}/components/projects/projectData.ts", encoding="utf8").read()
soft = {}
for pid in re.findall(r'\["[^"]+", "([a-z0-9-]+)"\]', data):
    path = f"/projects/deck/{pid}.webp"
    if not os.path.exists(f"{ROOT}/public{path}"):
        path = re.search(rf'id: "{re.escape(pid)}".*?cover: "([^"]+)"', projects, re.S).group(1)
    im = Image.open(f"{ROOT}/public{path}").convert("RGB")
    im = im.resize((40, round(40 * im.height / im.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.9))
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=70)
    soft[pid] = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
json.dump(soft, open(f"{ROOT}/app/hire/soft.json", "w"), indent=1)
print(len(soft), "pictures,", sum(map(len, soft.values())) // 1024, "KB in all")
