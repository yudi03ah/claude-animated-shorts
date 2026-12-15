#!/bin/sh
# Final checks: streams, exact duration / frame count, loudness, black and frozen stretches, one frame per shot.
cd "$(dirname "$0")/.."
F=${1:-out/Kota-Dalam-Kotak-Kaca.mp4}
ffprobe -v error -show_entries stream=index,codec_name,width,height,r_frame_rate,pix_fmt,color_range,sample_rate,channels,duration \
  -show_entries format=duration,size,bit_rate -of default=nw=1 "$F"
echo "video frames: $(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$F" | tr -dc 0-9)"
ffmpeg -hide_banner -nostats -i "$F" -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|LRA|Peak):"
ffmpeg -hide_banner -nostats -i "$F" -map 0:v -vf "blackdetect=d=0.4:pic_th=0.97,freezedetect=n=0.0008:d=3" -f null - 2>&1 \
  | grep -E "black_start|freeze_start|freeze_duration" | sed 's/.*\] //'
node -e 'const s=require("./out/shots.json"); console.log(s.map(x=>Math.round((x.t0+x.t1)/2*30)).join(","))' > out/qa_frames.txt
mkdir -p out/qa
ffmpeg -v error -y -i "$F" -vf "select='$(node -e 'const f=require("fs").readFileSync("out/qa_frames.txt","utf8").trim().split(","); console.log(f.map(n=>"eq(n\\,"+n+")").join("+"))')',scale=384:-1,tile=8x7" -vsync vfr out/qa/sheet_%02d.jpg
ls out/qa
