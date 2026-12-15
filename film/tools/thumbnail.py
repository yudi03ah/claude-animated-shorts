# Thumbnail 1280x720: test shot 950 (src/test.tsx, frame 1995: the giant eye over the city, Lila on the phone)
# rendered by `node tools/stills.mjs src/test.tsx Test out/sheets/tmp/thumb 1995 1`, plus the title.
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

src = sys.argv[1] if len(sys.argv) > 1 else "out/sheets/tmp/thumb1995.jpg"
im = Image.open(src).convert("RGB").resize((1280, 720), Image.LANCZOS)
d = ImageDraw.Draw(im)
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"


def text(xy, s, size, fill):
    f = ImageFont.truetype(FONT, size)
    sh = Image.new("L", im.size, 0)
    ImageDraw.Draw(sh).text((xy[0] + 6, xy[1] + 8), s, font=f, fill=200, anchor="ra", stroke_width=14, stroke_fill=200)
    im.paste((10, 8, 30), (0, 0), sh.filter(ImageFilter.GaussianBlur(8)))
    d.text(xy, s, font=f, fill=fill, anchor="ra", stroke_width=12, stroke_fill=(14, 10, 34))


text((1250, 470), "KOTA DI DALAM", 92, (255, 255, 255))
text((1250, 572), "KOTAK KACA", 116, (255, 214, 64))
im.save("deliver/Thumbnail-Kota-Dalam-Kotak-Kaca.jpg", quality=92)
print(im.size)
