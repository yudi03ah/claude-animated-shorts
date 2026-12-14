# Sound for "Tsunami Sirup Gula yang Menghancurkan Kota": an original synthesized score (7 sections following the
# story beats) ducked under the narration, plus frame-synced SFX (street, El train, ship horn, pumping, drips, rivet
# pops, the burst, the wave roar, the firehouse crash, squelches, fire bells, chalk, stamp, the last drip).
# Times are film seconds (frame / 30) from src/videos/molasses/story.ts. Output: mix.wav (48 kHz, exact length),
# stem_voice/music/sfx.wav and cues.md. Mix rule: voice unchanged, music +3 dB, SFX -6 dB, master -14 LUFS / -1 dBTP.
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import (SR, TAU, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, curve, modal, pan, st, place,
                 make_ir, convolve_st, integrated, true_peak, norm_to, read_wav, write_wav, phase)

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
FPS, TOTAL = 30, 2020
DUR = TOTAL / FPS; N = ns(DUR)
F = lambda f: f / FPS
R = rng(1919)
cues = []
def cue(t, what): cues.append((t, what))

# ---------------------------------------------------------------- instruments
mtof = lambda m: 440.0 * 2 ** ((m - 69) / 12)
def env(n, a, d, s, r_, total):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), np.where(t < a + d, 1 - (1 - s) * (t - a) / max(d, 1e-4), s))
    rel = np.clip((total - t) / max(r_, 1e-4), 0, 1)
    return e * rel
def saw(f, dur, harm=14, det=0.0):
    t = tt(dur); y = np.zeros_like(t)
    for k in range(1, harm + 1):
        if f * k > 9000: break
        y += np.sin(TAU * f * (1 + det) * k * t + k) / k
    return y
def pad(notes, dur, amp=0.18, a=0.6, r_=0.8, bright=2200):
    y = np.zeros(ns(dur))
    for m in notes:
        for d in (-0.004, 0.0, 0.005):
            y += saw(mtof(m), dur, 10, d)
    y = lp(y, bright) * env(len(y), a, 0.3, 0.85, r_, dur) * amp / len(notes)
    return y * (1 + 0.04 * np.sin(TAU * 5.2 * tt(dur)))
def pluck(m, dur=0.6, amp=0.3, bright=1.0):
    f = mtof(m)
    y = modal(dur, [(f * k, amp / k ** (1.6 - 0.4 * bright), 0.35 / k ** 0.7) for k in range(1, 8)], R)
    return fades(y, 0.002, 0.05)
def bell(m, dur=1.6, amp=0.22):
    f = mtof(m)
    return fades(modal(dur, [(f, amp, 0.9), (f * 2.76, amp * 0.4, 0.4), (f * 5.4, amp * 0.18, 0.2), (f * 2.0, amp * 0.3, 0.6)], R), 0.002, 0.1)
def timp(m=38, dur=1.2, amp=0.7):
    f = mtof(m); n = ns(dur)
    y = modal(dur, [(f, amp, 0.45), (f * 1.5, amp * 0.4, 0.25), (f * 1.99, amp * 0.25, 0.18)], R, glide=0.08, glide_tau=0.03)
    y[: ns(0.03)] += lp(R.standard_normal(ns(0.03)), 900) * 0.4 * np.linspace(1, 0, ns(0.03))
    return fades(y, 0.001, 0.08)
def stab(notes, dur=0.5, amp=0.3):
    y = np.zeros(ns(dur))
    for m in notes: y += saw(mtof(m), dur, 18, 0.003) + saw(mtof(m), dur, 18, -0.003)
    cut = curve(len(y), [(0, 3500), (dur, 600)])
    out = np.zeros_like(y)
    for i in range(0, len(y), 2400):  # block-wise swept low-pass
        out[i:i + 2400] = lp(y[i:i + 2400], float(cut[i]))
    return fades(out * env(len(y), 0.01, 0.1, 0.6, 0.15, dur) * amp / len(notes), 0.002, 0.05)
def riser(dur, amp=0.25, f0=200, f1=2400):
    n = ns(dur); x = colored(n, R, 1.0)
    out = np.zeros(n)
    for i in range(0, n, 4800):
        fc = f0 * (f1 / f0) ** (i / n)
        out[i:i + 4800] = bp(x[i:i + 4800], fc * 0.7, fc * 1.4)
    return out * np.linspace(0, 1, n) ** 2 * amp
def boom(amp=1.0, dur=2.5):
    t = tt(dur); f = 55 * np.exp(-t / 0.35) + 28
    y = np.sin(phase(f)) * np.exp(-t / 0.7)
    y += lp(colored(len(t), R, 2.0), 300) * np.exp(-t / 0.4) * 0.5
    return fades(y * amp, 0.001, 0.2)

# ---------------------------------------------------------------- music
M = np.zeros((2, N))
def mput(x, t, g=1.0, p=0.0): place(M, pan(x, p), t, g)
D, A, Bb, F_, C, G = 50, 57, 58, 53, 48, 55  # root notes (D3...)
chord = {"Dm": [50, 53, 57], "Bb": [46, 50, 53], "F": [53, 57, 60], "C": [48, 52, 55], "Gm": [55, 58, 62], "A": [57, 61, 64], "D": [50, 54, 57], "Dsus": [50, 55, 57]}
# A: hook suspense 0 - 6.2
mput(pad(chord["Dm"], 3.0, 0.12, 1.0), 0.0)
for k in range(6): mput(pluck(69, 0.4, 0.12), 0.25 + k * 0.5, 1, 0.3)
mput(pad([38, 45, 50], 3.3, 0.22, 2.2, 0.2, 900), 2.7); mput(riser(3.2, 0.35), 2.75)
for k in range(10): mput(timp(38, 0.4, 0.15 + 0.06 * k), 3.4 + k * 0.25)
mput(stab([38, 50, 53, 57], 1.6, 0.6), F(178)); mput(timp(38, 2.0, 1.0), F(178)); cue(F(178), "music: hook hit on the flash")
# B: story 6.2 - 27.5, 100 bpm, Dm - Bb - F - C, pizzicato bass + plucked tune
beat = 0.6; t0 = 6.4
prog = ["Dm", "Bb", "F", "C"] * 5
tune = [74, 72, 69, 72, 74, 77, 76, 74, 72, 69, 67, 69, 72, 74, 72, 69]
for i, c in enumerate(prog):
    tc = t0 + i * 4 * beat
    if tc > 27.3: break
    mput(pad(chord[c], 4 * beat + 0.3, 0.07, 0.3, 0.4), tc)
    for k in range(4): mput(pluck(chord[c][0] - 12 + (7 if k % 2 else 0), 0.5, 0.28), tc + k * beat, 1, -0.2)
    if 9.0 <= tc < 27.0:
        for k in range(4): mput(pluck(tune[(i * 4 + k) % 16], 0.45, 0.16, 1.3), tc + k * beat + (0.3 if k % 2 else 0), 1, 0.25)
# C: calm before 27.5 - 31.2: ticking + heartbeat + tremolo rise
mput(pad(chord["Dsus"], 3.9, 0.08, 0.8, 0.2), 27.4)
for k in range(8):
    mput(fades(bp(R.standard_normal(ns(0.03)), 1800, 3200) * 0.25, 0.001, 0.02), 27.5 + k * 0.5, 1, 0.4)
for k in range(4): mput(timp(33, 0.5, 0.35), 27.6 + k * 0.9); mput(timp(33, 0.4, 0.22), 27.85 + k * 0.9)
tr = pad([62, 65, 69], 1.6, 0.16, 1.4, 0.05, 3000) * (1 + 0.5 * np.sin(TAU * 13 * tt(1.6)))
mput(tr, 29.6)
# D: action 31.2 - 40.3, 132 bpm
b2 = 60 / 132; t1 = F(936)
mput(stab([38, 50, 53, 57, 62], 1.2, 0.8), t1); mput(timp(38, 2.2, 1.0), t1); cue(t1, "music: burst hit")
prog2 = ["Dm", "Bb", "Gm", "A"] * 3
for i, c in enumerate(prog2):
    tc = t1 + 0.9 + i * 4 * b2
    if tc > 40.2: break
    mput(pad([n - 12 for n in chord[c]] + chord[c], 4 * b2 + 0.1, 0.16, 0.05, 0.15, 2600), tc)
    mput(stab([n - 12 for n in chord[c]], 0.35, 0.35), tc)
    for k in range(8): mput(timp(38 if k % 4 else 33, 0.3, 0.35 if k % 2 else 0.5), tc + k * b2 / 2)
for th in (F(1018), F(1051), F(1137)): mput(stab([38, 45, 50], 0.6, 0.5), th); mput(timp(33, 1.2, 0.8), th)
# E: sorrow 40.3 - 52.8, 70 bpm strings + sparse piano
b3 = 60 / 70; t2 = 40.3
for i, c in enumerate(["Dm", "Bb", "F", "A", "Dm", "Bb", "Gm", "A"]):
    tc = t2 + i * 2 * b3 * 1.05
    if tc > 52.6: break
    mput(pad([n - 12 for n in chord[c]] + [chord[c][0] + 12], 2 * b3 * 1.05 + 0.6, 0.15, 0.8, 0.9, 1600), tc)
mel = [(0, 74), (1.5, 72), (3, 69), (5, 70), (6.5, 69), (8, 65), (9.6, 67), (10.4, 69)]
for dt, m in mel: mput(bell(m, 2.0, 0.1), t2 + 0.4 + dt, 1, 0.2)
# F: inquiry 52.8 - 62.3: pulse then resolve to F major on "Sejak tragedi itu"
b4 = 60 / 96; t3 = 52.9
for i in range(int((62.3 - t3) / (4 * b4))):
    tc = t3 + i * 4 * b4
    c = ["Dm", "Dm", "Bb", "C"][i % 4] if tc < 58.4 else ["F", "C", "Bb", "F"][i % 4]
    mput(pad(chord[c], 4 * b4 + 0.2, 0.08, 0.2, 0.3), tc)
    for k in range(4): mput(pluck(chord[c][k % 3] + 12, 0.35, 0.12), tc + k * b4, 1, 0.3 * (1 if k % 2 else -1))
    for k in range(2): mput(timp(41 if c in ("F", "Bb") else 38, 0.4, 0.22), tc + k * 2 * b4)
mput(stab([41, 53, 57, 60], 0.9, 0.35), F(1851)); cue(F(1851), "music: stamp accent")
# G: ending 62.3 - end: music box, Picardy D major on the drop
box = [74, 77, 81, 77, 74, 72, 69, 72]
for k, m in enumerate(box): mput(bell(m + 12, 1.4, 0.09), 62.5 + k * 0.32, 1, 0.3 * np.sin(k))
mput(pad(chord["Dm"], 3.0, 0.07, 1.0, 0.6), 62.4)
mput(pad(chord["D"] + [62], DUR - F(1958) + 0.2, 0.1, 0.6, 1.4), F(1958)); mput(bell(74, 3.0, 0.12), F(1958) + 0.3)
cue(F(1958), "music: D major on the crane out")
M = convolve_st(M, make_ir(1.8, 7)) * 0.35 + M

# ---------------------------------------------------------------- sfx
S = np.zeros((2, N))
def sput(x, t, g=1.0, p=0.0, what=None):
    place(S, pan(x, p) if np.ndim(x) == 1 else x, t, g)
    if what: cue(t, what)
def noise(dur, slope=1.0): return colored(ns(dur), R, slope)
def crowd(dur, amp=0.08):
    n = ns(dur); x = bp(colored(n, R, 0.5), 350, 2200)
    m = 0.6 + 0.4 * smooth_noise(n, R, 3.0)
    return fades(x * m * amp, 0.5, 0.8)
def steps(dur, rate=1.8, amp=0.12):
    y = np.zeros(ns(dur))
    for k in range(int(dur * rate)):
        i = ns(k / rate + 0.05 * R.standard_normal())
        if 0 <= i < len(y) - 2000: y[i:i + 2000] += bp(R.standard_normal(2000), 300, 2500) * np.exp(-np.arange(2000) / 220) * amp
    return y
def gull(amp=0.08):
    t = tt(0.7); f = 1500 + 700 * np.sin(TAU * 1.4 * t) * np.exp(-t * 2)
    return fades(np.sin(phase(f)) * np.exp(-((t - 0.25) / 0.2) ** 2) * amp, 0.01, 0.1)
def train(dur, amp=0.3):
    n = ns(dur); y = lp(colored(n, R, 2.0), 260) * 0.6
    for k in range(int(dur / 0.36)):
        i = ns(k * 0.36 + (0.07 if k % 2 else 0))
        if i < n - 4000: y[i:i + 4000] += modal(4000 / SR, [(180, 0.6, 0.03), (420, 0.3, 0.02), (1300, 0.15, 0.01)], R)
    return fades(y * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5 * amp, 0.2, 0.3)
def horn(dur=1.8, amp=0.35):
    t = tt(dur); y = sum(np.sin(TAU * f * t) / (1 + k) for k, f in enumerate([110, 138.6, 220, 277]))
    return fades(lp(y, 1200) * np.minimum(1, t / 0.15) * amp, 0.05, 0.4)
def glug(amp=0.25):
    t = tt(0.35); f = 160 + 140 * t / 0.35
    return fades(np.sin(phase(f)) * np.exp(-t / 0.09) * amp + lp(R.standard_normal(len(t)), 500) * np.exp(-t / 0.05) * amp * 0.3, 0.002, 0.05)
def plop(amp=0.25, f0=900, f1=420):
    t = tt(0.18); f = f0 * (f1 / f0) ** (t / 0.18)
    return fades(np.sin(phase(f)) * np.exp(-t / 0.05) * amp, 0.001, 0.03)
def plink(amp=0.2):
    y = fades(modal(0.5, [(2350, amp, 0.12), (3900, amp * 0.5, 0.07), (5600, amp * 0.25, 0.04)], R), 0.001, 0.05); p_ = plop(amp * 0.6, 700, 380)
    y[: len(p_)] += p_; return y
def swish(amp=0.15):
    n = ns(0.35); return fades(bp(R.standard_normal(n), 1500, 5000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * amp, 0.01, 0.05)
def groan(dur=1.2, amp=0.3, f0=70):
    t = tt(dur); f = f0 * (1 + 0.25 * np.sin(TAU * 0.6 * t)) + 8 * smooth_noise(len(t), R, 4)
    y = sum(np.sin(phase(f * k)) / k ** 1.2 for k in range(1, 9))
    return fades(bp(y, 60, 1800) * np.sin(np.pi * np.linspace(0, 1, len(t))) * amp, 0.05, 0.2)
def crack(amp=0.6):
    n = ns(0.25); x = hp(R.standard_normal(n), 1500) * np.exp(-np.arange(n) / (0.008 * SR))
    return fades(x * amp + modal(0.25, [(1800, amp * 0.4, 0.05), (2700, amp * 0.2, 0.03)], R), 0.0005, 0.05)
def tear(dur=1.1, amp=0.5):
    t = tt(dur); f = 300 + 1700 * (t / dur) ** 0.7 + 120 * np.sin(TAU * 23 * t)
    y = sum(np.sin(phase(f * k * (1 + 0.013 * k))) / k for k in range(1, 7))
    return fades(bp(y, 200, 6000) * np.exp(-t / 0.6) * amp, 0.005, 0.2)
def roar(dur, amp=0.5):
    n = ns(dur); y = lp(colored(n, R, 1.6), 700) + 0.4 * bp(colored(n, R, 1.0), 300, 1600)
    m = curve(n, [(0, 0), (0.4, 1), (dur * 0.6, 0.8), (dur, 0)]) * (0.8 + 0.2 * smooth_noise(n, R, 2))
    return fades(y * m * amp, 0.05, 0.5)
def whoosh(amp=0.2, dur=0.6):
    n = ns(dur); x = colored(n, R, 1.0); out = np.zeros(n)
    for i in range(0, n, 2400):
        fc = 300 + 2500 * np.sin(np.pi * i / n)
        out[i:i + 2400] = bp(x[i:i + 2400], fc * 0.6, fc * 1.6)
    return fades(out * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * amp, 0.01, 0.05)
def squelch(amp=0.25):
    t = tt(0.45); f = 120 + 260 * np.sin(np.pi * t / 0.45)
    return fades((np.sin(phase(f)) * 0.5 + lp(R.standard_normal(len(t)), 700)) * np.sin(np.pi * t / 0.45) ** 2 * amp, 0.01, 0.05)
def crash(amp=0.7):
    y = boom(amp * 0.8, 1.6)
    for k in range(40):
        i = ns(0.6 * R.random() ** 2)
        if i < len(y) - 3000: y[i:i + 3000] += bp(R.standard_normal(3000), 400, 4000) * np.exp(-np.arange(3000) / 300) * amp * 0.5 * R.random()
    return y
def chalk(dur=0.5, amp=0.12):
    t = tt(dur); y = bp(R.standard_normal(len(t)), 2500, 7000) * (0.6 + 0.4 * np.sin(TAU * 31 * t)) + 0.3 * np.sin(TAU * (2600 + 300 * t) * t)
    return fades(y * amp, 0.02, 0.05)
def thud(amp=0.7):
    t = tt(0.4); return fades(np.sin(phase(90 * np.exp(-t / 0.06) + 50)) * np.exp(-t / 0.08) * amp + hp(R.standard_normal(len(t)), 2000) * np.exp(-t / 0.01) * amp * 0.4, 0.001, 0.05)

# hook: street, the distant burst, roar, splash, flash hit
sput(crowd(2.9, 0.07), 0.0); sput(steps(2.8, 2.2, 0.08), 0.0, 1, -0.2)
sput(boom(0.5, 2.0), F(83), 1, 0.4, "sfx: distant burst"); sput(groan(1.0, 0.25, 55), F(83) + 0.1, 1, 0.4)
sput(roar(3.3, 0.5), F(90), 1, 0.2, "sfx: roar of the wave"); sput(whoosh(0.22), F(100) - 0.3); sput(whoosh(0.22), F(144) - 0.3)
sput(squelch(0.5), F(166), 1, 0, "sfx: wave engulfs"); sput(boom(1.0, 1.6), F(178), 1, 0, "sfx: flash hit")
# glazed man
for k in range(4): sput(plop(0.2), F(196) + k * 0.65, 1, -0.3)
sput(squelch(0.18), F(232))
# aerial: harbour, gulls, horn, El train
sput(crowd(4.6, 0.04), F(268)); sput(train(4.5, 0.25), F(272), 1, -0.5, "sfx: El train passes")
for k in range(4): sput(gull(0.06), F(276) + k * 1.1, 1, 0.6 - 0.4 * k)
sput(horn(1.8, 0.3), F(300), 1, 0.3, "sfx: ship horn")
# tank: pumping glugs, the pour inside
for k in range(6): sput(glug(0.22), F(405) + 0.2 + k * 0.75, 1, -0.2)
sput(lp(colored(ns(2.3), R, 1.0), 1200) * 0.15, F(484), 1, 0, "sfx: molasses pours in")
for k in range(8): sput(glug(0.15), F(484) + k * 0.28)
sput(whoosh(0.15), F(484) - 0.3)
# leaks into cans, the boss, painting
for k in range(4): sput(plink(0.16), F(560) + k * 0.45, 1, 0.2 * (-1) ** k, "sfx: drip in a can" if k == 0 else None)
sput(steps(1.6, 1.6, 0.06), F(612))
for k in range(9): sput(swish(0.12), F(684) + k * 0.7, 1, 0.3 * (-1) ** k)
sput(whoosh(0.15), F(742) - 0.3)
# noon street, El overhead, the tank groaning, rivets popping
sput(crowd(2.4, 0.06), F(825)); sput(train(2.6, 0.35), F(825), 1, 0.3)
sput(groan(1.2, 0.3, 62), F(880), 1, 0, "sfx: tank groans")
for i, p0 in enumerate([-1.05, -0.8, -0.58, -0.4, -0.25, -0.12]): sput(crack(0.5 + 0.06 * i), F(936) + p0, 1, 0.25 * (-1) ** i, "sfx: rivet pops" if i == 0 else None)
# burst + wave + destruction
sput(boom(1.0, 3.0), F(936), 1, 0, "sfx: BURST"); sput(tear(1.1, 0.55), F(936), 1, 0.2); sput(roar(8.6, 0.6), F(936) + 0.1, 1, 0)
for th in (F(1018), F(1051), F(1110), F(1164)): sput(whoosh(0.2), th - 0.3)
sput(groan(1.4, 0.4, 48), F(1000), 1, -0.3, "sfx: El girder bends"); sput(steps(2.0, 4.0, 0.1), F(962), 1, 0.2)
sput(crash(0.8), F(1137), 1, -0.2, "sfx: firehouse crash")
for k in range(5): sput(squelch(0.22), F(1170) + k * 0.55, 1, 0.3 * (-1) ** k, "sfx: squelches" if k == 0 else None)
# cold, stuck, rescue
sput(lp(colored(ns(3.3), R, 1.5), 900) * curve(ns(3.3), [(0, 0), (1, 0.12), (3.3, 0)]), F(1210), 1, 0, "sfx: cold wind")
for k in range(3): sput(squelch(0.14), F(1260) + k * 0.9)
sput(groan(0.8, 0.12, 180), F(1352), 1, 0.3, "sfx: rope strain"); sput(squelch(0.25), F(1366)); sput(squelch(0.2), F(1385))
for k in range(3): sput(bell(84, 1.6, 0.12), F(1425) + k * 1.3, 1, 0.5, "sfx: fire bell" if k == 0 else None)
for k in range(6): sput(squelch(0.1), F(1510) + k * 0.6, 1, -0.2)
# inquiry: chalk, stamp
for k in range(3): sput(chalk(0.45, 0.1), F(1680) + k * 0.75, 1, -0.1, "sfx: chalk" if k == 0 else None)
sput(crack(0.12), F(1765)); sput(thud(0.7), F(1851), 1, 0.1, "sfx: STAMP")
sput(whoosh(0.15), F(1958) - 0.2)
# ending: the last drip
sput(plop(0.3, 1100, 500), F(1943) + 0.6, 1, -0.1, "sfx: the drip")
sput(crowd(5.0, 0.035), F(1872))
S = S + convolve_st(S, make_ir(0.9, 3)) * 0.18

# ---------------------------------------------------------------- mix
v, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav")); assert sr == SR
v = st(v[0] if v.shape[0] == 1 else v)
V = np.zeros((2, N)); V[:, : min(N, v.shape[1])] = v[:, :N]
words = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
# ducking key from words.json: -3 dB under speech (60 ms attack / 300 ms release)
key = np.zeros(N)
for w in words: key[ns(max(0, w["start"] - 0.06)): ns(w["end"] + 0.3)] = 1
key = np.convolve(key, np.ones(ns(0.08)) / ns(0.08), "same")
duck = dbg(-3.0 * key)
M = M * curve(N, [(0, 1), (31.0, 1), (31.6, 0.6), (40.0, 0.6), (40.5, 1), (DUR, 1)])
M = norm_to(M, -27.0, "integrated") * dbg(+3.0) * duck
S = norm_to(S, -12.0, "momentary") * dbg(-6.0)
mix = V + M + S
mix = norm_to(mix, -14.0, "integrated")
tp = true_peak(mix)
if tp > -1.0:  # soft clip the few peaks above -1 dBTP
    lim = dbg(-1.2); mix = np.tanh(mix / lim) * lim
mix[:, ns(DUR - 0.25):] *= np.linspace(1, 0, N - ns(DUR - 0.25))
write_wav(os.path.join(HERE, "mix.wav"), mix)
for name, x in (("voice", V), ("music", M), ("sfx", S)): write_wav(os.path.join(HERE, f"stem_{name}.wav"), x)
with open(os.path.join(HERE, "cues.md"), "w") as fo:
    fo.write(f"# cues (film seconds / frame)\n\nmix: {mix.shape[1]} samples = {mix.shape[1] / SR:.3f} s, integrated {integrated(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dBTP\n\n")
    for t, w in sorted(cues): fo.write(f"- {t:6.2f} s (f{round(t * FPS)}): {w}\n")
print(f"mix {mix.shape[1] / SR:.3f}s  I {integrated(mix):.1f} LUFS  TP {true_peak(mix):.1f} dBTP  cues {len(cues)}")
