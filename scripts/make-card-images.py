"""Make the small card images from every `cover: img("...")` in src/data.ts.

Run from the repo root after adding or changing a cover: python scripts/make-card-images.py
Case pages keep the full-size image in public/images/work/; cards and the record table use these.
"""
import re
from pathlib import Path
from PIL import Image, ImageOps

WIDTH = 800  # cards are about 370px wide, so this stays sharp on 2x screens
SRC, OUT = Path("public/images/work"), Path("public/images/cards")

for name in sorted(set(re.findall(r'cover: img\("([^"]+)"', Path("src/data.ts").read_text(encoding="utf-8")))):
    im = ImageOps.exif_transpose(Image.open(SRC / name)).convert("RGB")
    if im.width > WIDTH:
        im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
    target = (OUT / name).with_suffix(".webp")
    target.parent.mkdir(parents=True, exist_ok=True)
    im.save(target, quality=82, method=6)
    print(f"{name}: {(SRC / name).stat().st_size // 1024} KB -> {target.stat().st_size // 1024} KB")
