#!/usr/bin/env bash
# Encodes the clips that replace the site's photographs (video-media branch): H.264 MP4, VP9 WebM, and a WebP poster
# (the clip's first frame, so the swap from poster to film has no jump). Same size, frame rate, colour and length as
# the source; no audio (they play muted). The bitrate is capped by length so each file stays under about 3.7 MB.
# Source files are only read; outputs go to public/video/ (committed; the static export does not touch this folder).
# Usage: FFMPEG_PATH=/path/to/ffmpeg bash scripts/prepare-video-media.sh "/path/to/ML_Video"
set -euo pipefail
SRC="${1:?source folder}"
FF="${FFMPEG_PATH:?set FFMPEG_PATH}"
OUT="$(dirname "$0")/../public/video"
mkdir -p "$OUT"
encode() { # <source file, relative to SRC> <slug>
  local in="$SRC/$1" slug="$2" dur cap
  dur=$( ("$FF" -hide_banner -i "$in" 2>&1 || true) | sed -nE 's/.*Duration: ([0-9]+):([0-9]+):([0-9.]+).*/\1 \2 \3/p' | awk '{print $1*3600+$2*60+$3}')
  cap=$(awk -v d="$dur" 'BEGIN { c = int(3.7 * 8 * 1000 / d); print (c > 4000 ? 4000 : c) }') # kbit/s
  "$FF" -hide_banner -loglevel error -y -i "$in" -an -c:v libx264 -preset slow -crf 23 -maxrate "${cap}k" -bufsize "$((cap * 2))k" \
    -pix_fmt yuv420p -movflags +faststart "$OUT/$slug.mp4"
  "$FF" -hide_banner -loglevel error -y -i "$in" -an -c:v libvpx-vp9 -crf 34 -b:v "${cap}k" -row-mt 1 -deadline good -cpu-used 2 \
    -pix_fmt yuv420p "$OUT/$slug.webm"
  "$FF" -hide_banner -loglevel error -y -i "$in" -frames:v 1 -q:v 80 "$OUT/$slug.webp"
  echo "$slug: ${dur}s cap ${cap}k · $(du -k "$OUT/$slug.mp4" | cut -f1)K mp4 · $(du -k "$OUT/$slug.webm" | cut -f1)K webm · $(du -k "$OUT/$slug.webp" | cut -f1)K poster"
}
encode video/service-bridal-ceremony.mp4 bridal-ceremony-home
encode video/service-party-events.mp4 party-flower-arch
encode video/service-arabic-palms.mp4 arabic-palms-candlelit
encode video/signature-arabic-lamp.mp4 arabic-hand-lamp
encode video/signature-bridal-hands.mp4 bride-hands-to-face
encode video/hero-bride-hands.mp4 bride-hands-cushion
encode video/work-traditional-palm.mp4 peacock-palm-pair
encode video/signature-portrait.mp4 portrait-back-hand
encode video/signature-wedding-story.mp4 wedding-story-arm
encode video/contact-wedding-moments.mp4 wedding-moments
encode video/footer-name.mp4 arm-panorama
encode video/hero-hand-cushion.mp4 hand-on-cushion
encode video/about-3-left.mp4 studio-stations
encode video/work-bridal-feet.mp4 bridal-feet
encode video/about-monument.mp4 monument-session
encode video/work-peacock.mp4 peacock-arm
encode video/work-minimal-vine.mp4 minimal-vine
encode grabfy-DY_41WGBpUB-1.mp4 home-session-palm
encode grabfy-DUh0R7dASYy-1.mp4 stage-ceremony
