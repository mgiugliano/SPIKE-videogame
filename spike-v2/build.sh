#!/bin/sh
# Rebuild spike-v2/index.html from the source parts in parts/.
# Usage: sh build.sh   (run from the spike-v2 folder)
set -e
cd "$(dirname "$0")"
{
  cat parts/00_head.html
  echo '<script>'
  cat parts/05_config.js
  echo '</script>'
  echo '<script>'
  for f in parts/10_core.js parts/15_strings.js parts/20_input.js parts/25_audio.js parts/30_model.js \
           parts/40_morph.js parts/50_view.js parts/60_levels.js parts/65_finale.js parts/70_states.js parts/80_main.js; do
    echo "/* ---- $(basename "$f") ---- */"
    cat "$f"
  done
  echo '</script>'
  cat parts/99_tail.html
} > index.html.new
mv index.html.new index.html
echo "built index.html ($(wc -c < index.html) bytes)"
