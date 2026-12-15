# Local ASR: Silero VAD segments + sherpa-onnx Whisper per segment. Usage: python asr.py <model_dir> <prefix> <wav16k> <out.json> [lang] [max_s]
import json, sys, time
import numpy as np, soundfile as sf, sherpa_onnx as so
mdir, pre, wav, out = sys.argv[1:5]
lang = sys.argv[5] if len(sys.argv) > 5 else ""
maxs = float(sys.argv[6]) if len(sys.argv) > 6 else 1e9
x, sr = sf.read(wav, dtype="float32"); assert sr == 16000
x = x[: int(maxs * sr)]
cfg = so.VadModelConfig(); cfg.silero_vad.model = sys.argv[7] if len(sys.argv) > 7 else "silero_vad.onnx"
cfg.silero_vad.min_silence_duration = 0.18; cfg.silero_vad.min_speech_duration = 0.1; cfg.silero_vad.max_speech_duration = 14; cfg.sample_rate = sr
vad = so.VoiceActivityDetector(cfg, buffer_size_in_seconds=900)
rec = so.OfflineRecognizer.from_whisper(encoder=f"{mdir}/{pre}-encoder.int8.onnx", decoder=f"{mdir}/{pre}-decoder.int8.onnx", tokens=f"{mdir}/{pre}-tokens.txt",
                                        language=lang, task="transcribe", num_threads=4, tail_paddings=500)
segs, w = [], 512
for i in range(0, len(x), w): vad.accept_waveform(x[i:i + w])
vad.flush()
while not vad.empty(): segs.append((vad.front.start / sr, np.array(vad.front.samples))); vad.pop()
res, t0 = [], time.time()
for st, s in segs:
    stream = rec.create_stream(); stream.accept_waveform(sr, s); rec.decode_stream(stream)
    r = stream.result
    res.append({"start": round(st, 3), "end": round(st + len(s) / sr, 3), "text": r.text.strip(), "lang": getattr(r, "lang", "")})
    print(f"{st:7.2f}-{st + len(s) / sr:7.2f} {r.text.strip()}", flush=True)
json.dump(res, open(out, "w"), ensure_ascii=False, indent=1)
print("segments", len(res), "decode s", round(time.time() - t0, 1))
