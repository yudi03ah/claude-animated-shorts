"""GUARD episode timeline: shots, camera, light moods, props and character acting.
Pure Python (no bpy) so it can be read by build.py, cast.mjs (via JSON) and post.py.
Times are seconds of guard/voice.wav (56.31 s); frames are 30 fps, frame 1 = 0.0 s."""

import math

FPS = 30
DURATION = 56.31
FRAMES = int(math.ceil(DURATION * FPS))  # 1690


def frame(t):
    return int(round(t * FPS)) + 1


def time(f):
    return (f - 1) / FPS


# ---------------------------------------------------------------- easing
def ease(kind, x):
    x = min(1.0, max(0.0, x))
    if kind == "lin":
        return x
    if kind == "in":
        return x ** 3
    if kind == "out":  # reference: ease-out bursts, peak speed at the start of a move
        return 1 - (1 - x) ** 3
    if kind == "back":  # overshoot then settle
        c = 1.70158 * 1.3
        return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
    if kind == "step":
        return 0.0 if x < 1 else 1.0
    return x * x * x * (x * (6 * x - 15) + 10)  # "io" smootherstep


def lerp(a, b, k):
    if isinstance(a, (tuple, list)):
        return tuple(lerp(x, y, k) for x, y in zip(a, b))
    return a + (b - a) * k


def track(keys, t):
    """keys: [(time, value, ease_into_this_key)]; holds outside the range."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0, *_), (t1, v1, *e) in zip(keys, keys[1:]):
        if t <= t1:
            return lerp(v0, v1, ease(e[0] if e else "io", (t - t0) / max(1e-6, t1 - t0)))
    return keys[-1][1]


# ---------------------------------------------------------------- shots
# each shot: set file, start/end time, light mood keys, camera keys (t, eye, target, lens, ease)
# focus: name of an object (or "hand:role:R"), fstop
SHOTS = [
    dict(name="A1-hook", set="office", t0=0.0, t1=6.8, mood=[(0, "golden")], focus="Contract", fstop=2.2,
         cam=[(0.0, (-0.43, -0.04, 1.17), (-0.41, 0.37, 0.755), 32),
              (1.5, (-0.43, 0.01, 1.13), (-0.41, 0.37, 0.755), 32, "lin"),
              (4.3, (1.25, -2.55, 1.55), (-0.25, 0.75, 1.20), 22, "io"),
              (6.8, (1.00, -1.75, 1.50), (0.62, -0.25, 1.38), 26, "io")],
         focus_keys=[(0.0, "Contract"), (2.6, "Cast.agent"), (4.6, "Cast.recruit")]),
    dict(name="A2-sign", set="office", t0=6.8, t1=12.0, mood=[(0, "golden")], focus="Cast.recruit", fstop=2.4,
         cam=[(6.8, (1.00, -1.75, 1.50), (0.62, -0.25, 1.38), 26),
              (7.7, (0.55, -1.75, 1.42), (-0.30, -0.10, 1.20), 26, "io"),
              (8.3, (-0.30, -0.50, 1.14), (-0.44, 0.29, 0.76), 40, "out"),
              (9.6, (-0.12, -0.50, 1.14), (-0.27, 0.29, 0.76), 40, "lin"),
              (10.5, (0.05, -1.65, 1.50), (-0.62, -0.05, 1.50), 30, "out"),
              (11.3, (0.25, -1.70, 1.52), (2.10, 2.55, 1.25), 30, "io"),
              (12.0, (0.35, -1.55, 1.50), (2.55, 2.95, 1.15), 32, "lin")],
         focus_keys=[(6.8, "Cast.recruit"), (8.1, "Contract"), (9.9, "Cast.recruit"), (10.7, "Door.07.Leaf")]),
    dict(name="B1-rule", set="vigil", t0=12.0, t1=17.95, mood=[(0, "golden")], fstop=2.8,
         cam=[(12.0, (0.32, -0.6, 1.32), (0.32, 3.56, 1.20), 30),
              (15.6, (0.05, 1.55, 1.25), (0.30, 3.56, 1.15), 30, "io"),
              (16.4, (0.02, 2.80, 1.24), (-0.06, 3.56, 1.17), 36, "out"),
              (17.95, (0.0, 2.92, 1.22), (-0.06, 3.56, 1.17), 37, "lin")],
         focus_keys=[(12.0, "Door.07.Leaf"), (16.3, "Door.07.Grip")]),
    dict(name="B2-day1", set="vigil", t0=17.95, t1=20.35, mood=[(0, "golden")], fstop=2.8,
         cam=[(17.95, (1.05, -1.55, 1.18), (-1.70, 1.15, 0.95), 26),
              (20.35, (0.25, -1.35, 1.12), (-1.70, 1.15, 0.95), 26, "lin")],
         focus_keys=[(17.95, "Cast.hero")]),
    dict(name="B3-night2", set="vigil", t0=20.35, t1=24.95, mood=[(0, "night")], fstop=2.4,
         cam=[(20.35, (-0.80, -0.05, 1.18), (-1.70, 1.15, 1.02), 30),
              (23.25, (-1.05, 0.40, 1.12), (-1.70, 1.15, 1.05), 36, "lin"),
              (23.55, (-1.22, 0.62, 1.10), (-1.70, 1.15, 1.08), 34, "out"),
              (24.95, (-1.24, 0.64, 1.10), (-1.70, 1.15, 1.08), 34, "lin")],
         focus_keys=[(20.35, "Cast.hero")]),
    dict(name="B4-day3", set="vigil", t0=24.95, t1=27.95, mood=[(0, "dusk")], fstop=2.6,
         cam=[(24.95, (-0.35, -0.55, 1.32), "hero", 26),
              (27.95, (0.95, 1.55, 1.36), "hero", 28, "io")],
         focus_keys=[(24.95, "Cast.hero")]),
    dict(name="B5-day5", set="vigil", t0=27.95, t1=32.6, mood=[(0, "night")], fstop=2.4, signal=1.0,
         cam=[(27.95, (1.10, 1.55, 0.78), (-0.25, 3.15, 1.30), 26),
              (30.3, (0.95, 1.95, 0.82), (-0.25, 3.20, 1.28), 28, "lin"),
              (30.9, (0.55, 2.45, 0.95), (-0.15, 3.40, 1.18), 32, "out"),
              (32.6, (0.50, 2.40, 0.96), (-0.20, 3.30, 1.22), 30, "io")],
         focus_keys=[(27.95, "Cast.hero"), (30.6, "Door.07.Grip"), (31.7, "Cast.hero")]),
    dict(name="B6-ignore", set="vigil", t0=32.6, t1=36.65, mood=[(0, "dusk"), (35.6, "night")], fstop=2.8,
         cam=[(32.6, (0.45, 1.05, 1.45), (-0.35, 2.80, 1.30), 26),
              (36.65, (1.55, -2.55, 1.70), (-0.75, 1.70, 1.00), 20, "io")],
         focus_keys=[(32.6, "Cast.hero")]),
    dict(name="B7-timer", set="vigil", t0=36.65, t1=41.7, mood=[(0, "night")], fstop=2.4,
         cam=[(36.65, (-0.45, 0.95, 1.45), (-1.28, 3.40, 1.42), 30),
              (39.4, (-1.05, 2.25, 1.45), (-1.28, 3.40, 1.42), 36, "io"),
              (40.1, (-0.95, 0.30, 1.20), (-1.70, 1.15, 1.04), 34, "out"),
              (41.7, (-1.02, 0.38, 1.18), (-1.70, 1.15, 1.06), 38, "lin")],
         focus_keys=[(36.65, "Monitor.warning"), (39.9, "Cast.hero")]),
    dict(name="B8-paper", set="vigil", t0=41.7, t1=45.05, mood=[(0, "night")], fstop=2.0,
         cam=[(41.7, (0.45, 2.45, 0.13), (0.32, 3.45, 0.03), 28),
              (43.9, (0.30, 2.15, 0.14), (0.05, 3.10, 0.03), 28, "out"),
              (44.4, (0.30, 1.75, 0.45), "paper", 30, "io"),
              (45.05, (0.45, 1.65, 1.15), "paper", 32, "io")],
         focus_keys=[(41.7, "Message")]),
    dict(name="B9-open", set="vigil", t0=45.05, t1=48.8, mood=[(0, "night")], fstop=2.4,
         cam=[(45.05, (0.45, 1.70, 1.40), (-0.45, 2.85, 1.35), 32),
              (46.15, (0.40, 1.80, 1.38), (-0.45, 2.88, 1.33), 32, "lin"),
              (46.55, (0.62, 2.30, 1.05), (-0.12, 3.40, 1.15), 32, "out"),
              (46.95, (0.60, 2.36, 1.05), (-0.10, 3.42, 1.15), 34, "lin"),
              (47.6, (-1.20, 1.70, 1.40), (0.30, 3.60, 1.15), 24, "out"),
              (48.8, (0.32, 3.62, 0.50), (0.32, 3.90, 0.0), 34, "io")],
         focus_keys=[(45.05, "Cast.hero"), (46.4, "Door.07.Grip"), (47.2, "Cast.hero"), (48.2, "Message")]),
    dict(name="B10-note", set="vigil", t0=48.8, t1=52.95, mood=[(0, "night")], fstop=2.8,
         cam=[(48.8, (0.32, 3.62, 0.50), (0.32, 3.90, 0.0), 34),
              (50.9, (0.25, 3.66, 0.38), (0.27, 3.91, 0.0), 38, "io"),
              (52.95, (0.40, 3.66, 0.38), (0.40, 3.88, 0.0), 38, "io")],
         focus_keys=[(48.8, "Message")]),
    dict(name="B11-reveal", set="vigil", t0=52.95, t1=DURATION + 0.05, mood=[(0, "night")], fstop=4.0,
         cam=[(52.95, (0.40, 3.66, 0.38), (0.40, 3.88, 0.0), 38),
              (53.6, (0.38, 3.45, 0.75), (0.30, 4.60, 0.70), 30, "in"),
              (55.4, (0.35, 3.62, 1.68), (-0.10, 7.80, 1.30), 17, "out"),
              (DURATION + 0.05, (0.35, 3.58, 1.70), (-0.10, 7.80, 1.30), 16.5, "lin")],
         focus_keys=[(52.95, "Message"), (54.0, "Cast.inside")]),
]

# light moods (values multiply the look.py baseline)
MOODS = {
    "golden": dict(sun=9.0, sun_color=(1.0, 0.7, 0.42), world=0.9, ceiling=1.0, ceil_color=(0.62, 0.74, 1.0),
                   inside=0.8, signal=0.35, edge=0.8, exposure=0.3, lift=(0.985, 0.99, 1.03), gain=(1.05, 1.0, 0.94)),
    "dusk": dict(sun=4.0, sun_color=(1.0, 0.42, 0.3), world=0.42, ceiling=1.8, ceil_color=(0.75, 0.8, 1.0),
                 inside=0.8, signal=0.6, edge=0.7, exposure=0.35, lift=(0.99, 0.975, 1.03), gain=(1.06, 0.97, 0.98)),
    "night": dict(sun=1.4, sun_color=(0.45, 0.6, 1.0), world=0.09, ceiling=2.6, ceil_color=(0.66, 0.76, 1.0),
                  inside=1.0, signal=1.0, edge=0.2, exposure=0.35, lift=(0.975, 0.99, 1.045), gain=(0.95, 0.985, 1.06)),
}

# ---------------------------------------------------------------- props (vigil)
DOOR_OPEN = [(46.85, 0.0), (47.35, math.radians(104), "back"), (47.75, math.radians(96), "io")]
GRIP_TURN = [(46.45, 0.0), (46.75, math.radians(-42), "out"), (47.25, math.radians(-42)), (47.6, 0.0, "io")]
KNOCKS = [23.32, 23.56, 23.82, 24.35, 24.6, 36.8, 37.05, 37.35, 38.3, 38.55, 39.3, 39.55, 40.1, 40.35]
PAPER = [  # (t, x, y, z, rot_z_deg, flat) ; None = follow hero right hand
    (41.7, (0.33, 3.66, 0.003), 5.0),
    (42.3, (0.33, 3.66, 0.003), 5.0),
    (43.9, (0.02, 3.08, 0.003), -14.0, "out"),
]
PAPER_HAND = (44.55, 47.55)  # in hero's right hand
PAPER_DROP = [(47.55, None), (47.95, (0.32, 3.84, 0.002), 5.0, "in")]
REVEAL_AT = 52.95  # B11 start: inside man and 2 miliar board first appear
SCREEN_SWAP = [("print.warning0.82", 37.55, "timer")]

# ---------------------------------------------------------------- characters
# pose keys: (t, {field: value}, ease). Fields: x,y (world), expr, look, headTilt, tilt,
# lh/rh (hand xy in 600x1000 design space or "reach:<target>"), le/re (elbow), lf/rf (foot),
# lover/rover (draw arm over head), lfront/rfront, mode, facing, wave, pen, paper, blinkoff
# Unlisted numeric fields ease to the next key; discrete fields switch at the key time.
REST = dict(lh=(191, 630), rh=(423, 630), le=(185, 525), re=(415, 525), headTilt=0, tilt=0, look=0)
CAST = {
    "office": {
        "recruit": [
            (0.0, dict(x=0.88, y=-0.43, expr="neutral", look=-0.6, facing=1, **{k: v for k, v in REST.items() if k != "look"})),
            (2.6, dict(look=-1.0, headTilt=-4)),
            (4.7, dict(expr="neutral", look=-0.2, headTilt=6, rh=(330, 395), re=(420, 520), rover=True), "back"),
            (5.5, dict(expr="smile", headTilt=4)),
            (5.9, dict(expr="grin", headTilt=-3, rh=(470, 600), re=(470, 500), lh=(130, 600), le=(130, 500), rover=False), "back"),
            (6.95, dict(x=0.88, y=-0.43, facing=-1, look=-1)),
            (7.95, dict(x=-0.62, y=-0.14, mode="stroll", tilt=4), "io"),
            (8.05, dict(mode="stand", tilt=8, expr="grin", look=0.6, rh="reach:sign", re=(470, 560), lh=(191, 630), le=(185, 525)), "out"),
            (9.65, dict(tilt=8, rh="reach:sign")),
            (10.0, dict(tilt=-2, expr="laugh", rh=(450, 420), re=(470, 500), lh=(150, 420), le=(130, 500), look=0), "back"),
            (10.6, dict(expr="grin", look=0.8, headTilt=-6, tilt=0), "io"),
            (12.0, dict(look=1.0)),
        ],
        "agent": [
            (0.0, dict(x=-0.05, y=1.32, expr="smile", look=0.4, facing=-1, **{k: v for k, v in REST.items() if k != "look"})),
            (2.4, dict(rh=(500, 560), re=(470, 480), headTilt=-5, look=0.8), "back"),
            (4.2, dict(rh=(423, 630), re=(415, 525), headTilt=0)),
            (8.2, dict(look=-0.6, expr="smile_closed")),
            (10.0, dict(expr="grin", lh=(110, 520), le=(140, 470)), "back"),
            (11.0, dict(lh=(191, 630), le=(185, 525), expr="smile")),
        ],
        "guest": [(0.0, dict(x=1.92, y=-0.6, expr="neutral", look=-1, facing=1, **{k: v for k, v in REST.items() if k != "look"})),
                  (8.5, dict(expr="nervous", look=-1))],
        "guest2": [(0.0, dict(x=2.85, y=-1.21, expr="smile", look=-1, facing=1, **{k: v for k, v in REST.items() if k != "look"})),
                   (8.5, dict(expr="neutral"))],
    },
    "vigil": {
        "hero": [
            (12.0, dict(x=-0.64, y=1.46, expr="neutral", look=1, facing=1, headTilt=4, **{k: v for k, v in REST.items() if k not in ("look", "headTilt")})),
            (15.9, dict(expr="nervous", headTilt=-4, look=0.8)),
            (17.95, dict(x=-1.72, y=1.10, mode="sit", expr="neutral", look=-0.3, headTilt=8, tilt=-4, blink=0.45,
                         lh=None, le=None, rh=None, re=None), "step"),
            (18.9, dict(expr="whistle", headTilt=12, blink=0.6), "io"),
            (19.4, dict(expr="neutral", headTilt=6, blink=0.5)),
            (20.35, dict(expr="neutral", headTilt=14, tilt=-6, blink=0.85, look=-0.5), "step"),
            (23.3, dict(headTilt=12, blink=0.85)),
            (23.42, dict(expr="shock", headTilt=-6, tilt=4, blink=0.0, look=1), "back"),
            (24.1, dict(expr="nervous", headTilt=-10, look=1, tilt=2), "io"),
            (24.95, dict(x=-1.72, y=1.10, mode="stand", expr="neutral", headTilt=-6, look=1, tilt=0, blink=0.0,
                         lh=(191, 630), le=(185, 525), rh=(423, 630), re=(415, 525)), "step"),
            (25.25, dict(x=-1.66, y=1.16, facing=1)),
            (26.55, dict(x=-0.30, y=2.95, mode="stroll"), "io"),
            (26.7, dict(mode="stand", headTilt=-14, tilt=-6, rh=(425, 250), re=(470, 380), rover=True, expr="neutral", look=1), "back"),
            (27.4, dict(expr="nervous", headTilt=-16)),
            (27.95, dict(x=-0.30, y=2.95, expr="nervous", headTilt=-4, tilt=0, rh=(423, 630), re=(415, 525), rover=False, look=0.6), "step"),
            (28.9, dict(rh=(250, 175), re=(420, 300), rover=True, headTilt=8), "out"),
            (29.35, dict(rh=(370, 170), re=(460, 300), headTilt=4), "io"),
            (29.8, dict(rh=(423, 630), re=(415, 525), rover=False, expr="pained", headTilt=0), "io"),
            (30.3, dict(rh=(440, 560), re=(430, 480), tilt=-3, look=1), "out"),
            (30.75, dict(rh="reach:Door.07.Touch", re=(520, 520), tilt=6, expr="nervous"), "back"),
            (31.45, dict(rh="reach:Door.07.Touch", tilt=6)),
            (31.95, dict(rh=(423, 630), re=(415, 525), tilt=-2, expr="pained", look=-0.4), "back"),
            (32.6, dict(expr="stern", look=-1, facing=-1, headTilt=4)),
            (32.9, dict(x=-0.30, y=2.95)),
            (33.6, dict(expr="grin", look=-0.4)),
            (34.6, dict(x=-1.66, y=1.16, mode="stroll", expr="stern"), "io"),
            (34.75, dict(x=-1.72, y=1.10, mode="sit", tilt=-3, headTilt=6, lh=None, le=None, rh=None, re=None), "step"),
            (35.4, dict(expr="stern", look=-1, headTilt=10, blink=0.3)),
            (36.65, dict(expr="neutral", headTilt=14, blink=0.75, look=-0.6)),
            (39.6, dict(expr="neutral", headTilt=16, blink=0.85)),
            (40.8, dict(expr="neutral", headTilt=16, blink=0.85)),
            (41.0, dict(expr="shock", headTilt=-4, blink=0.0, look=1, tilt=3), "back"),
            (41.7, dict(expr="nervous", headTilt=-6)),
            (42.1, dict(x=-1.72, y=1.10, mode="stand", lh=(191, 630), le=(185, 525), rh=(423, 630), re=(415, 525), tilt=0), "step"),
            (42.3, dict(x=-1.62, y=1.20)),
            (43.7, dict(x=-0.45, y=2.85, mode="stroll", look=1), "io"),
            (43.85, dict(mode="stand", expr="neutral", headTilt=10, look=0.4)),
            (44.15, dict(tilt=16, rh="reach:paper", re=(470, 700), expr="neutral"), "out"),
            (44.6, dict(tilt=16, rh="reach:paper")),
            (45.05, dict(tilt=0, rh=(360, 520), re=(430, 560), rfront=True, look=-0.4, headTilt=10, expr="neutral"), "io"),
            (45.6, dict(look=0.4, headTilt=8)),
            (45.85, dict(expr="shock", headTilt=-6, look=0, tilt=-3), "back"),
            (46.3, dict(rfront=False, rh=(423, 630), re=(415, 525), expr="stern", facing=1, look=1), "io"),
            (46.5, dict(rh="reach:Door.07.Touch", re=(530, 520), tilt=5), "back"),
            (47.3, dict(rh="reach:Door.07.Touch", tilt=5)),
            (47.45, dict(x=-0.45, y=2.85, rh=(423, 630), re=(415, 525), tilt=10, expr="shock")),
            (47.75, dict(x=0.30, y=3.35, mode="stroll"), "in"),
            (48.25, dict(x=0.30, y=4.75), "lin"),
            (48.8, dict(x=-0.30, y=5.05, mode="stand", tilt=0, expr="shock", look=0.6, headTilt=-4), "out"),
            (53.6, dict(expr="shock", lh=(150, 300), le=(120, 420), rh=(450, 300), re=(480, 420), look=1), "back"),
            (54.6, dict(expr="dazed", headTilt=10)),
            (55.6, dict(expr="shock", headTilt=-4)),
        ],
        "inside": [
            (12.0, dict(x=0.75, y=6.30, expr="smile", look=-1, facing=-1, **{k: v for k, v in REST.items() if k != "look"})),
            (53.8, dict(look=-0.8, headTilt=-5)),
            (54.1, dict(wave=0.0, look=-1), "step"),
            (55.2, dict(wave=1.0), "lin"),
            (55.25, dict(wave=None, rh=(520, 470), re=(480, 520), expr="grin", headTilt=-8), "back"),
        ],
    },
}
WAVE_HZ = 3.0  # inside man waves while wave key is set
