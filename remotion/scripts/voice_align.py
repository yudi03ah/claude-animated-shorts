# Word timings for a TTS narration without a speech-to-text model: detects the pauses in the audio, aligns them to the
# punctuation of the known text with a DP (phrase length ~ syllable count), spreads each phrase's words by syllables,
# snaps word starts to energy onsets, then rebuilds the voice with capped pauses. Writes voice.wav + words.json.
# Usage: python scripts/voice_align.py <raw.wav> <narration.txt> <outdir> [--tempo 1.05] [--lead 0.25] [--tail 1.4]
#        [--cap-comma 0.30] [--cap-stop 0.42] [--cap-para 0.55]
import json, re, subprocess, sys, wave
import numpy as np

args = sys.argv[1:]
raw, txt, out = args[0], args[1], args[2]
opt = {k: float(v) for k, v in zip(args[3::2], args[4::2])}
tempo, lead, tail = opt.get("--tempo", 1.0), opt.get("--lead", 0.25), opt.get("--tail", 1.4)
caps = {",": opt.get("--cap-comma", 0.30), ".": opt.get("--cap-stop", 0.42), "P": opt.get("--cap-para", 0.55)}
SR = 48000

tmp = out + "/_tempo.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-ac", "1", "-ar", str(SR), "-af", f"atempo={tempo}", tmp], check=True)
w = wave.open(tmp); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
HOP = SR // 100
e = np.sqrt(np.convolve(x ** 2, np.ones(HOP) / HOP, "same")[::HOP] + 1e-12)
db = 20 * np.log10(e)
sil = db < db.max() - 38
# pauses (silent spans >= 0.15 s) inside the speech
idx = np.where(~sil)[0]; first, last = idx[0], idx[-1]
gaps, i = [], first
while i <= last:
    if sil[i]:
        j = i
        while sil[j]: j += 1
        if j - i >= 15: gaps.append((i / 100, j / 100))
        i = j
    else: i += 1
t0, t1 = first / 100, (last + 1) / 100

# text -> words with the boundary kind after each word: P paragraph, . stop, , comma, "" none
paras = [p.strip() for p in open(txt, encoding="utf-8").read().split("\n\n") if p.strip()]
W = []  # (word, kind_after)
for p in paras:
    ws = p.split()
    for k, wd in enumerate(ws):
        kind = "P" if k == len(ws) - 1 else ("." if wd[-1] in ".!?" else ("," if wd[-1] == "," else ""))
        W.append((wd, kind))
syl = lambda wd: max(1, len(re.findall(r"[aiueo]+", wd.lower())))
cs = np.cumsum([syl(wd) for wd, _ in W])  # syllables up to and including word k
# speech-time coordinate (pauses removed)
def stime(t):
    return t - t0 - sum(min(b, t) - a for a, b in gaps if a < t)
rate = stime(t1) / cs[-1]
# segment DP: chain of pauses mapped to word boundaries; each segment's speech duration ~ its syllables
PRI = {"P": 0.0, ".": 0.3, ",": 0.8, "": 5.0}
MISS = {"P": 4.0, ".": 2.0, ",": 0.3, "": 0.0}
NOISE = 2.5
G, N = len(gaps), len(W)
syls = [syl(wd) for wd, _ in W]
gs = [stime(a) for a, _ in gaps] + [stime(t1)]      # speech-time at pause start (and the end)
ge = [0.0] + [stime(b) for _, b in gaps]            # speech-time at the end of the previous pause (0 = start)
def seg_cost(k0, k1, d):  # words k0..k1 spoken in speech-time d
    S = sum(syls[k0:k1 + 1]) * rate
    return (d - S) ** 2 / (0.12 * S + 0.05) + sum(MISS[W[j][1]] for j in range(k0, k1))
INF = 1e18
# state (g, k): pause g (0-based) mapped after word k; start state (-1, -1)
best = {(-1, -1): (0.0, None)}
for g in range(G + 1):  # g == G is the virtual end (after the last word)
    for k in ([N - 1] if g == G else range(N - 1)):
        if g < G and W[k][1] == "" and False: pass
        cand = (INF, None)
        for (g0, k0), (c0, _) in list(best.items()):
            if g0 >= g or k0 >= k or g - g0 - 1 > 3 or k - k0 > 40: continue
            d = gs[g] - ge[g0 + 1] - sum(0 for _ in ())  # speech-time between the pauses
            c = c0 + seg_cost(k0 + 1, k, d) + NOISE * (g - g0 - 1) + (PRI[W[k][1]] if g < G else 0)
            if c < cand[0]: cand = (c, (g0, k0))
        if cand[0] < INF: best[(g, k)] = cand
state, mapping = (G, N - 1), {}
while state != (-1, -1):
    g, k = state
    if g < G: mapping[k] = g
    state = best[state][1]
# rebuild: phrases = word spans between mapped pauses; words spread by syllables inside each phrase
bounds = sorted(mapping.items())  # (word index k, gap index)
spans, prev_k, prev_t = [], -1, t0
for k, g in bounds + [(len(W) - 1, None)]:
    end_t = gaps[g][0] if g is not None else t1
    spans.append((prev_k + 1, k, prev_t, end_t, g)); prev_k = k
    if g is not None: prev_t = gaps[g][1]
segs, words, t = [np.zeros(int(lead * SR), np.float32)], [], lead
for (wa, wb, a, b, g) in spans:
    a0, b0 = max(0, int((a - 0.03) * SR)), min(len(x), int((b + 0.05) * SR))
    seg = x[a0:b0].copy(); f1, f2 = int(0.01 * SR), int(0.02 * SR)
    seg[:f1] *= np.linspace(0, 1, f1); seg[-f2:] *= np.linspace(1, 0, f2)
    off = t - a0 / SR
    # inner pauses (noise-mapped) keep their real time; spread words over speech-time inside the span
    sa, sb = stime(a), stime(b)
    def real(st):  # inverse of stime inside [a, b]
        lo, hi = a, b
        for _ in range(30):
            m = (lo + hi) / 2
            lo, hi = (m, hi) if stime(m) < st else (lo, m)
        return lo
    tot = sum(syl(W[j][0]) for j in range(wa, wb + 1)); acc = 0
    for j in range(wa, wb + 1):
        st = real(sa + (sb - sa) * acc / tot); acc += syl(W[j][0]); en = real(sa + (sb - sa) * acc / tot)
        words.append({"word": W[j][0].strip(",.!?"), "start": round(st + off, 3), "end": round(en + off, 3)})
    segs.append(seg); t += len(seg) / SR
    if g is not None:
        pause = min(max(gaps[g][1] - gaps[g][0] - 0.08, 0.06), caps[W[wb][1] or ","])
        segs.append(np.zeros(int(pause * SR), np.float32)); t += pause
segs.append(np.zeros(int(tail * SR), np.float32))
y = np.concatenate(segs)
y = (y * 32767).clip(-32768, 32767).astype(np.int16)
o = wave.open(out + "/voice.wav", "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(y.tobytes()); o.close()
json.dump(words, open(out + "/words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"pauses {G} mapped {len(mapping)} rate {rate:.3f}s/syl voice {len(y)/SR:.2f}s words {len(words)}")
for (wa, wb, a, b, g) in spans:
    print(f"{a:6.2f}-{b:6.2f} -> {words[wa]['start']:6.2f} {W[wb][1] or '~'} {' '.join(w for w, _ in W[wa:wb+1])[:62]}")
