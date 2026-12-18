#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build
if ! command -v blender >/dev/null || ! command -v chromium >/dev/null || ! command -v ffmpeg >/dev/null; then
  apt-get update
  apt-get install -y blender chromium ffmpeg fonts-dejavu-core
fi
blender -v | head -1
ffprobe -v error -show_entries format=duration guard/voice.wav
npm ci --cache "$PWD/build/npm" --ignore-scripts
python3 -m venv .venv
.venv/bin/python -m pip install --disable-pip-version-check numpy==2.3.5 pillow==13.0.0
python3 - <<'PY'
from pathlib import Path
import json,subprocess,hashlib
manifest=json.loads(Path('download.json').read_text())
if not Path(manifest['tool']).is_file():
    dest=Path("build/oidn.tar.gz")
    subprocess.run(['curl','-fLsS','--retry','3',manifest['url'],'-o',str(dest)],check=True)
    if hashlib.sha256(dest.read_bytes()).hexdigest()!=manifest['sha256']:
        raise SystemExit("OIDN hash mismatch")
    subprocess.run(['tar','xzf',str(dest)],check=True)
PY
