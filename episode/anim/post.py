"""GUARD post: word captions, cut flashes, SFX bed + original voice, Preview.mp4.
Run with episode/.venv (numpy, pillow, scipy): .venv/bin/python anim/post.py [--audio-only]"""

import sys, json, math, subprocess, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import timeline as T

sys.path.insert(0, str(ROOT.parent / "templates/audio"))
import dsp
from dsp import SR, tt, lp, hp, bp, fades, rng
import sfx_gen as G

FR = ROOT / "build/anim/frames"
COMP = ROOT / "build/anim/comp"
OUTV = ROOT / "build/anim/Preview.mp4"
W, H = 540, 960


# ------------------------------------------------------------------ captions
def caption_groups(words):
    groups, cur = [], []
    for w in words:
        cur.append(w)
        text = " ".join(x["w"] for x in cur)
        end = w["w"][-1] in ",.?:!"
        if end or len(cur) >= 3 or len(text) >= 13:
            groups.append(cur)
            cur = []
    if cur:
        groups.append(cur)
    out = []
    for i, g in enumerate(groups):
        t0 = g[0]["t0"]
        t1 = groups[i + 1][0]["t0"] if i + 1 < len(groups) else T.DURATION
        if t1 - g[-1]["t1"] > 0.45:  # do not hold a caption through a long pause
            t1 = g[-1]["t1"] + 0.25
        out.append((t0, t1, " ".join(x["w"] for x in g).rstrip(",:")))
    return out


TOP = [(20.35, 24.95), (40.1, 41.7), (45.05, 47.6)]  # faces fill the lower half: captions go up
LOW = [(48.8, T.DURATION)]  # note text / reveal: captions go low


def caption_y(t):
    if any(a <= t < b for a, b in TOP):
        return 0.24
    if any(a <= t < b for a, b in LOW):
        return 0.86
    return 0.70


CUTS = [12.0, 17.95, 20.35, 24.95, 27.95, 32.6, 36.65, 41.7]  # time jumps: 4-frame flash


def composite():
    COMP.mkdir(parents=True, exist_ok=True)
    words = json.loads((ROOT / "guard/words.json").read_text())["words"]
    caps = caption_groups(words)
    font = ImageFont.truetype("DejaVuSans-Bold.ttf", 44)
    missing = []
    for f in range(1, T.FRAMES + 1):
        src = FR / f"{f:04d}.png"
        if not src.exists():
            missing.append(f)
            continue
        t = T.time(f)
        im = Image.open(src).convert("RGB")
        for c in CUTS:
            k = (t - c) * T.FPS
            if 0 <= k < 4:  # bright flash decaying over 4 frames
                a = 0.55 * (1 - k / 4)
                im = Image.blend(im, Image.new("RGB", im.size, (255, 246, 230)), a)
        cap = next((c for c in caps if c[0] <= t < c[1]), None)
        if cap:
            g = ImageDraw.Draw(im)
            y = int(H * caption_y(t))
            g.text((W // 2, y), cap[2], font=font, fill="white", anchor="mm", stroke_width=4, stroke_fill="black")
        im.save(COMP / f"{f:04d}.png", compress_level=1)
    return missing, caps


# ------------------------------------------------------------------ sound
def place(buf, x, t, gain=1.0):
    x = np.asarray(x)
    if x.ndim == 2:  # stereo generators -> mono bed
        x = x.mean(axis=0) if x.shape[0] == 2 else x.mean(axis=1)
    i = int(t * SR)
    if i >= len(buf):
        return
    x = x[: len(buf) - i]
    buf[i: i + len(x)] += x * gain


def modal(d, modes, r):
    t = tt(d)
    y = np.zeros(len(t))
    for f0, a, tau in modes:
        y += a * np.sin(2 * np.pi * f0 * t + r.uniform(0, 6.28)) * np.exp(-t / tau)
    return y


def knock(r, soft=1.0):
    d = 0.35
    t = tt(d)
    body = modal(d, [(m[0] * 0.8, m[2], 0.02 + 0.06 / m[1]) for m in G.WOOD], r)
    hit = bp(r.standard_normal(len(t)), 300, 3500, 1) * np.exp(-t / 0.003)
    thump = np.sin(2 * np.pi * 95 * t) * np.exp(-t / 0.04)
    y = (body * 0.9 + hit * 0.8 + thump * 1.1)
    return fades(lp(y, 2600 if soft >= 1 else 1400), 0.0005, 0.05) * soft


def paper(r, d, level=1.0):
    t = tt(d)
    nz = r.standard_normal(len(t))
    env = np.clip(np.sin(np.pi * t / d), 0, 1) ** 0.6 * (0.6 + 0.4 * np.abs(np.sin(t * 37)))
    return fades(bp(nz, 1800, 7000, 2) * env * 0.35 * level, 0.01, 0.05)


def scribble(r, d):
    t = tt(d)
    nz = r.standard_normal(len(t))
    env = (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t) ** 2) * np.clip(np.sin(np.pi * t / d) * 3, 0, 1)
    return fades(bp(nz, 2500, 8000, 2) * env * 0.22, 0.01, 0.05)


def drone(d, r, f0=55, level=1.0):
    t = tt(d)
    y = np.zeros(len(t))
    for k, (m, a) in enumerate([(1, 1.0), (1.5, 0.45), (2.01, 0.35), (3.0, 0.15)]):
        y += a * np.sin(2 * np.pi * f0 * m * t + 0.7 * np.sin(2 * np.pi * 0.07 * (k + 1) * t))
    air = lp(r.standard_normal(len(t)), 500) * 0.25
    return (y * 0.18 + air) * level


def sound():
    r = rng(7)
    n = int((T.DURATION + 0.5) * SR)
    sfx = np.zeros(n)
    amb = np.zeros(n)
    # ambience: office room tone + light breeze, vigil hum, night drone, silence when the knocking stops
    place(amb, G.breeze(12.0, r, level=0.35), 0.0, 0.5)
    place(amb, lp(r.standard_normal(int(12 * SR)), 300) * 0.05, 0.0)
    hum = lp(r.standard_normal(int(45 * SR)), 180) * 0.06 + 0.02 * np.sin(2 * np.pi * 100 * tt(45))
    place(amb, hum, 12.0)
    for a, b in [(20.35, 24.95), (27.95, 32.6), (35.6, 40.85), (41.7, 56.31)]:
        d = drone(b - a, r, 49 if a < 41 else 41, 1.0 if a < 41 else 1.4)
        place(amb, fades(d, 0.8, 0.6), a, 0.9)
    place(amb, G.crickets(4.6, r) * 0.25, 20.35)
    place(amb, G.crickets(4.6, r) * 0.2, 27.95)
    # knocks
    for k in T.KNOCKS:
        place(sfx, knock(r, 1.0 if k < 30 else 0.55 * max(0.3, 1 - (k - 36.8) / 5)), k, 0.5)
    # pen, footsteps, paper, handle, door
    place(sfx, scribble(r, 1.45), 8.15)
    for a, b, step in [(6.95, 7.95, 0.33), (25.25, 26.55, 0.34), (32.9, 34.6, 0.36), (42.3, 43.7, 0.31), (47.45, 48.25, 0.2)]:
        t = a
        while t < b:
            place(sfx, G.stroll_step(r, scuff=0.8) * 0.5, t)
            t += step
    place(sfx, paper(r, 1.6, 1.2), 42.3)
    place(sfx, paper(r, 0.45, 0.9), 44.4)
    place(sfx, paper(r, 0.3, 0.8), 45.05)
    place(sfx, paper(r, 0.35, 0.7), 47.6)
    place(sfx, G.clink(r, 2400, 0.25) * 0.6, 46.47)
    place(sfx, G.clink(r, 1700, 0.3) * 0.8, 46.75)
    place(sfx, G.creak(0.75, r, 90, 140, scale=0.8) * 0.35, 46.9)
    place(sfx, G.push_thump(r) * 0.4, 47.35)
    # camera bursts and the reveal sting
    for t0, d, pk, g in [(1.5, 2.8, 1.2, 0.25), (8.0, 0.5, 0.12, 0.2), (23.4, 0.6, 0.08, 0.35), (46.5, 0.5, 0.1, 0.25),
                         (47.6, 0.9, 0.2, 0.3), (53.5, 2.2, 1.4, 0.45)]:
        place(sfx, G.whoosh(d, r, peak=pk) * g, t0)
    boom = np.sin(2 * np.pi * 48 * tt(2.5) * (1 - 0.25 * tt(2.5) / 2.5)) * np.exp(-tt(2.5) / 0.9)
    place(sfx, boom * 0.55, 54.9)
    place(sfx, hp(G.clink(r, 3300, 1.6, 1.2), 1500) * 0.25, 54.9)

    # voice (24 kHz mono) -> 48 kHz, unchanged otherwise
    with wave.open(str(ROOT / "guard/voice.wav")) as w:
        sr = w.getframerate()
        v = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(float) / 32768
    from scipy.signal import resample_poly
    v = resample_poly(v, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr))
    voice = np.zeros(n)
    voice[: len(v)] = v
    # duck the bed under the voice (-5 dB), beds sit ~8-10 dB under speech
    env = np.convolve(np.abs(voice), np.ones(int(0.08 * SR)) / int(0.08 * SR), "same")
    duck = 1 - 0.45 * np.clip(env / (env.max() * 0.15), 0, 1)
    bed = (sfx * 0.55 + amb * 0.32) * duck
    mix = voice + bed
    out = ROOT / "build/anim/mix.wav"
    with wave.open(str(out), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix / max(1e-6, np.abs(mix).max()) * 0.9, -1, 1) * 32767).astype("<i2").tobytes())
    return out


def encode(mix):
    cmd = ["ffmpeg", "-y", "-v", "error", "-framerate", str(T.FPS), "-i", str(COMP / "%04d.png"), "-i", str(mix),
           "-af", "loudnorm=I=-14:TP=-1.5:LRA=7", "-ar", "48000",
           "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
           "-c:a", "aac", "-b:a", "192k", "-t", f"{T.DURATION:.2f}", str(OUTV)]
    subprocess.run(cmd, check=True)


if __name__ == "__main__":
    mix = sound()
    print("MIX", mix)
    if "--audio-only" not in sys.argv:
        missing, caps = composite()
        print("CAPTIONS", len(caps), "MISSING", len(missing), missing[:10])
        if not missing:
            encode(mix)
            print("WROTE", OUTV)
