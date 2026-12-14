# Shared synthesized instruments and SFX for the shorts (extracted from the molasses score): pads, plucks, bells,
# timpani, brass stabs, risers, booms; crowd, steps, train, horn, glugs, plops, cracks, tears, roars, whooshes,
# squelches, crashes, chalk, thuds. Every function returns a mono numpy array at dsp.SR. Seed with set_seed().
import numpy as np
from dsp import (SR, TAU, ns, tt, dbg, rng, lp, hp, bp, colored, smooth_noise, fades, curve, modal, pan, st, place, phase)
R = rng(1919)
def set_seed(k):
    global R
    R = rng(k)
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

