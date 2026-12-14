# Phrase-level speech-to-text + word timings for a narration that comes with no script: splits the audio at pauses
# (>= 0.22 s), transcribes each phrase with Whisper (sherpa-onnx, offline), spreads each phrase's words over its span
# by syllables. Writes words.json [{word, start, end}] and phrases.json. The audio itself is not changed.
# usage: python scripts/phrase_stt.py <wav16k> <model_dir> <outdir> [lang=id]
import json, re, sys, wave
import numpy as np, sherpa_onnx
wav, mdir, out = sys.argv[1:4]; lang = sys.argv[4] if len(sys.argv) > 4 else "id"
w = wave.open(wav); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
hop = sr // 100; e = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, "same")[::hop] + 1e-12); db = 20 * np.log10(e)
sil = db < db.max() - 38
runs, i, n = [], 0, len(sil)
while i < n:  # speech runs separated by >= 0.22 s pauses
    if sil[i]: i += 1; continue
    j = i
    while j < n:
        if sil[j]:
            k = j
            while k < n and sil[k]: k += 1
            if k - j >= 22 or k == n: break
            j = k
        else: j += 1
    runs.append([i / 100, j / 100]); i = j
m = f"{mdir}/{mdir.rstrip('/').split('/')[-1].replace('sherpa-onnx-whisper-', '')}"
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=m + "-encoder.int8.onnx", decoder=m + "-decoder.int8.onnx", tokens=m + "-tokens.txt", language=lang, task="transcribe", num_threads=4)
syl = lambda s: max(1, len(re.findall(r"[aiueo]+", s.lower())))
words, phrases = [], []
for a, b in runs:
    seg = x[int(max(0, a - 0.05) * sr): int((b + 0.05) * sr)]
    s = rec.create_stream(); s.accept_waveform(sr, seg); rec.decode_stream(s)
    txt = s.result.text.strip(); phrases.append({"start": a, "end": b, "text": txt})
    ws = txt.split(); tot = sum(syl(q) for q in ws) or 1; acc = 0
    for q in ws:
        st = a + (b - a) * acc / tot; acc += syl(q); words.append({"word": q.strip(",.!?"), "start": round(st, 3), "end": round(a + (b - a) * acc / tot, 3)})
json.dump(words, open(f"{out}/words.json", "w"), ensure_ascii=False, indent=0)
json.dump(phrases, open(f"{out}/phrases.json", "w"), ensure_ascii=False, indent=1)
for p in phrases: print(f"{p['start']:6.2f}-{p['end']:6.2f} f{round(p['start']*30):4d} {p['text']}")
