"""Word timings for guard/voice.wav without network ASR alignment.
VAD phrase spans (whisper-small via sherpa-onnx, corrected text) + syllable-nucleus
detection on the voice envelope: words get the time of their first syllable nucleus."""
import json, re, wave, numpy as np
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PHRASES = [  # (text, start, end) seconds, from VAD segments / measured pauses
    ("Kalau seseorang menawarkanmu 1 miliar rupiah hanya untuk menjaga sebuah pintu selama 7 hari,", 0.16, 4.49),
    ("apakah kamu akan menerimanya?", 4.89, 5.77),
    ("Seorang pria langsung menerima pekerjaan ini,", 6.88, 8.97),
    ("tanpa mengetahui apa yang ada di balik pintu itu.", 9.18, 11.34),
    ("Dia hanya diberikan satu aturan sederhana.", 12.0, 14.06),
    ("Apapun yang terjadi,", 14.72, 15.66),
    ("jangan pernah membukanya.", 15.84, 17.51),
    ("Pada hari pertama, semuanya berjalan normal.", 18.01, 20.04),
    ("Namun, pada malam kedua, dia mulai mendengar suara seseorang mengetuk dari dalam.", 20.38, 24.65),
    ("Di hari ketiga, seseorang mulai memanggil namanya.", 24.99, 27.46),
    ("Bahkan pada hari kelima, dia mendengar suara ibunya menangis meminta pertolongan.", 28.03, 31.82),
    ("Tapi karena nggak mau kehilangan 1 miliar rupiah, dia tetap mengabaikannya.", 32.67, 36.36),
    ("Hingga akhirnya, tepat", 36.73, 37.83),
    ("5 menit sebelum pekerjaannya selesai,", 37.95, 40.2),
    ("ketukan itu berhenti.", 40.48, 41.16),
    ("Dan sebuah kertas diselipkan dari bawah pintu.", 41.85, 44.14),
    ("Ketika membacanya, pria itu langsung membuka pintu dan berlari masuk.", 45.08, 48.1),
    ("Ternyata, tulisan di kertas itu berbunyi:", 48.83, 50.31),
    ("Bro,", 50.94, 51.1),
    ("kamu dibayar berapa?", 51.55, 52.41),
    ("Soalnya, aku dibayar 2 miliar buat bikin kamu membuka pintu ini.", 52.97, 56.31),
]
SPOKEN = {"1": "satu", "2": "dua", "5": "lima", "7": "tujuh"}


def syllables(w):
    w = SPOKEN.get(re.sub(r"\W", "", w), w).lower()
    return max(1, len(re.findall(r"[aiueo]+", w)))


def main():
    with wave.open(str(ROOT / "guard/voice.wav")) as f:
        sr = f.getframerate()
        a = np.frombuffer(f.readframes(f.getnframes()), dtype="<i2").astype(float) / 32768
    hop = sr // 100
    env = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a) - hop, hop)])
    env = np.convolve(env, np.hanning(7) / np.hanning(7).sum(), "same")
    words = []
    for text, t0, t1 in PHRASES:
        ws = text.split()
        i0, i1 = int(t0 * 100), int(t1 * 100)
        e = env[i0:i1]
        peaks = [i for i in range(2, len(e) - 2) if e[i] == e[i - 2:i + 3].max() and e[i] > 0.25 * e.max()]
        merged = []
        for p in peaks:  # at least 80 ms between nuclei
            if merged and p - merged[-1] < 8:
                if e[p] > e[merged[-1]]:
                    merged[-1] = p
            else:
                merged.append(p)
        syl = [syllables(w) for w in ws]
        total = sum(syl)
        cum = np.cumsum([0] + syl)[:-1]
        nuc = (np.array(merged) + i0) / 100 if merged else np.linspace(t0, t1, total, endpoint=False)
        for k, w in enumerate(ws):
            j = min(len(nuc) - 1, int(round(cum[k] * len(nuc) / total)))
            start = t0 if k == 0 else max(words[-1]["t0"] + 0.06, nuc[j] - 0.06)
            words.append({"w": w, "t0": round(float(start), 2)})
        for k in range(len(words) - len(ws), len(words)):
            words[k]["t1"] = words[k + 1]["t0"] if k + 1 < len(words) else t1
        words[-1]["t1"] = t1
    out = {"source": "voice.wav", "method": __doc__.strip(), "words": words}
    (ROOT / "guard/words.json").write_text(json.dumps(out, ensure_ascii=False, indent=0))
    return words


if __name__ == "__main__":
    ws = main()
    print(" ".join(f"{w['w']}@{w['t0']}" for w in ws))
