# Shared bits for the film soundtrack: the template's DSP kit (imported, not copied), the film clock, the shot list,
# the narration word timings and a float32 stereo bus with timed placement.
import os
import sys
import json
import subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(os.path.dirname(FILM), "templates", "audio"))
from dsp import SR, TAU, ns, tt, dbg, rng, lp, hp, bp, reson, peq, shelf, colored, smooth_noise, ramp, fades, curve, \
    phase, modal, pan, st, widen, make_ir, read_wav, write_wav, integrated, momentary_max, true_peak  # noqa: F401,E402

DUR = 701.6
N = ns(DUR)
CACHE = os.path.join(HERE, "_cache")
OUT = os.path.join(HERE, "out")
os.makedirs(CACHE, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
VOICE_MP3 = os.environ.get("VOICE_MP3", "/root/.claude/uploads/16de1e49-c5c0-50b5-8509-0bb0481424cb/"
                           "ffbf5d84-ElevenLabs_2026-12-15T00_21_08_Adam_Stone_-_Smooth_and_Relaxed_eleven_v4.mp3")

SHOTS = {s["id"]: s for s in json.load(open(os.path.join(FILM, "out", "shots.json")))}
WORDS = json.load(open(os.path.join(FILM, "voice", "words.json")))


def t0(i):
    return SHOTS[i]["t0"]


def t1(i):
    return SHOTS[i]["t1"]


def wt(word, near, end=False):
    """time of the narration word (prefix match, case/punctuation-free) closest to `near` s"""
    key = word.lower()
    best = None
    for w in WORDS:
        s = "".join(c for c in w["w"].lower() if c.isalnum())
        if s.startswith(key) and (best is None or abs(w["s"] - near) < abs(best["s"] - near)):
            best = w
    if best is None or abs(best["s"] - near) > 8:
        raise KeyError(f"{word} near {near}")
    return best["e"] if end else best["s"]


def speech_spans(merge=0.35):
    sp = []
    for w in WORDS:
        s, e = float(w["s"]), float(w["e"])
        if sp and s - sp[-1][1] < merge:
            sp[-1][1] = max(sp[-1][1], e)
        else:
            sp.append([s, e])
    return sp


def load_voice():
    """the narration master decoded at 48 kHz (mono, unchanged apart from the sample-rate conversion), padded to DUR"""
    path = os.path.join(CACHE, "voice48k.npy")
    if not os.path.exists(path):
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", VOICE_MP3, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                             check=True, capture_output=True).stdout
        np.save(path, np.frombuffer(raw, "<f4"))
    v = np.load(path)
    out = np.zeros(N, np.float32)
    out[: min(N, len(v))] = v[:N]
    return out


class Bus:
    """float32 stereo buffer over the whole film; add() takes mono or stereo float arrays at a time in seconds"""

    def __init__(self, n=N):
        self.x = np.zeros((2, n), np.float32)

    def add(self, y, t, gain=1.0, p=None):
        y = np.asarray(y)
        if y.ndim == 1:
            y = pan(y, p) if p is not None else np.stack([y, y])
        elif p is not None and p != 0:
            th = (float(np.clip(p, -1, 1)) + 1) * np.pi / 4
            y = np.stack([y[0] * np.cos(th) * np.sqrt(2), y[1] * np.sin(th) * np.sqrt(2)])
        i = ns(t)
        a, b = max(0, i), min(self.x.shape[1], i + y.shape[1])
        if b > a:
            self.x[:, a:b] += (gain * y[:, a - i: b - i]).astype(np.float32)

    def span(self, a, b):
        return slice(max(0, ns(a)), min(self.x.shape[1], ns(b)))


def env_pts(n, pts, t_start=0.0):
    """piecewise-linear gain (linear amplitude) from [(t_abs, g)] for a clip that starts at t_start"""
    return curve(n, pts, t_start)


def db_curve(pts, n=N, ctrl=100):
    """film-long dB automation from [(t, dB)] (linear interpolation), returned as linear gain float32"""
    xs = np.array([p[0] for p in pts]) * ctrl
    ys = np.array([p[1] for p in pts])
    nc = int(n / SR * ctrl) + 2
    c = np.interp(np.arange(nc), xs, ys)
    return np.interp(np.arange(n) / SR * ctrl, np.arange(nc), 10 ** (c / 20)).astype(np.float32)


def save_stem(name, x):
    np.save(os.path.join(CACHE, name + ".npy"), x.astype(np.float32))


def load_stem(name):
    p = os.path.join(CACHE, name + ".npy")
    return np.load(p) if os.path.exists(p) else None
