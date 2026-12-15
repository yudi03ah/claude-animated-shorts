# Word timings from the Whisper chunk transcript + Silero VAD speech spans (no forced aligner available offline for
# Indonesian): inside each chunk, syllables are spread over the chunk's speech time (pauses excluded), then the warp is
# pinned so every clause end (. , ? ! ...) that sits near a real pause lands exactly on it. Output words.json:
# [{w, s, e, p}] (p = punctuation after the word), plus script.md (the transcript as the film's script).
# Usage: python -I align.py <asr.json> <out_dir>
import json, re, sys, os
asr = json.load(open(sys.argv[1])); out = sys.argv[2]
SP = asr["speech"]
def syl(w):
    w = w.lower()
    n = len(re.findall(r"(ai|au|oi|ei|[aiueo])", w))
    if re.search(r"\d", w): n = max(n, 2 * len(re.findall(r"\d+", w)))
    return max(1, n)
words = []
for ch in asr["chunks"]:
    a, b = ch["start"], ch["end"]
    spans = [[max(s, a), min(e, b)] for s, e in SP if e > a and s < b]
    spans = [s for s in spans if s[1] - s[0] > 0.02] or [[a, b]]
    toks = [t for t in re.findall(r"\S+", ch["text"])]
    if not toks: continue
    W = [(re.sub(r"[^\w\-']+$", "", t) or t, t[len(re.sub(r"[^\w\-']+$", "", t)):]) for t in toks]
    syls = [syl(w) for w, _ in W]
    tot = sum(syls)
    sp_len = [e - s for s, e in spans]
    T = sum(sp_len)
    # speech-time axis u in [0, T] -> real time
    def real(u):
        for (s, e), L in zip(spans, sp_len):
            if u <= L + 1e-9: return s + u
            u -= L
        return spans[-1][1]
    # anchors: clause ends -> nearest span border (speech-time position of that border)
    borders, acc = [], 0.0
    for L in sp_len[:-1]: acc += L; borders.append(acc)
    anchors = [(0, 0.0)]
    cum = 0
    for i, (w, p) in enumerate(W):
        cum += syls[i]
        if p and re.search(r"[.,?!;:…]", p) and i < len(W) - 1:
            u = cum / tot * T
            cand = [x for x in borders if abs(x - u) < 0.9 and x > anchors[-1][1] + 0.05]
            if cand:
                x = min(cand, key=lambda x: abs(x - u)); anchors.append((cum, x))
    anchors.append((tot, T))
    def warp(c):
        for (c0, u0), (c1, u1) in zip(anchors, anchors[1:]):
            if c <= c1: return u0 + (u1 - u0) * (c - c0) / max(1e-9, c1 - c0)
        return T
    cum = 0
    for i, (w, p) in enumerate(W):
        s = real(warp(cum) + 1e-4); cum += syls[i]; e = real(warp(cum) - 1e-4)
        words.append({"w": w, "s": round(s, 3), "e": round(max(e, s + 0.05), 3), "p": p})
os.makedirs(out, exist_ok=True)
json.dump(words, open(os.path.join(out, "words.json"), "w"), ensure_ascii=False, indent=0)
# script with timecodes per sentence
lines, cur, t0 = [], [], None
for wd in words:
    if t0 is None: t0 = wd["s"]
    cur.append(wd["w"] + wd["p"])
    if re.search(r"[.?!…]", wd["p"]):
        lines.append(f"[{t0:7.2f}-{wd['e']:7.2f}] " + " ".join(cur)); cur, t0 = [], None
if cur: lines.append(f"[{t0:7.2f}-{words[-1]['e']:7.2f}] " + " ".join(cur))
open(os.path.join(out, "script.md"), "w").write("# Kota di Dalam Kotak Kaca — naskah (transkrip narasi, timecode detik)\n\n" + "\n".join(lines) + "\n")
print(len(words), "words,", len(lines), "sentences; last", words[-1])
