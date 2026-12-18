"""Render GUARD frames with resume support.
blender -b -P anim/render.py -- [set=office|vigil] [frames=1-360|1,50,90] [step=N] [scale=0.5] [spp=8] [out=DIR]
Existing PNGs in out are skipped, so an interrupted run continues where it stopped."""

import bpy as b, sys, json, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import timeline as T

ROOT = HERE.parent
A = dict(a.split("=", 1) for a in (sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []))
SETS = [A["set"]] if "set" in A else ["office", "vigil"]
OUT = Path(A.get("out", ROOT / "build/anim/frames"))
OUT.mkdir(parents=True, exist_ok=True)
CAST = ROOT / "build/anim/cast"
cmap = json.loads((CAST / "map.json").read_text())


def wanted(lo, hi):
    if "frames" not in A:
        fs = range(lo, hi + 1)
    elif "-" in A["frames"]:
        a, c = map(int, A["frames"].split("-"))
        fs = range(max(lo, a), min(hi, c) + 1)
    else:
        fs = [int(x) for x in A["frames"].split(",") if lo <= int(x) <= hi]
    return list(fs)[:: int(A.get("step", 1))]


def tex_node(mat):
    return next(n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE")


def screen_off():
    """Dark, blank screen texture (switched-off board) written once next to the cast art."""
    path = ROOT / "build/anim/screen_off.png"
    if not path.exists():
        img = b.data.images.new("screen_off", 64, 36)
        img.pixels = [0.004, 0.012, 0.018, 1.0] * (64 * 36)
        img.filepath_raw = str(path)
        img.file_format = "PNG"
        img.save()
    return path


def swap(mat_name, path, cache={}):
    m = b.data.materials.get(mat_name)
    if not m:
        return
    n = tex_node(m)
    if n.image and n.image.filepath == str(path):
        return
    old = n.image
    n.image = b.data.images.load(str(path))
    if old and old.users == 0 and old.name.startswith(("Cast.", "anim.")):
        b.data.images.remove(old)
    n.image.name = "anim." + mat_name


for kind in SETS:
    b.ops.wm.open_mainfile(filepath=str(ROOT / f"build/anim/scenes/guard-{kind}.blend"), load_ui=False)
    s = b.context.scene
    s.render.threads_mode = "FIXED"
    s.render.threads = int(A.get("threads", 4))
    scale = float(A.get("scale", 1))
    s.render.resolution_percentage = int(100 * scale)
    if "spp" in A:
        s.cycles.samples = int(A["spp"])
    roles = [o.name[5:] for o in s.objects if o.name.startswith("Cast.") and not o.hide_render]
    mats = {r: next(sl.material.name for sl in b.data.objects["Cast." + r].material_slots) for r in roles}
    orig = {n: tex_node(b.data.materials[n]).image.filepath for n in ("print.pact0.1", "print.note0.18", "print.warning0.82", "print.deal0.82")
            if b.data.materials.get(n)}
    for f in wanted(s.frame_start, s.frame_end):
        dest = OUT / f"{f:04d}.png"
        if dest.exists() and not A.get("force"):
            continue
        t0 = time.time()
        tt = T.time(f)
        s.frame_set(f)
        for r in roles:
            if str(f) in cmap.get(r, {}):
                swap(mats[r], CAST / r / f"{cmap[r][str(f)]}.png")
        if "print.pact0.1" in orig:
            k = min(12, max(0, int((tt - 8.15) / 1.45 * 12) + 1)) if tt >= 8.15 else 0
            swap("print.pact0.1", CAST / f"pact_sig{k}.png")
        if "print.note0.18" in orig:
            back = T.PAPER_HAND[0] - 0.1 <= tt < 48.6
            swap("print.note0.18", CAST / "note_back.png" if back else Path(b.path.abspath(orig["print.note0.18"])))
        for mat, at, art in T.SCREEN_SWAP:
            if mat in orig:
                swap(mat, ROOT / "build/art" / f"{art}.png" if tt >= at else Path(b.path.abspath(orig[mat])))
        # keep the twist hidden: inside man and the 2 miliar board stay dark until the reveal shot
        hidden = tt < T.REVEAL_AT
        if "Cast.inside" in s.objects:
            s.objects["Cast.inside"].hide_render = hidden
        if "print.deal0.82" in orig:
            swap("print.deal0.82", screen_off() if hidden else Path(b.path.abspath(orig["print.deal0.82"])))
        s.render.filepath = str(dest)
        b.ops.render.render(write_still=True)
        print(f"FRAME {f} {time.time() - t0:.1f}s", flush=True)
