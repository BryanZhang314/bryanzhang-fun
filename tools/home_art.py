"""Makes the home page's pictures, static/img/home/*.webp. Run it when a card is added or the hub
pictures change: python3 tools/home_art.py (needs Pillow, numpy and scipy), then python3 build.py.

- card-<year>.webp and card-<year>-sm.webp: each holiday card's front, cut out of its scan with the
  card box in CARD_YEARS (build.py), with the printed card's round corners.
- <game>.webp: the cards or tiles of the four table games, lifted off the green baize of
  static/img/hub/<game>.webp, so all four can lie on one table.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import build  # noqa: E402

IMG = os.path.join(ROOT, "static", "img")
OUT = os.path.join(IMG, "home")


def cards():
    for year, _, imgs in build.CARD_YEARS:
        if not imgs:
            continue
        name, _, _, (x0, y0, x1, y1) = imgs[0]
        t = build.CARD_TRIM
        im = Image.open(os.path.join(IMG, "cards", name)).convert("RGB").crop((x0 + t, y0 + t, x1 + 1 - t, y1 + 1 - t))
        if len(imgs) == 2:   # the printed cards with a front and a back have round corners
            mask = Image.new("L", (im.width * 4, im.height * 4), 0)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, mask.width - 1, mask.height - 1), radius=int(mask.width * .068), fill=255)
            im.putalpha(mask.resize(im.size, Image.LANCZOS))
        wide = im.width > im.height
        for suffix, width in (("", 900 if wide else 560), ("-sm", 450 if wide else 280)):
            w = min(width, im.width)
            out = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            out.save(os.path.join(OUT, f"card-{year}{suffix}.webp"), "WEBP", quality=82, method=6)


def cutouts():
    for game in ("14-points", "sheng-ji", "mahjong", "euchre"):
        im = Image.open(os.path.join(IMG, "hub", f"{game}.webp")).convert("RGB").crop((50, 50, 1150, 750))   # inside the wood rail
        r, g, b = (np.asarray(im).astype(int)[..., i] for i in range(3))
        green = (g > r + 18) & (g > b + 8) & (g < 135)
        areas, _ = ndimage.label(green)
        things, n = ndimage.label(areas != areas[5, 5])   # everything that isn't the baize
        sizes = ndimage.sum(np.ones_like(things), things, range(1, n + 1))
        keep = ndimage.binary_fill_holes(np.isin(things, [i + 1 for i, s in enumerate(sizes) if s > 150]))
        keep = ndimage.binary_erosion(keep, iterations=2)
        alpha = Image.fromarray((keep * 255).astype("uint8"))
        if game == "sheng-ji":   # the winning tile glows; keep the tile, not the glow
            tile = (467, 451, 631, 681)
            alpha.paste(0, (tile[0] - 45, tile[1] - 40, tile[2] + 45, min(700, tile[3] + 40)))
            solid = Image.new("L", im.size, 0)
            ImageDraw.Draw(solid).rounded_rectangle((tile[0] + 1, tile[1] + 1, tile[2] - 1, tile[3] - 1), radius=16, fill=255)
            alpha = ImageChops.lighter(alpha, solid)
        if game == "mahjong":    # the face-down tile is as green as the baize, so it can't be lifted cleanly
            alpha.paste(0, (802, 0, 1100, 700))
        im.putalpha(alpha.filter(ImageFilter.GaussianBlur(.8)))
        im = im.crop(im.getchannel("A").getbbox())
        im = im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, f"{game}.webp"), "WEBP", quality=88, method=6)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    cards()
    cutouts()
    for f in sorted(os.listdir(OUT)):
        p = os.path.join(OUT, f)
        print(f, Image.open(p).size, os.path.getsize(p))
