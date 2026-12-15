# Scene manifest from the real timeline: shots (out/shots.json via tools/dump-times.mjs), the shot sources (cast,
# camera keys) and the narration words. Writes manifest/scene_manifest.md (+ .json).
import json
import math
import os
import re

FILM = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
shots = json.load(open(os.path.join(FILM, "out", "shots.json")))
words = json.load(open(os.path.join(FILM, "voice", "words.json")))
src = "".join(open(os.path.join(FILM, "src", "film", "shots", f"seq{i}.ts")).read() for i in range(1, 9))

NAMES = {"rian": "Rian", "lila": "Lila", "darto": "Pak Darto", "dartoBare": "Pak Darto", "bima": "Bima", "wiratma": "Wiratma",
         "dartoYoung": "Darto (teen)", "dartoGuardYoung": "Darto (young guard)", "dartoMid": "Darto (middle-aged)", "npc": "residents"}
HELPERS = {"passengers(": "bus passengers", "lilaBus(": "Lila", "walkers(": "residents", "rush(": "crowd of residents",
           "panic(": "panicking residents", "giantHead(": "giant face (Rian)", "giantEye(": "giant eye", "giantHand(": "giant hand"}
LIGHT = {"mini": "miniature night under museum lamps, lightning", "museum": "dark cold blue hall + warm lamps", "storm": "storm night, rain, lightning",
         "lab": "dim research room, panel glow", "sepia": "sepia flashback", "alarm": "red alarm flicker, high contrast",
         "nostalgia": "faded nostalgic daylight", "warm": "warm lamplight interior", "tower": "tungsten tower, high contrast",
         "night": "city night, clear starry sky", "day": "daylight", "dawn": "pale dawn", "space": "space, earthlight"}
AMB = {"mini": "city in the case: traffic, panic", "hall": "muffled rain, hall hum", "museumExt": "rain / exterior air",
       "lab": "electrical hum", "tunnel": "drips, air", "oldtown": "breeze, distant birds", "house": "room tone, wall clock",
       "tower": "machinery hum, gear clicks", "city": "night traffic, crickets", "space": "space hum", "blank": "-"}
LOC = {"mini": "miniature city (inside the case)", "hall": "museum exhibit hall", "museumExt": "museum exterior", "lab": "research room",
       "tunnel": "underpass", "oldtown": "old district (1970s)", "house": "Bima's house", "tower": "control tower", "city": "real city",
       "space": "space / Earth in a glass case"}
MUSIC = [(0.0, "opening terror: drone, dissonant tremolo, heartbeat, hits on the scream and the eye; riser + boom as the face pulls away"),
         (26.9, "time rewinds: reverse swell, sparkles"),
         (30.8, "museum night: D-minor piano figure + strings; glass motif at the case"),
         (54.3, "silence for the horn"),
         (57.4, "the miniature wakes: music-box ostinato + pizzicato; cello worry at the blue bus"),
         (77.4, "phone / face in the sky: tremolo, staccato pulse, stingers; scream hit; giant-hand braam"),
         (101.6, "the city is gone: high strings over a drone; push-in swell; pizzicato walk for Pak Darto"),
         (127.1, "research room: drone; sepia music-box waltz (Wiratma); failure stinger; cello lament; lullaby hint"),
         (153.6, "countdown: ticking 100 BPM ostinato, low drums, chord cycle; heroic resolve; riser into white"),
         (194.8, "sparkles after he vanishes"),
         (197.3, "inside the box: muffled pad; WONDER (strings, choir, celesta) at the museum sky; lullaby on cello; hug on piano"),
         (228.7, "broken bridge hit; bending clusters as streets shift; falling-drop suspense"),
         (244.4, "near silence: one glass note in the hall"),
         (248.4, "build to the IMPACT; flood action 132 BPM (drums, staccato strings)"),
         (276.4, "tunnel drone"),
         (279.3, "old district: worn music-box lullaby (the brother theme); dolly-zoom stinger; time-freeze tape stop / restart"),
         (328.7, "Bima's house: piano + strings; lullaby at the three plates; blueprint mystery (glass motif, pizzicato)"),
         (367.8, "the call: pad, hard cut to silence when the line dies; trembling note; red toy car lullaby; full theme; timpani roll"),
         (420.9, "climax: 120 BPM ostinato + drums; hits on the city's changes; lever; gate swell; snap-shut hit; gears; ticking"),
         (515.6, "triumph: F-C-Dm-Bb with choir and celesta"),
         (524.4, "left behind: minor turn; lullaby as Bima gives the car; glass motif turns major; drums to the key; SILENCE"),
         (571.7, "second door: D-major lift; final run 132 BPM, choir; hits on 3-2-1; whiteout chord; hard cut"),
         (591.8, "silence"),
         (593.7, "return: sparse piano; warm pads; music-box lullaby (boy with the red car); full lullaby at the hug"),
         (636.8, "epilogue: light piano; lullaby fragment at the photo; glass motif; suspended chords for the question; warm resolve"),
         (670.7, "stars go out: celesta + reversed glass; rising choir; dark chord at the Earth in the case; music stops"),
         (693.5, "no music: space hum, deep pressure as the eye opens, whoosh of the approaching hand")]
SFX = {1: "bus engine, thunder", 3: "passengers scream", 4: "pressure rumble", 6: "pupil whoosh", 9: "huge whoosh + rumble",
       11: "clock ratchet rewinding", 13: "heavy rain, thunder", 14: "footsteps, toolbox rattle", 15: "tea glass clinks",
       20: "screwdriver squeaks, bulb buzz", 21: "tiny car horn in the case", 23: "tiny headlight click, tiny engine",
       24: "traffic-light relay clicks", 29: "phone ringtone + buzz", 31: "thunder", 37: "screams", 38: "giant-hand whoosh",
       40: "running footsteps", 41: "thunder", 42: "rain, wind, thunder", 45: "hurried footsteps",
       47: "keys, padlock, chain drops, door creak", 49: "flashlight click", 51: "power-up hum, lever clunk",
       53: "sparks, alarm", 54: "light whoosh", 55: "dust sheets", 57: "relays lamp by lamp, power-up", 58: "countdown beeps",
       61: "switch clicks", 62: "error buzz, sparks", 63: "paper", 64: "drawer creak", 68: "key clunk into the slot",
       69: "rising whoosh", 70: "low thump", 78: "running steps, cloth (hug)", 83: "water lapping, creaks",
       84: "stone grinding, rumble", 86: "slow falling whoosh", 87: "one drip", 88: "roaring whoosh",
       89: "IMPACT: splash, boom, rumble", 90: "cars slammed, glass breaking", 91: "running on steps", 94: "ladder creaks, bucket",
       95: "cars bumping in the river", 96: "footsteps down concrete", 97: "drips, echoing steps", 101: "swing squeaks",
       111: "last squeak, then frozen silence", 112: "swing restarts, birds fly off (wings)", 115: "chalk marks",
       116: "plates clink", 121: "book pages", 126: "phone line hiss, then dead", 130: "toy-car wheels",
       133: "cloth slide, thump", 140: "running on cobbles", 142: "rumble", 143: "grinding", 144: "road splits (debris)",
       145: "lamps buzz-flicker", 146: "warping whooshes", 148: "lever ratchet + clunk", 149: "energy gate opens",
       150: "controller ratchet", 151: "crowd cheers, many footsteps", 152: "spring twang, clank", 153: "energy cut thud",
       155: "gate reopens", 159: "chains groan, gears", 163: "chain rattle, sparks, clank", 165: "glass cracking",
       166: "sparks, alarm", 167: "fast beeps", 168: "pin scrape + clink", 169: "weight drop whoosh, chain run",
       170: "chain taut clank, lever slam", 171: "gate bursts open", 172: "wave-of-light whoosh, cheers", 176: "energy repel",
       177: "book pages", 183: "running, key clunk", 185: "gate opens", 187: "tower collapse: rumble, debris, booms",
       188: "alarm", 189: "three beeps", 190: "whoosh into white noise", 192: "chandelier crystals", 201: "cloth (hug)",
       204: "workers' steps, crates", 205: "wrench ratchet, metal clanks", 208: "paper", 212: "book closes, footsteps",
       213: "footsteps (two)", 214: "glassy tink as a star goes out", 216: "wind roar past the clouds",
       217: "glass resonance of the case", 218: "deep pressure rumble", 219: "low creak, approaching whoosh"}


CUSTOM_CAM = {14: "side tracking with Rian", 40: "side tracking (run)", 87: "tilt down following the drop", 109: "dolly zoom (vertigo)",
              140: "tracking run alongside", 146: "slow rotating push (space warps)", 216: "crane up through the clouds into space",
              217: "pull back from the Earth to the glass case"}


def blocks():
    pos = [(int(m.group(1)), m.start()) for m in re.finditer(r"\bS\((\d+),", src)]
    out = {}
    for k, (i, a) in enumerate(pos):
        b = pos[k + 1][1] if k + 1 < len(pos) else len(src)
        out[i] = src[a:b]
    return out


def cast_of(txt):
    names = []
    for m in re.finditer(r'A\("(\w+?)"', txt):
        n = NAMES.get(m.group(1), m.group(1))
        if n not in names:
            names.append(n)
    for k, v in HELPERS.items():
        if k in txt and v not in names:
            names.append(v)
    return names


def camera_of(txt, note):
    nums = r"(-?[\d.]+)"
    key = re.findall(r"\[\s*([\d.]+),\s*\[\s*" + r",\s*".join([nums] * 3) + r"\s*\],\s*\[\s*" + r",\s*".join([nums] * 3)
                     + r"\s*\],\s*" + nums, txt)
    if not key:
        return "moving with the bus" if "KM(" in txt else "-"
    a, b = key[0], key[-1]
    p0, p1 = [float(x) for x in a[1:4]], [float(x) for x in b[1:4]]
    f0, f1 = float(a[7]), float(b[7])
    d = [p1[i] - p0[i] for i in range(3)]
    dist = math.sqrt(sum(x * x for x in d))
    tgt = [float(x) for x in a[4:7]]
    v0 = [tgt[i] - p0[i] for i in range(3)]
    n0 = math.sqrt(sum(x * x for x in v0)) or 1
    fwd = sum(d[i] * v0[i] for i in range(3)) / n0
    parts = []
    if dist < 0.05 * max(1, n0 / 5):
        parts.append("locked-off" if abs(f1 - f0) < 1 else "")
    elif abs(d[1]) > 0.6 * dist:
        parts.append("crane " + ("up" if d[1] > 0 else "down"))
    elif fwd > 0.6 * dist:
        parts.append("dolly in")
    elif fwd < -0.6 * dist:
        parts.append("pull back")
    else:
        parts.append("track / arc")
    if f1 < f0 - 0.9:
        parts.append(f"zoom in (fov {f0:.0f}->{f1:.0f})")
    elif f1 > f0 + 0.9:
        parts.append(f"widen (fov {f0:.0f}->{f1:.0f})")
    else:
        parts.append(f"fov {f0:.0f}")
    if "withShake" in txt:
        parts.append("shake")
    if "KM(" in txt:
        parts.append("in the moving bus")
    if "dof" in txt:
        parts.append("shallow DOF")
    return ", ".join(p for p in parts if p)


def tc(t):
    m, s = divmod(t, 60)
    return f"{int(m):02d}:{s:05.2f}"


def main():
    B = blocks()
    rows = []
    for s in shots:
        txt = B.get(s["id"], "")
        said = " ".join(w["w"] for w in words if s["t0"] <= w["s"] < s["t1"])
        music = [m for t, m in MUSIC if t <= s["t0"] + 1e-6][-1]
        rows.append({"id": s["id"], "start": tc(s["t0"]), "end": tc(s["t1"]), "t0": s["t0"], "t1": s["t1"],
                     "narration": said, "characters": ", ".join(cast_of(txt)) or "-", "action": s["note"],
                     "location": LOC.get(s["set"], s["set"]), "camera": CUSTOM_CAM.get(s["id"]) or camera_of(txt, s["note"]),
                     "lighting": LIGHT.get(s["light"], s["light"]) + (", rain" if s["rain"] else ""),
                     "audio": f"music: {music} | amb: {AMB.get(s['set'], '-')}" + (f" | sfx: {SFX[s['id']]}" if s["id"] in SFX else "")})
    os.makedirs(os.path.join(FILM, "manifest"), exist_ok=True)
    json.dump(rows, open(os.path.join(FILM, "manifest", "scene_manifest.json"), "w"), ensure_ascii=False, indent=1)
    with open(os.path.join(FILM, "manifest", "scene_manifest.md"), "w") as f:
        f.write("# Kota di Dalam Kotak Kaca: scene manifest\n\n"
                f"{len(rows)} shots, 00:00.00 - {tc(shots[-1]['t1'])}, 1920x1080, 30 fps. Generated by tools/manifest.py from the "
                "shot timeline (src/film/shots), the narration words (voice/words.json) and the audio cue sheet (audio/).\n\n"
                "| # | time | narration | characters | action | location | camera | lighting | audio |\n"
                "|---|---|---|---|---|---|---|---|---|\n")
        for r in rows:
            cells = [str(r["id"]), f"{r['start']}-{r['end']}", r["narration"], r["characters"], r["action"], r["location"],
                     r["camera"], r["lighting"], r["audio"]]
            f.write("| " + " | ".join(c.replace("|", "/") for c in cells) + " |\n")
    print(f"wrote {len(rows)} rows")


if __name__ == "__main__":
    main()
