# Tsunami Sirup Gula yang Menghancurkan Kota (Great Molasses Flood, Boston 1919)

## Facts (sources)
- 15 Jan 1919, ~12:40, Commercial Street, North End, Boston: a steel tank of Purity Distilling Co. (US Industrial Alcohol)
  burst. Tank ~15 m (50 ft) tall, ~27 m (90 ft) across, holding ~8.7 million L (2.3 million US gal) of molasses.
- Wave up to ~7.5 m (25 ft) high, ~56 km/h (35 mph). It knocked a fire station (Engine 31) off its foundation and
  buckled a girder of the Atlantic Avenue elevated railway. 21 dead, ~150 injured.
- The tank leaked from the start; the company painted it brown so the leaks would not show. Local children collected
  the leaking molasses.
- Rivets were heard popping like gunfire before the burst. Cadets of the training ship USS Nantucket were first to help.
- The day was unusually warm; as it cooled in the evening the molasses stiffened, making rescue much harder.
- Court auditor (1925): the tank walls were too thin and had too few rivets; it had never been properly tested.
  Afterwards Boston/Massachusetts required engineering calculations to be filed and signed by a registered
  architect/engineer for such structures.
- Sources: Stephen Puleo, *Dark Tide* (2003); Wikipedia "Great Molasses Flood"; Smithsonian Magazine (2016)
  "The Science of Why the Boston Molasses Flood Was So Deadly"; Mass.gov / Boston Public Library archives.

## Voice
- ElevenLabs Multilingual v2 (voice "Brian", stability 0.6), user narration verbatim, tempo 1.05, pauses capped.
- `voice/voice.wav` (67.33 s), `voice/words.json` from `scripts/voice_align.py` (pause DP + syllables).

## Shot plan (frames @30 fps, TOTAL 2020) -> src/videos/molasses/story.ts
1 hook 0-186 street stroll -> wave over the roofs -> wave at the lens, flash 178
2 186-270 man glazed in molasses, deadpan
3 270-405 aerial harbour 1919 (ship, tank, El, town, flag)
4 405-554 low angle up the tank / look down inside at the molasses being pumped in
5 554-609 leaking rivet seams, kids catching drips in a can
6 609-680 worker points at leak, boss waves it off
7 680-825 painters paint the tank brown, streaks vanish
8 825-936 calm noon street (El train, wagon) -> rivets popping
9 936-962 burst
10 962-1110 wave racing down the street, people running, aerial spread
11 1110-1210 firehouse knocked over, El girder bent, people trapped
12 1210-1310 golden: thermometer drops, flood stiffens
13 1310-1410 stuck man, sailor with a rope
14 1410-1590 dusk aftermath, rescuers with stretchers, nurses
15 1590-1755 investigator: thin torn plate, chalkboard diagram of the pressure
16 1755-1870 inspector, thick plate, many rivets, blueprint stamp
17 1870-2020 kid with molasses on bread, the drip; crane out over the harbour

## Delivery (2026-12-14)
- `out/molasses/molasses_final.mp4`: 1080x1920, 30 fps, 2020 frames, 67.33 s, H.264 CRF 16 + AAC 256k, -14.5 LUFS, -1.8 dBFS peak.
- Render: `bash scripts/render_parallel.sh MolassesShort out/molasses/final 2020 3 1` (3 browsers, ~38 min on 4 vCPU, swangle).
- Audio: `python3 shorts/molasses/audio/score.py` -> mix.wav, stems, cues.md; mux `-map 0:v:0 -map 1:a:0`.
- QA (`scripts/short_qa.py ... shorts/molasses/shots.json`): no black/white/frozen frames, no unplanned pops.
- Fixed after the first QA: paint front stepped every 17 f (overlay 192 -> 1536 segments); f1813 glide -> cut.
