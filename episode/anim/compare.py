"""A/B stills from the same vertical cameras: A = Codex build as is, B = anime golden hour.
Usage: blender -b -P anim/compare.py -- [A|B ...]"""

import bpy as b, sys, math
from mathutils import Vector as V
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import look

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "build/anim/compare"
OUT.mkdir(parents=True, exist_ok=True)
VIEWS = {
    "watch": ("guard/02-watch", "vigil", [((1.25, -1.9, 1.35), (0.1, 3.3, 1.15), 22)]),
    "window": ("guard/02-watch", "vigil", [((1.9, -2.9, 1.5), (-1.6, 1.4, 1.1), 20)]),
    "contract": ("guard/01-contract", "office", [((-1.6, -2.4, 1.5), (-0.1, 0.9, 1.1), 22)]),
    "inside": ("guard/03-inside", "vigil", [((1.2, 3.95, 1.5), (-0.5, 8.8, 1.25), 18)]),
}
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
modes = [a for a in args if a in ("A", "B")] or ["A", "B"]
names = [a for a in args if a in VIEWS] or list(VIEWS)
spp = int(next((a[4:] for a in args if a.startswith("spp=")), 24))
for name in names:
    key, kind, cams = VIEWS[name]
    for mode in modes:
        b.ops.wm.open_mainfile(filepath=str(ROOT / "build" / (key + ".blend")), load_ui=False)
        s = b.context.scene
        if mode == "B":
            look.apply(kind)
        else:
            s.render.resolution_x, s.render.resolution_y = 540, 960
            s.cycles.samples = 24
            s.cycles.use_denoising = True
        cam = b.data.objects.new("Cam", b.data.cameras.new("Cam"))
        s.collection.objects.link(cam)
        s.camera = cam
        s.cycles.samples = spp
        for i, (eye, tgt, lens) in enumerate(cams):
            cam.location = eye
            cam.rotation_euler = (V(tgt) - V(eye)).to_track_quat("-Z", "Y").to_euler()
            cam.data.lens = lens
            cam.data.clip_start = 0.02
            if mode == "B":
                cam.data.dof.use_dof = True
                cam.data.dof.focus_object = b.data.objects.get("Cast.hero") or b.data.objects.get("Cast.recruit")
                cam.data.dof.aperture_fstop = 2.8
            for o in s.objects:
                if o.name.startswith("Cast."):
                    o.rotation_euler.z = math.atan2(eye[0] - o.location.x, o.location.y - eye[1])
            s.render.filepath = str(OUT / f"{name}-{mode}.png")
            b.ops.render.render(write_still=True)
            print("WROTE", s.render.filepath)
