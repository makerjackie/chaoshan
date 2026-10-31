#!/usr/bin/env bash
# Delivery encode: 4K30 H.264 (TV-range yuv420p), loudness to -14 LUFS (measured gain + limiter,
# true peak under -1 dBTP), AAC 192k, faststart, plus a contact sheet.
# Usage: bash tools/finish.sh [raw.mp4 out.mp4]   (default: the narrated promo)
set -euo pipefail
cd "$(dirname "$0")/.."
raw="${1:-renders/chaoshan-promo-raw.mp4}"
out="${2:-renders/chaoshan-promo-4k30.mp4}"
i=$(ffmpeg -hide_banner -i "$raw" -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p' | python3 -c "import json,sys; print(json.load(sys.stdin)['input_i'])")
gain=$(python3 -c "print(round(-14 - float('$i'), 2))")
ffmpeg -loglevel error -y -i "$raw" \
  -vf "scale=out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 18 -profile:v high -level 5.1 -r 30 -g 60 \
  -af "volume=${gain}dB,alimiter=limit=0.68:attack=2:release=60:level=false" \
  -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$out"
ffmpeg -loglevel error -y -i "$out" -vf "fps=1/2,scale=640:-2,tile=5x6:padding=4" -frames:v 1 -q:v 3 "${out%.mp4}-sheet.jpg"
echo "== $out"
ffmpeg -hide_banner -nostats -i "$out" -af ebur128=peak=true -f null - 2>&1 | grep -A14 Summary | grep -E " I:|Peak:" | sed 's/^ */   /'
ffprobe -v error -show_entries stream=width,height,r_frame_rate -show_entries format=duration,size -of compact=p=0 "$out"
