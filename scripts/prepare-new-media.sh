#!/usr/bin/env bash
# Encodes the client's new phone clips for the web: H.264 MP4, VP9 WebM, and a WebP poster still.
# Source files are only read; outputs go to media/new/ (committed; the export copies them into public/media/new/).
# Usage: FFMPEG_PATH=/path/to/ffmpeg bash scripts/prepare-new-media.sh "/path/to/ML_Video"
set -euo pipefail
SRC="${1:?source folder}"
FF="${FFMPEG_PATH:?set FFMPEG_PATH}"
OUT="$(dirname "$0")/../media/new"
mkdir -p "$OUT"
encode() { # <source file> <slug>
  local in="$SRC/$1" slug="$2"
  "$FF" -hide_banner -loglevel error -y -i "$in" -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart "$OUT/$slug.mp4"
  "$FF" -hide_banner -loglevel error -y -i "$in" -an -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -deadline good -cpu-used 4 "$OUT/$slug.webm"
  "$FF" -hide_banner -loglevel error -y -ss 1 -i "$in" -frames:v 1 -vf "scale=720:-2" -q:v 82 "$OUT/$slug.webp"
  echo "$slug: $(du -h "$OUT/$slug.mp4" | cut -f1) mp4 · $(du -h "$OUT/$slug.webm" | cut -f1) webm · $(du -h "$OUT/$slug.webp" | cut -f1) poster"
}
encode grabfy-DCv4-XXz0bF-1.mp4 bridal-arm-sleeve
encode grabfy-DSPJIm8AQYN-1.mp4 palanquin-elephant-arm
encode grabfy-DHYWbIYTQ_F-1.mp4 chandelier-bride
encode grabfy-DG3IGzbuz8b-1.mp4 black-canvas-mandala
encode grabfy-DC0wKfLTxTX-1.mp4 hand-portrait-in-progress
encode grabfy-DSVXBBIAcjI-1.mp4 candlelit-bridal-hands
