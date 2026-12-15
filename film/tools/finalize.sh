#!/bin/sh
# Rename finished segment renders (.part.mp4 with the exact frame count) to seg_###.mp4.
# usage: sh tools/finalize.sh [segFrames=600] [totalFrames=21048]
SEG=${1:-600}; TOTAL=${2:-21048}
cd "$(dirname "$0")/../out/segments" || exit 1
for p in seg_*.part.mp4; do
  [ -e "$p" ] || continue
  i=$(echo "$p" | sed 's/seg_0*\([0-9]*\)\.part\.mp4/\1/'); i=${i:-0}
  a=$((i * SEG)); b=$((a + SEG - 1)); [ $b -ge $TOTAL ] && b=$((TOTAL - 1)); want=$((b - a + 1))
  n=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$p" | tr -dc '0-9')
  if [ "$n" = "$want" ]; then mv "$p" "${p%.part.mp4}.mp4"; echo "ok $p ($n)"; else echo "skip $p ($n != $want)"; fi
done
