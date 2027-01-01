#!/usr/bin/env bash
# Encodes raw ZSky clips in cache/story-raw/*.raw.mp4 into scrub-ready web clips in public/story.
# Raw clips carry an end title card after the 5s of footage, so we trim to the first 5s,
# drop audio, keep keyframes every 0.5s (-g 12 at 24fps) and move the index up front.
set -euo pipefail
cd "$(dirname "$0")/.."
RAW=cache/story-raw
OUT=public/story
mkdir -p "$OUT"
for raw in "$RAW"/*.raw.mp4; do
  [ -e "$raw" ] || continue
  name=$(basename "$raw" .raw.mp4)
  ffmpeg -v error -y -i "$raw" -t 5 -an \
    -vf "scale=1280:720:flags=lanczos,fps=24" \
    -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p \
    -g 12 -keyint_min 12 -sc_threshold 0 -bf 0 \
    -movflags +faststart "$OUT/$name.mp4"
  ffmpeg -v error -y -ss 0.2 -i "$OUT/$name.mp4" -frames:v 1 -q:v 3 "$OUT/$name.jpg"
  printf '%s: mp4=%sKB poster=%sKB\n' "$name" "$(( $(wc -c < "$OUT/$name.mp4") / 1024 ))" "$(( $(wc -c < "$OUT/$name.jpg") / 1024 ))"
done
