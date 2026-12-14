# Linux / CPU-only cloud setup

This repo holds a ready Remotion project in `remotion/`. It is the "your Remotion project" that SKILL.md refers to.
`bash setup.sh` (repo root) installs everything and is safe to re-run. `bash setup.sh --test` also renders one still.

## What runs where
| SKILL.md says | Here |
|---|---|
| your Remotion project | `remotion/` (run every `npx remotion` / `node scripts/...` command from here) |
| `src/videos/bridge/`, `src/Root.tsx` | `remotion/src/videos/bridge/`, `remotion/src/Root.tsx` |
| `scripts/*.mjs|py` | `remotion/scripts/` (Linux versions; `templates/scripts/` holds the same files) |
| `~/bridge-short/{voice,audio}` | `remotion/shorts/<name>/{voice,audio}` (copy `templates/audio/*.py` into `audio/`; git-ignored) |
| Kenney kit | `remotion/public/bridge/kenney/` (26 CC0 GLBs + `Textures/colormap.png`, committed; `setup/fetch-kenney.sh` re-fetches) |
| `REMOTION_TMP` on a big drive | default `remotion/.remotion-tmp` (git-ignored); `public/` is only 0.5 MB here |

## No-GPU rendering (look unchanged)
- WebGL runs on SwiftShader through ANGLE (`--gl=swangle` plus `--enable-unsafe-swiftshader`). This is set in `remotion.config.ts` (CLI) and `scripts/bridge-stills.mjs`. Shaders, post chain, MSAA 4 and every look value are the same as on the GPU desktop. Output is deterministic: two different browser builds gave identical pixels.
- Browser: `$REMOTION_BROWSER`, else `~/.cache/cartoon-3d-short/chrome-headless-shell-linux64/` (setup.sh downloads it from storage.googleapis.com when needed), else `/opt/pw-browsers/chromium_headless_shell`, else Remotion's own download (needs remotion.media).
- On a GPU machine, set `REMOTION_GL=angle` (desktop) or `angle-egl` (cloud GPU).
- Speed, 4 vCPU: a still at `--scale 0.5` takes ~20-25 s after a ~15 s bundle. Expect the 2K final (`--scale 1.3333`) to be far slower than 4 fps. Render on a big machine or a GPU when you can.

## Pinned versions (why)
- `@react-three/postprocessing` **3.0.4**: 3.0.5+ builds the EffectComposer in an effect + setState. Remotion's renderer calls `advance()` once per frame, so those versions draw an EMPTY canvas (background colour only). Do not upgrade.
- `three` **0.186.1**: the release current while the bridge was made. From r182, `PCFSoftShadowMap` falls back to `PCFShadowMap` (the warning in logs is expected).
- remotion / @remotion/* 4.0.549, @react-three/fiber 9.8.2, postprocessing 6.39.6, React 19.2.
- `Bridge.tsx`: the post slots that are off are `<></>`, not `null`. This is a type-only change for 3.0.4; the render is the same.

## Commands
```bash
cd remotion
node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5                        # look-check stills
BRIDGE_PROPS='{"post":{"ink":false}}' node scripts/bridge-stills.mjs out/ab/x_ 400 # A/B post toggles
npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333
python3 scripts/short_qa.py final.mp4 out/<name>/qa shots.json
```
