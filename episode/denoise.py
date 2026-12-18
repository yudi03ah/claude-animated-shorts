import numpy as np, sys, subprocess, tempfile
from PIL import Image, ImageFilter
from pathlib import Path

exe = next(Path(".").glob("oidn-*/bin/oidnDenoise"))
for path in map(Path, sys.argv[1:]):
    im = Image.open(path).convert("RGB")
    with tempfile.TemporaryDirectory() as d:
        inp = Path(d) / "input.pfm"
        out = Path(d) / "out.pfm"
        inp.write_bytes(
            f"PF\n{im.width} {im.height}\n-1.0\n".encode()
            + (np.asarray(im, dtype="<f4") / 255).tobytes()
        )
        subprocess.run(
            [str(exe), "--ldr", str(inp), "--srgb", "--threads", "4", "-o", str(out)],
            check=True,
            stdout=subprocess.DEVNULL,
        )
        arr = np.frombuffer(out.read_bytes().split(b"\n", 3)[3], dtype="<f4").reshape(
            im.height, im.width, 3
        )
        result = Image.fromarray(np.clip(arr * 255, 0, 255).astype("uint8"))
        glow = result.point(lambda x: max(0, x - 216)).filter(
            ImageFilter.GaussianBlur(8)
        )
        from PIL import ImageChops

        ImageChops.add(result, glow).save(
            path.with_suffix(".jpg"), quality=95, subsampling=0
        )
