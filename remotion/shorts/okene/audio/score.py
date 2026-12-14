# Sound for the Harrison Okene short: a tense synthesized score (underwater drones, storm ostinato, the two hand
# grabs, a rising rescue theme, a reflective close) ducked under the supplied ElevenLabs narration (voice unchanged),
# plus frame-synced SFX (regulator breaths, bubbles, wreck groans, storm, capsize, sinking, drips, clock, sonar,
# splashes, gulls). Uses the shared library shorts/lib (sound.py, dsp.py). Output: mix.wav (48 kHz, exact length),
# stems, cues.md. Mix: voice unchanged, music +3 dB, SFX -6 dB, master -14 LUFS / -1 dBTP.
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "..", "lib"))
from dsp import SR, ns, tt, dbg, lp, bp, hp, colored, smooth_noise, fades, curve, pan, st, place, make_ir, convolve_st, integrated, true_peak, norm_to, read_wav, write_wav, phase, TAU
import sound as S_
from sound import pad, pluck, bell, timp, stab, riser, boom, mtof, crowd, gull, plop, plink, swish, groan, crack, roar, whoosh, squelch, thud, glug
S_.set_seed(2013)
R = S_.R
FPS, TOTAL = 30, 2404
DUR = TOTAL / FPS; N = ns(DUR)
F = lambda f: f / FPS
cues = []
M = np.zeros((2, N)); X = np.zeros((2, N))
def mput(x, t, g=1.0, p=0.0): place(M, pan(x, p), t, g)
def sput(x, t, g=1.0, p=0.0, what=None):
    place(X, pan(x, p), t, g)
    if what: cues.append((t, what))
ch = {"Dm": [50, 53, 57], "Bb": [46, 50, 53], "F": [53, 57, 60], "C": [48, 52, 55], "Gm": [55, 58, 62], "A": [57, 61, 64], "D": [50, 54, 57],
      "Bm": [47, 50, 54], "G": [43, 47, 50], "Dsus": [50, 55, 57], "Ebm": [51, 54, 58]}
low = lambda c: [n - 12 for n in ch[c]]

# ---------------- music ----------------
# 0-10.2 the dark: low drone, heartbeat, eerie bells, riser into the grab (f213)
mput(pad(low("Dm") + [38], 10.4, 0.2, 2.0, 1.0, 700), 0.0)
for k in range(9): mput(timp(33, 0.5, 0.25), 0.6 + k * 0.85); mput(timp(33, 0.4, 0.16), 0.85 + k * 0.85)
for k, m in enumerate([81, 77, 84, 80]): mput(bell(m, 2.4, 0.05), 0.8 + k * 1.3, 1, 0.5 * (-1) ** k)
mput(riser(1.8, 0.3, 150, 1800), F(GRAB := 213) - 1.8)
mput(stab([38, 50, 53, 57], 1.4, 0.7), F(213)); mput(timp(38, 2.0, 1.0), F(213)); cues.append((F(213), "music: hit on the grab"))
mput(pad(ch["Ebm"], 2.0, 0.12, 0.1, 0.8, 2400), 8.8)  # "yang mengejutkan": a sour lift
# 10.2-14.4 the wreck: somber
mput(pad(low("Dm") + ch["Dm"], 4.6, 0.13, 1.0, 1.0, 1400), 10.2)
for k, m in enumerate([74, 72, 69, 65]): mput(bell(m, 2.2, 0.07), 10.6 + k * 0.95, 1, 0.2)
# 14.4-26.5 the storm: 120 bpm ostinato, the wave hit, the roll, the sinking glide
b = 0.5
for i, c in enumerate(["Dm", "Dm", "Bb", "C", "Dm", "Dm", "Gm", "A", "Dm", "Bb"]):
    tc = 14.5 + i * 4 * b * 0.6 * 2
    if tc > 23.3: break
    mput(pad(low(c) + ch[c], 2.5, 0.14, 0.05, 0.2, 2600), tc)
for k in range(int((23.3 - 14.6) / (b / 2))):
    tk = 14.6 + k * b / 2
    mput(timp(38 if k % 4 else 33, 0.3, 0.3 if k % 2 else 0.45), tk)
mput(stab([38, 50, 53, 57, 62], 1.3, 0.85), F(612)); mput(timp(33, 2.2, 1.0), F(612)); cues.append((F(612), "music: wave hit"))
cl = pad([50, 51, 56, 57], 2.4, 0.16, 0.4, 0.4, 3000); mput(cl, F(628))
sink = np.zeros(ns(3.4)); tt_ = tt(3.4)
for m in (38, 45, 50): sink += np.sin(phase(mtof(m) * (1 - 0.25 * tt_ / 3.4))) * 0.25
mput(lp(sink, 900) * curve(len(sink), [(0, 0), (0.3, 1), (3.4, 0)]), F(700))
# 26.5-31.2 trapped: fast pulse + tremolo
for k in range(int(4.6 / 0.214)): mput(fades(bp(R.standard_normal(ns(0.03)), 2000, 4200) * 0.2, 0.001, 0.02), 26.5 + k * 0.214, 1, 0.3 * (-1) ** k)
tr = pad([62, 65, 68], 4.5, 0.12, 0.6, 0.3, 3400) * (1 + 0.6 * np.sin(TAU * 12 * tt(4.5))); mput(tr, 26.6)
for k in range(5): mput(timp(33, 0.4, 0.4), 26.6 + k * 0.9)
# 31.2-36.4 the pocket: relief and awe
mput(pad(ch["F"] + [65], 5.3, 0.13, 0.6, 1.2, 2200), F(940)); mput(bell(77, 2.5, 0.08), F(955)); mput(bell(81, 2.5, 0.07), F(1005) + 0.2)
# 36.4-46.6 survival in the dark: low drone, slow heart, sparse notes; clock motif speeds up at "60 jam"
mput(pad(low("Dm") + [45], 8.3, 0.16, 1.5, 1.2, 600), 36.4)
for k in range(9): mput(timp(31, 0.6, 0.22), 36.8 + k * 1.05)
for k, m in enumerate([69, 65, 62, 64, 65]): mput(bell(m, 2.0, 0.05), 37.4 + k * 1.6, 1, -0.3)
for k in range(20): mput(pluck(81 if k % 2 else 76, 0.15, 0.08), F(1335) + 0.0 + sum(0.25 * 0.9 ** j for j in range(k)), 1, 0.3)
# 46.6-54.2 the divers: steady pulse, building
for i, c in enumerate(["Dm", "Bb", "Gm", "A"] * 2):
    tc = 46.6 + i * 0.95
    mput(pad(ch[c], 1.05, 0.08, 0.2, 0.3, 1800), tc)
    for k in range(2): mput(pluck(ch[c][0] - 12, 0.4, 0.18), tc + k * 0.475, 1, -0.2)
mput(pad(low("A") + ch["A"], 2.4, 0.14, 1.6, 0.2, 2400), 52.0)
# 54.2-59.2 the light, the grab (f1722)
mput(riser(3.0, 0.28, 200, 2600), F(1722) - 3.0)
mput(stab([38, 50, 54, 57], 1.4, 0.6), F(1722)); mput(timp(38, 1.8, 0.9), F(1722)); cues.append((F(1722), "music: hit on the second grab"))
mput(pad(ch["D"] + [62, 66], 2.2, 0.12, 0.3, 0.8, 2600), F(1722) + 0.2)
# 59.2-71.6 alive and rescued: warm D major theme
for i, c in enumerate(["D", "Bm", "G", "A", "D", "Bm", "G", "A", "D", "G", "A", "D"]):
    tc = 59.3 + i * 1.04
    if tc > 71.4: break
    mput(pad(low(c) + ch[c], 1.2, 0.09 + 0.004 * i, 0.15, 0.4, 2200), tc)
    for k in range(4): mput(pluck(ch[c][k % 3] + 12, 0.35, 0.1), tc + k * 0.26, 1, 0.3 * (-1) ** k)
for k, m in enumerate([74, 76, 78, 81, 78, 76, 74, 73, 74]): mput(bell(m, 1.4, 0.07), 64.6 + k * 0.78, 1, 0.2)
# 71.6-end: reflective, back to the dark, resolving to D major
mput(pad(ch["Dm"], 4.0, 0.08, 1.2, 1.0), 71.5)
for k, m in enumerate([74, 77, 81, 77, 74]): mput(bell(m + 12, 1.5, 0.06), 71.8 + k * 0.6, 1, 0.3 * np.sin(k))
mput(pad(ch["D"] + [62], DUR - 75.2, 0.1, 1.0, 1.8), 75.2); mput(bell(74, 3.5, 0.08), 78.0)
M = convolve_st(M, make_ir(2.4, 9)) * 0.4 + M

# ---------------- sfx ----------------
def under_bed(dur, amp=0.12):
    n = ns(dur); y = lp(colored(n, R, 2.0), 380) * (0.7 + 0.3 * smooth_noise(n, R, 0.4))
    return fades(y * amp, 0.8, 0.8)
def breath(amp=0.12):  # regulator: inhale hiss then exhale bubble burst
    y = np.zeros(ns(3.2)); hiss = bp(R.standard_normal(ns(1.0)), 1800, 6500) * np.sin(np.pi * np.linspace(0, 1, ns(1.0))) ** 2 * amp
    y[: len(hiss)] += hiss
    for k in range(14):
        p_ = plop(amp * (0.6 + 0.6 * R.random()), 700 + 900 * R.random(), 300 + 200 * R.random()); i = ns(1.4 + 0.9 * R.random())
        y[i: i + len(p_)] += p_[: len(y) - i]
    return y
def wind(dur, amp=0.2):
    n = ns(dur); y = bp(colored(n, R, 1.0), 300, 1600) * (0.5 + 0.5 * smooth_noise(n, R, 0.8))
    return fades(y * amp, 0.5, 0.6)
def splash(amp=0.4):
    y = fades(bp(R.standard_normal(ns(0.6)), 600, 5000) * np.exp(-np.arange(ns(0.6)) / ns(0.12)) * amp, 0.002, 0.1)
    for k in range(5): p_ = plop(amp * 0.5, 900, 400); i = ns(0.1 + 0.08 * k); y[i: i + len(p_)] += p_
    return y
def ping(amp=0.2): return fades(sum(np.sin(TAU * f * tt(2.5)) * np.exp(-tt(2.5) / 0.6) for f in (1840, 3680 * 1.01)) * amp, 0.002, 0.3)
def click(amp=0.3): return fades(hp(R.standard_normal(ns(0.02)), 3000) * amp, 0.0005, 0.01)

# underwater / inside: muffled bed everywhere except the storm surface and the deck
for a, b_ in [(0, 14.6), (23.2, 67.8), (71.4, DUR)]: sput(under_bed(b_ - a, 0.12), a)
for k in range(3): sput(breath(0.12), 0.3 + k * 3.1, 1, 0.1)
sput(thud(0.6), F(213), 1, 0, "sfx: the grab"); sput(whoosh(0.2), F(213) - 0.35)
for t0 in (10.6, 12.8, 37.0, 41.3, 50.5): sput(groan(1.6, 0.22, 52), t0, 1, -0.3, "sfx: wreck groans" if t0 == 10.6 else None)
# the storm
sput(wind(9.0, 0.22), 14.4, 1, 0, "sfx: storm wind"); sput(lp(colored(ns(9.0), R, 0.0), 6000) * 0.035, 14.4)
for k in range(5): sput(roar(1.8, 0.3), 14.8 + k * 1.6, 1, 0.4 * (-1) ** k)
sput(boom(0.9, 2.2), F(612), 1, 0, "sfx: rogue wave hits"); sput(roar(3.0, 0.55), F(600))
sput(groan(2.2, 0.35, 45), F(632), 1, 0.2, "sfx: hull groans as it rolls")
sput(splash(0.5), F(700), 1, 0, "sfx: goes under"); sput(boom(0.6, 2.5), F(712))
for k in range(10): sput(glug(0.2), F(712) + k * 0.3, 1, 0.3 * np.sin(k))
# trapped, the pocket, the dark
sput(roar(4.5, 0.3), 26.6, 1, 0, "sfx: rushing water")
for k in range(5): sput(bell(88, 0.6, 0.04), 26.8 + k * 0.9, 1, 0.5)
sput(splash(0.55), F(950), 1, 0, "sfx: surfaces in the air pocket")
for k in range(10): sput(plop(0.12, 1000, 500), 36.6 + k * 0.95, 1, -0.3 + 0.06 * k, "sfx: drips" if k == 0 else None)
for k in range(18): sput(click(0.18), F(1335) + sum(0.22 * 0.88 ** j for j in range(k)), 1, 0.2, "sfx: clock" if k == 0 else None)
# the divers
for k in range(2): sput(breath(0.1), 46.8 + k * 3.2, 1, -0.2)
for t0 in (46.9, 49.2, 51.6): sput(ping(0.16), t0, 1, 0.4, "sfx: sonar ping" if t0 == 46.9 else None)
sput(click(0.4), F(1625), 1, 0.1, "sfx: torch")
sput(thud(0.6), F(1722), 1, 0, "sfx: second grab"); sput(whoosh(0.2), F(1722) - 0.35)
sput(splash(0.45), F(1785), 1, -0.1, "sfx: diver surfaces"); sput(breath(0.1), 60.2, 1, -0.2)
for k in range(12): sput(glug(0.12), 64.5 + k * 0.27, 1, 0.3 * np.sin(k), "sfx: ascent bubbles" if k == 0 else None)
# the deck at sunset
sput(lp(colored(ns(4.0), R, 1.5), 500) * 0.08, 67.7); sput(crowd(3.8, 0.03), 67.8)
for k in range(3): sput(gull(0.06), 68.0 + k * 1.1, 1, 0.5 - 0.4 * k, "sfx: gulls" if k == 0 else None)
for k in range(6): sput(plop(0.08, 600, 300), 72 + k * 1.2, 1, 0.3 * (-1) ** k)
X = X + convolve_st(X, make_ir(1.2, 5)) * 0.2

# ---------------- mix ----------------
v, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav")); assert sr == SR
v = st(v[0] if v.shape[0] == 1 else v)
V = np.zeros((2, N)); V[:, : min(N, v.shape[1])] = v[:, :N]
words = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
key = np.zeros(N)
for w in words: key[ns(max(0, w["start"] - 0.06)): ns(w["end"] + 0.3)] = 1
key = np.convolve(key, np.ones(ns(0.08)) / ns(0.08), "same")
M = norm_to(M, -25.0, "integrated") * dbg(+3.0) * dbg(-3.0 * key)
X = norm_to(X, -9.0, "momentary") * dbg(-6.0)
mix = V + M + X
mix = norm_to(mix, -14.0, "integrated")
if true_peak(mix) > -1.0: lim = dbg(-1.2); mix = np.tanh(mix / lim) * lim
mix[:, ns(DUR - 0.3):] *= np.linspace(1, 0, N - ns(DUR - 0.3))
write_wav(os.path.join(HERE, "mix.wav"), mix)
for name, x in (("voice", V), ("music", M), ("sfx", X)): write_wav(os.path.join(HERE, f"stem_{name}.wav"), x)
with open(os.path.join(HERE, "cues.md"), "w") as fo:
    fo.write(f"# cues\n\nmix {mix.shape[1] / SR:.3f} s, {integrated(mix):.1f} LUFS, TP {true_peak(mix):.1f} dBTP\n\n")
    for t, w in sorted(cues): fo.write(f"- {t:6.2f} s (f{round(t * FPS)}): {w}\n")
for a, b_ in [(0, 10), (14.4, 23.3), (36.4, 46.6), (59.3, 71.6)]:
    sl = slice(ns(a), ns(b_)); print(f"{a:5.1f}-{b_:5.1f}s voice {integrated(V[:, sl]):6.1f} music {integrated(M[:, sl]):6.1f} sfx {integrated(X[:, sl]):6.1f}")
print(f"mix {mix.shape[1] / SR:.3f}s  I {integrated(mix):.1f} LUFS  TP {true_peak(mix):.1f} dBTP  cues {len(cues)}")
