# Synthesized sound design for the film, synced to the shot list and the narration words: ambience beds per place
# (rain, museum hall, lab, the city in the case, bus, old district, tower, space) and timed events (thunder, screams,
# phone, horn, chain + door, sparks, alarms, water impact, flood, swing, chalk, plates, toy car, lever, gears, gate,
# glass cracks, weight drop, collapse, whiteout, stars going out). Output: _cache/sfx.npy and _cache/amb.npy.
import numpy as np
from common import (SR, TAU, N, ns, tt, rng, lp, hp, bp, reson, peq, colored, smooth_noise, ramp, fades, pan, widen, modal,
                    phase, Bus, t0, t1, wt, SHOTS, save_stem)
import sfx_gen as G
import inst as I

FX = Bus()    # events
AMB = Bus()   # beds
R = rng(77)


# ======================================================================================================== generators
def env_ad(n, a, d):
    t = np.arange(n) / SR
    return np.clip(t / max(a, 1e-4), 0, 1) * np.exp(-np.maximum(t - a, 0) / max(d, 1e-4))


def rain_bed(dur, level=1.0, muffle=None, drops=1.0, r=R):
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        hiss = bp(colored(n, r, 0.3), 400, 9000, 1) * 0.5
        body = lp(colored(n, r, 1.2), 900, 2) * 0.5
        g = 0.85 + 0.15 * smooth_noise(n, r, 0.15)
        y = (hiss + body) * g
        y += G.bubbles(dur, r, 140 * drops, 1800, 6000, (0.002, 0.006), rise=(5, 15)) * 0.5
        if muffle:
            y = lp(y, muffle, 2)
        out[ch] = y
    return out * level * 0.3


def thunder(r=R, dist=1.0, dur=6.0):
    n = ns(dur)
    t = np.arange(n) / SR
    crack = bp(r.standard_normal(n), 300, 5000, 1) * np.exp(-t / (0.05 + 0.15 * dist))
    roll_env = np.clip(t / (0.15 + 0.3 * dist), 0, 1) * np.exp(-t / (1.6 + dist)) * (0.7 + 0.3 * smooth_noise(n, r, 3.0))
    roll = lp(colored(n, r, 1.6), 300 / (0.6 + 0.6 * dist), 2) * roll_env * 2.2
    y = crack * (1.2 - 0.7 * min(dist, 1.2)) + roll
    return np.stack([y, np.roll(y, ns(0.013))]) * 0.6


def scream(r=R, base=None, dur=None, kid=False):
    base = base or (r.uniform(480, 720) if kid else r.uniform(280, 420))
    d = dur or r.uniform(0.7, 1.3)
    n = ns(d)
    t = np.arange(n) / SR
    f0 = base * G._track(n, [(0, 0.85), (d * 0.15, 1.12), (d * 0.6, 1.05), (d, 0.8)], t) * (1 + 0.02 * np.sin(TAU * 6.5 * t))
    forms = G.vowel_track(n, [(0, "a"), (d * 0.5, "ae"), (d, "A")])
    amp = np.clip(t / 0.04, 0, 1) * np.clip((d - t) / 0.2, 0, 1)
    y = G.vox(f0, forms, amp, r, 1.15 if kid else 1.05, tilt=0.9, breath=0.35, fmax=7000)
    return y


def crowd_panic(dur, r=R, people=14, screams=6, kid=0.3, level=1.0):
    n = ns(dur)
    out = np.zeros((2, n))
    for i in range(people):
        b = G.babble(dur, r, r.uniform(140, 300), r.uniform(1.0, 1.2), rate=r.uniform(5.5, 7.5), active=0.85)
        out += pan(b, r.uniform(-0.9, 0.9)) * r.uniform(0.15, 0.35)
    for i in range(screams):
        s = scream(r, kid=r.uniform() < kid)
        k = ns(r.uniform(0, max(0.1, dur - 1.2)))
        seg = pan(s, r.uniform(-0.8, 0.8)) * r.uniform(0.25, 0.6)
        out[:, k:k + seg.shape[1]] += seg[:, : n - k]
    return lp(out, 5000, 1) * level


def footsteps(times, r=R, kind="hall", vel=0.6, p=0.0):
    for i, tm in enumerate(times):
        s = G.stroll_step(r, 0.3 if kind != "run" else 0.6)
        if kind in ("hall", "marble"):
            s = hp(s, 120) * 0.8 + modal(len(s) / SR, [(r.uniform(1800, 2600), 0.25, 0.02)], r)
        elif kind == "concrete":
            s = lp(s, 4000) * 1.0
        elif kind == "cobble":
            z = G.clink(r, r.uniform(900, 1500), 0.05)
            s[: len(z)] += 0.3 * z
        FX.add(s * vel * r.uniform(0.8, 1.1), tm, 1.0, p + r.uniform(-0.05, 0.05))


def step_times(a, b, rate, jitter=0.02, r=R):
    out = []
    tm = a
    while tm < b:
        out.append(tm)
        tm += 1.0 / rate * (1 + r.uniform(-jitter, jitter))
    return out


def phone_ring(dur=1.4, r=R):
    """synth marimba ringtone (two phrases) + case buzz"""
    notes = [(0.0, 76), (0.12, 79), (0.24, 83), (0.36, 79), (0.7, 76), (0.82, 79), (0.94, 83), (1.06, 88)]
    y = np.zeros(ns(dur + 0.6))
    for tm, m in notes:
        f = I.m2f(m)
        z = modal(0.5, [(f, 1.0, 0.12), (f * 4, 0.2, 0.03), (f * 10, 0.05, 0.01)], r)
        k = ns(tm)
        y[k:k + len(z)] += z[: len(y) - k]
    t = np.arange(len(y)) / SR
    buzz = np.sign(np.sin(TAU * 160 * t)) * 0.06 * ((t % 0.6) < 0.4) * (t < dur)
    return lp(y * 0.5 + buzz, 6000)


def horn(dur=0.5, r=R, f=420.0, tiny=False):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sign(np.sin(TAU * f * t)) + np.sign(np.sin(TAU * f * 1.26 * t))
    y = bp(y, 300, 3500, 2) * np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.03, 0, 1)
    if tiny:
        y = hp(y, 900)
    return y * 0.25


def click(r=R, f=2500, vel=0.5, dur=0.03):
    t = tt(dur)
    return (bp(r.standard_normal(len(t)), f * 0.6, f * 1.6, 2) * np.exp(-t / 0.003) + 0.3 * np.sin(TAU * f * 0.4 * t) * np.exp(-t / 0.006)) * vel


def clunk(r=R, f=110, vel=0.8, dur=0.6, metal=True):
    t = tt(dur)
    y = np.sin(phase(f * (1 + 0.4 * np.exp(-t / 0.01)))) * np.exp(-t / 0.08)
    y += bp(r.standard_normal(len(t)), 300, 4000, 1) * np.exp(-t / 0.01) * 0.6
    if metal:
        y += modal(dur, [(f * 4.1, 0.3, 0.15), (f * 7.3, 0.2, 0.1), (f * 11.2, 0.12, 0.06)], r)
    return y * vel


def sparks(dur, r=R, rate=40.0, vel=0.5):
    n = ns(dur)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        L = ns(r.uniform(0.002, 0.012))
        z = bp(r.standard_normal(L), 2000, 12000, 1) * r.uniform(0.3, 1.0)
        y[k:k + L] += z[: n - k]
        tm += r.exponential(1 / rate)
    t = np.arange(n) / SR
    zap = np.sin(TAU * 120 * t) * (np.sin(TAU * 7 * t) > 0.6) * 0.15
    return (y + hp(zap, 80)) * vel * np.clip((dur - t) / 0.1, 0, 1)


def alarm(dur, r=R, f1=880, f2=660, rate=2.2, vel=0.3):
    t = tt(dur)
    f = np.where((t * rate) % 1 < 0.5, f1, f2)
    y = np.sign(np.sin(phase(f))) * 0.5 + np.sin(phase(f))
    return bp(y, 400, 4000, 1) * vel * np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.05, 0, 1)


def beep(f=1000, dur=0.12, vel=0.3):
    t = tt(dur)
    return np.sin(TAU * f * t) * np.clip(t / 0.005, 0, 1) * np.clip((dur - t) / 0.01, 0, 1) * vel


def hum(dur, f=60.0, vel=0.2, r=R, buzz=0.3):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(TAU * f * t) + 0.5 * np.sin(TAU * 2 * f * t) + 0.25 * np.sin(TAU * 3 * f * t)
    y += buzz * bp(np.sign(np.sin(TAU * 2 * f * t)), 400, 3000, 1)
    return y * vel * (1 + 0.05 * smooth_noise(n, r, 0.5))


def powerup(dur=2.0, r=R, f0=40, f1=180, vel=0.5):
    t = tt(dur)
    u = t / dur
    f = f0 + (f1 - f0) * u ** 1.5
    ph = phase(f)
    y = sum(np.sin(k * ph) / k for k in range(1, 8)) * (0.3 + 0.7 * u)
    y += bp(r.standard_normal(len(t)), 1500, 6000, 1) * 0.08 * u
    return lp(y, 3000) * vel * np.clip(t / 0.1, 0, 1)


def glass_crack(dur=1.6, r=R, vel=0.7):
    """ice-like cracking: dense high ticks with a ringing glass body, accelerating then thinning"""
    n = ns(dur)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        z = G.clink(r, r.uniform(2500, 7000), 0.06, 1.2) * r.uniform(0.2, 1.0)
        z += bp(r.standard_normal(len(z)), 3000, 12000, 1) * np.exp(-tt(len(z) / SR) / 0.002) * 0.6
        y[k:k + len(z)] += z[: n - k]
        tm += r.exponential(0.012 + 0.06 * (tm / dur) ** 2)
    t = np.arange(n) / SR
    ring = modal(dur, [(1650, 0.3, 0.5), (2730, 0.2, 0.4), (4410, 0.12, 0.3)], r) * np.clip(t / 0.05, 0, 1)
    return (y + ring) * vel * 0.6


def whoosh(dur, r=R, peak=None, lo=200, hi=2000, vel=0.6, width=0.9):
    return G.whoosh(dur, r, peak if peak is not None else dur * 0.6, lo, hi, width, dur * 0.3, 0.12) * vel


def rumble(dur, r=R, vel=0.6, f=80, att=0.5, rel=1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, 1.8), f, 2) * 3.0
    y *= (0.75 + 0.25 * smooth_noise(n, r, 4.0))
    e = np.clip(t / att, 0, 1) * np.clip((dur - t) / rel, 0, 1)
    return np.stack([y, np.roll(y, ns(0.017))]) * e * vel


def debris(r=R, vel=0.6):
    """a stone / concrete chunk landing: thud + gritty spray"""
    d = 0.9
    t = tt(d)
    th = np.sin(phase(70 * (1 + 0.6 * np.exp(-t / 0.02)))) * np.exp(-t / 0.12)
    grit = bp(r.standard_normal(len(t)), 600, 6000, 1) * np.exp(-t / 0.15) * (0.5 + 0.5 * (np.sin(TAU * 31 * t) > 0))
    return (th + grit * 0.5) * vel


def chain_run(dur, r=R, vel=0.6):
    """chain racing through a pulley: accelerating links"""
    n = ns(dur)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        z = G.clink(r, r.uniform(1200, 3200), 0.08, 0.8) * r.uniform(0.4, 1.0)
        y[k:k + len(z)] += z[: n - k]
        tm += max(0.008, 0.07 * (1 - tm / dur) ** 2)
    y += lp(colored(n, r, 1.0), 900, 1) * 0.15 * (np.arange(n) / n)
    return y * vel


def ratchet(dur, r=R, rate=18.0, vel=0.5, f=1800):
    n = ns(dur)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        z = G.clink(r, f * r.uniform(0.9, 1.1), 0.05, 0.7)
        k = ns(tm)
        y[k:k + len(z)] += z[: n - k]
        tm += 1.0 / rate
    return y * vel


def gate_open(dur=3.0, r=R, vel=0.7):
    """the energy gate: rising whoosh + shimmering hum chord"""
    t = tt(dur)
    w = whoosh(dur, r, 0.5, 150, 3000, 1.0, 1.0)
    f = np.array([110, 165, 220, 330, 440])
    y = sum(np.sin(TAU * fi * t * (1 + 0.003 * np.sin(TAU * 3 * t + i))) / (i + 1) for i, fi in enumerate(f))
    y *= np.clip(t / 0.6, 0, 1) * (0.6 + 0.4 * np.exp(-t / 1.5))
    sh = G.bubbles(dur, r, 60, 3000, 9000, (0.002, 0.008), rise=(20, 40)) * 0.3
    return (w + lp(y, 4000) * 0.4 + sh) * vel


def energy_cut(r=R, vel=0.8):
    t = tt(1.5)
    y = np.sin(phase(220 * np.exp(-t / 0.15) + 30)) * np.exp(-t / 0.4)
    y += lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.06)
    return y * vel


def paper(dur=0.6, r=R, vel=0.3):
    n = ns(dur)
    t = np.arange(n) / SR
    g = np.clip(smooth_noise(n, r, 12.0), 0, 1) ** 2
    y = bp(r.standard_normal(n), 1500, 9000, 1) * g
    cr = np.zeros(n)
    for _ in range(int(dur * 25)):
        k = r.integers(0, n - 200)
        cr[k:k + 200] += hp(r.standard_normal(200), 3000) * np.exp(-np.arange(200) / 40)
    return (y + cr * 0.3) * vel * np.clip((dur - t) / 0.05, 0, 1)


def cloth(dur=0.5, r=R, vel=0.3):
    n = ns(dur)
    t = np.arange(n) / SR
    y = bp(colored(n, r, 0.6), 300, 4000, 1) * np.sin(np.pi * t / dur) ** 1.5
    return y * vel


def chalk(dur=0.35, r=R, vel=0.4):
    x = G.stick_slip(dur, np.full(64, 900.0), r, 0.25, env_ad(ns(dur), 0.02, dur))
    y = G.resbank(x, [(2400, 20, 1.0), (3900, 25, 0.6), (6100, 30, 0.3)])
    return (y + bp(r.standard_normal(ns(dur)), 2000, 8000, 1) * 0.1 * env_ad(ns(dur), 0.02, dur)) * vel


def plate(r=R, vel=0.4, f=None):
    f = f or r.uniform(1900, 2600)
    return modal(1.2, [(f, 1.0, 0.25), (f * 2.3, 0.5, 0.12), (f * 3.9, 0.3, 0.06), (f * 0.52, 0.3, 0.08)], r) * vel


def toy_wheels(dur=0.8, r=R, vel=0.3):
    n = ns(dur)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        z = click(r, r.uniform(3000, 4500), r.uniform(0.2, 0.5), 0.01)
        k = ns(tm)
        y[k:k + len(z)] += z[: n - k]
        tm += 0.035 + 0.02 * (tm / dur)
    return y * vel + modal(dur, [(1250, 0.15, 0.05)], r)


def drip(r=R, vel=0.4, f=None):
    f = f or r.uniform(900, 1800)
    t = tt(0.25)
    return np.exp(-t / 0.03) * np.sin(phase(f * (1 + 5 * t))) * vel


def bus_bed(dur, r=R, vel=0.6):
    n = ns(dur)
    t = np.arange(n) / SR
    rpm = 34 * (1 + 0.08 * smooth_noise(n, r, 0.3))
    ph = phase(rpm)
    eng = sum(np.sin(k * ph + k) / k ** 0.8 for k in range(1, 12))
    eng = lp(eng, 600, 2) * 0.6
    road = lp(colored(n, r, 1.2), 400, 2) * 0.8 + bp(colored(n, r, 0.5), 800, 3000, 1) * 0.08
    rat = G.rattle(dur, r, 6.0) * 0.15 if dur < 60 else 0
    return np.stack([eng + road + rat, np.roll(eng + road, ns(0.01)) + rat]) * vel


def city_bed(dur, r=R, vel=0.5, horns=0.05, murmur=6):
    n = ns(dur)
    out = np.zeros((2, n))
    for ch in range(2):
        out[ch] = lp(colored(n, r, 1.4), 700, 2) * (0.7 + 0.3 * smooth_noise(n, r, 0.1)) * 0.6
    for i in range(murmur):
        b = G.babble(dur, r, r.uniform(110, 240), r.uniform(1.0, 1.2), rate=4.0, active=0.5)
        out += pan(lp(b, 2500), r.uniform(-1, 1)) * 0.06
    tm = r.uniform(1, 6)
    while tm < dur - 1 and horns > 0:
        h = horn(r.uniform(0.2, 0.5), r, r.uniform(330, 480))
        k = ns(tm)
        out[:, k:k + len(h)] += pan(lp(h, 2000), r.uniform(-1, 1))[:, : n - k] * 0.25
        tm += r.exponential(1 / horns)
    return out * vel


def tiny(x):
    """the city in the case heard from outside: thin, small, quiet"""
    return hp(x, 1000, 2) * 0.6


def space_hum(dur, r=R, vel=0.4):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(TAU * 32 * t) + 0.4 * np.sin(TAU * 48.3 * t) + 0.2 * lp(colored(n, r, 2.0), 120)
    return np.stack([y, np.roll(y, ns(0.02))]) * vel * (0.85 + 0.15 * smooth_noise(n, r, 0.2))


def creak_low(dur, r=R, vel=0.5, f0=60, f1=90):
    return G.creak(dur, r, f0, f1, G.TIMBER, rough=0.2, noise=0.04) * vel


# ======================================================================================================== cues
def amb_region(a, b, y, fade=0.4, gain=1.0):
    n = ns(b - a)
    y = y[:, :n] if y.ndim == 2 else y[:n]
    e = np.ones(y.shape[-1])
    k = min(ns(fade), len(e) // 2)
    if k:
        e[:k] = ramp(k)
        e[-k:] = ramp(k)[::-1]
    AMB.add(y * e, a, gain)


def beds():
    # opening in the bus (miniature city, storm light): engine + road, distant panic outside
    amb_region(0.0, t0(10), bus_bed(t0(10) + 0.5), 0.05, 0.9)
    amb_region(0.0, t0(10), crowd_panic(t0(10) + 0.5, people=10, screams=0, level=0.25), 0.05, 1.0)
    # hall, storm outside (rain muffled through the tall windows) 23.7 .. 127.1 (exterior shots: full rain)
    hall = [(t0(10), t0(13)), (t0(14), t0(42)), (t0(44), t0(48))]
    for a, b in hall:
        amb_region(a, b, rain_bed(b - a + 0.5, 0.5, muffle=1400), 0.3)
        amb_region(a, b, st_(hum(b - a + 0.5, 50, 0.03, buzz=0.05)), 0.3)
    for a, b in ((t0(13), t0(14)), (t0(42), t0(44))):
        amb_region(a, b, rain_bed(b - a + 0.5, 1.2, drops=1.6), 0.25)
        amb_region(a, b, G.breeze(b - a + 0.5, R, 0.25, 0.4, 700), 0.25)
    # the living miniature heard from outside (tiny traffic, tiny murmurs) 59.4 .. 99.4 in hall shots
    for i in range(23, 40):
        s = SHOTS[i]
        y = city_bed(s["t1"] - s["t0"] + 0.4, vel=0.5, horns=0.3, murmur=4)
        if s["set"] == "hall":
            y = tiny(y)
        else:
            y = y * 0.8
        amb_region(s["t0"], s["t1"], y, 0.05)
    # bus interior shots inside the box
    for i in (30, 32, 35, 37):
        amb_region(t0(i), t1(i), bus_bed(t1(i) - t0(i) + 0.4, vel=0.5), 0.05)
    # lab 127.1 .. 197.3 (hall shots in between keep the rain)
    for i in range(48, 72):
        s = SHOTS[i]
        a, b = s["t0"], s["t1"]
        if s["set"] == "lab":
            amb_region(a, b, st_(hum(b - a + 0.4, 60, 0.05 if s["light"] != "sepia" else 0.03, buzz=0.2)), 0.1)
            amb_region(a, b, rain_bed(b - a + 0.4, 0.18, muffle=700), 0.1)
        elif s["set"] == "hall":
            amb_region(a, b, rain_bed(b - a + 0.4, 0.45, muffle=1400), 0.1)
        elif s["set"] == "museumExt":
            amb_region(a, b, rain_bed(b - a + 0.4, 0.6, muffle=3000), 0.1)
    # inside the box: the city in panic 197.3 .. 254.2 (hall shot 87: drip only)
    for i in range(71, 97):
        s = SHOTS[i]
        a, b = s["t0"], s["t1"]
        if s["set"] == "mini":
            lvl = 0.55 if i < 77 else 0.35
            if i == 71:
                y = lp(crowd_panic(b - a + 0.4, people=12, screams=2, level=lvl), 500)
            else:
                y = crowd_panic(b - a + 0.4, people=12, screams=2 if i < 80 else 1, level=lvl)
            amb_region(a, b, y, 0.08)
            amb_region(a, b, city_bed(b - a + 0.4, vel=0.35, horns=0.4, murmur=0), 0.08)
        elif s["set"] == "hall":
            amb_region(a, b, rain_bed(b - a + 0.4, 0.4, muffle=1400), 0.1)
    # flood 254.2 .. 276.4: rushing water
    d = t0(97) - 254.4 + 0.5
    amb_region(254.4, t0(97), G.water_bed(d, R, 1.6, 1.5) * 0.7 + rumble(d, vel=0.4), 0.2)
    # tunnel: drips + low air
    a, b = t0(97), t0(98)
    amb_region(a, b, G.breeze(b - a + 0.5, R, 0.12, 0.2, 400), 0.3)
    # old district (faded, still): a soft breeze, sparse birds until time freezes; none while frozen
    a, b = t0(98), t0(114)
    fr = wt("membeku", 321.3)
    st2 = wt("saat", 322.8)
    y = G.breeze(b - a + 0.5, R, 0.18, 0.1, 600)
    bird = G.bird_chirps(b - a + 0.5, R, 0.25)
    y = y + np.stack([bird, np.roll(bird, 300)]) * 0.12
    i0, i1 = ns(fr - a), ns(st2 - a)
    y[:, i0:i1] *= 0.0
    amb_region(a, b, y, 0.6)
    # Bima's house: room, old wall clock
    for a, b in ((t0(114), t0(123)), (t0(125), t0(126)), (t0(127), t0(128)), (t0(130), t0(133))):
        amb_region(a, b, G.breeze(b - a + 0.5, R, 0.05, 0.1, 400), 0.3)
        for k in range(int((b - a) / 1.0)):
            FX.add(click(R, 1700, 0.07, 0.04), a + 0.3 + k * 1.0, 1.0, -0.5)
    # hall during the call / revelation: light rain only, then the alarm-lit hall
    for i in (124, 126, 128, 129, 133, 135, 136, 137, 138, 139):
        s = SHOTS[i]
        amb_region(s["t0"], s["t1"], rain_bed(s["t1"] - s["t0"] + 0.4, 0.3, muffle=1200), 0.1)
    # climax: the city coming apart 420.9 .. 591.8
    for i in range(140, 190):
        s = SHOTS[i]
        a, b = s["t0"], s["t1"]
        d = b - a + 0.4
        if s["set"] in ("mini", "oldtown"):
            lvl = 0.35 if 141 <= i <= 146 or i in (151, 155, 164, 171, 172, 173) else 0.2
            amb_region(a, b, crowd_panic(d, people=10, screams=1, level=lvl) if lvl > 0.3 else city_bed(d, vel=0.3, horns=0.2, murmur=3), 0.08)
            if 142 <= i <= 146:
                amb_region(a, b, rumble(d, vel=0.5, f=60), 0.08)
        elif s["set"] == "tower":
            amb_region(a, b, st_(hum(d, 55, 0.05, buzz=0.1)) + rumble(d, vel=0.12, f=120), 0.08)
            tm = a + 0.2
            while tm < b - 0.1:
                FX.add(click(R, 1200, 0.08, 0.04), tm, 1.0, 0.3)
                tm += 0.45
        elif s["set"] == "hall":
            amb_region(a, b, rain_bed(d, 0.25, muffle=1200), 0.08)
            if s["light"] == "alarm":
                amb_region(a, b, st_(alarm(d, vel=0.06)), 0.08)
    # home: the hall at dawn (quiet), the city at night, museum day exterior, the lab, the walk home
    for i in range(192, 214):
        s = SHOTS[i]
        a, b = s["t0"], s["t1"]
        d = b - a + 0.4
        if s["set"] == "hall":
            amb_region(a, b, G.breeze(d, R, 0.04, 0.1, 500), 0.1)
        elif s["set"] == "city":
            amb_region(a, b, city_bed(d, vel=0.4, horns=0.2, murmur=4), 0.2)
        elif s["set"] == "museumExt":
            bird = G.bird_chirps(d, R, 0.8)
            amb_region(a, b, G.breeze(d, R, 0.1, 0.2, 900) + np.stack([bird, np.roll(bird, 200)]) * 0.15 + city_bed(d, vel=0.15, horns=0.1, murmur=0), 0.2)
        elif s["set"] == "lab":
            amb_region(a, b, G.breeze(d, R, 0.05, 0.1, 500), 0.1)
    a, b = t0(213), t0(216)
    cr = G.crickets(b - a + 0.5, R, 3)
    amb_region(a, b, city_bed(b - a + 0.5, vel=0.2, horns=0.05, murmur=0) + np.stack([cr, np.roll(cr, 500)]) * 0.04, 0.5)
    # up past the clouds: wind roar fading into space; space hum to the end
    a, b = t0(216), t0(217)
    w = G.breeze(b - a + 0.5, R, 0.6, 0.5, 1500)
    w *= np.concatenate([np.linspace(0.2, 1, w.shape[1] // 2), np.linspace(1, 0, w.shape[1] - w.shape[1] // 2)])[None, :]
    amb_region(a, b, w, 0.3)
    amb_region(t0(217), 701.6, space_hum(701.6 - t0(217) + 0.5, vel=0.25), 0.8)


def st_(y):
    return np.stack([y, np.roll(y, ns(0.008))])


def events():
    # ---------------- opening
    for tf in SHOTS[1]["flashes"]:
        FX.add(thunder(R, 0.6), tf + 0.35, 0.8)
    s_ber = wt("berteriak", 5.4)
    for k in range(7):
        FX.add(scream(R, kid=k % 3 == 0), s_ber - 0.1 + R.uniform(0, 0.5), R.uniform(0.3, 0.55), R.uniform(-0.8, 0.8))
    FX.add(rumble(3.0, vel=0.5, f=60), t0(4), 1.0)                            # the eye: pressure
    FX.add(whoosh(2.2, R, 1.4, 80, 500, 0.6), t0(6) - 0.3, 1.0)               # the pupil slides
    FX.add(cloth(0.4, R, 0.2), 16.1, 1.0)                                      # Lila lifts the phone
    FX.add(whoosh(3.0, R, 0.6, 60, 400, 0.9, 1.2), t0(9) + 0.2, 1.0)          # the giant face pulls away
    FX.add(rumble(2.5, vel=0.6, f=50), t0(9) + 0.2, 1.0)
    # 26.9 time rewinds: clock hands spin back (ratchet), flash
    FX.add(ratchet(1.6, R, 26, 0.25, 2600), t0(11) + 0.1, 1.0, 0.3)
    FX.add(whoosh(1.2, R, 0.2, 300, 5000, 0.4)[::-1].copy(), t0(11) - 1.0, 1.0)
    for tf in (24.6, 31.7, 40.2):
        FX.add(thunder(R, 0.9), tf + 0.6, 0.7)
    # ---------------- museum night
    footsteps(step_times(t0(14) + 0.2, t1(14) - 0.2, 1.9), kind="hall", vel=0.5, p=-0.2)
    FX.add(G.rattle(2.0, R, 8.0) * 0.25, t0(14) + 0.3, 1.0, -0.2)              # toolbox
    FX.add(G.clink(R, 2100, 0.3, 0.6) * 0.3, t0(15) + 1.4, 1.0, 0.3)          # tea glass
    FX.add(G.clink(R, 1800, 0.3, 0.6) * 0.25, t0(15) + 1.6, 1.0, 0.3)
    footsteps(step_times(t0(18) + 0.4, t0(18) + 1.6, 2.2), kind="hall", vel=0.45, p=0.3)
    FX.add(G.creak(0.5, R, 900, 1300, G.SMALLMETAL, rough=0.08) * 0.2, t0(20) + 0.8, 1.0, 0.2)   # screwdriver
    FX.add(G.creak(0.4, R, 1100, 900, G.SMALLMETAL, rough=0.08) * 0.2, t0(20) + 1.8, 1.0, 0.2)
    FX.add(hum(1.6, 120, 0.05, buzz=0.8) * np.repeat(np.random.default_rng(3).uniform(size=41) > 0.3, ns(0.04))[: ns(1.6)], t0(20) + 1.6, 1.0, 0.2)
    FX.add(G.creak(0.3, R, 300, 250, G.WOOD, rough=0.1) * 0.2, t0(20) + 0.2, 1.0)                 # stepladder
    FX.add(tiny(horn(0.35, R, 520)) * 6.0, wt("klakson", 55.6), 1.0, 0.4)                      # the horn in the case
    FX.add(tiny(horn(0.25, R, 520)) * 5.0, wt("klakson", 55.6) + 0.5, 1.0, 0.4)
    footsteps(step_times(t0(22) + 0.2, t1(22) - 0.1, 1.6), kind="hall", vel=0.4)
    FX.add(tiny(click(R, 3000, 0.6)), t0(23) + 0.9, 1.0)                                       # tiny headlights on
    FX.add(tiny(bus_bed(2.0, vel=0.6)), t0(23) + 1.0, 1.0)
    FX.add(tiny(click(R, 2600, 0.8)), t0(24) + 1.0, 1.0)                                       # traffic-light relay
    FX.add(tiny(click(R, 2600, 0.8)), t0(24) + 1.05, 1.0)
    # phone
    FX.add(phone_ring(1.3, R), wt("ponselnya", 77.5) - 0.1, 0.45, 0.2)
    FX.add(phone_ring(1.0, R), wt("ponselnya", 77.5) + 1.25, 0.4, 0.2)
    for tf in (80.6, 82.95):
        FX.add(thunder(R, 0.7), tf + 0.5, 0.7)
    FX.add(G.creak(0.6, R, 140, 120, G.WOOD, rough=0.15) * 0.15, t0(33) + 0.6, 1.0)           # leaning on the case
    s = wt("menjerit", 95.5)
    for k in range(8):
        FX.add(scream(R, kid=k % 2 == 0), 95.0 + R.uniform(0, 0.4), R.uniform(0.3, 0.6), R.uniform(-0.8, 0.8))
    FX.add(whoosh(2.0, R, 1.2, 60, 300, 0.9, 1.2), t0(38) - 0.2, 1.0)                         # the giant hand
    for tf in (95.3, 97.6, 100.2, 103.2, 105.0, 107.4, 108.9, 111.8):
        FX.add(thunder(R, 0.5 if tf > 105 else 0.8), tf + 0.4, 0.75)
    footsteps(step_times(t0(39) + 0.3, t0(39) + 1.6, 1.5), kind="hall", vel=0.45)
    footsteps(step_times(t0(40) + 0.1, t1(40), 3.2), kind="hall", vel=0.6, p=0.2)            # runs to the window
    FX.add(G.creak(0.2, R, 200, 180, G.WOOD) * 0.1, t0(41) + 0.2, 1.0)
    footsteps(step_times(t0(45) + 0.1, t1(45) - 0.2, 2.6), kind="hall", vel=0.5, p=0.4)      # Darto hurries
    # the chained research-room door: keys, padlock, chain drops, door swings
    FX.add(G.rattle(1.0, R, 25.0) * 0.3, t0(47) + 0.3, 1.0, 0.3)
    FX.add(clunk(R, 300, 0.4, 0.3), t0(47) + 1.3, 1.0, 0.3)
    FX.add(G.rattle(0.9, R, 60.0, heavy=True) * 0.6, t0(47) + 1.7, 1.0, 0.3)
    FX.add(clunk(R, 90, 0.5, 0.5), t0(47) + 2.2, 1.0, 0.3)
    FX.add(G.creak(1.6, R, 70, 110, G.WOOD, rough=0.18, noise=0.03) * 0.45, t0(47) + 2.1, 1.0, 0.3)
    FX.add(click(R, 1500, 0.3), t0(49) + 0.2, 1.0, -0.3)                                      # flashlight
    # ---------------- the flashback
    FX.add(powerup(1.4, R, 30, 120, 0.25), t0(51) + 0.6, 1.0)
    FX.add(clunk(R, 80, 0.6, 0.8), 135.6 + 0.75, 1.0)                                         # lever
    FX.add(st_(hum(3.0, 80, 0.08, buzz=0.4)), 136.4, 1.0)
    s = wt("namun", 140.9)
    FX.add(sparks(2.4, R, 60, 0.5), s, 1.0, 0.2)
    FX.add(alarm(2.6, R, vel=0.15), s + 0.1, 1.0, -0.3)
    FX.add(whoosh(2.0, R, 0.5, 200, 3000, 0.4), t0(54) + 0.6, 1.0)                           # the light takes the boy
    FX.add(cloth(1.2, R, 0.25), t0(55) + 0.5, 1.0)                                            # dust sheets
    FX.add(cloth(0.9, R, 0.2), t0(55) + 1.6, 1.0)
    # ---------------- the countdown
    s = t0(57)
    for k in range(9):
        FX.add(click(R, 1800 + 80 * k, 0.35), s + 0.15 + k * 0.22, 1.0, -0.6 + 0.15 * k)  # relays, lamp by lamp
    FX.add(powerup(2.0, R, 40, 160, 0.3), s + 0.1, 1.0)
    FX.add(st_(hum(40.0, 60, 0.06, buzz=0.5)), s + 1.5, 1.0)
    FX.add(beep(1200, 0.15, 0.2), t0(58) + 0.1, 1.0)
    FX.add(beep(1200, 0.15, 0.2), t0(58) + 0.4, 1.0)
    for k in range(4):
        FX.add(click(R, 2200, 0.25), t0(61) + 0.4 + k * 0.45, 1.0, 0.1)                     # switches
    s = wt("menolak", 172.4)
    FX.add(st_(np.sign(np.sin(TAU * 110 * tt(0.8))) * 0.08 * np.exp(-tt(0.8) / 0.4)), t0(62) + 0.15, 1.0)
    FX.add(sparks(1.0, R, 80, 0.6), t0(62) + 0.15, 1.0, 0.1)
    FX.add(paper(0.8, R, 0.25), t0(63) + 0.3, 1.0)
    FX.add(G.creak(0.7, R, 300, 260, G.WOOD, rough=0.1) * 0.25, t0(64) + 0.3, 1.0, 0.2)     # drawer
    FX.add(clunk(R, 150, 0.2, 0.3, False), t0(64) + 1.0, 1.0, 0.2)
    FX.add(G.clink(R, 2600, 0.2) * 0.3, t0(66) + 0.5, 1.0)                                    # takes the key
    s = wt("kunci", 190.0)
    FX.add(clunk(R, 200, 0.4, 0.4), s, 1.0)                                                    # key in the slot
    FX.add(click(R, 3000, 0.5), s + 0.05, 1.0)
    FX.add(whoosh(3.2, R, 2.8, 200, 6000, 0.5), t0(70) - 3.0, 1.0)
    FX.add(rumble(1.5, vel=0.4, f=50), t0(70) - 0.1, 1.0)
    # ---------------- inside the box
    FX.add(whoosh(1.0, R, 0.2, 100, 800, 0.3), t0(71), 1.0)
    footsteps(step_times(t0(77) + 1.2, t0(79), 3.0), kind="concrete", vel=0.4, p=0.2)         # Lila runs to him
    FX.add(cloth(0.6, R, 0.4), t0(78) + 1.3, 1.0)                                             # the hug
    FX.add(beep(880, 0.08, 0.12), t0(81) + 0.3, 1.0, 0.2)                                     # phone map
    FX.add(G.water_bed(t1(83) - t0(83), R, 0.6, 0.6) * 0.5, t0(83), 1.0)                     # the broken bridge
    FX.add(G.creak(1.5, R, 60, 45, G.TIMBER, rough=0.2) * 0.5, t0(83) + 0.8, 1.0, -0.3)
    s = wt("jalan", 232.2)
    for k in range(4):
        FX.add(creak_low(1.4, R, 0.5, 40, 60), s + k * 0.9 + R.uniform(0, 0.3), 1.0, R.uniform(-0.6, 0.6))
    FX.add(rumble(4.0, vel=0.6, f=70), s, 1.0)
    s = wt("sebuah", 240.6)
    FX.add(whoosh(4.0, R, 3.8, 40, 300, 0.8, 1.4), s, 1.0)                                   # the drop falls (slow)
    FX.add(drip(R, 0.5, 1200), t0(87) + 1.2, 1.0, 0.2)                                        # in the hall: one drip
    FX.add(drip(R, 0.3, 1400), t0(87) + 3.0, 1.0, -0.2)
    FX.add(whoosh(5.4, R, 5.2, 40, 500, 1.0, 1.4), wt("tetapi", 248.5), 1.0)                # its shadow swallows the street
    imp = wt("tetesan", 254.2)
    FX.add(G.splash_big(R) * 0.9, imp, 1.0)
    FX.add(I.boom(1.0, 50, 25, 3.5, R), imp, 0.8)
    FX.add(rumble(3.0, vel=0.7, f=90), imp, 1.0)
    for k in range(6):                                                                          # cars slammed into shops
        FX.add(clunk(R, R.uniform(70, 120), 0.5, 0.6), t0(90) + 0.3 + k * 0.55 + R.uniform(0, 0.2), 1.0, R.uniform(-0.8, 0.8))
        FX.add(glass_crack(0.4, R, 0.25), t0(90) + 0.4 + k * 0.6, 1.0, R.uniform(-0.8, 0.8))
    footsteps(step_times(t0(91) + 0.2, t1(91) - 0.2, 3.4), kind="concrete", vel=0.5, p=0.1)
    FX.add(beep(880, 0.08, 0.12), wt("menelpon", 266.6), 1.0, 0.2)
    FX.add(G.creak(0.4, R, 250, 220, G.WOOD) * 0.2, t0(94) + 0.4, 1.0)                       # Darto: ladder + bucket
    FX.add(G.creak(0.4, R, 240, 210, G.WOOD) * 0.2, t0(94) + 1.1, 1.0)
    FX.add(modal(1.0, [(420, 0.5, 0.2), (1130, 0.3, 0.12), (2050, 0.2, 0.06)], R) * 0.3, t0(94) + 1.5, 1.0, 0.2)
    for k in range(4):
        FX.add(clunk(R, R.uniform(80, 110), 0.25, 0.5), t0(95) + 0.4 + k * 0.7, 1.0, R.uniform(-0.6, 0.6))
    footsteps(step_times(t0(96) + 0.4, t1(96), 2.6), kind="concrete", vel=0.45)
    footsteps(step_times(t0(97) + 0.2, t1(97), 2.2), kind="concrete", vel=0.35)
    for k in range(8):
        FX.add(drip(R, R.uniform(0.15, 0.35)), t0(97) + R.uniform(0, 2.8), 1.0, R.uniform(-0.8, 0.8))
    # ---------------- old district
    FX.add(whoosh(1.2, R, 0.3, 300, 3000, 0.3), t0(98) - 0.2, 1.0)
    footsteps(step_times(t0(99) + 0.2, t1(99), 1.7), kind="cobble", vel=0.3)
    for k in range(8):                                                                           # the swing (bottom of each arc)
        tm = 288.9 + k * np.pi / 1.7
        if tm < t1(102):
            FX.add(G.swing_squeak(R, 0.6 if tm < t0(102) else 0.4, k % 2 == 0) * 0.35, tm - 0.1, 1.0, 0.2)
    FX.add(G.swing_squeak(R, 0.5, True) * 0.3, 319.0, 1.0, 0.2)                                # last squeak, then frozen
    for k in range(3):
        tm = 322.7 + (np.pi / 2 + k * np.pi) / 1.9
        if tm < t1(112):
            FX.add(G.swing_squeak(R, 0.7, k % 2 == 0) * 0.35, tm - 0.1, 1.0, 0.2)
    FX.add(np.stack([G.bird_chirps(3.0, R, 3.0)] * 2) * 0.25, 323.0, 1.0)                     # the birds fly off
    for k in range(10):
        FX.add(cloth(0.15, R, 0.25) * np.sin(np.linspace(0, np.pi, ns(0.15))), 323.0 + k * 0.08, 1.0, 0.3)  # wings
    footsteps(step_times(t0(113) + 0.2, t1(113), 2.0), kind="cobble", vel=0.3)
    # ---------------- Bima's house
    FX.add(chalk(0.3, R, 0.35), 332.2, 1.0, -0.2)                                              # one more mark
    FX.add(chalk(0.25, R, 0.3), 332.7, 1.0, -0.2)
    for k, f in enumerate((2050, 2300, 1950)):
        FX.add(plate(R, 0.12, f), t0(116) + 0.4 + k * 0.5, 1.0, -0.3 + 0.3 * k)
    FX.add(paper(1.2, R, 0.3), t0(121) + 1.0, 1.0)                                             # the blueprint book
    FX.add(paper(0.6, R, 0.2), t0(122) + 0.6, 1.0)
    FX.add(clunk(R, 80, 0.3, 0.6), t0(123) + 0.8, 1.0)                                         # (illustration) lever
    FX.add(ratchet(0.6, R, 14, 0.2, 1500), t0(124) + 0.6, 1.0)                                 # (illustration) handle
    FX.add(beep(880, 0.08, 0.12), t0(125) + 0.3, 1.0)                                          # the call
    s = wt("menghilang", 374.8, True)
    FX.add(lp(colored(ns(s - 370.0), R, 0.5), 3000) * 0.01, 370.0, 1.0)                        # line hiss .. dead
    FX.add(toy_wheels(0.6, R, 0.3), t0(130) + 1.2, 1.0)                                       # the toy car
    FX.add(click(R, 1800, 0.25), t0(130) + 1.8, 1.0)
    FX.add(cloth(1.4, R, 0.35), 399.2, 1.0)                                                    # Darto slides down
    FX.add(clunk(R, 70, 0.25, 0.4, False), 400.7, 1.0)
    FX.add(st_(lp(colored(ns(1.8), R, 0.2), 6000) * 0.02), t0(134), 1.0)                      # old photo: film grain
    FX.add(cloth(0.8, R, 0.3), wt("dan", 415.6) + 2.5, 1.0)                                    # he gets up
    footsteps(step_times(wt("dan", 415.6) + 3.2, t0(140), 2.0), kind="hall", vel=0.35)
    # ---------------- the climax
    footsteps(step_times(t0(140) + 0.1, t1(140), 3.4), kind="cobble", vel=0.5)
    footsteps(step_times(t0(140) + 0.25, t1(140), 3.8), kind="cobble", vel=0.35, p=-0.3)
    s = wt("namun", 429.5)
    FX.add(rumble(11.0, vel=0.6, f=55), s, 1.0)
    FX.add(creak_low(2.0, R, 0.7, 35, 50), wt("bergeser", 432.4), 1.0, -0.4)
    FX.add(debris(R, 0.7), wt("terbelah", 433.9), 1.0, 0.3)
    FX.add(creak_low(1.2, R, 0.6, 50, 30), wt("terbelah", 433.9), 1.0, 0.3)
    for k in range(6):                                                                            # lamps flicker
        FX.add(hum(0.12, 120, 0.06, buzz=1.0), wt("berkedip", 435.1) + k * 0.17, 1.0, 0.5)
    FX.add(whoosh(3.5, R, 1.8, 80, 1500, 0.6, 1.4), wt("ruang", 436.3), 1.0)
    FX.add(whoosh(3.0, R, 1.2, 100, 1200, 0.5, 1.4)[::-1].copy(), wt("ruang", 436.3) + 1.0, 1.0)
    footsteps(step_times(t0(147) + 0.2, t1(147) - 1.0, 2.2), kind="concrete", vel=0.35)
    s = 445.9
    FX.add(ratchet(0.6, R, 22, 0.35, 1400), s, 1.0, -0.2)                                     # the lever
    FX.add(clunk(R, 70, 0.9, 0.9), s + 0.6, 1.0)
    FX.add(gate_open(3.5, R, 0.6), t0(149) + 0.2, 1.0)
    FX.add(ratchet(0.8, R, 16, 0.3, 1700), t0(150) + 0.3, 1.0, 0.3)                           # Darto's controller
    FX.add(clunk(R, 120, 0.4, 0.4), t0(150) + 1.1, 1.0, 0.3)
    for k in range(10):                                                                             # the crowd surges
        h = G.hurrah(R, R.uniform(140, 300), R.uniform(1.0, 1.2), kid=k % 3 == 0)
        FX.add(h * 0.12, t0(151) + R.uniform(0, 2.5), 1.0, R.uniform(-0.9, 0.9))
    footsteps(step_times(t0(151), t1(151), 9.0, 0.4), kind="concrete", vel=0.15)
    footsteps(step_times(t0(151) + 0.05, t1(151), 7.0, 0.4), kind="concrete", vel=0.12, p=0.4)
    FX.add(G.creak(0.3, R, 600, 300, G.SMALLMETAL) * 0.4, 457.8, 1.0)                        # spring
    FX.add(clunk(R, 60, 0.9, 0.8), 458.15, 1.0)
    FX.add(energy_cut(R, 0.8), 460.05, 1.0)
    footsteps(step_times(t0(155), t1(155), 8.0, 0.4), kind="concrete", vel=0.12)
    FX.add(gate_open(2.5, R, 0.4), t0(155) + 0.1, 1.0)
    a = wt("di", 474.0)
    FX.add(G.chain_groan(8.0, R, 0.15, 0.3, 18, 24) * 0.3, a, 1.0, 0.3)                        # gears and chains
    for k in range(int(8.0 / 0.6)):
        FX.add(click(R, 900, 0.18, 0.05), a + k * 0.6, 1.0, -0.3)
    FX.add(G.rattle(1.2, R, 40, heavy=True) * 0.4, 491.0, 1.0)                                # rigging the chain
    FX.add(sparks(1.2, R, 90, 0.6), 491.4, 1.0, -0.2)
    FX.add(clunk(R, 140, 0.6, 0.5), 492.2, 1.0)
    footsteps(step_times(t0(164), t1(164), 8.0, 0.4), kind="concrete", vel=0.12)
    FX.add(glass_crack(2.4, R, 0.8), wt("di", 497.6) + 0.3, 1.0, -0.2)                      # the case cracks
    FX.add(glass_crack(1.6, R, 0.6), wt("di", 497.6) + 2.2, 1.0, 0.3)
    FX.add(sparks(5.0, R, 50, 0.45), t0(166) + 0.2, 1.0, 0.3)
    FX.add(alarm(4.0, R, 1100, 820, 4.0, 0.12), t0(166) + 0.5, 1.0, -0.3)
    for k in range(10):
        FX.add(beep(1400, 0.06, 0.12), wt("waktu", 507.6) + k * 0.25, 1.0)
    FX.add(G.creak(0.8, R, 700, 500, G.SMALLMETAL, rough=0.15) * 0.4, 511.8, 1.0, 0.2)       # the pin
    FX.add(G.clink(R, 2800, 0.3) * 0.4, 512.6, 1.0, 0.2)
    FX.add(whoosh(1.0, R, 0.8, 80, 900, 0.7), 513.55, 1.0)                                   # the weight drops
    FX.add(chain_run(1.0, R, 0.5), 513.6, 1.0)
    FX.add(clunk(R, 55, 1.0, 1.2), 514.65, 1.0)                                               # chain taut
    FX.add(G.chain_whip(R) * 0.6, 514.6, 1.0)
    FX.add(clunk(R, 75, 0.9, 1.0), 514.9, 1.0)                                                # lever slammed down
    FX.add(gate_open(4.0, R, 0.8), 515.65, 1.0)
    FX.add(whoosh(4.0, R, 1.0, 300, 8000, 0.6, 1.4), wt("gelombang", 517.1), 1.0)            # the wave of light
    for k in range(14):
        h = G.hurrah(R, R.uniform(140, 300), R.uniform(1.0, 1.2), kid=k % 3 == 0)
        FX.add(h * 0.08, 517.5 + R.uniform(0, 3), 1.0, R.uniform(-0.9, 0.9))
    # ---------------- left behind, the second door
    FX.add(energy_cut(R, 0.5), wt("tetapi", 533.6) + 0.3, 1.0)                                # the light pushes Bima back
    FX.add(whoosh(0.8, R, 0.15, 200, 2000, 0.4), wt("tetapi", 533.6) + 0.3, 1.0)
    FX.add(paper(1.0, R, 0.3), wt("rian", 535.7) + 0.5, 1.0)
    FX.add(toy_wheels(0.4, R, 0.15), wt("bima", 546.4) + 2.5, 1.0)
    footsteps(step_times(wt("ia", 564.1), wt("memasukkan", 566.0), 3.6), kind="concrete", vel=0.4)
    FX.add(clunk(R, 180, 0.5, 0.4), wt("memasukkan", 566.0) + 0.3, 1.0)
    FX.add(click(R, 3200, 0.6), wt("memasukkan", 566.0) + 0.35, 1.0)
    FX.add(gate_open(4.0, R, 0.8), wt("kemudian", 571.7), 1.0)
    a = wt("mereka", 577.9)
    footsteps(step_times(a, 583.3, 3.6), kind="cobble", vel=0.5)
    footsteps(step_times(a + 0.12, 583.3, 4.0), kind="cobble", vel=0.4, p=0.3)
    FX.add(rumble(5.6, vel=0.9, f=70), a, 1.0)                                                # the tower comes down
    for k in range(12):
        FX.add(debris(R, R.uniform(0.3, 0.7)), 578.4 + k * 0.25 + R.uniform(0, 0.15), 1.0, R.uniform(-0.9, 0.9))
    for k in range(3):
        FX.add(I.boom(0.6, 45, 25, 2.0, R), 579.2 + k * 1.8, 0.6)
    FX.add(alarm(3.0, R, 1100, 820, 4.0, 0.1), t0(188), 1.0, -0.3)
    for w, near in (("tiga", 586.6), ("dua", 587.1), ("satu", 587.6)):
        FX.add(beep(1000, 0.18, 0.18), wt(w, near), 1.0)
    s = wt("satu", 588.3)
    FX.add(whoosh(1.0, R, 0.95, 400, 9000, 0.7), s - 0.95, 1.0)
    FX.add(st_(colored(ns(3.2), R, 0.6) * np.linspace(0.12, 0.25, ns(3.2))), s, 1.0)          # the white
    # ---------------- home
    FX.add(cloth(0.8, R, 0.25), t0(193) + 0.8, 1.0)
    FX.add(G.clink(R, 3300, 0.6) * 0.06, t0(192) + 0.5, 1.0)                                  # chandelier crystals
    FX.add(G.clink(R, 3900, 0.6) * 0.05, t0(192) + 0.9, 1.0)
    footsteps(step_times(t0(197) + 0.4, t0(197) + 1.5, 1.6), kind="hall", vel=0.2)
    FX.add(cloth(0.9, R, 0.35), wt("ia", 623.9) + 0.3, 1.0)                                    # the hug
    FX.add(cloth(0.6, R, 0.25), wt("ia", 623.9) + 1.4, 1.0)
    # days later: workers, crates, the machine taken apart
    footsteps(step_times(t0(204) + 0.2, t1(204), 2.0), kind="concrete", vel=0.2)
    FX.add(clunk(R, 140, 0.3, 0.4, False), t0(204) + 1.5, 1.0, 0.3)
    FX.add(ratchet(0.8, R, 12, 0.25, 1600), t0(205) + 0.4, 1.0, -0.2)
    FX.add(clunk(R, 300, 0.3, 0.5), t0(205) + 1.6, 1.0, 0.2)
    FX.add(clunk(R, 220, 0.25, 0.5), t0(205) + 2.6, 1.0, -0.2)
    FX.add(paper(0.5, R, 0.2), t0(206) + 1.3, 1.0)
    FX.add(paper(0.6, R, 0.2), t0(208) + 0.3, 1.0)
    FX.add(clunk(R, 160, 0.25, 0.3, False), 663.5, 1.0)                                        # he closes the book
    footsteps(step_times(663.8, 666.6, 1.8), kind="hall", vel=0.25)
    footsteps(step_times(t0(213) + 0.2, t1(213), 1.7), kind="concrete", vel=0.2)
    footsteps(step_times(t0(213) + 0.45, t1(213), 1.9), kind="concrete", vel=0.15, p=0.2)
    # the stars go out: a tiny glassy 'tink' for each
    for w, near in (("padam", 674.4), ("berikutnya", 676.4), ("berikutnya", 677.8)):
        FX.add(G.clink(R, 5200, 0.4, 0.5) * 0.15, wt(w, near) + 0.05, 1.0, 0.3)
    FX.add(whoosh(6.0, R, 3.5, 100, 2500, 0.6, 1.2), t0(216), 1.0)                            # up past the clouds
    # the case around the Earth: one long glass resonance
    FX.add(modal(6.0, [(330, 0.2, 2.5), (527, 0.15, 2.0), (881, 0.1, 1.5), (1473, 0.05, 1.0)], R) * 0.5, wt("kaca", 693.0), 1.0)
    # the giant eye opens (silence, then a deep wet pressure), the hand approaches
    FX.add(rumble(4.0, vel=0.5, f=45, att=2.5, rel=0.8), 694.2, 1.0)
    FX.add(creak_low(2.5, R, 0.35, 30, 45), 695.8, 1.0)
    FX.add(whoosh(4.4, R, 4.3, 40, 300, 0.9, 1.5), 697.3, 1.0)


def build():
    beds()
    events()
    # nothing after the last frame; hard silence in the white flash gap is kept in the mix
    save_stem("sfx", FX.x)
    save_stem("amb", AMB.x)


if __name__ == "__main__":
    import time
    t = time.time()
    build()
    print(f"sfx built in {time.time() - t:.0f}s, peak fx {np.abs(FX.x).max():.2f}, amb {np.abs(AMB.x).max():.2f}")
