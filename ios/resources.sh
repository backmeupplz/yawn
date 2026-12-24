#!/bin/sh
# usage: ios/resources.sh <folder>
# Puts what the app shares with the web into the app bundle: the catalogue in every language, the three cloth pictures, and
# the timer's ambience and bells. A build phase of Yawn.xcodeproj; needs node, but no node modules.
set -e
OUT="${1:?usage: ios/resources.sh <folder>}"
cd "$(dirname "$0")/.."
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
node scripts/catalogue.mjs "$OUT/catalogue"
cp src/bed/wide.webp src/bed/tall.webp src/bed/plain.webp "$OUT/"
cp public/audio/ambient/rain.mp3 public/audio/ambient/ocean.mp3 public/audio/ambient/hum.mp3 public/audio/bells/bell-soft.mp3 public/audio/bells/bell-double.mp3 "$OUT/"
cp public/fonts/OFL.txt "$OUT/"
