"""Use real QC views for the three control feeds, no animation or live cameras."""

from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

for i, name in enumerate(["03-corridor", "04-cell", "06-food"]):
    with Image.open(Path("build/cell") / (name + "-wide.jpg")) as src:
        img = ImageOps.colorize(src.convert("L"), "#031b27", "#cdf8e3")
        g = ImageDraw.Draw(img)
        g.rectangle((6, 6, 95, 31), fill="#08171b")
        g.ellipse((13, 13, 23, 23), fill="#ee3613")
        g.text((30, 12), "CAM 0" + str(i + 1), fill="white")
        img.save("build/art/feed" + str(i) + ".png")
