"""A/B contact sheet: top row Codex original (A), bottom row anime golden hour (B)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

D = Path(__file__).resolve().parent.parent / "build/anim/compare"
VIEWS = ["watch", "window", "contract", "inside"]
W, H = 270, 480
font = ImageFont.truetype("DejaVuSans-Bold.ttf", 20)
sheet = Image.new("RGB", (W * len(VIEWS), H * 2), "black")
for c, v in enumerate(VIEWS):
    for r, k in enumerate("AB"):
        im = Image.open(D / f"{v}-{k}.png").convert("RGB").resize((W, H), Image.LANCZOS)
        ImageDraw.Draw(im).text((10, 8), f"{k} {v}", font=font, fill="white", stroke_width=3, stroke_fill="black")
        sheet.paste(im, (c * W, r * H))
sheet.save(D / "AB.jpg", quality=88)
print("WROTE", D / "AB.jpg")
