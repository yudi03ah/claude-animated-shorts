#!/bin/sh
# Join the rendered segments (checkpoints in out/segments), convert full-range BT.601 -> TV-range BT.709 yuv420p,
# mux the final mix (audio/out/mix.wav) as AAC 48 kHz, write out/Kota-Dalam-Kotak-Kaca.mp4.
# usage: sh tools/assemble.sh [segFrames=600] [totalFrames=21048]
set -e
cd "$(dirname "$0")/.."
SEG=${1:-600}; TOTAL=${2:-21048}; N=$(( (TOTAL + SEG - 1) / SEG ))
sh tools/finalize.sh "$SEG" "$TOTAL" > /dev/null
: > out/concat.txt
i=0
while [ $i -lt $N ]; do
  f=$(printf "out/segments/seg_%03d.mp4" $i)
  [ -f "$f" ] || { echo "missing $f"; exit 1; }
  echo "file '$(pwd)/$f'" >> out/concat.txt
  i=$((i + 1))
done
ffmpeg -v error -stats -y -f concat -safe 0 -i out/concat.txt -i audio/out/mix.wav -map 0:v:0 -map 1:a:0 \
  -vf "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset medium -crf 18 -profile:v high -level 4.1 -g 60 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 256k -ar 48000 -movflags +faststart -metadata title="Kota di Dalam Kotak Kaca" \
  out/Kota-Dalam-Kotak-Kaca.mp4
echo "wrote out/Kota-Dalam-Kotak-Kaca.mp4"
