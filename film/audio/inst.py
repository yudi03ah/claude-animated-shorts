# Own instruments for the film score (numpy only): wavetable string ensemble, modal piano, formant choir, glass
# harmonica, drones, sub booms, braams, risers, reverse swells, low drums. The template's modal mallets (music box,
# celesta-like glock, vibes, timpani, cymbal, pluck) are reused from templates/audio/instruments.py.
import numpy as np
from common import SR, TAU, ns, tt, rng, lp, hp, bp, reson, peq, colored, smooth_noise, ramp, fades, pan, modal, phase
import instruments as TI  # noqa: E402  (template mallets: musicbox, glock, vibes, timpani, cymbal, pluck, triangle)


def m2f(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def nm(s):
    """'C#4' / 'Bb3' / 'D5' -> midi"""
    k = NOTE[s[0]]
    i = 1
    while i < len(s) and s[i] in "#b":
        k += 1 if s[i] == "#" else -1
        i += 1
    return k + 12 * (int(s[i:]) + 1)


def chord(names):
    return [nm(x) for x in names.split()]


# ---------------------------------------------------------------- wavetable oscillator
_TBL = {}
TL = 4096


def table(kind, nh):
    key = (kind, nh)
    if key not in _TBL:
        ph = np.arange(TL) / TL * TAU
        y = np.zeros(TL)
        for k in range(1, nh + 1):
            if kind == "saw":
                a = 1.0 / k
            elif kind == "sq":
                a = 1.0 / k if k % 2 else 0.0
            elif kind == "tri":
                a = ((-1) ** ((k - 1) // 2)) / k ** 2 if k % 2 else 0.0
            else:  # "soft": saw with a steep roll-off (warm strings)
                a = 1.0 / k ** 1.6
            y += a * np.sin(k * ph)
        y /= np.abs(y).max()
        _TBL[key] = np.append(y, y[0]).astype(np.float32)
    return _TBL[key]


def osc(freq, n, kind="saw", ph0=0.0, fmax=None):
    f = np.broadcast_to(np.asarray(freq, np.float64), (n,))
    top = fmax or float(np.max(f))
    nh = int(max(1, min(80, 15000.0 / max(top, 20.0))))
    T = table(kind, nh)
    ph = (np.cumsum(f) / SR + ph0) % 1.0 * TL
    i = ph.astype(np.int64)
    fr = (ph - i).astype(np.float32)
    return T[i] * (1 - fr) + T[i + 1] * fr


def adsr(n, att, rel, dur_n=None, curve=1.0):
    e = np.ones(n, np.float32)
    a = min(n, max(1, ns(att)))
    e[:a] = ramp(a) ** curve
    d = n if dur_n is None else min(n, dur_n)
    r = n - d
    if r > 0:
        e[d:] *= ramp(r)[::-1]
    return e


# ---------------------------------------------------------------- strings (ensemble)
def strings(notes, dur, vel=0.5, att=1.2, rel=1.6, bright=2600.0, r=None, voices=3, detune=9.0, vib=0.0018, width=0.8,
            kind="saw", trem=0.0):
    """sustained string section: detuned wavetable saws per note with drifting pitch and delayed vibrato -> stereo"""
    r = r or rng(1)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    L = np.zeros(n, np.float32)
    R = np.zeros(n, np.float32)
    vib_env = np.clip((t - 0.4) / 1.2, 0, 1)
    for m in notes:
        f = m2f(m) if m < 200 else m
        for v in range(voices):
            dc = (v - (voices - 1) / 2) * detune / max(1, voices - 1) * 2
            drift = smooth_noise(n, r, 0.3) * 3.0
            vr = r.uniform(4.6, 5.6)
            cents = dc + drift + 1200 * np.log2(1 + vib * vib_env * np.sin(TAU * vr * t + r.uniform(0, TAU)))
            y = osc(f * 2 ** (cents / 1200), n, kind, r.uniform())
            p = ((v / max(1, voices - 1)) * 2 - 1) * width if voices > 1 else 0.0
            th = (p + 1) * np.pi / 4
            L += y * np.cos(th)
            R += y * np.sin(th)
    out = np.stack([L, R])
    out = lp(out, bright, 2)
    out = hp(out, 55, 2)
    if trem:
        out *= (1 - trem * (0.5 + 0.5 * np.sin(TAU * 9.5 * t)))[None, :]
    e = adsr(n, att, rel, ns(dur), 1.4)
    return (out * e[None, :] * vel / np.sqrt(len(notes) * voices)).astype(np.float32)


def tremolo_strings(notes, dur, vel=0.4, rate=11.0, att=0.6, rel=0.8, bright=3500.0, r=None):
    """bowed tremolo (fast re-articulation) for suspense"""
    r = r or rng(2)
    y = strings(notes, dur, vel, att, rel, bright, r, voices=3, detune=7, vib=0.0)
    n = y.shape[1]
    t = np.arange(n) / SR
    jit = smooth_noise(n, r, 2.0) * 0.08
    g = 0.55 + 0.45 * np.abs(np.sin(np.pi * rate * t * (1 + jit))) ** 0.6
    return (y * g[None, :]).astype(np.float32)


def cello(m, dur, vel=0.5, att=0.35, rel=0.9, r=None, bright=1500.0):
    """solo low string line note (one bowed voice + a quiet double, expressive swell)"""
    r = r or rng(3)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    f = m2f(m)
    vib = 1 + 0.0035 * np.clip((t - 0.25) / 0.6, 0, 1) * np.sin(TAU * 5.2 * t + r.uniform(0, TAU))
    y = osc(f * vib, n, "saw", r.uniform()) + 0.5 * osc(f * 1.0021 * vib, n, "saw", r.uniform())
    bow = 1 + 0.25 * np.sin(np.pi * np.clip(t / max(dur, 0.1), 0, 1))
    y = lp(y * bow, bright, 2)
    y = peq(y, 250, 3, 1.2)
    y += lp(r.standard_normal(n), 2500) * 0.012 * np.exp(-t / 0.08)
    e = adsr(n, att, rel, ns(dur), 1.6)
    return (y * e * vel * 0.6).astype(np.float32)


# ---------------------------------------------------------------- piano (modal)
def piano(m, vel=0.6, dur=4.0, hold=None, r=None):
    """modal piano note: 3 unison strings with stretch-tuned partials, prompt + aftersound decay, hammer knock"""
    r = r or rng(m)
    f = m2f(m)
    t = tt(dur)
    n = len(t)
    B = 0.00012 * (f / 261.6) ** 1.2 + 0.00003
    K = int(max(3, min(16, 7000 / f)))
    tau0 = 4.5 * (261.6 / f) ** 0.62
    y = np.zeros(n)
    bright = 0.45 + 0.55 * vel
    for k in range(1, K + 1):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > 16000:
            break
        ak = (1 / k ** 1.05) * np.exp(-(k - 1) * (0.42 - 0.3 * bright)) * abs(np.sin(np.pi * k * 0.12)) * 2.2
        tk = tau0 / (1 + 0.35 * (k - 1) ** 1.15)
        for s, dcent in enumerate((-0.9, 0.0, 1.1)):
            fs = fk * 2 ** (dcent / 1200)
            prompt = np.exp(-t / (tk * 0.22))
            after = np.exp(-t / tk)
            env = 0.62 * prompt + 0.38 * after
            y += ak * env * np.sin(TAU * fs * t + r.uniform(0, TAU)) / 3
    knock = lp(r.standard_normal(n), 1200 + 1800 * vel, 2) * np.exp(-t / 0.006) * 0.12 * vel
    y = (y + knock) * (1 - np.exp(-t / 0.0012))
    if hold is not None and hold < dur:
        k0 = ns(hold)
        y[k0:] *= np.exp(-np.arange(n - k0) / SR / 0.16)
    y = peq(y, 180, 2.0, 0.8)
    return fades(y * vel * (0.55 + 0.45 * vel), 0.0005, 0.08).astype(np.float32)


# ---------------------------------------------------------------- choir
FORMANTS = {"a": [(730, 1.0, 9), (1090, 0.55, 10), (2440, 0.22, 12), (3400, 0.08, 14)],
            "o": [(500, 1.0, 9), (850, 0.45, 10), (2600, 0.12, 12), (3300, 0.05, 14)],
            "u": [(320, 1.0, 8), (760, 0.3, 9), (2500, 0.06, 12)],
            "e": [(480, 1.0, 9), (1900, 0.4, 12), (2600, 0.18, 12), (3400, 0.06, 14)]}


def choir(notes, dur, vel=0.4, vowel="a", att=1.6, rel=2.0, r=None, voices=4, breath=0.04):
    """ensemble 'aah': detuned saws with vibrato and jitter through a formant bank -> stereo"""
    r = r or rng(4)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    L = np.zeros(n, np.float32)
    R = np.zeros(n, np.float32)
    for m in notes:
        f = m2f(m)
        for v in range(voices):
            cents = (v - (voices - 1) / 2) * 6 + smooth_noise(n, r, 0.6) * 5
            vibr = 0.004 * np.sin(TAU * r.uniform(4.8, 5.8) * t + r.uniform(0, TAU)) * np.clip((t - 0.3), 0, 1)
            y = osc(f * 2 ** (cents / 1200) * (1 + vibr), n, "saw", r.uniform())
            y = y + breath * r.standard_normal(n).astype(np.float32)
            p = ((v / max(1, voices - 1)) * 2 - 1) * 0.85
            th = (p + 1) * np.pi / 4
            L += y * np.cos(th)
            R += y * np.sin(th)
    x = np.stack([L, R]).astype(np.float64)
    y = np.zeros_like(x)
    for fc, g, q in FORMANTS[vowel]:
        y += g * reson(x, fc, q)
    y = hp(y, 120, 2)
    e = adsr(n, att, rel, ns(dur), 1.5)
    out = y * e[None, :] * vel / np.sqrt(len(notes) * voices)
    return (out * 2.5).astype(np.float32)


# ---------------------------------------------------------------- glass harmonica / crystal pad
def glass(notes, dur, vel=0.3, att=0.8, rel=2.5, r=None, beat=0.6):
    """pure tones with a slow beating twin and a little 3rd partial: the 'glass case' colour"""
    r = r or rng(5)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for i, m in enumerate(notes):
        f = m2f(m)
        y = np.sin(TAU * f * t + r.uniform(0, TAU)) + np.sin(TAU * (f + beat * (0.7 + 0.6 * r.uniform())) * t)
        y += 0.12 * np.sin(TAU * 3 * f * t) + 0.05 * np.sin(TAU * 2 * f * t)
        y *= 1 + 0.15 * smooth_noise(n, r, 0.8)
        out += pan(y, (i / max(1, len(notes) - 1)) * 1.2 - 0.6 if len(notes) > 1 else 0.0)
    e = adsr(n, att, rel, ns(dur), 1.2)
    return (out * e[None, :] * vel / (2 * np.sqrt(len(notes)))).astype(np.float32)


# ---------------------------------------------------------------- drones, booms, braams, risers
def drone(m, dur, vel=0.4, att=3.0, rel=3.0, r=None, grit=0.2, move=0.5):
    """dark sustained bed: sine + octave + fifth partials, a slowly moving filtered saw and band noise"""
    r = r or rng(6)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    f = m2f(m)
    y = np.sin(TAU * f * t) + 0.45 * np.sin(TAU * 2 * f * t + 1.0) + 0.18 * np.sin(TAU * 3.003 * f * t)
    s = osc(f * (1 + 0.002 * smooth_noise(n, r, 0.2)), n, "saw", r.uniform())
    cut = 180 + 500 * move * (0.5 + 0.5 * smooth_noise(n, r, 0.08))
    s_f = np.zeros(n)
    blk = ns(0.05)
    for a in range(0, n, blk):  # piecewise filter cutoff (cheap time-varying LP)
        s_f[a:a + blk] = lp(s[max(0, a - 2048):a + blk], float(cut[a]), 2)[-len(s[a:a + blk]):]
    nz = bp(r.standard_normal(n), f * 3, f * 9, 1) * (0.5 + 0.5 * smooth_noise(n, r, 0.3))
    y = 0.7 * y + grit * 1.2 * s_f + grit * 0.4 * nz
    e = adsr(n, att, rel, ns(dur), 1.3)
    st_ = np.stack([y, np.roll(y, ns(0.011))])
    return (st_ * e[None, :] * vel * 0.5).astype(np.float32)


def boom(vel=1.0, f0=62.0, f1=28.0, dur=3.0, r=None, noise=0.6):
    """cinematic sub hit: falling sine, body thump, air burst"""
    r = r or rng(7)
    t = tt(dur)
    f = f1 + (f0 - f1) * np.exp(-t / 0.18)
    y = np.sin(phase(f)) * np.exp(-t / (dur * 0.33))
    y += lp(r.standard_normal(len(t)), 220, 2) * np.exp(-t / 0.05) * noise
    y += bp(r.standard_normal(len(t)), 300, 3000, 1) * np.exp(-t / 0.025) * noise * 0.3
    y = np.tanh(1.6 * y) / np.tanh(1.6)
    return fades(y * vel, 0.0008, 0.2).astype(np.float32)


def braam(m, dur=3.0, vel=0.8, r=None, open_t=0.25):
    """big low brass-like blast: stacked detuned saws (root, octave, fifth) through an opening/closing low-pass"""
    r = r or rng(8)
    n = ns(dur)
    t = np.arange(n) / SR
    f = m2f(m)
    y = np.zeros(n)
    for mul, g in ((1.0, 1.0), (2.0, 0.6), (1.5, 0.35), (0.5, 0.7)):
        for dc in (-8, 0, 8):
            y += g * osc(f * mul * 2 ** (dc / 1200), n, "saw", r.uniform())
    cut = 220 + 1900 * (np.clip(t / open_t, 0, 1) ** 0.7) * np.exp(-np.maximum(t - open_t, 0) / (dur * 0.35))
    out = np.zeros(n)
    blk = ns(0.02)
    for a in range(0, n, blk):
        seg = y[max(0, a - 4096):a + blk]
        out[a:a + blk] = lp(seg, float(cut[a]), 2)[-len(y[a:a + blk]):]
    out = np.tanh(out * 0.35) * 1.4
    e = adsr(n, 0.03, dur * 0.45, ns(dur * 0.55), 1.0)
    return (pan(out * e * vel * 0.4, 0.0) * np.array([[1.0], [0.97]])).astype(np.float32)


def riser(dur, vel=0.6, f0=300.0, f1=6000.0, r=None, tone=True):
    """noise sweep up + rising tone cluster, ends at full level (place it to end on the hit)"""
    r = r or rng(9)
    n = ns(dur)
    t = np.arange(n) / SR
    u = t / dur
    fc = f0 * (f1 / f0) ** (u ** 1.5)
    nz = r.standard_normal(n)
    out = np.zeros(n)
    blk = ns(0.02)
    for a in range(0, n, blk):
        c = float(fc[a])
        out[a:a + blk] = bp(nz[max(0, a - 4096):a + blk], c * 0.7, min(c * 1.4, 20000), 1)[-len(nz[a:a + blk]):]
    y = out * (u ** 2.2)
    if tone:
        for k, m in enumerate((0, 7, 12)):
            fr = 110 * 2 ** (m / 12) * 2 ** (2.0 * u ** 1.4)
            y += 0.18 * np.sin(phase(fr)) * u ** 2
    return (np.stack([y, np.roll(y, ns(0.007))]) * vel * 0.7).astype(np.float32)


def rev_swell(dur=2.0, vel=0.6, r=None):
    """reversed cymbal (template cymbal) swelling into a downbeat"""
    r = r or rng(10)
    c = TI.cymbal(1.0, r, dur=dur + 0.4)[: ns(dur)][::-1]
    c = lp(c, 9000, 1)
    return (np.stack([c, np.roll(c, ns(0.004))]) * vel * 0.8).astype(np.float32)


def drum(vel=0.8, f=72.0, r=None, dur=1.2, skin=0.4):
    """low ensemble drum (taiko-ish): pitched body with quick drop + skin noise"""
    r = r or rng(11)
    t = tt(dur)
    fr = f * (1 + 0.6 * np.exp(-t / 0.03))
    y = np.sin(phase(fr)) * np.exp(-t / (0.25 + 0.15 * vel))
    y += 0.35 * np.sin(phase(fr * 1.58)) * np.exp(-t / 0.12)
    y += bp(r.standard_normal(len(t)), 200, 2500, 1) * np.exp(-t / 0.02) * skin
    return fades(np.tanh(1.3 * y) * vel, 0.0005, 0.08).astype(np.float32)


def tick(vel=0.5, r=None, f=3200.0):
    """dry clock-like tick (music pulse)"""
    r = r or rng(12)
    t = tt(0.06)
    y = bp(r.standard_normal(len(t)), f * 0.7, f * 1.5, 2) * np.exp(-t / 0.006)
    y += 0.4 * np.sin(TAU * f * 0.5 * t) * np.exp(-t / 0.01)
    return (y * vel).astype(np.float32)


def heartbeat(vel=0.7, r=None):
    """lub-dub: two muffled low thumps"""
    r = r or rng(13)
    t = tt(0.9)
    def th(a, f):
        return a * np.sin(TAU * f * t * (1 + 0.4 * np.exp(-t / 0.02))) * np.exp(-t / 0.07) * (1 - np.exp(-t / 0.004))
    y = th(1.0, 52)
    k = ns(0.27)
    y[k:] += th(0.7, 48)[: len(t) - k]
    return lp(y * vel, 160, 2).astype(np.float32)


def celesta(m, vel=0.5, r=None, dur=2.4):
    """celesta / glock blend for the wonder figures (template glock + a softer sine body)"""
    f = m2f(m)
    y = TI.glock(f, vel * 0.7, r, dur) + modal(dur, [(f, 0.5 * vel, 1.1), (2 * f, 0.12 * vel, 0.4)], r)
    return y.astype(np.float32)


def music_box(m, vel=0.5, r=None, dur=2.0, wobble=0.0):
    y = TI.musicbox(m2f(m) * (1 + wobble), vel, r, dur)
    return y.astype(np.float32)


def harp(m, vel=0.5, r=None, dur=2.2):
    return TI.pluck(m2f(m), vel, r, dur, bright=0.35, pos=0.3).astype(np.float32)


def pizz(m, vel=0.5, r=None):
    return TI.pluck(m2f(m), vel, r, 0.6, bright=0.2, pos=0.12).astype(np.float32)
