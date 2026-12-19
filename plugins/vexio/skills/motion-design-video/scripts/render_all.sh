#!/bin/bash
# Full render with N parallel workers and automatic retry (Chromium occasionally drops a screenshot).
# usage: render_all.sh <project_dir> [workers=4] [W=1920] [H=1080] [fps=60] [sub=6]
set -u
P=$(cd "$1" && pwd); N=${2:-4}; W=${3:-1920}; H=${4:-1080}; FPS=${5:-60}; SUB=${6:-6}
HERE=$(cd "$(dirname "$0")" && pwd); OUT="$P/frames"; mkdir -p "$OUT"
for attempt in 1 2 3 4 5 6; do
  for ((w=0; w<N; w++)); do node "$HERE/render.js" --page "$P/web/index.html" --out "$OUT" --w $W --h $H --fps $FPS --sub $SUB --worker $w --workers $N > "$P/render_w$w.log" 2>&1 & done
  wait
  ok=1; for ((w=0; w<N; w++)); do grep -q "done (" "$P/render_w$w.log" || ok=0; done
  [ $ok = 1 ] && break
  echo "attempt $attempt incomplete, retrying (existing frames are kept)"
done
echo "RENDER_DONE $(ls "$OUT" | grep -c '^f_.*png$') frames in $OUT"
