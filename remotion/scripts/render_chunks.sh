#!/usr/bin/env bash
# Render a composition in frame chunks (resumable: finished chunks are kept), then concatenate them.
# usage: bash scripts/render_chunks.sh <Comp> <outdir> <total_frames> [chunk=505] [concurrency=3] [scale=1]
set -euo pipefail
COMP=$1 OUT=$2 TOTAL=$3 CH=${4:-505} CONC=${5:-3} SCALE=${6:-1}
mkdir -p "$OUT"; : > "$OUT/parts.txt"
for ((a=0; a<TOTAL; a+=CH)); do
  b=$(( a + CH - 1 < TOTAL - 1 ? a + CH - 1 : TOTAL - 1 ))
  part="$OUT/part_$(printf %04d $a).mp4"
  if [ ! -s "$part" ]; then
    echo "== chunk $a-$b $(date +%T)"
    npx remotion render src/index.ts "$COMP" "$part.tmp.mp4" --frames=$a-$b --codec h264 --crf 16 --scale $SCALE \
      --concurrency=$CONC --gl=swangle --log=error
    mv "$part.tmp.mp4" "$part"
  fi
  echo "file '$(realpath "$part")'" >> "$OUT/parts.txt"
done
ffmpeg -v error -y -f concat -safe 0 -i "$OUT/parts.txt" -c copy "$OUT/video.mp4"
echo "== done $(date +%T) $(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$OUT/video.mp4") frames"
