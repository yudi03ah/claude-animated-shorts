#!/usr/bin/env bash
# One-shot, idempotent setup of the cartoon-3d-short pipeline on Linux (CPU-only cloud box or desktop).
# Installs: ffmpeg (apt, if missing), Python deps (numpy/scipy/pillow), the Remotion + three.js project (npm ci),
# the CC0 Kenney models, a Chrome Headless Shell for software WebGL (SwiftShader via ANGLE), then type-checks.
#   bash setup.sh            setup only
#   bash setup.sh --test     setup + render one look-check still (out/test/x_400.jpg, ~40 s on 4 cores)
#   bash setup.sh --global   also copy the skill to ~/.claude/skills/cartoon-3d-short (for use outside this repo)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
APP="$ROOT/remotion"
CFT_VERSION="158.0.8127.88" # Chrome for Testing headless shell, from storage.googleapis.com (fallback browser)
CACHE="$HOME/.cache/cartoon-3d-short"
TEST=0; GLOBAL=0
for a in "$@"; do case "$a" in --test) TEST=1 ;; --global) GLOBAL=1 ;; esac; done
log() { printf '\n== %s\n' "$*"; }
SUDO=""; [ "$(id -u)" = 0 ] || SUDO="sudo"

log "system tools"
need_apt=()
command -v ffmpeg >/dev/null || need_apt+=(ffmpeg)
command -v python3 >/dev/null || need_apt+=(python3 python3-pip)
command -v unzip >/dev/null || need_apt+=(unzip)
if [ ${#need_apt[@]} -gt 0 ]; then $SUDO apt-get update -qq && $SUDO apt-get install -y -qq "${need_apt[@]}"; fi
command -v node >/dev/null || { echo "Node.js >= 18 is required (https://nodejs.org)"; exit 1; }
node -e 'process.exit(+process.versions.node.split(".")[0] >= 18 ? 0 : 1)' || { echo "Node.js >= 18 is required"; exit 1; }
echo "node $(node -v) | $(python3 --version) | $(ffmpeg -version | head -1 | cut -d' ' -f1-3)"

log "python deps (audio + QA scripts)"
python3 -c "import numpy, scipy, PIL" 2>/dev/null || python3 -m pip install -q -r "$ROOT/setup/requirements.txt" \
  || python3 -m pip install -q --break-system-packages -r "$ROOT/setup/requirements.txt"

log "npm packages (pinned in remotion/package-lock.json)"
(cd "$APP" && npm ci --no-audit --no-fund)

log "Kenney CC0 models"
bash "$ROOT/setup/fetch-kenney.sh"

log "browser for software WebGL"
BROWSER=""
for p in "${REMOTION_BROWSER:-}" "$CACHE/chrome-headless-shell-linux64/chrome-headless-shell" /opt/pw-browsers/chromium_headless_shell; do
  [ -n "$p" ] && [ -x "$p" ] && { BROWSER="$p"; break; }
done
if [ -z "$BROWSER" ] && ! (cd "$APP" && npx remotion browser ensure >/dev/null 2>&1); then
  # remotion.media blocked: fetch the same kind of binary (Chrome for Testing headless shell) from Google's bucket
  mkdir -p "$CACHE"
  curl -fsSL -o "$CACHE/chs.zip" "https://storage.googleapis.com/chrome-for-testing-public/$CFT_VERSION/linux64/chrome-headless-shell-linux64.zip"
  (cd "$CACHE" && unzip -qo chs.zip && rm chs.zip)
  BROWSER="$CACHE/chrome-headless-shell-linux64/chrome-headless-shell"
  # shared libs it needs (no-op where they exist)
  if [ -f "$CACHE/chrome-headless-shell-linux64/deb.deps" ] && command -v apt-get >/dev/null; then
    $SUDO apt-get install -y -qq $(tr '\n' ' ' < "$CACHE/chrome-headless-shell-linux64/deb.deps") >/dev/null 2>&1 || true
  fi
fi
echo "browser: ${BROWSER:-Remotion default download}  (WebGL: ${REMOTION_GL:-swangle})"

if [ "$GLOBAL" = 1 ]; then
  log "skill -> ~/.claude/skills/cartoon-3d-short"
  mkdir -p "$HOME/.claude/skills"
  rm -rf "$HOME/.claude/skills/cartoon-3d-short"
  cp -r "$ROOT/.claude/skills/cartoon-3d-short" "$HOME/.claude/skills/"
fi

log "type-check"
(cd "$APP" && npx tsc --noEmit && echo "tsc: 0 errors")

if [ "$TEST" = 1 ]; then
  log "look-check still (software WebGL)"
  (cd "$APP" && node scripts/bridge-stills.mjs out/test/x_ 400 0.5)
fi
log "done. Next: cd remotion && node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5"
