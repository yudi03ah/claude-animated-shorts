"""Assemble contact sheets from actual camera renders."""

from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

titles = {
    "cell": (
        "SEL 07",
        "90 makanan   /   45 jam",
        [
            "Fasilitas penelitian",
            "Pendaftaran",
            "Koridor sel",
            "Sel utama",
            "Ruang pengawas",
            "Distribusi makanan",
            "Pembayaran",
        ],
    ),
    "guard": (
        "PINTU 07",
        "7 hari   /   1 aturan",
        ["Kontrak penjaga", "Ruang penjaga", "Di balik pintu"],
    ),
}


def font(size):
    return ImageFont.truetype("DejaVuSans-Bold.ttf", size)


with ZipFile("build/photos.zip", "w", ZIP_DEFLATED) as archive:
    for key, (name, sub, sets) in titles.items():
        folder = Path("build") / key
        width = 648
        height = 432
        sheet = Image.new(
            "RGB", (width * 3 + 112, 182 + (height + 82) * len(sets)), "#0b1c25"
        )
        g = ImageDraw.Draw(sheet)
        g.text((40, 32), name, font=font(59), fill="#ffb45a")
        g.text((sheet.width - 42, 58), sub, font=font(35), fill="white", anchor="ra")
        for i, view in enumerate(["wide", "medium", "close"]):
            x = 40 + i * (width + 16)
            g.text(
                (x, 128),
                view.upper() if i < 2 else "CLOSE-UP",
                font=font(22),
                fill="#93c8cc",
            )
            for j, label in enumerate(sets):
                y = 172 + j * (height + 82)
                if i == 0:
                    g.text(
                        (40, y + 6),
                        f"{j+1:02d}    {label}",
                        font=font(29),
                        fill="#f6f6f2",
                    )
                (path,) = folder.glob(f"{j+1:02d}-*-{view}.jpg")
                with Image.open(path) as photo:
                    assert photo.width * 2 == photo.height * 3
                    sheet.paste(photo.resize((width, height)), (x, y + 54))
                archive.write(path, key + "/" + path.name)
        dest = Path("build") / (key + ".jpg")
        sheet.save(dest, quality=94, subsampling=0)
        archive.write(dest, dest.name)
