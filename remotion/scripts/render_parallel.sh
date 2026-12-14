#!/usr/bin/env bash
# Software-WebGL renders are bound by one SwiftShader GPU process per browser (~1 core): run N separate renders
# (own browser each) on contiguous frame ranges in parallel, then concatenate. Resumable: finished parts are kept.
# usage: bash scripts/render_parallel.sh <Comp> <outdir> <total_frames> [jobs=3] [scale=1]
set -uo pipefail
COMP=$1 OUT=$2 TOTAL=$3 JOBS=${4:-3} SCALE=${5:-1}
mkdir -p "$OUT"; CH=$(( (TOTAL + JOBS - 1) / JOBS ))
for ((j=0; j<JOBS; j++)); do
  a=$(( j * CH )); b=$(( a + CH - 1 < TOTAL - 1 ? a + CH - 1 : TOTAL - 1 )); part="$OUT/part_$j.mp4"
  [ -s "$part" ] && continue
  ( npx remotion render src/index.ts "$COMP" "$part.tmp.mp4" --frames=$a-$b --codec h264 --crf 16 --scale $SCALE \
      --concurrency=1 --gl=swangle > "$OUT/log_$j.txt" 2>&1 && mv "$part.tmp.mp4" "$part" ) &
  sleep 20
done
wait
: > "$OUT/parts.txt"; for ((j=0; j<JOBS; j++)); do [ -s "$OUT/part_$j.mp4" ] || { echo "part $j missing"; exit 1; }; echo "file '$(realpath "$OUT/part_$j.mp4")'" >> "$OUT/parts.txt"; done
ffmpeg -v error -y -f concat -safe 0 -i "$OUT/parts.txt" -c copy "$OUT/video.mp4" && echo "== done $(date +%T)"
