"""Blender 4.3, metres, +Z up. Only imported meshes, linked repeats."""

import bpy as b, math, os, sys, json
from mathutils import Vector as V, Matrix as M
from pathlib import Path
from functools import lru_cache
from math import radians as rad

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
assets = Path("assets")
files = {p.stem: p.resolve() for p in assets.rglob("*") if p.suffix in (".obj", ".glb")}
s = b.context.scene
D = b.data


def image(path):
    return D.images.load(str(Path(path).resolve()), check_existing=True)


def node(tree, kind):
    return tree.nodes.new("ShaderNode" + kind)


@lru_cache(None)
def finish(name, color, rough=0.5, metal=0, pattern="", scale=1, glow=0):
    m = D.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    link = t.links.new
    bs = t.nodes.get("Principled BSDF").inputs
    bs["Base Color"].default_value = (*color, 1)
    bs["Metallic"].default_value = metal
    bs["Roughness"].default_value = rough
    if glow:
        bs["Emission Color"].default_value = (*color, 1)
        bs["Emission Strength"].default_value = glow
    if pattern:
        tex = node(t, "TexImage")
        tex.image = image(assets / (pattern + ".jpg"))
        tex.projection = "BOX"
        tex.projection_blend = 0.12
        coords = node(t, "TexCoord")
        coords.object = D.objects["WorldSpace"]
        vec = node(t, "VectorMath")
        vec.operation = "SCALE"
        vec.inputs[3].default_value = scale
        link(coords.outputs["Object"], vec.inputs[0])
        link(vec.outputs[0], tex.inputs[0])
        mix = node(t, "MixRGB")
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        mix.inputs[2].default_value = (*color, 1)
        link(tex.outputs[0], mix.inputs[1])
        link(mix.outputs[0], bs["Base Color"])
        bump = node(t, "Bump")
        bump.inputs["Distance"].default_value = 0.012
        bump.inputs["Strength"].default_value = 0.32
        link(tex.outputs[0], bump.inputs["Height"])
        link(bump.outputs[0], bs["Normal"])
        r = node(t, "Math")
        r.operation = "MULTIPLY_ADD"
        r.inputs[1].default_value = 0.36
        r.inputs[2].default_value = rough * 0.74
        link(tex.outputs[0], r.inputs[0])
        link(r.outputs[0], bs["Roughness"])
        if name in ("Concrete", "Lime"):
            # Two-tone paint at a constant height across the imported wall modules.
            split = node(t, "SeparateXYZ")
            link(coords.outputs["Object"], split.inputs[0])
            ramp = node(t, "ValToRGB")
            band = ramp.color_ramp
            band.interpolation = "CONSTANT"
            band.elements[0].color = (0.048, 0.12, 0.16, 1)
            band.elements[1].position = 0.97
            for level, c in [
                (0.065, (0.15, 0.38, 0.44, 1)),
                (0.89, (0.98, 0.55, 0.14, 1)),
                (0.94, (0.08, 0.18, 0.19, 1)),
            ]:
                band.elements.new(level).color = c
            link(split.outputs["Z"], ramp.inputs[0])
            link(ramp.outputs[0], mix.inputs[2])
    return m


@lru_cache(None)
def print_mat(name, lit):
    mat = finish("print." + name + str(lit), (0.9, 0.9, 0.9), 0.64)
    t = mat.node_tree
    bs = t.nodes["Principled BSDF"].inputs
    im = node(t, "TexImage")
    im.image = image("build/art/" + name + ".png")
    t.links.new(node(t, "TexCoord").outputs["Generated"], im.inputs[0])
    t.links.new(im.outputs[0], bs["Base Color"])
    t.links.new(im.outputs[1], bs["Alpha"])
    t.links.new(im.outputs[0], bs["Emission Color"])
    bs["Emission Strength"].default_value = lit
    return mat


def link(o):
    s.collection.objects.link(o)
    return o


def point(name, loc, parent=None):
    o = link(D.objects.new(name, None))
    o.empty_display_size = 0.055
    o.parent = parent
    o.location = loc
    return o


@lru_cache(None)
def load(key):
    p = files[key]
    b.ops.object.select_all(action="DESELECT")
    if p.suffix == ".obj":
        b.ops.wm.obj_import(filepath=str(p))
    else:
        b.ops.import_scene.gltf(filepath=str(p))
    parts = [o for o in b.context.selected_objects if o.type == "MESH"]
    coords = [o.matrix_world @ V(c) for o in parts for c in o.bound_box]
    low = V(map(min, zip(*coords)))
    high = V(map(max, zip(*coords)))
    delta = high - low
    centre = (low + high) / 2
    centre.z = low.z
    for o in parts:
        o.data.transform(M.Translation(-centre) @ o.matrix_world)
        o.parent = None
        o.matrix_world = M.Identity(4)
        if key.startswith("building-"):
            # The glass swatch in Kenney's City Commercial palette occupies U=0.71875.
            pane = finish("Facade.Glass", (0.096, 0.23, 0.35), 0.16, 0.66)
            o.data.materials.append(pane)
            uv = o.data.uv_layers.active.data
            for face in o.data.polygons:
                if abs(uv[face.loop_start].uv.x - 0.71875) < 0.001:
                    face.material_index = len(o.data.materials) - 1
        for i, m in enumerate(o.data.materials):
            if not m:
                continue
            n = m.name.split(".")[0]
            if key == "ceiling-lamp" and n == "white-lamp":
                o.data.materials[i] = lamp
            if key == "apple_pc" and n == "screen":
                monitor = print_mat("access", 0.53)
                tree = monitor.node_tree
                texture = next(t for t in tree.nodes if t.type == "TEX_IMAGE")
                coords = node(tree, "TexCoord")
                split = node(tree, "SeparateXYZ")
                combine = node(tree, "CombineXYZ")
                tree.links.new(coords.outputs["Generated"], split.inputs[0])
                tree.links.new(split.outputs["X"], combine.inputs["X"])
                tree.links.new(split.outputs["Z"], combine.inputs["Y"])
                tree.links.new(combine.outputs[0], texture.inputs[0])
                o.data.materials[i] = monitor
            if key == "glassDoor2" and n == "glass":
                m = finish("Entrance.Glass", (0.081, 0.18, 0.26), 0.14, 0.62)
                m.node_tree.nodes["Principled BSDF"].inputs[
                    "Transmission Weight"
                ].default_value = 0.19
                o.data.materials[i] = m
            if key == "day_bed_frame" and n == "silver_metal":
                o.data.materials[i] = steel
            if key == "day_bed_frame" and n == "mattress":
                o.data.materials[i] = fabric
            if key == "waitress-table-on-wheels" and n in (
                "Wood",
                "MetalStructure",
                "Handles",
            ):
                o.data.materials[i] = steel
    if len(parts) > 1 and key != "door":
        b.context.view_layer.objects.active = parts[0]
        b.ops.object.join()
        parts = parts[:1]
    data = {o.name: o.data for o in parts}
    for o in list(b.context.selected_objects):
        D.objects.remove(o, do_unlink=True)
    print("IMPORT", key, len(data), delta)
    return data, delta


def paint(o, m):
    for slot in o.material_slots:
        slot.link = "OBJECT"
        slot.material = m


def mesh(name, data, pos, size, angle=0, mat=None, parent=None):
    o = link(D.objects.new(name, data))
    o.parent = parent
    o.location = pos
    o.scale = size
    o.rotation_euler.z = rad(angle)
    if mat:
        paint(o, mat)
    return o


def put(key, pos, size=None, angle=0, mat=None, name=None, parent=None):
    data, d = load(key)
    if size is None:
        size = d * 0.01
    if isinstance(size, (float, int)):
        size = d * (size / d.z)
    o = mesh(
        name or key,
        next(iter(data.values())),
        pos,
        [x / y for x, y in zip(size, d)],
        angle,
        mat,
        parent,
    )
    o["source"] = key
    return o


def card(tex, pos, w, h, angle=0, flat=False, lit=0.35, parent=None, name=None):
    o = put(
        "billet-50-euros",
        pos,
        (w, h, 0.0003),
        angle,
        print_mat(tex, lit),
        name or tex,
        parent,
    )
    if not flat:
        o.rotation_euler.x = rad(90)
        o.location.z += h / 2
    return o


def human(role, x, y, yaw=0):
    o = card(role, (x, y, -0.047), 1.22, 2.035, yaw, lit=0.49, name="Cast." + role)
    coords = json.loads(Path("build/art/hands.json").read_text())[role]
    for side, (u, v) in coords.items():
        offset = (
            (u / 600 - 0.5) * 1.22 / o.scale.x,
            (0.5 - v / 1000) * 2.035 / o.scale.y,
            0,
        )
        point("Hand." + role + "." + side[0].upper(), offset, o)
    return o


def light(name, xyz, power, size, color=(1, 0.84, 0.68), target=None):
    d = D.lights.new(name, "AREA")
    d.energy = power
    d.shape = "DISK"
    d.size = size
    d.color = color
    o = link(D.objects.new(name, d))
    o.location = xyz
    if target:
        o.rotation_euler = (V(target) - V(xyz)).to_track_quat("-Z", "Y").to_euler()
    return o


def ceiling(x, y, h=3, power=140):
    put("ceiling-lamp", (x, y, h - 0.09), (0.55, 0.55, 0.09))
    light("Ceiling.key", (x, y, h - 0.105), power, 0.55, (0.75, 0.88, 1))


def wall(x, y, w, h=3, z=0, angle=0, mat=None, name="Wall"):
    return put("wall", (x, y, z), (w, 0.14, h), angle, mat or plaster, name)


def room(w, d, h=3, industrial=False):
    put(
        "floorFull",
        (0, 0, -0.16),
        (w + 0.28, d + 0.28, 0.16),
        mat=tile if not industrial else stone,
        name="Floor",
    )
    put("floorFull", (0, 0, h), (w + 0.28, d + 0.28, 0.15), mat=painted, name="Ceiling")
    wall(0, -d / 2 - 0.07, w, h)
    for side in [-1, 1]:
        wall(
            side * (w / 2 + 0.07),
            0,
            d + 0.2,
            h,
            angle=90,
            mat=cement if industrial else plaster,
        )
    point("Floor.Origin", (0, 0, 0))
    if d < 9:
        ceiling(0, -1.35, h, 105)
        ceiling(-0.9, 1, h, 148)
        light("Edge", (w / 2 - 0.19, 1.8, 2.6), 85, 1.35, (1, 0.55, 0.24), (0, 0, 1.3))


def screen(tex, x, y, z, w=1.7):
    put("wall-flat-tv", (x, y - 0.055, z), (w, 0.11, w * 0.64), name="Monitor." + tex)
    card(tex, (x, y - 0.111, z + 0.083 * w), w * 0.915, w * 0.524, lit=0.82)


def door(x, y, angle=0, hatch=False, label=7, guard=False):
    root = point("Door.%02d" % label, (x, y, 0))
    root.rotation_euler.z = rad(angle)
    parts, d = load("door")
    pivot = point(root.name + ".Pivot", (0.50, -0.027, 0), root)
    for n, data in parts.items():
        handle = n.endswith("_handle")
        leaf = n.endswith("_door")
        mobile = handle or leaf
        obj = mesh(
            root.name
            + "."
            + (
                "Handle"
                if handle
                else "Leaf" if leaf else "Frame" if n.startswith("frame") else "Hinge"
            ),
            data,
            (-0.50, 0.027, 0.015 if leaf else 0) if mobile else (0, 0, 0),
            (0.0125, 0.012, 0.0115 if not leaf else 0.01142),
            0,
            (
                steel
                if handle or "gonds" in n or not (leaf or n.startswith("frame"))
                else ink if not leaf else red if guard else teal
            ),
            pivot if mobile else root,
        )
        if handle:
            b.context.view_layer.update()
            center = V((-0.40, 0, 1.15))
            grip = point(root.name + ".Grip", center - pivot.location, pivot)
            obj.location -= grip.location
            obj.parent = grip
            point(root.name + ".Touch", (0.10, -0.10, 0), grip)
        if leaf and hatch:
            cutter = put(
                "wall",
                (-0.5, 0.027, 0.68),
                (0.62, 0.65, 0.25),
                parent=pivot,
                name="Hatch.Opening",
            )
            cutter.display_type = "WIRE"
            cutter.hide_render = True
            cutter.visible_camera = False
            mod = obj.modifiers.new("Slot", "BOOLEAN")
            mod.operation = "DIFFERENCE"
            mod.object = cutter
            flap = point(root.name + ".HatchPivot", (-0.5, -0.009, 0.675), pivot)
            put(
                "wall",
                (0, 0, 0),
                (0.67, 0.034, 0.27),
                mat=steel,
                parent=flap,
                name="Hatch",
            )
            point("Tray.Pass", (-0.50, 0.027, 0.80), pivot)
    card("id" + str(label), (-0.695, -0.043, 1.57), 0.39, 0.22, lit=0.2, parent=pivot)
    return root


def back(w, x=0, y=3, **kwargs):
    left = w / 2 + x - 0.6
    right = w / 2 - x - 0.6
    wall(x - 0.6 - left / 2, y + 0.07, left, mat=cement)
    wall(x + 0.6 + right / 2, y + 0.07, right, mat=cement)
    wall(x, y + 0.07, 1.2, 0.585, 2.415, mat=cement)
    return door(x, y + 0.055, **kwargs)


def setup(outside):
    global s, lamp, steel, ink, teal, red, cement, plaster, stone, tile, painted, fabric
    b.ops.wm.read_factory_settings(use_empty=True)
    s = b.context.scene
    point("WorldSpace", (0, 0, 0))
    lamp = finish("Light", (0.8, 0.94, 1), glow=5)
    ink = finish("Graphite", (0.05, 0.071, 0.09), 0.32, 0.62)
    steel = finish("Brushed", (0.42, 0.51, 0.55), 0.24, 0.85)
    teal = finish("Enamel", (0.035, 0.155, 0.19), 0.32, 0.52, "concrete-wall-1", 0.56)
    red = finish("Oxide", (0.78, 0.092, 0.021), 0.31, 0.37, "concrete-wall-1", 0.32)
    cement = finish("Concrete", (0.82, 0.85, 0.83), 0.67, 0, "concrete-wall-3", 0.32)
    plaster = finish("Lime", (0.89, 0.9, 0.85), 0.77, 0, "concrete-wall-1", 0.34)
    painted = finish("Paint", (0.68, 0.69, 0.67))
    tile = finish(
        "Porcelain", (0.82, 0.84, 0.85), 0.22, 0, "thin-grey-ceramics-floor-tiles", 0.48
    )
    stone = finish("Terrazzo", (0.5, 0.56, 0.59), 0.33, 0, "grey-ceramic-tiles", 0.3)
    fabric = finish("Canvas", (0.32, 0.45, 0.53), 0.92, 0, "concrete-wall-1", 3)
    s.world = D.worlds.new("Sky")
    s.world.use_nodes = True
    t = s.world.node_tree
    env = node(t, "TexEnvironment")
    env.image = image(assets / "venice_sunset_1k.hdr")
    t.links.new(env.outputs[0], t.nodes["Background"].inputs[0])
    t.nodes["Background"].inputs[1].default_value = 0.65 if outside else 0.22
    if not outside:
        s.world.cycles.sampling_method = "NONE"
    else:
        sky = node(t, "MixRGB")
        sky.inputs[2].default_value = (0.5, 0.73, 1, 1)
        t.links.new(node(t, "LightPath").outputs["Is Camera Ray"], sky.inputs[0])
        t.links.new(env.outputs[0], sky.inputs[1])
        t.links.new(sky.outputs[0], t.nodes["Background"].inputs[0])
    s.render.engine = "CYCLES"
    s.cycles.use_denoising = False
    s.cycles.samples = int(os.getenv("SPP", "6"))
    s.cycles.seed = 7
    s.cycles.max_bounces = 5
    s.cycles.sample_clamp_indirect = 3
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.render.resolution_percentage = 100
    s.render.resolution_x = int(os.getenv("WIDTH", "720"))
    s.render.resolution_y = s.render.resolution_x * 2 // 3
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGB"


def meal(x, y, z, index):
    tray = point("Meal.%02d" % index, (x, y, z))
    put("tray", (0, 0, 0), (0.59, 0.36, 0.062), mat=steel, parent=tray)
    put("plasticCup", (0.195, 0.048, 0.015), 0.112, parent=tray)
    put("bread", (0.072, -0.048, 0.015), 0.048, parent=tray)
    put(
        "apples" if index % 2 else "roasted-chicken",
        (-0.123, 0.01, 0.015),
        0.124,
        parent=tray,
    )
    for sign in [-1, 1]:
        point("Meal.Grip", (0.282 * sign, 0, 0.045), tray)


def cell():
    room(5, 6, industrial=True)
    back(5, 0.46, hatch=True)
    put("day_bed_frame", (-1.97, 1.14, 0), angle=90)
    put("toiletsUnit", (2.10, 2.58, 0))
    put("hand-washbasin", (2.34, 1.42, 0.625), angle=-90)
    put("vent_round", (-1.28, 3.09, 2.24), (0.46, 0.30, 0.46))
    put("CCTV", (1.96, 2.73, 2.82), 0.18)
    card("tally", (-1.31, 2.993, 1.21), 1.45, 0.9, lit=0)
    human("hero", -0.58, 0.65)
    meal(0.55, 2.40, 0, 90)
    for x in [-2.14, 2.14]:
        put("pipe-large-long", (x, 0, 2.79), (6, 0.14, 0.14), 90, steel)
    put("intercom_with_screen", (1.37, 2.956, 1.31))
    point("Tally.Origin", (-1.31, 2.993, 1.21))
    return [
        ((1.58, -2.77, 1.51), (0, 1.62, 1.18), 23),
        ((-1.51, -1.45, 1.47), (-0.05, 2.46, 1.25), 33),
        ((1.24, 1.14, 1.36), (0.46, 2.95, 0.99), 52),
    ]


def pipes(y, d):
    for x in [-1.45, 1.43, 1.62]:
        for i in range(d // 3):
            put(
                "pipe-large-long",
                (x, y + 1.5 + 3 * i, 2.74),
                (3, 0.153, 0.153),
                90,
                red if x > 1.5 else steel,
            )


def corridor():
    put("floorFull", (0, 0, -0.13), (4.5, 18, 0.13), mat=stone, name="Floor")
    put("floorFull", (0, 0, 3), (4.5, 18, 0.13), mat=cement, name="Ceiling")
    wall(0, -9, 4.5)
    back(4.2, 0, 9, label=12)
    pipes(-9, 18)
    for i in range(6):
        y = -7.5 + 3 * i
        ceiling(0, y, power=190 if i % 2 == 0 else 65)
        for side in [1, -1]:
            angle = -90 * side
            if i == 5 and side == 1:
                wall(2.18, y, 3, angle=90)
                put("pedestrianRailing2", (2, y, 0), (3, 0.06, 2.9), 90, steel)
                continue
            door(side * 2.15, y, angle, True, i + 1 + (6 if side < 0 else 0))
            for a in [-1, 1]:
                wall(side * 2.17, y + 0.3 * a + 0.75 * a, 0.9, angle=90, mat=cement)
            wall(side * 2.17, y, 1.2, 0.585, 2.415, 90, cement)
            put("intercom_with_screen", (side * 2.061, y - 0.86, 1.30), 0.31, angle)
        if i % 2 == 1:
            put("surveillanceCamera", (-1.90, y + 0.78, 2.36), angle=90)
    for sign in (-1, 1):
        put("pedestrianRailing2", (1.51 * sign, -3, 0), (1.16, 0.066, 2.96), mat=steel)
    human("guard", 0.57, -1)
    return [
        ((0, -6.66, 1.33), (0, 1, 1.52), 24),
        ((-1.35, -4.23, 1.60), (0.79, -0.6, 1.37), 29),
        ((0.24, -2.44, 1.54), (2.11, -1.59, 1.4), 45),
    ]


def office(kind):
    payout = kind == "result"
    room(8, 6)
    back(8, 2.88)
    screen(kind, -0.54, 2.986, 1.21, 2.39)
    put("plant", (-3.41, 2.31, 0), 1.64)
    put("shelves", (-2.52, 2.68, 0), 1.06)
    put("inkjet_and_scanner_printer", (-2.55, 2.68, 1.06))
    put("bench", (3.55, -0.98, 0), angle=-90)
    put("emergencySign", (2.86, 2.97, 2.55), 0.16)
    put("officeTable", (-0.54, 0.52, 0))
    put("office_chair", (-1.01, 1.54, 0), 1.18, -21)
    put("apple_pc", (-1.1, 0.55, 0.753), 0.486, 163)
    human("cashier" if payout else "agent", -0.05, 1.32)
    card(
        "pact" if kind == "offer" else "contract",
        (-0.38, 0.37, 0.755),
        0.363,
        0.23,
        -7,
        True,
        0.1,
        name="Contract",
    )
    for j in range(3 if payout else 1):
        for i in range(15):
            card(
                "rupiah",
                (0.013, 0.286 + 0.142 * j, 0.755 + i * 0.0008),
                0.173,
                0.081,
                3 * (i % 2),
                True,
                0.05,
                name="Cash",
            )
    if payout:
        put("hotelSafe", (1.39, 2.69, 0), 0.45)
    else:
        human("guest", 1.92, -0.6, -14)
        human("guest2", 2.85, -1.21, -21)
    human("read" if payout else "recruit", 0.88, -0.43, -28)
    put("suitcase", (1.38, -0.79, 0), 0.435, 22)
    put("briefcase", (-1.94, 0.6, 0))
    return [
        ((-2.49, -2.89, 1.62), (0.35, 0.93, 1.17), 18),
        ((-0.57, -2.91, 1.48), (-0.06, 1.07, 1.26), 29),
        ((-0.264, -0.26, 1.55), (-0.23, 0.40, 0.75), 44),
    ]


def control():
    room(7, 6, industrial=True)
    back(7, 2.6)
    screen("watch", -0.43, 2.99, 1.96, 1.44)
    for i in range(3):
        screen("feed" + str(i), -1.86 + 1.43 * i, 2.985, 1.06, 1.37)
    for j in range(2):
        x = -1.385 + j * 1.9
        put("officeTable", (x, 0.34, 0), angle=180)
        put("apple_pc", (x, 0.41, 0.754), 0.478)
        put("office_chair", (x, -0.71, 0), 1.18, 177)
    human("guard", 1.72, 0.18)
    for i in range(3):
        put("lockedLocker", (-3.07, i * 0.8 + 0.45, 0), (0.68, 0.68, 1.89), 90)
    return [
        ((-2.06, -2.87, 1.86), (-0.28, 0.76, 1.31), 19),
        ((2.54, -1.86, 1.76), (-0.18, 1.33, 1.57), 28),
        ((0.24, 1.07, 2.17), (-0.43, 3, 2.41), 42),
    ]


def kitchen():
    room(7, 6)
    back(7, 2.39)
    screen("food", 0.33, 2.98, 1.43, 1.77)
    put("refrigerator", (-2.88, 2.47, 0))
    for i in range(6):
        x = -2.07 + i * 0.61
        put("lowerCabinet", (x, 2.662, 0))
        if i < 2:
            put("upperCabinet", (x, 2.77, 1.53))
        if i in [0, 2, 4]:
            meal(x, 2.55, 0.886, i // 2)
    put("waitress-table-on-wheels", (-0.38, -0.39, 0))
    meal(-0.38, -0.39, 0.837, 4)
    human("cook", 0.91, 0.37)
    put("fireExtinguisher", (3.31, 2.42, 0))
    return [
        ((-1.51, -2.78, 1.68), (0.09, 0.71, 1.22), 20),
        ((-0.35, -2.73, 1.45), (-0.05, -0.19, 1.05), 32),
        ((-0.1, -1.26, 1.51), (-0.39, -0.39, 0.99), 55),
    ]


def exterior():
    plaza = finish("Plaza", (0.8, 0.81, 0.86), 0.58, 0, "concrete-wall-3", 0.31)
    asphalt = finish(
        "Asphalt", (0.42, 0.48, 0.51), 0.71, 0, "asphalte-clair-4x4m", 0.37
    )
    put("floorFull", (0, 0, -0.29), (145, 150, 0.26), mat=asphalt)
    put("floorFull", (0, 3, -0.05), (48, 13, 0.21), mat=plaza, name="Sidewalk")
    put("building-n", (0, 9, 0.16), (22, 17, 20))
    for sign in [1, -1]:
        put("building-k", (sign * 18, 10, 0.16), (14, 10, 11))
        for i in range(5):
            put(
                "pedestrianRailing2",
                (sign * (5 + 3.12 * i), -2.25, 0.16),
                (3.11, 0.084, 1.53),
                mat=ink,
            )
            put("acacia", (sign * (7 + i * 4.5), -0.65, 0.16), 6.6 + i % 2, 32 * i)
        put("street_light_modern", (sign * 4.23, -1.99, 0.16))
    for i in range(-3, 4):
        put("road-straight", (10 * i, -14, -0.027), (10, 9, 0.035))
    for x, k in zip(
        [-11, -7, -4, 5, 9], ["van", "smart-car", "4x4", "smart-car", "van"]
    ):
        put(k, (x, -5.95, -0.029), angle=0 if x < 0 else 180)
    screen("lab", 0, -0.37, 3.52, 4.29)
    for x in (-0.72, 0.72):
        put("glassDoor2", (x, -0.273, 0.16), (1.435, 0.2, 3.1))
    person = human("recruit", 1.79, -1.46)
    person.location.z += 0.16
    for i in [-13, -9, -5.7, -2.3, 3.4, 6.8, 10.4]:
        # Imported paper stock with a matte paint finish serves only as a road marking decal.
        put(
            "billet-50-euros",
            (i, -6.13, -0.029),
            (0.11, 5.42, 0.0003),
            mat=painted,
            name="Parking.Mark",
        )
    d = D.lights.new("Sun", "SUN")
    d.energy = 3.6
    d.angle = 0.14
    d.color = (1, 0.83, 0.62)
    sun = link(D.objects.new("Sun", d))
    sun.rotation_euler = (rad(40), rad(-34), rad(-8))
    return [
        ((12, -31, 4.65), (0, 0, 7.92), 28),
        ((-1.49, -10.68, 1.87), (0, 0.45, 3.52), 28),
        ((1.54, -6.78, 3.76), (0, -0.59, 4.74), 44),
    ]


def vigil(reverse=False):
    room(5, 7, industrial=True)
    back(5, 0.32, 3.5, guard=True)
    pipes(-2.5, 6)
    put("surveillanceCamera", (-1.86, 3.30, 2.27), angle=-9)
    put("intercom_with_screen", (1.22, 3.46, 1.26))
    put("fireExtinguisher", (2.22, 3.29, 0))
    # Adjacent room shares the actual door and its pivot.
    put("floorFull", (0, 6.2, -0.16), (5.28, 5.4, 0.16), mat=tile, name="Inside.Floor")
    put("floorFull", (0, 6.2, 3), (5.28, 5.4, 0.14), mat=painted)
    for side in [-1, 1]:
        wall(side * 2.57, 6.26, 5.24, angle=90)
    wall(0, 8.97, 5)
    ceiling(-1.08, 6.51, power=187)
    screen("deal", -0.79, 8.89, 1.33, 2.22)
    put("officeTable", (-1.19, 7.24, 0))
    put("briefcase", (-1.57, 7.22, 0.752))
    put("office_chair", (-1.14, 8.18, 0), 1.16)
    put("plant", (2.02, 8.21, 0), 1.61)
    human("inside", 0.49, 6.31, -14)
    screen("warning", -1.28, 3.49, 1.28, 1.65)
    put("office_chair", (-1.78, 1.46, 0), 1.18, -22)
    put("lockedLocker", (2.08, -0.14, 0), (0.69, 0.65, 1.78), -90)
    human("hero", -0.64, 1.46)
    card(
        "note",
        (0.32, 3.22 if not reverse else 3.84, 0.002),
        0.34,
        0.204,
        5,
        True,
        0.18,
        name="Message",
    )
    point("Pass.UnderDoor", (0.32, 3.55, 0.007))
    light("Signal", (1.1, 3.04, 2.59), 50, 0.65, (1, 0.135, 0.04), (0.3, 3.54, 1.35))
    if reverse:
        return [
            ((1.67, 3.88, 1.51), (-0.19, 7.24, 1.19), 22),
            ((-0.27, 4.16, 1.54), (-0.24, 7.69, 1.36), 30),
            ((-0.19, 5.98, 1.99), (-0.79, 8.89, 2.03), 40),
        ]
    return [
        ((1.48, -2.89, 1.42), (0, 2.26, 1.27), 26),
        ((0.18, -1.16, 1.52), (-0.19, 2.46, 1.27), 35),
        ((0.36, 2.92, 0.565), (0.32, 3.22, 0), 54),
    ]


sets = {
    "cell/04-cell": cell,
    "cell/03-corridor": corridor,
    "cell/02-registration": lambda: office("rules"),
    "cell/07-payment": lambda: office("result"),
    "cell/06-food": kitchen,
    "cell/01-campus": exterior,
    "cell/05-control": control,
    "guard/01-contract": lambda: office("offer"),
    "guard/02-watch": vigil,
    "guard/03-inside": lambda: vigil(True),
}


def build(key):
    for f in (finish, print_mat, load):
        f.cache_clear()
    setup("campus" in key)
    views = sets[key]()
    b.context.view_layer.update()
    dest = ROOT / "build" / key
    dest.parent.mkdir(exist_ok=True, parents=True)
    for im in D.images:
        if im.source == "FILE" and im.users and im.filepath:
            assert Path(b.path.abspath(im.filepath)).is_file(), im.filepath
    if os.getenv("SAVE"):
        snapshot = {}
        for o in s.objects:
            snapshot[o.name] = list(o.matrix_world.translation)
            if (
                o.type == "MESH"
                and not o.hide_render
                and o.get("source") != "billet-50-euros"
            ):
                b.context.view_layer.objects.active = o
                b.ops.object.modifier_add(type="COLLISION")
        dest.with_suffix(".json").write_text(json.dumps(snapshot, indent=2))
        b.ops.file.pack_all()
        for im in D.images:
            if im.packed_file:
                im.filepath = "//" + os.path.relpath(im.filepath, dest.parent)
        b.ops.wm.save_as_mainfile(
            filepath=str(dest.with_suffix(".blend")), compress=True
        )
    c = link(D.objects.new("QC", D.cameras.new("QC")))
    s.camera = c
    c.data.clip_start = 0.025
    c.data.clip_end = 240
    for i, (eye, target, lens) in enumerate(views):
        view = ["wide", "medium", "close"][i]
        if view not in os.getenv("VIEWS", "wide medium close"):
            continue
        c.location = eye
        c.rotation_euler = (V(target) - V(eye)).to_track_quat("-Z", "Y").to_euler()
        c.data.lens = lens
        for o in s.objects:
            if o.name.startswith("Cast."):
                o.rotation_euler.z = math.atan2(
                    eye[0] - o.location.x, o.location.y - eye[1]
                )
        s.render.filepath = str(dest) + "-" + view + ".png"
        b.ops.render.render(write_still=True)


for key in sys.argv[sys.argv.index("--") + 1 :] or sets:
    build(key)
