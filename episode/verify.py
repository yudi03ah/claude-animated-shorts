"""Re-open the deliverables. No poses are saved after these probes."""

import bpy as b, hashlib, json, math, wave, sys
from pathlib import Path
from mathutils import Vector

root = Path(__file__).resolve().parent
wav = root / "guard/voice.wav"
assert (
    hashlib.sha256(wav.read_bytes()).hexdigest()
    == json.loads((root / "guard/beats.json").read_text())["sha256"]
)
with wave.open(str(wav)) as f:
    assert abs(f.getnframes() / f.getframerate() - 56.31) < 0.01
story = json.loads((root / "cell/beats.json").read_text())
assert story["mealCount"] * story["elapsedMinutesPerMeal"] == story["actualHours"] * 60
assert story["mealCount"] / story["assumedMealsPerDay"] == story["assumedDays"]


def hits(obj, x, y, z):
    inverse = obj.matrix_world.inverted()
    hit, loc, normal, face = obj.ray_cast(
        inverse @ Vector((x, y, z)), inverse.to_3x3() @ Vector((0, 1, 0))
    )
    return hit


def check(path):
    b.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    s = b.context.scene
    assert not b.data.cameras and not b.data.actions
    for im in b.data.images:
        if im.source == "FILE" and im.users:
            assert im.packed_file and im.size[0], im.name
    for o in s.objects:
        if o.type != "MESH" or o.hide_render:
            continue
        assert (
            o.data.polygons
            and o.material_slots
            and all(m.material for m in o.material_slots)
        ), o.name
        if o.get("source") != "billet-50-euros":
            assert any(m.type == "COLLISION" for m in o.modifiers), o.name
    objs = b.data.objects
    if "04-cell" in path.name:
        assert "tally" in objs and "watch" not in objs
        door = objs["Door.07.Leaf"]
        assert hits(door, 0.46, 2.6, 1.26)
        assert not hits(door, 0.46, 2.6, 0.8), "Slot sealed"
        assert hits(objs["Hatch"], 0.46, 2.6, 0.8)
        objs["Door.07.HatchPivot"].rotation_euler.x = math.pi * 0.5
        b.context.view_layer.update()
        assert not hits(objs["Hatch"], 0.46, 2.6, 0.8)
    if "02-watch" in path.name or "03-inside" in path.name:
        door = objs["Door.07.Leaf"]
        assert hits(door, 0.32, 3, 0.80) and not hits(door, 0.32, 3, 0.006)
        objs["Door.07.Pivot"].rotation_euler.z = math.pi * 0.5
        b.context.view_layer.update()
        assert not hits(door, 0.32, 3, 0.8)
        assert "Message" in objs and "Cast.inside" in objs
    print("PASS", path.stem, len(s.objects), "objects", len(b.data.images), "images")


paths = sorted((root / "build").glob("*/*.blend"))
if "--" not in sys.argv:
    assert len(paths) == 10
for p in paths:
    check(p)
