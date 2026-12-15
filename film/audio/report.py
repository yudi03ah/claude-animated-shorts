# Per-shot loudness table of the mix stems (voice / music / amb / sfx / mix, mean momentary LUFS) for balance QC.
import sys
import numpy as np
from common import SHOTS, read_wav, load_voice
from master import momentary

ids = [int(a) for a in sys.argv[1:]] or sorted(SHOTS)


def rd(p):
    return read_wav(p)[0].astype(np.float32)


v = load_voice()
L = {"voice": momentary(np.stack([v, v]))}
for k in ("music", "amb", "sfx"):
    L[k] = momentary(rd(f"out/stem_{k}.wav"))
L["mix"] = momentary(rd("out/mix.wav"))


def pw(a):
    return 10 * np.log10(np.mean(10 ** (a / 10)) + 1e-20)


print(" id    t0   voice  music   amb    sfx    mix  note")
for i in ids:
    s = SHOTS[i]
    a, b = int(s["t0"] * 100), int(s["t1"] * 100)
    print("%3d %6.1f " % (i, s["t0"]) + " ".join("%6.1f" % max(-99, pw(L[k][a:b])) for k in ("voice", "music", "amb", "sfx", "mix"))
          + "  " + s["note"][:40])
