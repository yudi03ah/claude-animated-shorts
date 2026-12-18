"""Anime golden-hour look for the GUARD sets (Blender 4.3, Cycles CPU).

Applied on top of the untouched Codex builds in build/guard/*.blend:
materials are restyled in place, a Kenney window module is cut into the
side wall so the sun has a believable entry, and the compositor adds the
painterly, bloom and grade passes. Geometry and textures stay as built.
"""

import bpy as b, math
from mathutils import Vector as V
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = b.data
INK = (0.075, 0.045, 0.07)


def bsdf(m):
    return m.node_tree.nodes.get("Principled BSDF") if m and m.use_nodes else None


def inp(m, key, value):
    p = bsdf(m)
    if p and key in p.inputs:
        p.inputs[key].default_value = value


def soften(m, bump=0.08, tex=0.45):
    """Calm dirty texture detail: lower bump, squeeze texture contrast toward its mean."""
    t = m.node_tree
    for n in list(t.nodes):
        if n.type == "BUMP":
            n.inputs["Strength"].default_value = bump
        if n.type == "MIX_RGB" and n.blend_type == "MULTIPLY" and n.inputs[1].links:
            src = n.inputs[1].links[0].from_socket
            bc = t.nodes.new("ShaderNodeBrightContrast")
            bc.inputs["Contrast"].default_value = -(1 - tex) * 0.9
            bc.inputs["Bright"].default_value = 0.04
            t.links.new(src, bc.inputs["Color"])
            t.links.new(bc.outputs[0], n.inputs[1])
        if n.type == "MATH" and n.operation == "MULTIPLY_ADD":
            n.inputs[1].default_value *= 0.4


def rim(m, color=(1.0, 0.78, 0.52), amount=0.18):
    """Fresnel rim: add a warm layer-weight tint on the base colour (stylised sheen)."""
    t = m.node_tree
    p = bsdf(m)
    if not p:
        return
    src = p.inputs["Base Color"].links[0].from_socket if p.inputs["Base Color"].links else None
    lw = t.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.22
    mix = t.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "SCREEN"
    math_ = t.nodes.new("ShaderNodeMath")
    math_.operation = "MULTIPLY"
    math_.inputs[1].default_value = amount
    t.links.new(lw.outputs["Facing"], math_.inputs[0])
    t.links.new(math_.outputs[0], mix.inputs[0])
    if src:
        t.links.new(src, mix.inputs[6])
    else:
        mix.inputs[6].default_value = p.inputs["Base Color"].default_value
    mix.inputs[7].default_value = (*color, 1)
    t.links.new(mix.outputs[2], p.inputs["Base Color"])


def wall_band(m):
    """Brighter, more saturated anime wall band (teal dado, warm stripe, cream wall)."""
    for n in m.node_tree.nodes:
        if n.type == "VALTORGB":
            cols = {0.0: (0.07, 0.24, 0.27, 1), 0.065: (0.16, 0.46, 0.47, 1),
                    0.89: (1.0, 0.62, 0.2, 1), 0.94: (0.12, 0.27, 0.27, 1)}
            for e in n.color_ramp.elements:
                for k, c in cols.items():
                    if abs(e.position - k) < 0.003:
                        e.color = c
                if abs(e.position - 0.97) < 0.003:
                    e.color = (1.0, 0.93, 0.82, 1)  # warm cream upper wall


def tint(m, color):
    """Set the flat colour that the box-projected texture multiplies."""
    for n in m.node_tree.nodes:
        if n.type == "MIX_RGB" and n.blend_type == "MULTIPLY":
            n.inputs[2].default_value = (*color, 1)


def materials():
    for m in D.materials:
        if not m.use_nodes or not bsdf(m):
            continue
        n = m.name.split(".")[0]
        if n in ("Concrete", "Lime"):
            soften(m, 0.05, 0.3)
            wall_band(m)
            inp(m, "Roughness", 0.85)
        elif n == "Oxide":  # the red door: premium clear-coated paint
            soften(m, 0.03, 0.15)
            tint(m, (0.8, 0.05, 0.022))
            inp(m, "Coat Weight", 0.6)
            inp(m, "Coat Roughness", 0.07)
            inp(m, "Roughness", 0.32)
            rim(m, (1.0, 0.5, 0.3), 0.16)
        elif n == "Enamel":
            soften(m, 0.03, 0.2)
            inp(m, "Coat Weight", 0.5)
            inp(m, "Coat Roughness", 0.1)
        elif n in ("Brushed", "Smooth_Metal", "metal-handle", "metal-gonds", "metal", "white-metal"):
            inp(m, "Metallic", 1.0)
            inp(m, "Roughness", 0.16)
            inp(m, "Anisotropic", 0.5)
            inp(m, "Coat Weight", 0.35)
            inp(m, "Coat Roughness", 0.04)
        elif n in ("Terrazzo", "Porcelain"):
            soften(m, 0.04, 0.3 if n == "Porcelain" else 0.5)
            tint(m, (0.8, 0.79, 0.78) if n == "Porcelain" else (0.55, 0.58, 0.62))
            inp(m, "Roughness", 0.26)
            inp(m, "Coat Weight", 0.25)
            inp(m, "Coat Roughness", 0.12)
        elif n == "Paint":
            inp(m, "Base Color", (0.86, 0.84, 0.8, 1))
        elif n == "Graphite":
            inp(m, "Base Color", (0.09, 0.1, 0.12, 1))
        elif n.startswith("glass") or n.endswith("Glass"):
            inp(m, "Transmission Weight", 1.0)
            inp(m, "Roughness", 0.02)
            inp(m, "IOR", 1.45)
            inp(m, "Base Color", (0.86, 0.95, 1, 1))
            m.blend_method = "HASHED"
        elif n.startswith("print."):
            pass  # cards keep their crisp painted art
        else:
            p = bsdf(m)
            if p and not p.inputs["Base Color"].links:
                c = V(p.inputs["Base Color"].default_value[:3])
                g = (c.x + c.y + c.z) / 3
                c = c + (c - V((g, g, g))) * 0.25  # +25 % saturation
                p.inputs["Base Color"].default_value = (*[min(1, max(0, x)) for x in c], 1)


def glb(path):
    b.ops.object.select_all(action="DESELECT")
    b.ops.import_scene.gltf(filepath=str(path))
    return [o for o in b.context.selected_objects]


def frame_mat():
    m = D.materials.get("Window.Frame")
    if m:
        return m
    m = D.materials.new("Window.Frame")
    m.use_nodes = True
    p = bsdf(m)
    p.inputs["Base Color"].default_value = (0.9, 0.88, 0.83, 1)
    p.inputs["Roughness"].default_value = 0.3
    p.inputs["Coat Weight"].default_value = 0.4
    return m


def window(wall_name, y0, y1, z0=0.82, z1=2.62, panes=2, model="wallWindowSlide"):
    """Cut the side wall and seat Kenney window modules (CC0) in the opening."""
    s = b.context.scene
    w = D.objects[wall_name]
    x = w.matrix_world.translation.x
    cut = D.objects.new("Window.Cut", D.meshes.new("Window.Cut"))
    s.collection.objects.link(cut)
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bm.to_mesh(cut.data)
    bm.free()
    cut.location = (x, (y0 + y1) / 2, (z0 + z1) / 2)
    cut.scale = (0.6, y1 - y0, z1 - z0)
    cut.hide_render = True
    cut.display_type = "WIRE"
    mod = w.modifiers.new("Window", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cut
    # move the collision modifier (if any) after the cut
    span = (y1 - y0) / panes
    side = 1 if x < 0 else -1
    frames = []
    wallmat = w.material_slots[0].material
    for i in range(panes):
        parts = glb(ROOT / "assets/kenney/furniture" / (model + ".glb"))
        root = next(o for o in parts if o.parent is None)
        # Kenney module (origin at its corner): hole x .313-.687, z .393-1.057, trim ring
        # x .263-.737, z .343-1.107. Keep only the trim ring; the scene wall stays the wall.
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(root.data)
        out = [f for f in bm.faces if any(v.co.x < 0.26 or v.co.x > 0.74 or v.co.z < 0.34 or v.co.z > 1.11
                                          for v in f.verts)]
        bmesh.ops.delete(bm, geom=out, context="FACES")
        bm.to_mesh(root.data)
        bm.free()
        sx, sz, sy = span / 0.374, (z1 - z0) / 0.664, 2.2
        root.rotation_mode = "XYZ"
        root.rotation_euler = (0, 0, math.radians(90))
        root.scale = (sx, sy, sz)
        root.location = (x + 0.025 * sy, y0 + span * i - 0.313 * sx, z0 - 0.393 * sz)
        for o in parts:
            o.name = "Window.%d.%s" % (i, o.name)
            o["source"] = model
            for slot in o.material_slots:
                nm = slot.material.name.split(".")[0] if slot.material else ""
                if nm in ("_defaultMat",):
                    slot.link = "OBJECT"
                    slot.material = wallmat
                elif nm in ("wood", "metalDark"):
                    slot.link = "OBJECT"
                    slot.material = frame_mat()
            if o.type == "MESH":
                o.modifiers.new("Collision", "COLLISION")
                if any(sl.material and "glass" in sl.material.name.lower() for sl in o.material_slots):
                    o.visible_shadow = False  # let the sun through (caustics are off)
        frames += parts
    return frames


def world_hdri(strength=1.0, rotation=0.0):
    w = b.context.scene.world
    t = w.node_tree
    env = next((n for n in t.nodes if n.type == "TEX_ENVIRONMENT"), None)
    if env is None or env.image is None:
        env = env or t.nodes.new("ShaderNodeTexEnvironment")
        env.image = D.images.load(str(ROOT / "assets/venice_sunset_1k.hdr"), check_existing=True)
        t.links.new(env.outputs[0], t.nodes["Background"].inputs[0])
    m = t.nodes.get("Mapping") or t.nodes.new("ShaderNodeMapping")
    tc = t.nodes.get("Texture Coordinate") or t.nodes.new("ShaderNodeTexCoord")
    t.links.new(tc.outputs["Generated"], m.inputs[0])
    t.links.new(m.outputs[0], env.inputs[0])
    m.inputs["Rotation"].default_value[2] = rotation
    bg = t.nodes["Background"]
    bg.inputs[1].default_value = strength
    w.cycles.sampling_method = "AUTOMATIC"
    return bg


def sun(name="Sun.Golden", azimuth=200.0, elevation=11.0, energy=4.5,
        color=(1.0, 0.7, 0.42)):
    d = D.lights.new(name, "SUN")
    d.energy = energy
    d.angle = math.radians(1.6)  # long soft-edged shadows
    d.color = color
    o = D.objects.new(name, d)
    b.context.scene.collection.objects.link(o)
    # light travels along -Z of the object; aim it from (azimuth, elevation)
    az, el = math.radians(azimuth), math.radians(elevation)
    src = V((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
    o.rotation_euler = (-src).to_track_quat("-Z", "Y").to_euler()
    return o


def freestyle():
    s = b.context.scene
    s.render.use_freestyle = True
    s.render.line_thickness_mode = "ABSOLUTE"
    s.render.line_thickness = 1.0
    vl = s.view_layers[0]
    vl.use_freestyle = True
    fs = vl.freestyle_settings
    fs.crease_angle = math.radians(128)
    fs.use_culling = True
    ls = fs.linesets[0] if fs.linesets else fs.linesets.new("Ink")
    ls.select_by_visibility = True
    ls.select_by_edge_types = True
    ls.select_silhouette = True
    ls.select_border = True
    ls.select_crease = True
    ls.select_by_collection = True
    ls.collection_negation = "EXCLUSIVE"
    flat = D.collections.get("NoInk") or D.collections.new("NoInk")
    if flat.name not in s.collection.children:
        s.collection.children.link(flat)
    for o in s.objects:
        if o.type == "MESH" and (o.get("source") == "billet-50-euros" or o.name.startswith(("Cast.", "Window.Cut"))):
            if flat not in o.users_collection:
                flat.objects.link(o)
            o.pass_index = 1
    ls.collection = flat
    st = ls.linestyle or D.linestyles.new("AnimeInk")
    ls.linestyle = st
    st.color = INK
    st.alpha = 0.9
    st.thickness = 1.0
    st.thickness_position = "CENTER"
    if not any(m.type == "DISTANCE_FROM_CAMERA" for m in st.thickness_modifiers):
        dm = st.thickness_modifiers.new("Far", "DISTANCE_FROM_CAMERA")
        dm.range_min, dm.range_max = 1.5, 9.0
        dm.value_min, dm.value_max = 1.0, 0.45
        dm.mapping = "LINEAR"
        dm.blend = "MULTIPLY"
        am = st.alpha_modifiers.new("Fade", "DISTANCE_FROM_CAMERA")
        am.range_min, am.range_max = 2.0, 10.0
        am.blend = "MULTIPLY"


def ink_lines(t, rl, idm, img, strength=0.82):
    """Thin selective ink: Sobel on the normal pass (creases) + depth-relative Laplace (silhouettes).
    Cheap replacement for Freestyle; cards (index 1) are masked out."""
    vl = b.context.scene.view_layers[0]
    vl.use_pass_normal = True
    vl.use_pass_z = True
    sob = t.nodes.new("CompositorNodeFilter")
    sob.filter_type = "SOBEL"
    t.links.new(rl.outputs["Normal"], sob.inputs[1])
    nb = t.nodes.new("CompositorNodeRGBToBW")
    t.links.new(sob.outputs[0], nb.inputs[0])
    nr = t.nodes.new("CompositorNodeMapRange")
    nr.inputs[1].default_value, nr.inputs[2].default_value = 0.9, 2.2
    nr.use_clamp = True
    t.links.new(nb.outputs[0], nr.inputs[0])
    lap = t.nodes.new("CompositorNodeFilter")
    lap.filter_type = "LAPLACE"
    t.links.new(rl.outputs["Depth"], lap.inputs[1])
    dv = t.nodes.new("CompositorNodeMath")
    dv.operation = "DIVIDE"
    t.links.new(lap.outputs[0], dv.inputs[0])
    t.links.new(rl.outputs["Depth"], dv.inputs[1])
    ab = t.nodes.new("CompositorNodeMath")
    ab.operation = "ABSOLUTE"
    t.links.new(dv.outputs[0], ab.inputs[0])
    dr = t.nodes.new("CompositorNodeMapRange")
    dr.inputs[1].default_value, dr.inputs[2].default_value = 0.05, 0.25
    dr.use_clamp = True
    t.links.new(ab.outputs[0], dr.inputs[0])
    mx = t.nodes.new("CompositorNodeMath")
    mx.operation = "MAXIMUM"
    t.links.new(nr.outputs[0], mx.inputs[0])
    t.links.new(dr.outputs[0], mx.inputs[1])
    # fade lines with distance (thin, light lines far away)
    far = t.nodes.new("CompositorNodeMapRange")
    far.inputs[1].default_value, far.inputs[2].default_value = 2.0, 9.0
    far.inputs[3].default_value, far.inputs[4].default_value = 1.0, 0.35
    far.use_clamp = True
    t.links.new(rl.outputs["Depth"], far.inputs[0])
    fm = t.nodes.new("CompositorNodeMath")
    fm.operation = "MULTIPLY"
    t.links.new(mx.outputs[0], fm.inputs[0])
    t.links.new(far.outputs[0], fm.inputs[1])
    nocard = t.nodes.new("CompositorNodeMath")
    nocard.operation = "SUBTRACT"
    nocard.use_clamp = True
    t.links.new(fm.outputs[0], nocard.inputs[0])
    t.links.new(idm.outputs[0], nocard.inputs[1])
    k = t.nodes.new("CompositorNodeMath")
    k.operation = "MULTIPLY"
    k.name = "InkStrength"
    k.inputs[1].default_value = strength
    t.links.new(nocard.outputs[0], k.inputs[0])
    mix = t.nodes.new("CompositorNodeMixRGB")
    t.links.new(k.outputs[0], mix.inputs[0])
    t.links.new(img.outputs[0], mix.inputs[1])
    mix.inputs[2].default_value = (*INK, 1)
    return mix


def compositor():
    """Painterly Kuwahara on the world only, selective bloom, filmic grade, vignette."""
    s = b.context.scene
    s.use_nodes = True
    vl = s.view_layers[0]
    vl.use_pass_object_index = True
    t = s.node_tree
    t.nodes.clear()
    rl = t.nodes.new("CompositorNodeRLayers")
    kw = t.nodes.new("CompositorNodeKuwahara")
    kw.variation = "ANISOTROPIC"
    pass
    try:
        kw.size = 5
    except Exception:
        pass
    kw.uniformity = 6
    kw.sharpness = 0.85
    kw.eccentricity = 0.9
    t.links.new(rl.outputs["Image"], kw.inputs[0])
    # cards (characters, prints) keep their crisp ink: mask by object index 1
    idm = t.nodes.new("CompositorNodeIDMask")
    idm.index = 1
    idm.use_antialiasing = True
    t.links.new(rl.outputs["IndexOB"], idm.inputs[0])
    keep = t.nodes.new("CompositorNodeMixRGB")
    t.links.new(idm.outputs[0], keep.inputs[0])
    t.links.new(kw.outputs[0], keep.inputs[1])
    t.links.new(rl.outputs["Image"], keep.inputs[2])
    keep = ink_lines(t, rl, idm, keep)
    glare = t.nodes.new("CompositorNodeGlare")
    glare.glare_type = "FOG_GLOW"
    glare.quality = "MEDIUM"
    glare.threshold = 1.0
    glare.mix = -0.86
    glare.size = 8
    t.links.new(keep.outputs[0], glare.inputs[0])
    beams = t.nodes.new("CompositorNodeSunBeams")
    beams.name = "SunBeams"
    beams.source = (0.0, 0.6)
    beams.ray_length = 0.18
    bright = t.nodes.new("CompositorNodeColorCorrection")  # isolate warm highlights for rays
    bright.master_gain = 0.55
    bright.master_lift = -0.35
    t.links.new(keep.outputs[0], bright.inputs[0])
    t.links.new(bright.outputs[0], beams.inputs[0])
    add = t.nodes.new("CompositorNodeMixRGB")
    add.name = "BeamsMix"
    add.blend_type = "SCREEN"
    add.inputs[0].default_value = 0.0
    t.links.new(glare.outputs[0], add.inputs[1])
    t.links.new(beams.outputs[0], add.inputs[2])
    cb = t.nodes.new("CompositorNodeColorBalance")
    cb.correction_method = "LIFT_GAMMA_GAIN"
    cb.name = "Grade"
    cb.lift = (0.985, 0.99, 1.03)   # cool, lifted shadows (never pure black)
    cb.gamma = (1.0, 0.99, 0.985)
    cb.gain = (1.05, 1.0, 0.94)     # warm highlights
    t.links.new(add.outputs[0], cb.inputs[1])
    hs = t.nodes.new("CompositorNodeHueSat")
    hs.inputs["Saturation"].default_value = 1.18
    t.links.new(cb.outputs[0], hs.inputs["Image"])
    lens = t.nodes.new("CompositorNodeLensdist")
    lens.inputs["Dispersion"].default_value = 0.006
    t.links.new(hs.outputs[0], lens.inputs[0])
    # vignette
    ell = t.nodes.new("CompositorNodeEllipseMask")
    ell.width, ell.height = 1.25, 1.05
    blur = t.nodes.new("CompositorNodeBlur")
    blur.filter_type = "FAST_GAUSS"
    blur.use_relative = True
    blur.factor_x = blur.factor_y = 0.35
    t.links.new(ell.outputs[0], blur.inputs[0])
    vig = t.nodes.new("CompositorNodeMixRGB")
    vig.blend_type = "MULTIPLY"
    vig.inputs[0].default_value = 0.22
    inv = t.nodes.new("CompositorNodeMath")
    t.links.new(lens.outputs[0], vig.inputs[1])
    t.links.new(blur.outputs[0], vig.inputs[2])
    comp = t.nodes.new("CompositorNodeComposite")
    t.links.new(vig.outputs[0], comp.inputs[0])
    t.nodes.remove(inv)
    return t


def render_settings(width=540, height=960, spp=8):
    s = b.context.scene
    r = s.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, 100
    r.fps = 30
    r.use_motion_blur = False
    r.use_persistent_data = True
    r.film_transparent = False
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    c = s.cycles
    c.device = "CPU"
    c.samples = spp
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.06
    c.adaptive_min_samples = 4
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    c.denoising_prefilter = "FAST"
    c.max_bounces = 6
    c.diffuse_bounces = 3
    c.glossy_bounces = 3
    c.transmission_bounces = 6
    c.transparent_max_bounces = 8
    c.sample_clamp_indirect = 4
    c.blur_glossy = 1.0
    c.caustics_reflective = c.caustics_refractive = False
    c.use_fast_gi = False
    c.texture_limit_render = "OFF"
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.view_settings.exposure = 0.3


def ambient_occlusion(distance=0.6):
    s = b.context.scene
    s.world.light_settings.distance = distance
    s.cycles.ao_bounces_render = 0


def apply(kind):
    """kind: 'office' (01-contract) or 'vigil' (02-watch/03-inside)."""
    s = b.context.scene
    materials()
    if kind == "vigil":
        win = window("Wall.001", -1.05, 1.15)
        world_hdri(0.9, math.radians(105))
        key = sun(azimuth=230, elevation=24, energy=9.0)
    else:
        win = window("Wall.001", -1.6, 0.9, panes=2)
        world_hdri(0.9, math.radians(105))
        key = sun(azimuth=215, elevation=22, energy=9.0)
    # interior practicals: softer, warmer fill; the sun is the key now
    for o in s.objects:
        if o.type != "LIGHT":
            continue
        if o.name.startswith("Ceiling.key"):
            o.data.energy *= 0.18
            o.data.color = (0.62, 0.74, 1.0)  # cool ambient fill
        elif o.name == "Edge":
            o.data.energy *= 0.8
            o.data.color = (1.0, 0.62, 0.38)  # warm rim from the window side
        elif o.name == "Signal":
            o.data.energy *= 0.35
    freestyle()
    b.context.scene.render.use_freestyle = False  # compositor ink is used instead (6 s/frame cheaper)
    compositor()
    render_settings()
    ambient_occlusion()
    return key, win
