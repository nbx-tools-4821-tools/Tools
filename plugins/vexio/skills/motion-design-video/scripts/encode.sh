#!/bin/bash
# Two-pass H.264 under a size cap + loudness-normalised AAC.
# usage: encode.sh <frames_dir> <audio.wav> <out.mp4> [fps=60] [max_MB=28]
set -e
F=$1; AU=$2; OUTF=$3; FPS=${4:-60}; MAXMB=${5:-28}
NF=$(ls "$F" | grep -c '^f_.*png$'); DUR=$(python3 -c "print($NF/$FPS)")
VB=$(python3 -c "d=$DUR; print(int(min(16000, (${MAXMB}*8*1024*0.965 - 256*d)/d)))")   # kbit/s
TMP=$(mktemp -d)
ffmpeg -y -loglevel error -i "$AU" -af "loudnorm=I=-14:TP=-1.0:LRA=9,afade=t=out:st=$(python3 -c "print(max(0,$DUR-0.6))"):d=0.6" -ar 48000 "$TMP/a.wav"
ffmpeg -y -loglevel error -framerate $FPS -i "$F/f_%05d.png" -c:v libx264 -preset slow -b:v ${VB}k -pass 1 -passlogfile "$TMP/p" -pix_fmt yuv420p -an -f mp4 /dev/null
ffmpeg -y -loglevel error -framerate $FPS -i "$F/f_%05d.png" -i "$TMP/a.wav" -c:v libx264 -preset slow -b:v ${VB}k -pass 2 -passlogfile "$TMP/p" -pix_fmt yuv420p -profile:v high -c:a aac -b:a 256k -shortest -movflags +faststart "$OUTF"
rm -rf "$TMP"; ls -la "$OUTF"
