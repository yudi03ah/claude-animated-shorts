# Original procedural score for "Kota di Dalam Kotak Kaca" (D minor; brother lullaby in F; glass motif D-A-Bb-A).
# Every cue is keyed to the shot list / narration word times, so a re-cut moves the music with it.
# Output: _cache/music_dry.npy (2, N) and _cache/music_wet.npy (send for the long hall reverb), float32.
import numpy as np
from common import (SR, N, ns, rng, lp, hp, Bus, t0, t1, wt, save_stem, smooth_noise)
import inst as I
from inst import nm, chord

M = Bus()   # dry orchestra
W = Bus()   # heavy-reverb send (glass, celesta, choir, booms)
R = rng(2026)

CH = {"Dm": "D3 A3 D4 F4", "Dm9": "D3 A3 E4 F4", "Bb": "Bb2 F3 Bb3 D4", "Bbmaj7": "Bb2 F3 A3 D4",
      "Bb9": "Bb2 F3 C4 D4", "Gm": "G2 D3 G3 Bb3", "Gm9": "G2 D3 A3 Bb3", "A": "A2 E3 A3 C#4", "Asus": "A2 E3 A3 D4",
      "F": "F2 C3 F3 A3", "Fadd9": "F2 C3 G3 A3", "C": "C3 G3 C4 E4", "Csus": "C3 G3 C4 F4", "C/E": "E2 G3 C4 E4",
      "Eb": "Eb3 Bb3 Eb4 G4", "Db": "Db3 Ab3 Db4 F4", "Bbm": "Bb2 F3 Bb3 Db4", "D": "D3 A3 D4 F#4",
      "F/A": "A2 C3 F3 A3", "Gm/Bb": "Bb2 D3 G3 Bb3", "Ebmaj7": "Eb3 Bb3 D4 G4", "Am": "A2 E3 A3 C4"}


def C(name, up=0):
    return [m + up for m in chord(CH[name])]


def strings(t, dur, name, vel=0.3, up=0, att=1.2, rel=1.8, bright=2600, wet=0.0, **kw):
    y = I.strings(C(name, up) if isinstance(name, str) else name, dur, vel, att, rel, bright, R, **kw)
    M.add(y, t)
    if wet:
        W.add(y, t, wet)


def prog(t, beat, seq, vel=0.3, up=0, **kw):
    """chord progression: seq = [(name, beats)] from t at `beat` s per beat"""
    for name, nb in seq:
        if name:
            strings(t, nb * beat, name, vel, up, **kw)
        t += nb * beat
    return t


def mel(t, bpm, seq, fn, vel=0.5, p=0.0, wet=0.3, gain=1.0, **kw):
    """melody: seq = [(beat, note, beats[, vel])]"""
    b = 60.0 / bpm
    for ev in seq:
        beat, note, nb = ev[:3]
        v = ev[3] if len(ev) > 3 else vel
        m = nm(note) if isinstance(note, str) else note
        if fn is I.piano:
            y = I.piano(m, v, max(2.5, nb * b + 1.6), hold=nb * b + 0.15, r=R)
        elif fn is I.cello:
            y = I.cello(m, nb * b, v, r=R)
        else:
            y = fn(m, v, R, **kw)
        M.add(y, t + beat * b, gain, p)
        if wet:
            W.add(y, t + beat * b, gain * wet, p)


def glass_motif(t, vel=0.22, oct_=0, bpm=60, last="A5"):
    seq = [(0, "D5", 1), (1, "A5", 1), (2, "Bb5", 1.5), (3.5, last, 2.5)]
    b = 60 / bpm
    for beat, note, nb in seq:
        m = nm(note) + 12 * oct_
        y = I.glass([m], nb * b, vel, att=0.05, rel=1.8, r=R)
        M.add(y, t + beat * b, 0.6)
        W.add(y, t + beat * b, 0.9)
        c = I.celesta(m, vel * 0.8, R)
        M.add(c, t + beat * b, 0.5, 0.2)
        W.add(c, t + beat * b, 0.5)


def hit(t, vel=0.8, braam=None, cym=0.0, drum=0.0):
    b = I.boom(vel, r=R)
    M.add(b, t, 0.9)
    W.add(b, t, 0.4)
    if braam is not None:
        M.add(I.braam(nm(braam), 3.2, vel * 0.8, R), t)
    if cym:
        c = I.TI.cymbal(cym, R, 3.0)
        M.add(c, t, 0.35, -0.3)
        W.add(c, t, 0.3)
    if drum:
        M.add(I.drum(drum, 60, R), t, 0.8)


def swell_into(t, dur=2.0, vel=0.5):
    y = I.rev_swell(dur, vel, R)
    M.add(y, t - dur, 0.6)
    W.add(y, t - dur, 0.4)


def riser(t_end, dur, vel=0.5, **kw):
    y = I.riser(dur, vel, r=R, **kw)
    M.add(y, t_end - dur, 0.55)
    W.add(y, t_end - dur, 0.3)


def drone(t, dur, note, vel=0.4, **kw):
    M.add(I.drone(nm(note), dur, vel, r=R, **kw), t)


def choir(t, dur, notes, vel=0.3, vowel="a", **kw):
    y = I.choir([nm(x) for x in notes.split()], dur, vel, vowel, r=R, **kw)
    M.add(y, t, 0.7)
    W.add(y, t, 0.6)


def glassp(t, dur, notes, vel=0.2, **kw):
    y = I.glass([nm(x) for x in notes.split()], dur, vel, r=R, **kw)
    M.add(y, t, 0.6)
    W.add(y, t, 0.7)


def ostinato(t, t_end, bpm, pats, fn=I.pizz, vel=0.4, sub=2, gain=1.0, wet=0.1, accent=(0,)):
    """repeat note patterns (one per bar, cycled) in `sub`-divisions until t_end"""
    b = 60.0 / bpm / sub
    k = 0
    while t + k * b < t_end - 1e-6:
        bar, i = divmod(k, len(pats[0]))
        pat = pats[bar % len(pats)]
        note = pat[i]
        if note:
            v = vel * (1.15 if i in accent else 0.85)
            y = fn(nm(note), v, R)
            M.add(y, t + k * b, gain)
            if wet:
                W.add(y, t + k * b, gain * wet)
        k += 1


def stac(m, vel, r, dur=0.16):
    """staccato string-section note (two saws, quick bow)"""
    n = ns(dur + 0.12)
    f = I.m2f(m)
    y = I.osc(f, n, "saw", r.uniform()) + I.osc(f * 1.004, n, "saw", r.uniform()) + 0.5 * I.osc(f * 2.002, n, "saw")
    e = I.adsr(n, 0.008, 0.11, ns(dur), 1.0)
    return (lp(y * e, 2400, 2) * vel * 0.35).astype(np.float32)


def drums(t, t_end, bpm, pat="x..x..x.", vel=0.6, f=64.0, gain=1.0, boom_every=4):
    b = 60.0 / bpm / 2
    k = 0
    n8 = len(pat)
    while t + k * b < t_end - 1e-6:
        c = pat[k % n8]
        if c in "xX":
            M.add(I.drum(vel * (1.2 if c == "X" else 1.0), f * (0.85 if c == "X" else 1.0), R), t + k * b, gain)
        elif c == "o":
            M.add(I.drum(vel * 0.45, f * 1.5, R, dur=0.5), t + k * b, gain)
        if boom_every and k % (n8 * boom_every) == 0:
            M.add(I.boom(vel * 0.6, f0=55, f1=30, dur=2.0, r=R), t + k * b, gain * 0.6)
        k += 1


def ticks(t, t_end, period, vel=0.25, f=3000.0, gain=1.0):
    k = 0
    while t + k * period < t_end - 1e-6:
        M.add(I.tick(vel * (1.0 if k % 2 == 0 else 0.7), R, f if k % 2 == 0 else f * 0.8), t + k * period, gain, 0.25)
        k += 1


def heartbeats(t, t_end, period, vel=0.5):
    k = 0
    while t + k * period < t_end - 1e-6:
        M.add(I.heartbeat(vel, R), t + k * period, 1.0)
        k += 1


def sparkles(t, dur, n=14, vel=0.25, lo="A5", hi="A7"):
    a, b = nm(lo), nm(hi)
    scale = [0, 2, 4, 5, 7, 9, 11]
    for i in range(n):
        m = a + int(R.integers(0, b - a))
        while (m - nm("F4")) % 12 not in scale:
            m += 1
        y = I.celesta(m, vel * R.uniform(0.5, 1.0), R, 2.0)
        tt_ = t + R.uniform(0, dur)
        M.add(y, tt_, 0.5, R.uniform(-0.8, 0.8))
        W.add(y, tt_, 0.8)


# themes ------------------------------------------------------------------------------------------------------------
BT_A = [(0, "C5", 2), (2, "A4", 1), (3, "Bb4", 2), (5, "G4", 1), (6, "A4", 1), (7, "F4", 1), (8, "G4", 1), (9, "E4", 2), (11, "C4", 1)]
BT_B = [(12, "D4", 1), (13, "F4", 1), (14, "A4", 1), (15, "C5", 2), (17, "Bb4", 1), (18, "A4", 1), (19, "G4", 1), (20, "E4", 1), (21, "F4", 3)]
BT_CH = ["F", "Gm", "F", "C", "Dm", "Bb", "C", "F"]
WW = [(0, "A4", 1), (1, "D5", 1), (2, "F5", 1), (3, "E5", 2), (5, "D5", 1), (6, "E5", 1), (7, "C5", 1), (8, "G4", 1), (9, "A4", 3)]
WW_CH = ["Dm", "C", "C", "Dm"]


def shift(seq, beats=0, octv=0, vel=None):
    out = []
    for ev in seq:
        m = nm(ev[1]) + 12 * octv
        out.append((ev[0] + beats, m, ev[2]) + ((vel,) if vel is not None else tuple(ev[3:])))
    return out


def piano_mystery(t, bars=4, vel=0.32, lh=True):
    """D minor night figure (66 BPM 4/4): Dm | Bbmaj7 | Gm | A"""
    rh = [[(0, "A4", 1), (1, "F4", 1), (2, "E4", 1), (3, "F4", 1)], [(0, "D5", 2), (2, "C5", 1), (3, "A4", 1)],
          [(0, "Bb4", 1), (1, "A4", 1), (2, "G4", 1), (3, "A4", 1)], [(0, "E4", 2), (2, "A4", 1), (3, "C#5", 1)]]
    lhs = [("D2", "A2"), ("Bb1", "F2"), ("G1", "D2"), ("A1", "E2")]
    b = 60 / 66
    for i in range(bars):
        k = i % 4
        mel(t + i * 4 * b, 66, rh[k], I.piano, vel, wet=0.25)
        if lh:
            mel(t + i * 4 * b, 66, [(0, lhs[k][0], 4, vel * 0.8), (0.5, lhs[k][1], 3.5, vel * 0.6)], I.piano, vel, wet=0.2)
    return t + bars * 4 * b


# ======================================================================================================== cues
def opening():
    s_ber = wt("berteriak", 5.4)
    drone(0.0, 24.0, "D1", 0.55, att=0.4, rel=1.5, grit=0.35)
    M.add(I.tremolo_strings([nm("D4"), nm("Eb4"), nm("A4")], 6.4, 0.18, att=0.3, rel=0.8, r=R), 0.0)
    heartbeats(0.3, 14.0, 0.82, 0.45)
    hit(s_ber, 0.85, braam="D2", cym=0.5)
    M.add(I.tremolo_strings([nm("D3"), nm("Eb3"), nm("Bb3"), nm("A4")], 7.5, 0.22, att=0.2, rel=1.0, r=R), s_ber)
    hit(t0(4) + 0.15, 0.6, braam="A1")                       # the eye between the towers
    glassp(t0(6), 3.2, "D6 Eb6 A6", 0.16, att=0.6, rel=1.5)   # ECU eye
    glass_motif(t0(6) + 0.4, 0.18, bpm=72)
    M.add(I.tremolo_strings([nm("D5"), nm("A5")], 5.5, 0.1, att=1.5, rel=1.0, r=R), 14.1)  # whisper: thin
    heartbeats(17.0, 21.0, 0.7, 0.4)
    riser(21.15, 2.6, 0.45)
    hit(21.15, 0.9, braam="D1", cym=0.6)                       # the face behind the glass pulls away: it is Rian
    choir(21.2, 2.6, "D3 A3 D4", 0.3, "u", att=0.4, rel=1.5)
    strings(23.7, 3.0, "Dm9", 0.2, 12, att=0.8, rel=1.2, bright=3200, wet=0.4)  # hall: the case glows
    swell_into(26.9, 2.2, 0.55)
    hit(26.9, 0.45, cym=0.3)
    sparkles(26.9, 1.2, 8, 0.2)


def museum_night():
    t = piano_mystery(30.8, 4, 0.3)                       # 30.8 .. 45.3
    prog(30.8, 60 / 66, [("Dm", 4), ("Bbmaj7", 4), ("Gm", 4), ("A", 4)], 0.12, 0, att=2.0, rel=2.0, bright=1800)
    glass_motif(wt("ruang", 40.0), 0.2)
    mel(42.8, 100, [(0, "A4", 1), (1, "C#5", 1), (2, "E5", 1), (3, "A5", 2)], I.celesta, 0.3, wet=0.6)
    t = piano_mystery(t, 2, 0.26)                         # .. 52.5 (Darto forbids)
    M.add(I.cello(nm("D2"), 3.2, 0.3, r=R), 48.4)
    prog(45.3, 60 / 66, [("Dm", 4), ("Bbmaj7", 4)], 0.12, 0, att=1.5, rel=1.5, bright=1600)
    piano_mystery(52.5, 1, 0.22, lh=False)                 # lamp repair; stops on the horn
    # 54.3 the horn: silence, then the approach
    s_dek = wt("mendekati", 57.6)
    glassp(s_dek, 4.0, "D5 E5 A5", 0.12, att=1.5, rel=1.5)
    drone(s_dek, 4.0, "D2", 0.25, att=1.5, rel=1.0, grit=0.1)
    # 59.4 .. 71.7 the toy city wakes: music-box ostinato over pizzicato
    pats = [["D5", "A4", "F5", "A4", "E5", "A4", "F5", "A4"], ["D5", "A4", "F5", "A4", "E5", "A4", "F5", "A4"],
            ["D5", "F4", "F5", "F4", "C5", "F4", "D5", "F4"], ["C#5", "A4", "E5", "A4", "C#5", "A4", "E5", "A4"]]
    ostinato(59.45, 71.6, 104, [p for p in pats], fn=I.music_box, vel=0.2, sub=2, gain=0.8, wet=0.3)
    bass = [["D3", None, "A2", None, "D3", None, "A2", None]] * 2 + [["Bb2", None, "F2", None, "Bb2", None, "F2", None],
                                                                     ["A2", None, "E2", None, "A2", None, "E2", None]]
    ostinato(59.45, 71.6, 104, bass, fn=I.pizz, vel=0.35, sub=2, gain=0.9, wet=0.1)
    prog(62.3, 60 / 104 * 4, [("Dm", 2), ("Bb", 1), ("A", 1), ("Dm", 2)], 0.08, 12, att=1.2, rel=1.0, bright=2500)
    # 71.7 his sister's bus: worry
    M.add(I.cello(nm("Bb2"), 3.0, 0.3, r=R), 71.8)
    M.add(I.cello(nm("A2"), 2.8, 0.3, r=R), 74.7)
    strings(71.8, 5.6, "Gm/Bb", 0.12, 12, att=1.5, rel=1.5, bright=1800)


def phone_and_face():
    M.add(I.tremolo_strings([nm("D3"), nm("Eb3")], 8.0, 0.12, att=1.0, rel=0.8, r=R), 77.6)
    ostinato(78.9, 85.4, 100, [["D2", "D2", "D2", "Eb2", "D2", "D2", "D2", "C2"]], fn=lambda m, v, r: stac(m, v, r, 0.12),
             vel=0.22, sub=2, gain=1.0, wet=0.05)
    glassp(wt("bukan", 83.9), 3.0, "D6 Eb6 Ab6", 0.14, att=0.3, rel=1.4)
    s = wt("mendekatkan", 85.8)
    M.add(I.tremolo_strings([nm("D4"), nm("Eb4"), nm("Ab4"), nm("A4")], 9.8, 0.16, att=6.0, rel=0.6, r=R), s)
    drone(s, 10.0, "D1", 0.4, att=3.0, rel=0.5, grit=0.3)
    glass_motif(88.3, 0.12, bpm=54)
    riser(95.02, 1.8, 0.5)
    hit(95.02, 0.95, braam="D2", cym=0.6, drum=0.7)               # Lila screams
    hit(wt("tangan", 97.9) - 0.1, 0.8, braam="Eb2")             # giant hand
    M.add(I.tremolo_strings([nm("D3"), nm("Eb3"), nm("Bb3")], 4.0, 0.2, att=0.1, rel=1.5, r=R), 95.1)
    drone(99.4, 4.0, "D1", 0.35, att=0.2, rel=1.0)
    drums(101.6, 103.8, 138, "x.x.x.xx", 0.35, 70, 0.8, boom_every=0)
    hit(wt("lenyap", 105.4), 0.7)
    M.add(I.strings([nm("A6"), nm("E7")], 9.0, 0.06, att=2.0, rel=3.0, bright=6000, r=R), 104.0)
    drone(104.0, 9.5, "D1", 0.35, att=1.0, rel=2.0, grit=0.15)
    prog(113.1, 2.0, [("Dm", 1), ("Bb", 1)], 0.16, 0, att=1.8, rel=0.3, bright=2200)
    M.add(I.strings(C("Dm", 12), 4.3, 0.16, att=3.5, rel=0.4, r=R), 113.1)
    hit(117.3, 0.4)
    bassw = [["D2", "D2", "F2", "A2", "D3", "A2", "F2", "E2"], ["Bb1", "Bb1", "D2", "F2", "Bb2", "F2", "D2", "C2"]]
    ostinato(117.46, 127.0, 112, bassw, fn=I.pizz, vel=0.4, sub=2, gain=0.9, wet=0.1)
    glassp(t0(46) + 0.4, 2.5, "D6 Eb6", 0.12, att=0.1, rel=1.5)
    M.add(I.strings(C("Gm", 0) + [nm("Eb4")], 3.6, 0.1, att=1.5, rel=0.8, r=R), 123.4)


def lab_and_flashback():
    drone(127.1, 7.6, "D1", 0.35, att=1.0, rel=1.0, grit=0.25)
    M.add(I.tremolo_strings([nm("D4"), nm("Eb4")], 7.0, 0.07, att=2.0, rel=1.0, r=R), 127.4)
    glass_motif(wt("arsip", 132.0), 0.14, bpm=66)
    # 134.5 sepia waltz on an old music box, bass + chords on a harp
    tw = t0(51) + 0.1
    b = 60 / 84
    mel(tw, 84, [(e[0], nm(e[1]) + 0, e[2]) for e in WW], I.music_box, 0.38, wet=0.35, gain=0.9)
    for i, c in enumerate(WW_CH):
        cc = C(c)
        mel(tw + i * 3 * b, 84, [(0, cc[0], 1, 0.35), (1, cc[2], 1, 0.2), (1, cc[3], 1, 0.2), (2, cc[2], 1, 0.2), (2, cc[3], 1, 0.2)],
            I.harp, 0.3, wet=0.2)
    # 140.85 the first test fails
    s_gag = wt("namun", 140.9)
    mel(s_gag, 60, [(0, "A5", 0.5), (0.3, "G#5", 0.5), (0.6, "F5", 0.5), (0.9, "D5", 0.5), (1.2, "A4", 1.0)], I.music_box, 0.3, wet=0.4)
    hit(s_gag, 0.7, braam="D2", cym=0.4)
    M.add(I.tremolo_strings([nm("D4"), nm("Eb4"), nm("A4"), nm("Bb4")], 2.6, 0.18, att=0.05, rel=0.6, r=R), s_gag)
    # 143.7 a boy never came back
    mel(wt("seorang", 143.8), 60, [(0, "D3", 1.6), (1.6, "C3", 0.9), (2.5, "Bb2", 1.0), (3.5, "A2", 1.8)], I.cello, 0.32, wet=0.15)
    strings(143.8, 4.2, "Dm", 0.1, 0, att=1.5, rel=1.0, bright=1500)
    # 147.98 switched off, a museum: piano + a hint of the brother lullaby (first bar) on the music box
    s = wt("sejak", 148.0)
    prog(s, 2.6, [("Gm", 1), ("Dm", 1)], 0.11, 0, att=1.5, rel=1.6, bright=1600)
    mel(s + 1.2, 72, shift(BT_A[:5], 0, 1), I.music_box, 0.2, wet=0.5)
    # 153.62 the panel lights up
    swell_into(153.62, 2.0, 0.5)
    hit(153.62, 0.7, cym=0.35)
    glassp(153.62, 2.5, "D6 E6 A6", 0.14, att=0.1, rel=1.5)


def countdown():
    a = t0(58)                   # 156.1
    end = t0(67) + 0.05          # 185.85: "Bapak tetap di sini"
    beat = 60 / 100
    ticks(a, end, beat / 2, 0.22, 3400, 0.8)
    drums(a, end, 100, "X.......", 0.38, 55, 0.7, boom_every=0)
    ost = [["D2", "D2", "Eb2", "D2", "D2", "D3", "D2", "Eb2"], ["Bb1", "Bb1", "C2", "Bb1", "Bb1", "Bb2", "Bb1", "C2"],
           ["G1", "G1", "A1", "G1", "G1", "G2", "G1", "A1"], ["A1", "A1", "Bb1", "A1", "A1", "A2", "A1", "C#2"]]
    ostinato(a, end, 100, ost, fn=lambda m, v, r: stac(m, v, r, 0.14), vel=0.3, sub=2, gain=1.0, wet=0.05)
    prog(a, beat, [("Dm", 4), ("Bb", 4), ("Gm", 4), ("A", 4)] * 3, 0.1, 0, att=0.8, rel=0.6, bright=2000)
    hit(158.93, 0.45)                                        # "45 menit"
    M.add(I.tremolo_strings([nm("D5"), nm("A5")], 7.0, 0.09, att=2.0, rel=1.0, r=R), 166.2)
    s_tol = wt("menolak", 171.9)
    hit(s_tol, 0.6, braam="Eb2")
    choir(180.6, 4.6, "D4 A4 E5", 0.2, "a", att=1.0, rel=1.5)
    sparkles(180.8, 2.5, 8, 0.18)
    # "Bapak tetap di sini. Aku akan membawa mereka pulang." -> resolve upward
    prog(end, 1.7, [("Bb", 1), ("C", 1)], 0.2, 0, att=0.8, rel=0.8, bright=2600, wet=0.2)
    strings(end + 3.4, 3.8, "Dm", 0.22, 0, att=0.6, rel=1.5, bright=2800, wet=0.3)
    M.add(I.braam(nm("D2"), 3.0, 0.35, R, open_t=0.6), end + 3.4)
    mel(end + 1.7, 60, [(0, "C5", 1.7), (1.7, "D5", 3.5)], I.cello, 0.25, wet=0.2)
    s_key = wt("kunci", 190.0)
    hit(s_key, 0.55, cym=0.3)
    glassp(s_key, 4.5, "D5 A5 E6", 0.14, att=0.4, rel=0.3)
    riser(t0(70) + 0.05, 3.6, 0.55)
    choir(191.6, 3.2, "D4 A4 D5 F#5", 0.32, "a", att=2.5, rel=0.2)
    hit(t0(70) + 0.05, 0.6, cym=0.5)
    sparkles(t0(70) + 0.1, 2.4, 16, 0.2)


def inside_box():
    s = t0(71)
    strings(s, 2.0, "Dm9", 0.1, 0, att=1.5, rel=0.6, bright=700)
    ostinato(t0(72), t0(73), 96, [["D2", "F2", "A2", "D3", "A2", "F2", "D2", "C2"]], fn=I.pizz, vel=0.32, sub=2, gain=0.9)
    drone(t0(72), 3.6, "D1", 0.3, att=0.6, rel=0.6)
    # 203.98 the sky is the museum ceiling: wonder
    s = wt("langit", 204.0)
    prog(s, 2.45, [("F", 1), ("C/E", 1), ("Dm", 1), ("Bb", 1)], 0.24, 0, att=1.0, rel=1.6, bright=3000, wet=0.3)
    prog(s, 2.45, [("F", 1), ("C/E", 1), ("Dm", 1), ("Bb", 1)], 0.12, 12, att=1.5, rel=1.6, bright=4000, wet=0.4)
    choir(s, 9.4, "F4 C5 A5", 0.22, "a", att=2.0, rel=2.5)
    for k in range(12):
        mel(s + k * 0.6, 100, [(0, ["F5", "A5", "C6", "A5", "E5", "G5", "C6", "G5", "D5", "F5", "A5", "F5"][k], 1)],
            I.celesta, 0.22, wet=0.6)
    sparkles(wt("lampu", 207.4), 2.8, 12, 0.2, "C6", "C8")
    # 210.7 Pak Darto's face: the lullaby's first notes, low and warm (he is the brother: we do not know yet)
    mel(wt("wajah", 210.8), 72, shift(BT_A[:4], 0, -1), I.cello, 0.3, wet=0.2)
    # 213.68 Lila .. 216.3 the hug
    strings(213.7, 2.6, "Dm9", 0.13, 12, att=1.2, rel=0.6, bright=2400)
    s = wt("lila", 216.3)
    prog(s, 2.0, [("F", 1), ("Bb", 1), ("F/A", 1.1)], 0.22, 0, att=0.8, rel=1.6, bright=2600, wet=0.25)
    mel(s, 72, shift(BT_A[:6], 0, 0), I.piano, 0.36)
    strings(220.2, 3.4, "Bb9", 0.14, 0, att=1.0, rel=1.2, bright=2000)
    # 223.6 the blueprint: the gate at the east end
    glass_motif(223.7, 0.14, bpm=66)
    ostinato(223.7, 228.6, 92, [["D3", None, "A3", None, "F3", None, "A3", None]], fn=I.pizz, vel=0.28)
    sparkles(226.3, 2.0, 6, 0.16)
    # 228.72 the bridge is gone
    s = wt("jembatan", 229.0)
    hit(s - 0.3, 0.55, braam="Eb2")
    strings(s, 3.2, "Eb", 0.14, -12, att=0.2, rel=1.0, bright=1500)
    # 232.18 streets shift like puzzle pieces: bending clusters
    s = wt("jalan", 232.2)
    n = ns(8.0)
    tt_ = np.arange(n) / SR
    for i, (m, d) in enumerate([("D3", -1), ("Eb3", 1), ("A3", -1), ("Bb3", 1)]):
        f = I.m2f(nm(m)) * 2 ** (d * 0.6 * np.sin(np.pi * tt_ / 8.0) / 12)
        y = I.osc(f, n, "saw", R.uniform()) * I.adsr(n, 1.0, 2.0, ns(6.0))
        M.add(lp(y, 1400, 2) * 0.05, s, 1.0, (i - 1.5) * 0.4)
    drone(s, 8.0, "D1", 0.35, att=1.0, rel=1.0, grit=0.4)
    # 240.53 something huge and clear is falling
    s = wt("sebuah", 240.6)
    drone(s, 3.9, "A0", 0.4, att=2.0, rel=0.4, grit=0.2)
    choir(s, 3.8, "D3 A3 Eb4", 0.2, "u", att=2.5, rel=0.4)
    # 244.43 in the hall it is one drop: near silence, one glass note
    glassp(244.5, 3.6, "A6", 0.08, att=0.05, rel=2.0)
    # 248.5 a lake falling from the sky: build, gap, IMPACT
    s = wt("tetapi", 248.5)
    imp = wt("tetesan", 254.2)
    choir(s, imp - s - 0.35, "D3 A3 D4 Eb4", 0.3, "a", att=4.0, rel=0.05)
    M.add(I.tremolo_strings([nm("D2"), nm("D3"), nm("Eb3"), nm("A3"), nm("Bb3")], imp - s - 0.35, 0.22, att=4.5, rel=0.05, r=R), s)
    riser(imp - 0.35, imp - s - 0.35, 0.55)
    hit(imp, 1.0, braam="D1", cym=0.8, drum=1.0)
    M.add(I.braam(nm("A1"), 3.0, 0.6, R), imp + 0.02)


def flood():
    a = t0(90)              # 256.6
    beat = 60 / 132
    bar = 4 * beat
    seqch = ["Dm", "Bb", "C", "A"]
    ost = [["D2", "D2", "D3", "D2", "D2", "D3", "D2", "D3"], ["Bb1", "Bb1", "Bb2", "Bb1", "Bb1", "Bb2", "Bb1", "Bb2"],
           ["C2", "C2", "C3", "C2", "C2", "C3", "C2", "C3"], ["A1", "A1", "A2", "A1", "A1", "A2", "A1", "C#3"]]
    e1 = wt("menelpon", 266.6) - 0.1
    ostinato(254.4, e1, 132, ost, fn=lambda m, v, r: stac(m, v, r, 0.1), vel=0.34, sub=2, gain=1.0, wet=0.05, accent=(0, 3, 6))
    drums(254.4, e1, 132, "X..x..x.", 0.55, 62, 1.0, boom_every=4)
    k = 0
    while 254.4 + k * bar < e1:
        strings(254.4 + k * bar, bar, seqch[k % 4], 0.14, 12, att=0.15, rel=0.4, bright=3000)
        k += 1
    hit(t0(90) + 0.1, 0.6, braam="D2")
    # phone call / the hall: thin, staccato only
    ostinato(e1, 269.9, 132, ost[:2], fn=lambda m, v, r: stac(m, v, r, 0.1), vel=0.2, sub=2, gain=1.0, wet=0.05)
    mel(268.3, 120, [(0, "D5", 0.5), (1, "F5", 0.5), (2, "A5", 0.5), (3, "F5", 0.5)], I.pizz, 0.25)
    # 269.97 the main street is a river
    a2 = wt("namun", 270.0)
    e2 = wt("terowongan", 274.8)
    ostinato(a2, e2, 132, ost, fn=lambda m, v, r: stac(m, v, r, 0.1), vel=0.32, sub=2, gain=1.0, wet=0.05, accent=(0, 3, 6))
    drums(a2, e2, 132, "X..x..x.", 0.5, 62, 1.0, boom_every=4)
    strings(a2, e2 - a2, "Dm", 0.13, 12, att=0.2, rel=0.6)
    mel(e2, 60, [(0, "D3", 0.8), (0.8, "C3", 0.8), (1.6, "Bb2", 0.8), (2.4, "A2", 1.6)], I.cello, 0.3)
    # tunnel
    drone(t0(97), 4.2, "D1", 0.3, att=0.8, rel=1.5, grit=0.2)
    glassp(t0(97) + 1.0, 3.0, "D5 A5", 0.07, att=1.5, rel=1.0)


def old_district():
    # faded lullaby on a worn music box (slightly flat, wobbling), soft strings
    s = wt("rumah", 281.1) - 0.2
    b = 60 / 72
    # a tiny pitch wobble per note: the record of a time that stopped
    seq = shift(BT_A, 0, 1) + shift(BT_B, 0, 1)
    for ev in seq:
        wob = 0.004 * np.sin(ev[0] * 1.7) - 0.006
        y = I.music_box(ev[1], 0.36, R, 2.0, wobble=wob)
        M.add(y, s + ev[0] * b, 0.85)
        W.add(y, s + ev[0] * b, 0.4)
    for i, c in enumerate(BT_CH):
        strings(s + i * 3 * b, 3 * b + 0.3, c, 0.09, 12, att=0.8, rel=1.2, bright=1800)
    t_end = s + 24 * b        # ~301
    strings(t_end, 7.4, "Fadd9", 0.08, 12, att=2.0, rel=1.5, bright=1600)
    mel(t_end + 1.0, 60, [(0, "A5", 1.5), (2.5, "G5", 1.5), (4.5, "C5", 2.0)], I.piano, 0.18)
    # 308.56 memory flash: the photo
    swell_into(308.56, 1.5, 0.35)
    glass_motif(308.6, 0.13, bpm=72)
    # 312.05 he is the boy who vanished: dolly zoom
    s = wt("bima", 312.1)
    hit(s, 0.5)
    M.add(I.tremolo_strings([nm("D4"), nm("Eb4"), nm("A4")], 3.8, 0.13, att=0.5, rel=0.8, r=R), s)
    strings(s, 3.8, "Bbm", 0.12, 0, att=1.0, rel=0.8, bright=1800)
    glassp(wt("anehnya", 316.2), 2.7, "E5 Bb5 D6", 0.1, att=0.8, rel=0.3)
    # 318.96 time freezes: the music box plays on .. and stops dead mid-phrase (tape stop applied in build())
    s = wt("saat", 319.0)
    mel(s, 72, shift(BT_B[:5], -12, 1), I.music_box, 0.3, wet=0.3)
    strings(s, 2.6, "Dm", 0.08, 12, att=0.5, rel=0.3)
    # 322.8 time runs again: same phrase restarts (tape start in build())
    s2 = wt("saat", 322.8)
    mel(s2, 72, shift(BT_B, -12, 1), I.music_box, 0.32, wet=0.3)
    for i, c in enumerate(BT_CH[4:]):
        strings(s2 + i * 3 * b, 3 * b + 0.3, c, 0.08, 12, att=0.6, rel=1.0, bright=1800)
    return s + 0.62 * 1.0 + 0.0, s2


def bima_house():
    s = t0(114)            # 328.7
    strings(s, 6.8, "F", 0.08, 0, att=2.0, rel=1.5, bright=1400)
    mel(s + 0.5, 60, [(0, "A4", 2), (2, "C5", 2), (4, "Bb4", 1.5)], I.piano, 0.2)
    # three plates: the lullaby on piano, strings under "kita bisa makan bersama"
    s = wt("di", 335.6)
    mel(s, 66, shift(BT_A[:4], 0, 0), I.piano, 0.3)
    for i, c in enumerate(BT_CH[:2]):
        strings(s + i * 3 * 60 / 66, 3 * 60 / 66 + 0.3, c, 0.1, 0, att=1.0, rel=1.2, bright=1800)
    s2 = wt("kalau", 343.1)
    prog(s2, 2.4, [("Dm", 1), ("Bb", 1)], 0.16, 12, att=1.2, rel=2.0, bright=2400, wet=0.3)
    mel(s2, 66, [(0, "D5", 2), (2, "C5", 1), (3, "Bb4", 3)], I.cello, 0.18)
    # the plan: blueprint book, two controllers
    s = wt("rian", 348.5)
    ostinato(s, 357.0, 88, [["D3", None, "A3", None, "F3", None, "A3", None], ["Bb2", None, "F3", None, "D3", None, "F3", None]],
             fn=I.pizz, vel=0.24)
    glass_motif(352.7, 0.12, bpm=66)
    s = wt("gerbang", 357.0)
    strings(s, 2.4, "Dm9", 0.1, 0, att=0.8, rel=0.8)
    hit(t0(123) + 0.2, 0.35, braam="D2")
    hit(t0(124) + 0.2, 0.35, braam="A1")
    prog(wt("keduanya", 364.7), 1.2, [("Dm", 1), ("A", 1.4)], 0.14, 0, att=0.4, rel=1.0)


def revelation():
    s = t0(125)
    strings(s, 4.0, "Dm9", 0.08, 0, att=1.5, rel=0.8, bright=1500)
    # the line goes dead on "menghilang": hard drop to silence
    gone = wt("menghilang", 374.8)
    strings(wt("namun", 370.0), gone - 370.0, "Gm9", 0.08, 0, att=1.0, rel=0.05, bright=1400)
    # a trembling high note under "suara bergetar"
    M.add(I.tremolo_strings([nm("A5")], 3.2, 0.06, rate=7.0, att=1.2, rel=0.8, r=R), 381.2)
    # the red toy car: lullaby solo on the music box, strings join on bar 3, then two bars of phrase B with piano
    s = wt("tanyakan", 384.4)
    b = 60 / 66
    mel(s, 66, shift(BT_A, 0, 1), I.music_box, 0.34, wet=0.4)
    for i, c in enumerate(BT_CH[:4]):
        if i >= 2:
            strings(s + i * 3 * b, 3 * b + 0.3, c, 0.1, 12, att=1.0, rel=1.2, bright=2000)
    s2 = s + 12 * b
    mel(s2, 66, shift(BT_B[:5], -12, 1), I.music_box, 0.3, wet=0.4)
    mel(s2, 66, shift(BT_B[:5], -12, 0), I.piano, 0.22)
    for i, c in enumerate(BT_CH[4:6]):
        strings(s2 + i * 3 * b, 3 * b + 0.3, c, 0.12, 12, att=0.8, rel=1.2, bright=2200)
    # 398.9 he slides to the floor: the cello carries it
    s = wt("di", 398.9)
    mel(s, 60, [(0, "A3", 1.2), (1.2, "G3", 0.8), (2.0, "F3", 1.2)], I.cello, 0.3)
    # 402.19 "Bima adalah adiknya": the lullaby's phrase A + cadence, strings + piano + soft choir
    s = wt("bima", 402.2) - 0.05
    b = (wt("dan", 415.6) - 0.1 - s) / 15
    bpm = 60 / b
    seq = shift(BT_A, 0, 0) + [(12, nm("F4"), 3)]
    mel(s, bpm, seq, I.piano, 0.36)
    mel(s, bpm, [(e[0], e[1] + 12, e[2]) for e in seq], lambda m, v, r: I.strings([m], 0.9 * b, v, 0.12, 0.6, 3600, r), 0.18, wet=0.2)
    for i, c in enumerate(BT_CH[:4] + ["F"]):
        strings(s + i * 3 * b, 3 * b + 0.35, c, 0.2, 0, att=0.7, rel=1.4, bright=2400, wet=0.25)
        strings(s + i * 3 * b, 3 * b + 0.35, c, 0.09, 12, att=1.0, rel=1.4, bright=3200, wet=0.3)
    choir(s + 6 * b, 9 * b, "F4 A4 C5", 0.12, "o", att=2.5, rel=1.5)
    # 415.57 fifteen minutes: get up -> roll into the run
    s = wt("dan", 415.6)
    n = ns(5.3)
    roll = np.zeros(n, np.float32)
    k = 0
    while k * 0.07 < 5.2:
        v = 0.08 + 0.5 * (k * 0.07 / 5.2) ** 2
        y = I.TI.timpani(I.m2f(nm("D2")), v, R, 0.5)
        a = ns(k * 0.07)
        roll[a:a + len(y)] += y[: n - a]
        k += 1
    M.add(roll, s, 0.6)
    prog(s, 1.3, [("Dm", 1), ("Bb", 1), ("C", 1), ("Asus", 1)], 0.16, 0, att=0.4, rel=0.4, bright=2600)


def climax():
    beat = 60 / 120
    bar = 4 * beat
    ost = [["D2", "D2", "D3", "D2", "D2", "D3", "D2", "D3"], ["Bb1", "Bb1", "Bb2", "Bb1", "Bb1", "Bb2", "Bb1", "Bb2"],
           ["C2", "C2", "C3", "C2", "C2", "C3", "C2", "C3"], ["A1", "A1", "A2", "A1", "A1", "A2", "A1", "C#3"]]
    S = lambda m, v, r: stac(m, v, r, 0.11)  # noqa: E731
    a, e = t0(140), wt("namun", 429.5)
    ostinato(a, e, 120, ost, fn=S, vel=0.32, sub=2, wet=0.05, accent=(0, 3, 6))
    drums(a, e, 120, "X..x..x.", 0.5, 62, 1.0, boom_every=4)
    k = 0
    while a + k * bar < e - 0.1:
        strings(a + k * bar, bar, ["Dm", "Bb", "C", "A"][k % 4], 0.12, 12, att=0.2, rel=0.4, bright=3000)
        k += 1
    hit(a, 0.6, braam="D2")
    # the city begins to change: bending clusters, three hits on the three clauses
    drone(e, 11.2, "D1", 0.4, att=0.5, rel=0.6, grit=0.5, move=1.0)
    for w, near in (("bergeser", 432.4), ("terbelah", 433.9), ("berkedip", 435.1)):
        hit(wt(w, near), 0.5, braam="D2" if w != "terbelah" else "Eb2")
    n = ns(4.4)
    tt_ = np.arange(n) / SR
    for i, m in enumerate(["D4", "Eb4", "A4", "Bb4", "D5"]):
        f = I.m2f(nm(m)) * 2 ** ((0.8 * np.sin(TAU_ * tt_ * (0.4 + 0.15 * i)) * tt_ / 4.4) / 12)
        y = I.osc(f, n, "saw", R.uniform()) * I.adsr(n, 2.0, 0.3, ns(4.2))
        M.add(lp(y, 2200, 2) * 0.05, wt("ruang", 436.3), 1.0, (i - 2) * 0.4)
    riser(t0(147), 4.2, 0.45)
    # the tower: mechanical ticking build into the pull
    a = t0(147)
    ticks(a, 445.7, beat / 2, 0.2, 2600, 0.9)
    drums(a, 445.7, 120, "x...x...", 0.32, 60, 0.9, boom_every=0)
    strings(a, 445.7 - a, "Dm", 0.1, 0, att=1.5, rel=0.2)
    s = wt("menariknya", 445.9)
    hit(s, 0.8, braam="D2", cym=0.4)
    # 447.28 a door of light opens far away
    s = wt("di", 447.3)
    prog(s, 1.9, [("Bb", 1), ("F", 1)], 0.2, 0, att=0.5, rel=1.4, bright=3200, wet=0.3)
    choir(s, 3.8, "F4 C5 F5", 0.22, "a", att=1.0, rel=1.5)
    sparkles(s, 2.5, 10, 0.18)
    # Darto turns the outside controller; thousands rush to the light
    a, e = wt("pak", 451.0), wt("tetapi", 457.7)
    ostinato(a, e, 120, ost, fn=S, vel=0.3, sub=2, wet=0.05, accent=(0, 3, 6))
    drums(a, e, 120, "X..x..x.", 0.45, 62, 1.0, boom_every=4)
    prog(a, bar, [("Bb", 1), ("C", 1), ("F", 1), ("A", 0.6)], 0.14, 12, att=0.2, rel=0.5)
    # the lever springs back, the gate snaps shut
    hit(wt("melepaskan", 458.7), 0.45)
    s = wt("tertutup", 460.9)
    hit(s, 0.8, braam="D1", cym=0.3)
    # someone has to stay: low pulse, sad chord
    a = wt("seseorang", 462.2)
    heartbeats(a, 474.0, 1.0, 0.35)
    drone(a, 12.0, "D1", 0.3, att=1.0, rel=1.0, grit=0.2)
    strings(wt("berarti", 469.6), 4.3, "Gm/Bb", 0.12, 0, att=1.2, rel=1.2, bright=1800)
    # the counterweight: gears ostinato
    a = wt("di", 474.0)
    ostinato(a, 482.3, 96, [["D3", "A2", "D3", "A2", "Eb3", "A2", "D3", "A2"]], fn=I.pizz, vel=0.25, sub=2)
    ticks(a, 482.3, 60 / 96 / 2, 0.14, 2200, 0.8)
    strings(a, 8.3, "Dm9", 0.08, 0, att=2.0, rel=0.5)
    # an idea: rising figure
    s = wt("ia", 482.4)
    mel(s, 120, [(0, "D5", 1), (1, "F5", 1), (2, "A5", 1), (3, "D6", 2)], I.celesta, 0.3, wet=0.5)
    strings(s, 2.0, "Bb", 0.12, 12, att=0.5, rel=0.8)
    # building to the rig, the crowd, the cracks, two minutes
    a, e = wt("jika", 484.5), wt("rian", 509.9)
    ostinato(a, e, 120, ost, fn=S, vel=0.3, sub=2, wet=0.05, accent=(0, 3, 6))
    drums(wt("rian", 490.7), e, 120, "X..x..x.", 0.5, 62, 1.0, boom_every=4)
    k = 0
    while a + k * bar < e - 0.1:
        strings(a + k * bar, bar, ["Dm", "Bb", "C", "A"][k % 4], 0.11 + 0.002 * k, 12, att=0.2, rel=0.4, bright=3000)
        k += 1
    mel(wt("lila", 493.6), 120, [(0, "F4", 2), (2, "G4", 2), (4, "A4", 3), (7, "C5", 1), (8, "Bb4", 4)], I.cello, 0.25)
    s = wt("di", 497.6)
    M.add(I.tremolo_strings([nm("D6"), nm("Eb6"), nm("A6")], 4.0, 0.07, att=0.3, rel=0.8, r=R), s)
    s = wt("waktu", 507.6)
    hit(s, 0.55, braam="D2")
    ticks(s, e, beat / 4, 0.18, 3600, 0.8)
    # the pin: rise .. the weight drops .. chain taut, lever down, gate open
    s1 = wt("rantai", 513.5)
    riser(s1, s1 - e, 0.5)
    M.add(I.tremolo_strings([nm("D3"), nm("A3"), nm("D4"), nm("Eb4")], s1 - e, 0.18, att=2.0, rel=0.05, r=R), e)
    hit(wt("menegang", 514.0), 0.8, braam="D1")
    hit(wt("tertarik", 514.9), 0.7, braam="A1", drum=0.8)
    s = wt("terbuka", 516.0)
    hit(s, 0.9, cym=0.8, drum=0.9)
    # a wave of light runs across the city: triumph
    prog(s, 2.1, [("F", 1), ("C", 1), ("Dm", 1), ("Bb", 1.6)], 0.28, 0, att=0.3, rel=1.8, bright=3600, wet=0.3)
    prog(s, 2.1, [("F", 1), ("C", 1), ("Dm", 1), ("Bb", 1.6)], 0.14, 12, att=0.6, rel=1.8, bright=4500, wet=0.4)
    choir(s, 9.0, "F4 C5 A5", 0.3, "a", att=0.8, rel=2.0)
    mel(s, 84, [(0, "C5", 2), (2, "F5", 1), (3, "A5", 3), (6, "G5", 2), (8, "F5", 1), (9, "D5", 3)], I.cello, 0.3, wet=0.2)
    drums(s, s + 8.4, 84, "X.......", 0.45, 55, 1.0, boom_every=0)
    for k in range(16):
        mel(s + 2.0 + k * 0.35, 100, [(0, ["F5", "A5", "C6", "F6"][k % 4], 1)], I.celesta, 0.2, wet=0.6)


def left_behind():
    s = wt("namun", 524.5)
    strings(s, 4.7, "Dm", 0.14, 0, att=1.5, rel=1.0, bright=1800)
    strings(s + 2.0, 2.8, "Bb", 0.1, 12, att=1.2, rel=1.0, bright=1800)
    mel(wt("bima", 529.2), 60, [(0, "D4", 1), (1, "F4", 1), (2, "A4", 2)], I.cello, 0.22)
    hit(wt("tetapi", 533.6), 0.4)
    M.add(I.tremolo_strings([nm("D4"), nm("Eb4")], 2.0, 0.1, att=0.1, rel=0.8, r=R), 533.7)
    glass_motif(535.8, 0.12, bpm=60)
    s = wt("kawasan", 540.1)
    strings(s, 5.8, "Gm", 0.11, -12, att=1.5, rel=1.0, bright=1200)
    # Bima gives the red car away: the lullaby, very fragile
    s = wt("bima", 546.4)
    b = 60 / 63
    mel(s, 63, shift(BT_A[:7], 0, 1), I.music_box, 0.3, wet=0.45)
    s2 = wt("tolong", 551.3)
    for i, c in enumerate(["C", "F"]):
        strings(s2 + i * 1.9, 2.2, c, 0.1, 12, att=1.0, rel=1.0, bright=2000)
    # the key: the glass motif turns major -> hope
    s = wt("rian", 554.9)
    glass_motif(s, 0.14, bpm=66, last="B5")
    s = wt("kunci", 557.9)
    for k in range(18):
        mel(s + k * 0.3, 100, [(0, ["D5", "F#5", "A5", "D6", "A5", "F#5"][k % 6], 1)], I.harp, 0.18 + 0.01 * k, wet=0.3)
    prog(s, 2.8, [("D", 1), ("Bb", 1)], 0.12, 0, att=1.5, rel=0.4)
    # run to the panel, the key goes in .. one second .. nothing
    a = wt("ia", 564.1)
    e = wt("satu", 568.0) - 0.2
    drums(a, e, 132, "x.x.x.xx", 0.4, 68, 0.9, boom_every=0)
    ostinato(a, e, 132, [["D3", "D3", "F3", "D3", "A3", "D3", "F3", "D3"]], fn=lambda m, v, r: stac(m, v, r, 0.09), vel=0.26)
    hit(wt("memasukkan", 566.0), 0.5, braam="D2")
    # .. silence .. then a second door of light: lift to D major
    s = wt("kemudian", 571.7)
    swell_into(s, 1.6, 0.5)
    hit(s, 0.7, cym=0.6)
    prog(s, 1.8, [("D", 1), ("Bb", 1), ("C", 1)], 0.26, 0, att=0.4, rel=1.2, bright=3600, wet=0.3)
    choir(s, 5.4, "D4 A4 F#5", 0.28, "a", att=0.8, rel=1.2)
    sparkles(s, 3.0, 14, 0.2)
    strings(wt("rian", 575.1), 2.6, "Dm", 0.2, 0, att=0.5, rel=0.4, bright=3000)


def final_run():
    a = wt("mereka", 577.9)
    e = wt("tiga", 586.5) - 0.05
    beat = 60 / 132
    bar = 4 * beat
    ost = [["D2", "D2", "D3", "D2", "D2", "D3", "D2", "D3"], ["Bb1", "Bb1", "Bb2", "Bb1", "Bb1", "Bb2", "Bb1", "Bb2"],
           ["C2", "C2", "C3", "C2", "C2", "C3", "C2", "C3"], ["A1", "A1", "A2", "A1", "A1", "A2", "A1", "C#3"]]
    ostinato(a, e, 132, ost, fn=lambda m, v, r: stac(m, v, r, 0.1), vel=0.36, sub=2, wet=0.05, accent=(0, 3, 6))
    drums(a, e, 132, "X..x..xo", 0.6, 60, 1.0, boom_every=2)
    k = 0
    while a + k * bar < e - 0.1:
        c = ["Dm", "Bb", "C", "A"][k % 4]
        strings(a + k * bar, bar, c, 0.2, 0, att=0.1, rel=0.4, bright=3200)
        strings(a + k * bar, bar, c, 0.1, 12, att=0.2, rel=0.4, bright=4200)
        k += 1
    choir(a, e - a, "D4 A4 D5", 0.24, "a", att=2.0, rel=0.1)
    hit(a + 0.05, 0.8, braam="D2", cym=0.4)
    hit(wt("di", 583.3), 0.7, braam="A1")
    mel(a, 66, [(0, "D5", 2), (2, "F5", 2), (4, "A5", 3), (7, "G5", 1), (8, "F5", 2), (10, "E5", 2)], I.cello, 0.32)
    # three, two, one
    for w, near in (("tiga", 586.6), ("dua", 587.1), ("satu", 587.6)):
        hit(wt(w, near), 0.75, drum=0.9)
    s = wt("satu", 588.3)
    riser(s, s - wt("satu", 587.6) - 0.05, 0.5)
    hit(s, 1.0, braam="D1", cym=0.9, drum=1.0)
    strings(s, wt("lalu", 591.9) - s, "D", 0.3, 0, att=0.2, rel=0.08, bright=4200, wet=0.3)
    strings(s, wt("lalu", 591.9) - s, "D", 0.16, 12, att=0.4, rel=0.08, bright=5000, wet=0.4)
    choir(s, wt("lalu", 591.9) - s, "D4 A4 D5 F#5", 0.35, "a", att=0.5, rel=0.08)


def reunion():
    s = wt("ketika", 593.8)
    mel(s + 0.6, 54, [(0, "A4", 2), (2, "C5", 2), (4, "F4", 3)], I.piano, 0.22)
    strings(s, 8.0, "Fadd9", 0.06, 12, att=3.0, rel=1.5, bright=2400)
    s = wt("di", 602.4)
    prog(s, 2.5, [("F", 1), ("C/E", 1), ("Bb", 1), ("F", 1.4)], 0.14, 0, att=1.2, rel=1.6, bright=2600, wet=0.3)
    sparkles(s + 0.5, 4.0, 8, 0.14)
    # the boy with the red car: lullaby on the music box
    s = wt("di", 609.8)
    b = 60 / 66
    mel(s, 66, shift(BT_A, 0, 1), I.music_box, 0.32, wet=0.4)
    for i, c in enumerate(BT_CH[:4]):
        if i >= 2:
            strings(s + i * 3 * b, 3 * b + 0.3, c, 0.1, 12, att=1.0, rel=1.0, bright=2000)
    # "Kakak, kenapa kamu jadi tua?" a single held note
    M.add(I.strings([nm("C5")], 2.6, 0.08, att=0.8, rel=1.0, r=R), wt("kakak", 618.9))
    mel(wt("pak", 621.6), 60, [(0, "Bb2", 1.0), (1.0, "A2", 1.4)], I.cello, 0.24)
    # the hug: phrase A + cadence on piano, strings, choir; resolves on F as "hidupnya" ends
    s = wt("ia", 623.9)
    end = wt("hidupnya", 635.4, end=True)
    b = (end + 0.4 - s) / 15
    bpm = 60.0 / b
    seq = shift(BT_A, 0, 0) + [(12, nm("F4"), 3)]
    mel(s, bpm, seq, I.piano, 0.36)
    mel(s, bpm, [(e[0], e[1] + 12, e[2]) for e in seq], lambda m, v, r: I.strings([m], 0.9 * b, v, 0.12, 0.6, 3600, r), 0.2,
        wet=0.2)
    for i, c in enumerate(BT_CH[:4] + ["F"]):
        strings(s + i * 3 * b, 3 * b + 0.35, c, 0.22, 0, att=0.7, rel=1.4, bright=2600, wet=0.25)
        strings(s + i * 3 * b, 3 * b + 0.35, c, 0.1, 12, att=1.0, rel=1.4, bright=3400, wet=0.3)
    choir(s + 6 * b, 9 * b, "F4 A4 C5", 0.16, "o", att=2.0, rel=2.5)
    strings(end + 0.4, 3.0, "F", 0.12, 12, att=0.3, rel=2.0, bright=2400, wet=0.4)


def epilogue():
    s = t0(204)
    for k in range(10):
        mel(s + 0.2 + k * 0.62, 96, [(0, ["F4", "A4", "C5", "A4", "E4", "G4", "C5", "G4", "D4", "F4"][k], 1)], I.piano, 0.16)
    strings(s, 6.5, "F", 0.06, 0, att=2.0, rel=1.5, bright=1800)
    s = wt("sebelum", 643.5)
    mel(s, 63, shift(BT_A[:6], 0, 1), I.music_box, 0.24, wet=0.4)
    strings(s, 5.2, "Fadd9", 0.07, 12, att=1.5, rel=1.0, bright=1800)
    glass_motif(wt("di", 649.3), 0.12, bpm=60)
    # the handwritten question: suspended, unresolved
    s = wt("jika", 652.4)
    e = wt("rian", 661.2)
    prog(s, (e - s) / 4, [("Dm9", 1), ("Bbmaj7", 1), ("Gm9", 1), ("Asus", 1)], 0.12, 0, att=1.5, rel=1.2, bright=2000)
    glassp(s, e - s, "D6 E6", 0.06, att=3.0, rel=1.5)
    choir(s + 2.0, e - s - 2.0, "D4 A4", 0.08, "u", att=3.0, rel=1.0)
    # a small smile: warm resolve; home with Lila under a clear sky
    strings(e, 5.0, "Fadd9", 0.13, 0, att=0.8, rel=2.0, bright=2400, wet=0.3)
    mel(e + 0.1, 66, shift(BT_B[4:], -12, 0), I.piano, 0.24)
    s = t0(213)
    prog(s, 2.0, [("F", 1), ("C", 1)], 0.08, 12, att=1.5, rel=1.5, bright=2200)
    sparkles(s + 0.5, 3.0, 6, 0.12, "C6", "C8")


def stars_out():
    s = t0(214)
    strings(s, 5.0, "Dm9", 0.08, 12, att=1.5, rel=1.5, bright=2000)
    for w, near in (("padam", 674.4), ("berikutnya", 676.4), ("berikutnya", 677.8)):
        tt_ = wt(w, near)
        mel(tt_, 60, [(0, "A6", 1)], I.celesta, 0.25, wet=0.8)
        y = I.glass([nm("A6"), nm("E6")], 1.2, 0.08, att=0.01, rel=0.6, r=R)
        M.add(y[:, ::-1].copy(), tt_ - y.shape[1] / SR + 0.05, 0.6)
    drone(wt("lalu", 675.6), 4.0, "D1", 0.25, att=1.5, rel=1.0, grit=0.2)
    # past the clouds and the atmosphere: rising
    s = wt("jauh", 679.2)
    e = wt("bumi", 686.5)
    riser(e, e - s, 0.4, f0=200, f1=4000)
    prog(s, (e - s) / 3, [("Dm", 1), ("Bb", 1), ("C", 1)], 0.16, 0, att=1.5, rel=0.4, bright=2600)
    choir(s, e - s, "D4 A4 D5", 0.18, "a", att=3.0, rel=0.4)
    # the Earth, a blue ball inside a glass case .. and the music stops before the eye opens
    stop = wt("kaca", 693.0, end=True) + 0.12
    hit(e, 0.8, braam="D1", cym=0.4)
    prog(e, (stop - e) / 3, [("Dm", 1), ("Bbm", 1), ("Dm9", 1)], 0.22, 0, att=0.5, rel=0.03, bright=3000)
    choir(e, stop - e, "D4 A4 F5", 0.24, "a", att=1.0, rel=0.03)
    glassp(e, stop - e, "D6 A6", 0.08, att=1.0, rel=0.03)
    drone(e, stop - e, "D1", 0.4, att=0.5, rel=0.03, grit=0.3)
    return stop


TAU_ = 2 * np.pi


def tape(x, a, b, start=False, dur=0.45):
    """tape-stop (start=False) over [a, a+dur] then silence until b; or tape-start reading from b on"""
    n = ns(dur)
    u = np.arange(n) / n
    if not start:
        rate = (1 - u) ** 1.6
        pos = np.cumsum(rate)
        i0 = ns(a)
        for ch in range(2):
            seg = x[ch, i0: i0 + n + 10].astype(np.float64)
            y = np.interp(pos, np.arange(len(seg)), seg)
            x[ch, i0: i0 + n] = y * (1 - u ** 4)
        x[:, i0 + n: ns(b)] = 0
    else:
        rate = u ** 1.4
        pos = np.cumsum(rate)
        i0 = ns(b)
        for ch in range(2):
            seg = x[ch, i0: i0 + n + 10].astype(np.float64).copy()
            y = np.interp(pos, np.arange(len(seg)), seg)
            x[ch, i0: i0 + n] = y


def build():
    opening()
    museum_night()
    phone_and_face()
    lab_and_flashback()
    countdown()
    inside_box()
    flood()
    old_district()
    bima_house()
    revelation()
    climax()
    left_behind()
    final_run()
    reunion()
    epilogue()
    stop = stars_out()
    # time freezes in Bima's district: tape stop, silence, tape start
    fr = wt("membeku", 321.3)
    st2 = wt("saat", 322.8)
    for bus in (M, W):
        tape(bus.x, fr, st2)
        tape(bus.x, st2, st2, start=True)
    # hard silences (the line goes dead; one second, nothing; the white flash; before the eye)
    for a, b in ((wt("klakson", 55.6), wt("mendekati", 57.6) - 0.1), (wt("menghilang", 374.8, end=True) - 0.05, 381.2), (wt("satu", 568.0) - 0.1, wt("kemudian", 571.7) - 1.62),
                 (wt("lalu", 591.9) + 0.02, wt("ketika", 593.8)), (stop, 701.6)):
        for bus in (M, W):
            i, j = ns(a), ns(b)
            k = ns(0.04)
            bus.x[:, i: i + k] *= np.linspace(1, 0, k)[None, :]
            bus.x[:, i + k: j] = 0
    save_stem("music_dry", M.x)
    save_stem("music_wet", W.x)
    return stop


if __name__ == "__main__":
    import time
    t = time.time()
    stop = build()
    pk = np.abs(M.x).max()
    print(f"music built in {time.time() - t:.0f}s, peak dry {pk:.2f}, stop {stop:.2f}")
