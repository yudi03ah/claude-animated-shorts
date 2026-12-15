# Final mix: the narration master (gain only, never time-stretched) + score (with hall reverb) + ambience + SFX.
# Beds are calibrated against the voice, ducked under every spoken word (keys = voice/words.json), then ridden by
# a loudness sidechain so the bed stays >= 9 LU under the voice's integrated level while a word is spoken.
# Master to -16 LUFS, true peak <= -1 dBTP (4x-oversampled look-ahead limiter, chunked to keep memory low),
# exactly 701.6 s at 48 kHz stereo -> out/mix.wav (+ 16-bit stems).
import os
import gc
import numpy as np
from scipy import signal, ndimage
from common import SR, N, DUR, ns, dbg, make_ir, write_wav, integrated, true_peak, load_voice, load_stem, speech_spans, OUT
from dsp import kfilt, hp, shelf

TARGET = -16.0
CEIL = -1.2
# each bed's typical level relative to the voice's integrated loudness: music/amb by their median short-term level
# (after a slow leveler that halves the cue-to-cue swings), SFX by the 90th percentile of their active moments
REL = {"music": -11.5, "amb": -21.0, "sfx": -9.0}
PCT = {"music": 50, "amb": 50, "sfx": 90}
DUCK = {"music": -3.0, "amb": -3.0, "sfx": -1.0}       # extra dip while a word is spoken
UNDER = 6.0                                              # bed momentary loudness <= voice integrated - 6 LU while speaking
OVER = 2.0                                               # .. and <= voice integrated + 2 LU in the gaps
CTRL = 100                                               # control rate (Hz)


def log(*a):
    print(*a, flush=True)


def reverb(x, rt, seed, wet, pre=0.02, hf=1.2):
    ir = make_ir(rt, seed, pre=pre, hf=hf).astype(np.float32)
    return np.stack([signal.oaconvolve(x[c], ir[c])[: x.shape[1]].astype(np.float32) * wet for c in range(2)])


def env_follow(target, att, rel):
    ka, kr = 1 - np.exp(-1 / (att * CTRL)), 1 - np.exp(-1 / (rel * CTRL))
    out = np.zeros_like(target)
    e = 0.0
    for i, x in enumerate(target):
        e += (x - e) * (ka if x > e else kr)
        out[i] = e
    return out


def speaking_mask(spans, pre, post):
    m = np.zeros(int(DUR * CTRL) + 2)
    for s, e in spans:
        m[max(0, int((s - pre) * CTRL)): int((e + post) * CTRL)] = 1.0
    return m


def momentary(x, win=0.4):
    """K-weighted momentary loudness (LUFS) of a stereo signal at CTRL rate (channel by channel, float64 only per channel)"""
    p = np.zeros(x.shape[1])
    for c in range(x.shape[0]):
        p += kfilt(x[c].astype(np.float64)) ** 2
    cs = np.concatenate([[0.0], np.cumsum(p)])
    del p
    hop = SR // CTRL
    w = ns(win)
    idx = np.arange(0, int(DUR * CTRL) + 2) * hop
    a = np.clip(idx - w // 2, 0, x.shape[1])
    b = np.clip(idx + w // 2, 0, x.shape[1])
    m = (cs[b] - cs[a]) / np.maximum(b - a, 1)
    return -0.691 + 10 * np.log10(m + 1e-20)


def leveler(x, k=0.5, win=3.0, maxup=9.0, maxdown=8.0, floor=34.0):
    """slow leveler: pull each stretch's short-term loudness halfway to the stem's median (silences untouched)"""
    S = momentary(x, win)
    act = S > S.max() - 60
    med = np.median(S[act])
    g = np.clip((med - S) * k, -maxdown, maxup)
    g[S < med - floor] = 0.0
    g = env_follow(g, 0.8, 0.8)
    return x * to_audio(g)[None, :], med


def to_audio(curve_db):
    t = np.arange(len(curve_db)) / CTRL
    return np.interp(np.arange(N) / SR, t, 10 ** (curve_db / 20)).astype(np.float32)


def limiter(x, ceil_db=CEIL, look=0.003, rel=0.08, chunk=30.0):
    """4x-oversampled peak detection (chunked), look-ahead min filter, one-pole release, centred smoothing"""
    c = dbg(ceil_db)
    n = x.shape[1]
    pk = np.zeros(n, np.float32)
    m = 256
    step = ns(chunk)
    for a in range(0, n, step):
        b = min(n, a + step)
        a0, b0 = max(0, a - m), min(n, b + m)
        up = np.abs(signal.resample_poly(x[:, a0:b0].astype(np.float64), 4, 1, axis=-1)).max(0)
        L = b0 - a0
        up = np.pad(up, (0, max(0, 4 * L - len(up))))[: 4 * L].reshape(L, 4).max(1)
        pk[a:b] = up[a - a0: a - a0 + (b - a)]
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12)).astype(np.float32)
    del pk
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg), np.float32)
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0).astype(np.float32)
    return x * g3[None, :], g3


def main():
    v = load_voice()
    V = np.stack([v, v])
    Iv = integrated(V)
    log(f"voice integrated {Iv:.2f} LUFS (dual mono)")
    spans = speech_spans()
    talk = speaking_mask(spans, 0.05, 0.12)
    md, mw = load_stem("music_dry"), load_stem("music_wet")
    music = md + reverb(md, 2.4, 11, 0.22) + reverb(mw, 3.6, 12, 0.55) + 0.35 * mw
    del md, mw
    gc.collect()
    sfx = load_stem("sfx")
    sfx += reverb(sfx, 1.4, 13, 0.12)
    beds = {"music": music, "amb": load_stem("amb"), "sfx": sfx}
    # tame the sub: the drones and booms sit below the K-weighting's reach and would eat the headroom
    for k, (f_hp, f_sh, g_sh) in {"music": (32, 90, -7.0), "amb": (40, 90, -4.0), "sfx": (28, 70, -2.0)}.items():
        beds[k] = shelf(hp(beds[k].astype(np.float64), f_hp, 2), f_sh, g_sh, "low").astype(np.float32)
    for k in ("music", "amb"):
        beds[k], med = leveler(beds[k])
        log(f"{k}: leveled around {med:.1f} LUFS short-term")
    for k in beds:
        S = momentary(beds[k], 3.0 if k != "sfx" else 0.4)
        act = S > S.max() - 50
        Ib = np.percentile(S[act], PCT[k])
        g = Iv + REL[k] - Ib
        d = env_follow(speaking_mask(spans, 0.08, 0.15), 0.06, 0.6) * DUCK[k]
        beds[k] *= (to_audio(d) * np.float32(dbg(g)))[None, :]
        log(f"{k}: p{PCT[k]} {Ib:.2f} -> gain {g:+.2f} dB, duck {DUCK[k]} dB")
    bed = beds["music"] + beds["amb"] + beds["sfx"]
    # sidechain ride: never louder than the voice level minus UNDER while speaking, or above it + OVER in the gaps
    Lb = momentary(bed)
    limit = np.where(talk[: len(Lb)] > 0, Iv - UNDER, Iv + OVER)
    gr = np.minimum(0.0, limit - Lb)
    gr = -env_follow(-gr, 0.03, 0.45)
    gr = ndimage.minimum_filter1d(gr, 9, origin=-4)             # start each ride 40 ms early
    log(f"ride: {np.mean(gr < -1):.1%} of the time > 1 dB, {np.mean(gr < -4):.1%} > 4 dB, max {gr.min():.1f} dB")
    gcurve = to_audio(gr)
    for k in beds:
        beds[k] *= gcurve[None, :]
    bed *= gcurve[None, :]
    mix = V + bed
    del bed
    gc.collect()
    Im = integrated(mix)
    g = TARGET - Im
    mix *= np.float32(dbg(g))
    log(f"mix integrated {Im:.2f} -> master gain {g:+.2f} dB")
    mix, lg = limiter(mix)
    log(f"limiter: max GR {20 * np.log10(max(lg.min(), 1e-9)):.2f} dB, {np.mean(lg < 0.99):.3%} of samples reduced")
    log(f"final: integrated {integrated(mix):.2f} LUFS, true peak {true_peak(mix[:, : ns(120)]):.2f} dBTP (first 2 min), "
        f"{mix.shape[1] / SR:.3f} s")
    write_wav(os.path.join(OUT, "mix.wav"), mix, 24)
    for k in beds:
        write_wav(os.path.join(OUT, f"stem_{k}.wav"), beds[k] * dbg(g), 16)
    np.save(os.path.join(OUT, "ride_db.npy"), gr.astype(np.float32))


if __name__ == "__main__":
    main()
