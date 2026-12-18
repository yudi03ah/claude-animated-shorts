"""Build the animated GUARD sets from the untouched Codex builds.

blender -b -P anim/build.py -- office|vigil
  * opens build/guard/01-contract.blend (office) or 02-watch.blend (vigil, connected inside room)
  * applies anim/look.py (anime golden hour), keys camera, DOF, lights, door, paper, cast cards per frame
  * solves 'reach' hands: the canvas point where a card's hand must be drawn so that, seen from the
    shot camera, it lands on the target (door grip, signature line, paper)
  * writes build/anim/guard-<set>.blend and build/anim/poses-<set>.json for cast.mjs
"""

import bpy as b, sys, json, math
from mathutils import Vector as V
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import look, timeline as T

ROOT = HERE.parent
OUT = ROOT / "build/anim"
OUT.mkdir(parents=True, exist_ok=True)
SRC = {"office": "guard/01-contract", "vigil": "guard/02-watch"}
CARD_W, CARD_H, CARD_Z = 1.22, 2.035, 2.035 / 2 - 0.047
D = b.data


# ------------------------------------------------------------ pose evaluation
NUMERIC = ("x", "y", "look", "headTilt", "tilt", "lh", "rh", "le", "re", "lf", "rf", "blink")


def field_keys(keys, name):
    out = []
    for k in keys:
        if name in k[1]:
            out.append((k[0], k[1][name], k[2] if len(k) > 2 else "io"))
    return out


def resolve(v, t, ctx):
    return ctx["reach"](v, t) if isinstance(v, str) and v.startswith("reach:") else v


def value_at(keys, t, ctx, numeric=True):
    if not keys:
        return None
    if t <= keys[0][0] or not numeric:
        prev = [k for k in keys if k[0] <= t]
        return resolve((prev[-1] if prev else keys[0])[1], t, ctx)
    for (t0, v0, _), (t1, v1, e) in zip(keys, keys[1:]):
        if t <= t1:
            a, c = resolve(v0, t, ctx), resolve(v1, t, ctx)
            if a is None or c is None or isinstance(a, str) or isinstance(c, str):
                return a if t < t1 else c
            return T.lerp(a, c, T.ease(e, (t - t0) / max(1e-6, t1 - t0)))
    return resolve(keys[-1][1], t, ctx)


def pose_at(keys, t, ctx):
    names = set()
    for k in keys:
        names |= set(k[1])
    p = {}
    for n in names:
        p[n] = value_at(field_keys(keys, n), t, ctx, n in NUMERIC)
    return p


def blink_auto(role, t):
    period = 3.1 + (hash(role) % 7) * 0.23
    ph = (t + (hash(role) % 11) * 0.37) % period
    return 1.0 if ph < 2 / 30 else 0.5 if ph < 3 / 30 else 0.0


# ------------------------------------------------------------ camera helpers
def cam_at(shot, t, pos_of):
    keys = shot["cam"]
    k0 = keys[0]
    for a, c in zip(keys, keys[1:]):
        if t <= c[0]:
            e = T.ease(c[4] if len(c) > 4 else "io", (t - a[0]) / max(1e-6, c[0] - a[0]))
            eye = V(T.lerp(a[1], c[1], e))
            ta, tc = (pos_of(a[2], t) if isinstance(a[2], str) else V(a[2])), (pos_of(c[2], t) if isinstance(c[2], str) else V(c[2]))
            return eye, ta.lerp(tc, e), T.lerp(a[3], c[3], e)
        k0 = c
    tgt = pos_of(k0[2], t) if isinstance(k0[2], str) else V(k0[2])
    return V(k0[1]), tgt, k0[3]


def shot_at(t, kind):
    for s in T.SHOTS:
        if s["set"] == kind and s["t0"] - 1e-6 <= t < s["t1"]:
            return s
    return None


def card_frame(x, y, eye):
    yaw = math.atan2(eye.x - x, y - eye.y)
    C = V((x, y, CARD_Z))
    R = V((math.cos(yaw), math.sin(yaw), 0))
    U = V((0, 0, 1))
    return C, R, U, yaw


def to_canvas(C, R, U, eye, target):
    N = R.cross(U)
    d = target - eye
    den = d.dot(N)
    s = (C - eye).dot(N) / den if abs(den) > 1e-6 else 1.0
    P = eye + d * s
    q = P - C
    return (round((q.dot(R) / CARD_W + 0.5) * 600, 1), round((0.5 - q.dot(U) / CARD_H) * 1000, 1))


def to_world(C, R, U, uv, eye, toward=0.04):
    P = C + R * ((uv[0] / 600 - 0.5) * CARD_W) + U * ((0.5 - uv[1] / 1000) * CARD_H)
    return P + (eye - P).normalized() * toward


# ------------------------------------------------------------ main
def main(kind):
    b.ops.wm.open_mainfile(filepath=str(ROOT / "build" / (SRC[kind] + ".blend")), load_ui=False)
    s = b.context.scene
    s.render.threads_mode = "FIXED"
    s.render.threads = 4
    sun, _ = look.apply(kind)
    objs = D.objects
    cast_keys = T.CAST[kind]
    for o in list(s.objects):  # cast not in the timeline stays off camera
        if o.name.startswith("Cast.") and o.name[5:] not in cast_keys:
            o.hide_render = True
    cam = objs.new("Shot.Cam", D.cameras.new("Shot.Cam"))
    s.collection.objects.link(cam)
    s.camera = cam
    cam.data.clip_start = 0.02
    cam.data.clip_end = 80
    cam.data.dof.use_dof = True
    base = {o.name: o.data.energy for o in s.objects if o.type == "LIGHT"}
    bg = s.world.node_tree.nodes["Background"].inputs[1]
    bg_base = bg.default_value
    frames = [f for f in range(1, T.FRAMES + 1) if shot_at(T.time(f), kind)]
    s.frame_start, s.frame_end = frames[0], frames[-1]
    s.render.fps = T.FPS
    poses = {r: {} for r in cast_keys}
    paper_hold = {}
    pivot = objs.get("Door.07.Pivot")
    grip = objs.get("Door.07.Grip")
    msg = objs.get("Message")
    pivot0 = pivot.rotation_euler.z if pivot else 0
    grip0 = grip.rotation_euler.y if grip else 0
    ink = s.node_tree.nodes.get("InkStrength")

    for f in frames:
        t = T.time(f)
        shot = shot_at(t, kind)
        s.frame_set(f)
        # ---- door, grip, knocks (vigil)
        if pivot and kind == "vigil":
            rz = T.track([(0, 0.0)] + T.DOOR_OPEN, t)
            for kt in T.KNOCKS:
                if 0 <= t - kt < 0.16 and rz == 0:
                    rz += 0.006 * math.sin((t - kt) * 60) * (1 - (t - kt) / 0.16)
            pivot.rotation_euler.z = pivot0 + rz
            grip.rotation_euler.y = grip0 + T.track([(0, 0.0)] + T.GRIP_TURN, t)
            pivot.keyframe_insert("rotation_euler", frame=f)
            grip.keyframe_insert("rotation_euler", frame=f)
        b.context.view_layer.update()

        # ---- character world positions (needed for camera tracking)
        def pos_char(role, tt):
            ks = cast_keys[role]
            ctx = {"reach": lambda v, _t: (300, 600)}
            return V((value_at(field_keys(ks, "x"), tt, ctx), value_at(field_keys(ks, "y"), tt, ctx), 0))

        def paper_pos(tt):
            if msg is None:
                return V((0, 0, 0))
            if T.PAPER_HAND[0] <= tt < T.PAPER_HAND[1] and tt in paper_hold:
                return paper_hold[tt]
            return msg.matrix_world.translation.copy()

        def pos_of(name, tt):
            if name in ("hero", "recruit", "inside", "agent"):
                return pos_char(name, tt) + V((0, 0, 1.44))
            if name == "paper":
                return paper_pos(tt) + V((0, 0, 0.05))
            return objs[name].matrix_world.translation.copy()

        # ---- paper (vigil) before camera so it can be tracked
        if msg and kind == "vigil":
            if t < T.PAPER_HAND[0]:
                keys = [(k[0], k[1], k[3] if len(k) > 3 else "io") for k in T.PAPER]
                msg.location = V(T.track([(k[0], k[1], k[2]) for k in keys], t))
                msg.rotation_euler = (0, 0, math.radians(T.track([(k[0], k[2]) for k in T.PAPER], t)))
            elif t >= T.PAPER_HAND[1]:
                start = paper_hold.get(max(paper_hold) if paper_hold else t, msg.location.copy())
                k = T.ease("in", (t - T.PAPER_DROP[0][0]) / (T.PAPER_DROP[1][0] - T.PAPER_DROP[0][0]))
                msg.location = start.lerp(V(T.PAPER_DROP[1][1]), k)
                msg.rotation_euler = (math.radians(70) * (1 - k), 0, math.radians(T.PAPER_DROP[1][2]))
            msg.keyframe_insert("location", frame=f)
            msg.keyframe_insert("rotation_euler", frame=f)

        # ---- camera
        eye, tgt, lens = cam_at(shot, t, pos_of)
        cam.location = eye
        cam.rotation_euler = (tgt - eye).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens
        fk = shot.get("focus_keys", [(shot["t0"], shot.get("focus", "Cast.hero"))])
        cur = [k for k in fk if k[0] <= t] or fk[:1]
        fname = cur[-1][1]
        fpos = pos_of(fname[5:], t) if fname.startswith("Cast.") else pos_of(fname, t)
        dist = (fpos - eye).length
        prevf = [k for k in fk if k[0] < cur[-1][0]]
        if prevf and t - cur[-1][0] < 0.45:  # rack focus over 0.45 s
            pn = prevf[-1][1]
            pp = pos_of(pn[5:], t) if pn.startswith("Cast.") else pos_of(pn, t)
            dist = T.lerp((pp - eye).length, dist, T.ease("io", (t - cur[-1][0]) / 0.45))
        cam.data.dof.focus_distance = dist
        cam.data.dof.aperture_fstop = shot.get("fstop", 2.8)
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        cam.data.keyframe_insert("lens", frame=f)
        cam.data.dof.keyframe_insert("focus_distance", frame=f)
        cam.data.dof.keyframe_insert("aperture_fstop", frame=f)

        # ---- light mood
        mk = [(shot["t0"] if m[0] == 0 else m[0], m[1]) for m in shot["mood"]]
        mood = dict(T.MOODS[mk[0][1]])
        for (ta, ma), (tb, mb) in zip(mk, mk[1:]):  # 1 s light transition ending at tb
            k = T.ease("io", (t - (tb - 1.0)) / 1.0)
            mood = {n: T.lerp(T.MOODS[ma][n], T.MOODS[mb][n], k) for n in T.MOODS[ma]}
        sun.data.energy = mood["sun"]
        sun.data.color = mood["sun_color"]
        sun.data.keyframe_insert("energy", frame=f)
        sun.data.keyframe_insert("color", frame=f)
        bg.default_value = bg_base * mood["world"] / 0.9
        bg.keyframe_insert("default_value", frame=f)
        s.view_settings.exposure = mood["exposure"]
        s.view_settings.keyframe_insert("exposure", frame=f)
        grade = s.node_tree.nodes.get("Grade")
        if grade:
            grade.lift, grade.gain = mood["lift"], mood["gain"]
            grade.keyframe_insert("lift", frame=f)
            grade.keyframe_insert("gain", frame=f)
        for o in s.objects:
            if o.type != "LIGHT" or o.name not in base:
                continue
            e = base[o.name]
            if o.name.startswith("Ceiling.key"):
                inside = o.matrix_world.translation.y > 3.6
                e *= mood["inside"] / 0.8 if inside else mood["ceiling"]
                if not inside:
                    o.data.color = mood["ceil_color"]
                    o.data.keyframe_insert("color", frame=f)
            elif o.name == "Signal":
                e *= mood["signal"] / 0.35 * (0.75 + 0.25 * math.sin(t * 5.0) if shot.get("signal") else 1)
            elif o.name == "Edge":
                e *= mood["edge"] / 0.8
            o.data.energy = e
            o.data.keyframe_insert("energy", frame=f)
        if ink:
            ink.inputs[1].default_value = 0.82 if mood["sun"] > 2 else 0.7
            ink.inputs[1].keyframe_insert("default_value", frame=f)
        b.context.view_layer.update()

        # ---- cast cards: billboard, positions, reach solving
        for role, ks in cast_keys.items():
            o = objs["Cast." + role]
            p_xy = pos_char(role, t)
            C, R, U, yaw = card_frame(p_xy.x, p_xy.y, eye)
            o.location = (p_xy.x, p_xy.y, CARD_Z)
            o.rotation_euler.z = yaw
            o.keyframe_insert("location", frame=f)
            o.keyframe_insert("rotation_euler", frame=f)

            def reach(v, tt, C=C, R=R, U=U):
                name = v[6:]
                if name == "sign":
                    k = min(1, max(0, (tt - 8.15) / 1.45))
                    target = V((-0.47 + 0.2 * k, 0.30 + 0.012 * math.sin(tt * 44), 0.765))
                elif name == "paper":
                    target = paper_pos(tt) + V((0, 0, 0.01))
                else:
                    target = objs[name].matrix_world.translation.copy()
                return to_canvas(C, R, U, eye, target)

            ctx = {"reach": reach}
            pose = pose_at(ks, t, ctx)
            # walking phase from distance travelled, breathing, auto blink, wave oscillation
            if pose.get("mode") == "stroll":
                pose["phase"] = round((t * 1.9) % 1.0, 3)
            pose["tilt"] = round((pose.get("tilt") or 0) + 0.7 * math.sin(t * 2 * math.pi / 3.3 + len(role)), 2)
            pose["headTilt"] = round((pose.get("headTilt") or 0) + 1.3 * math.sin(t * 2 * math.pi / 4.4 + 2 * len(role)), 2)
            bl = pose.get("blink") or 0
            if pose.get("expr") not in ("shock",) and bl < 0.8:
                bl = max(bl, blink_auto(role, t))
            pose["blink"] = round(bl, 2)
            if pose.get("wave") is not None:
                pose["wave"] = round(0.5 + 0.5 * math.sin(t * 2 * math.pi * T.WAVE_HZ), 2)
            if role == "recruit" and 8.1 <= t < 9.7:
                pose["pen"] = True
            if role == "hero" and T.PAPER_HAND[0] <= t < T.PAPER_HAND[1] and msg:
                pose["paper"] = True
            for n in ("lh", "rh", "le", "re", "lf", "rf"):
                if isinstance(pose.get(n), tuple):
                    pose[n] = [round(pose[n][0], 1), round(pose[n][1], 1)]
            for n in ("look",):
                if pose.get(n) is not None:
                    pose[n] = round(pose[n], 3)
            poses[role][f] = pose
            if role == "hero" and pose.get("paper") and msg:
                hand = pose.get("rh") or [423, 630]
                paper_hold[t] = to_world(C, R, U, hand, eye, 0.06) - V((0, 0, 0.02))
                msg.location = paper_hold[t]
                msg.rotation_euler = (math.radians(72), 0, yaw)
                msg.keyframe_insert("location", frame=f)
                msg.keyframe_insert("rotation_euler", frame=f)

    for a in D.actions:  # per-frame keys: hold between frames
        for fc in a.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "CONSTANT"
    s.frame_set(frames[0])
    # signature progress card and screen swap are applied at render time (see render.py)
    s.render.filepath = str(OUT / "frames" / "")
    (OUT / "scenes").mkdir(exist_ok=True)
    b.ops.wm.save_as_mainfile(filepath=str(OUT / "scenes" / f"guard-{kind}.blend"), compress=True)
    (OUT / f"poses-{kind}.json").write_text(json.dumps(poses))
    print("BUILT", kind, len(frames), "frames", frames[0], "-", frames[-1])


if __name__ == "__main__":
    for k in (sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["office", "vigil"]):
        main(k)
