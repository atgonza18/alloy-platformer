#!/bin/bash
# Offline C++17 motion study. Run from any working directory on macOS or Linux.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
take="${1:-all}"
case "$take" in
  idle|run|jump|all|check) ;;
  *) echo 'Usage: bash render.sh [idle|run|jump|all|check] [new output directory]' >&2; exit 2 ;;
esac
compiler="${CXX:-c++}"
scratch="$(mktemp -d "${TMPDIR:-/tmp}/kiln-cpp.XXXXXXXX")"
"$compiler" -std=c++17 -O1 "$here/check.cpp" -o "$scratch/check"
"$scratch/check"
if [[ "$take" == check ]]; then exit 0; fi
command -v ffmpeg >/dev/null
command -v ffprobe >/dev/null
out="${2:-$PWD/kiln-export-$(date +%Y%m%d-%H%M%S)}"
mkdir "$out"
"$compiler" -std=c++17 -O3 -ffast-math "$here/studio.cpp" -o "$scratch/studio"
render_take() {
  local clip="$1" count="$2" poster="$3"
  local movie="$out/kiln-$clip.mp4" actual
  # Width, first frame, frame count, samples per axis and rest multiplier.
  # Resting 3x the CPU time limits the renderer to about 1/4 of one core.
  "$scratch/studio" "$clip" 1280 0 "$count" 2 3 |
    ffmpeg -hide_banner -loglevel error -threads 1 -filter_threads 1 \
      -f rawvideo -pix_fmt rgb24 -s 1280x720 -r 60 -i - -an \
      -vf 'scale=out_color_matrix=bt709:out_range=limited,format=yuv420p' \
      -color_primaries bt709 -colorspace bt709 -color_trc bt709 \
      -c:v libx264 -threads 1 -preset veryfast -tune zerolatency -crf 15 \
      -movflags +faststart -n "$movie"
  actual="$(ffprobe -loglevel error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$movie")"
  [[ "$actual" == "$count" ]] || { echo "Expected $count frames, received $actual" >&2; exit 1; }
  ffmpeg -hide_banner -loglevel error -threads 1 -filter_threads 1 \
    -i "$movie" -vf "select=eq(n\\,$poster)" -frames:v 1 -q:v 2 -threads 1 -n "$out/$clip.jpg"
}
if [[ "$take" == all || "$take" == idle ]]; then render_take idle 360 0; fi
if [[ "$take" == all || "$take" == run ]]; then render_take run 280 10; fi
if [[ "$take" == all || "$take" == jump ]]; then render_take jump 324 45; fi
if [[ "$take" == all ]]; then
  (
    cd "$out"
    cat > sequence.ffconcat <<'FFLIST'
ffconcat version 1.0
file kiln-idle.mp4
duration 6.000000
file kiln-run.mp4
duration 4.666667
file kiln-jump.mp4
duration 5.400000
FFLIST
    ffmpeg -hide_banner -loglevel error -f concat -safe 1 -i sequence.ffconcat \
      -c copy -movflags +faststart -n kiln-motion.mp4
  )
  # Keep the original concept link usable even outside the project.
  cp "$here/../../character-concepts/02-kiln.png" "$out/concept.png"
  sed 's|../character-concepts/02-kiln.png|concept.png|g' "$here/../index.html" > "$out/index.html"
fi
printf '\nSaved to %s\n' "$out"
