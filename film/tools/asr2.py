# Local ASR for the narration master: Silero VAD -> chunks <= 24 s (pauses kept as chunk borders) -> sherpa-onnx Whisper
# (language forced) with token timestamps. Writes segments (VAD speech spans) + chunks with token times.
# Usage: python -I asr2.py <model_dir> <prefix> <wav16k> <out.json> <lang> <vad.onnx>
import json, sys, time
import numpy as np, soundfile as sf, sherpa_onnx as so
mdir, pre, wav, out, lang, vadm = sys.argv[1:7]
x, sr = sf.read(wav, dtype="float32"); assert sr == 16000
cfg = so.VadModelConfig(); cfg.silero_vad.model = vadm
cfg.silero_vad.min_silence_duration = 0.15; cfg.silero_vad.min_speech_duration = 0.08; cfg.silero_vad.max_speech_duration = 20; cfg.sample_rate = sr
vad = so.VoiceActivityDetector(cfg, buffer_size_in_seconds=900)
for i in range(0, len(x), 512): vad.accept_waveform(x[i:i + 512])
vad.flush()
sp = []
while not vad.empty(): sp.append([vad.front.start / sr, vad.front.start / sr + len(vad.front.samples) / sr]); vad.pop()
chunks, cur = [], None
for a, b in sp:
    if cur and b - cur[0] <= 24: cur[1] = b
    else:
        if cur: chunks.append(cur)
        cur = [a, b]
chunks.append(cur)
rec = so.OfflineRecognizer.from_whisper(encoder=f"{mdir}/{pre}-encoder.int8.onnx", decoder=f"{mdir}/{pre}-decoder.int8.onnx", tokens=f"{mdir}/{pre}-tokens.txt",
                                        language=lang, task="transcribe", num_threads=4, tail_paddings=500, enable_token_timestamps=True)
res, t0 = [], time.time()
for a, b in chunks:
    s0, s1 = max(0, int((a - 0.12) * sr)), min(len(x), int((b + 0.12) * sr))
    st = rec.create_stream()
    for k, v in (("max_tokens_per_second", "30"), ("max_context_tokens", "440")):
        try: st.set_option(k, v)
        except Exception as e: print("opt", k, e)
    st.accept_waveform(sr, x[s0:s1]); rec.decode_stream(st)
    r = st.result
    toks = list(getattr(r, "tokens", []) or []); ts = list(getattr(r, "timestamps", []) or [])
    res.append({"start": round(s0 / sr, 3), "end": round(s1 / sr, 3), "text": r.text.strip(), "tokens": toks, "ts": [round(s0 / sr + t, 3) for t in ts]})
    print(f"{a:7.2f}-{b:7.2f} [{len(toks)} tok, {len(ts)} ts] {r.text.strip()}", flush=True)
json.dump({"speech": [[round(a, 3), round(b, 3)] for a, b in sp], "chunks": res}, open(out, "w"), ensure_ascii=False, indent=1)
print("chunks", len(res), "speech spans", len(sp), "decode s", round(time.time() - t0, 1))
