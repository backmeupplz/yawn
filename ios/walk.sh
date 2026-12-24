#!/bin/bash
# usage: SIM=<udid> NAME=<se|max|duo|ipad> [SIDE=1] [WIDTH=<points, iPad>] [DUO=<checkout of github.com/tosbaha/duo-fold-control>] ios/walk.sh <folder for the screenshots> [test ...]
# Runs the UI tests on one simulator with the last build-for-testing (build/dd), against the server at BASE (ios/serve.mjs).
# Tests are Walk/testUsualText and Walk/testLargestText unless named, e.g. Fold. With DUO, the hinge of an iPhone Duo can move.
set -e
OUT="$(mkdir -p "${1:?folder for the screenshots}" && cd "$1" && pwd)"; shift
cd "$(dirname "$0")"
: "${SIM:?set SIM to a simulator udid}"
xcrun simctl boot "$SIM" 2>/dev/null || true
if [ -n "$DUO" ]; then
  [ -x "$DUO/tools/duo-hinge" ] || clang -fobjc-arc -framework Foundation -o "$DUO/tools/duo-hinge" "$DUO/tools/duo-hinge.m"
  "$DUO/tools/duo-hinge" -d "$SIM" closed # a test does not start on an unfolded Duo
  python3 "$DUO/tools/duo-hinge-server.py" --port 8765 > /dev/null 2>&1 &
  trap "kill $!" EXIT
fi
ONLY=()
for t in "${@:-Walk}"; do ONLY+=("-only-testing:YawnUITests/$t"); done
TEST_RUNNER_OUT="$OUT" TEST_RUNNER_NAME="${NAME:-device}" TEST_RUNNER_SIDE="$SIDE" TEST_RUNNER_DARK="${DARK:-0}" TEST_RUNNER_WIDTH="$WIDTH" TEST_RUNNER_BASE="${BASE:-http://localhost:8123}" \
  ${LANG_CODE:+env TEST_RUNNER_LANG_CODE=$LANG_CODE} \
  xcodebuild -project Yawn.xcodeproj -scheme Yawn -destination "id=$SIM" -derivedDataPath "${DD:-build/dd}" "${ONLY[@]}" test-without-building 2>&1 |
  tee "$OUT/${NAME:-device}${SIDE:+-side}.log" | grep -E "error:|passed|failed|skipped|lies on|reaches past|is off the screen|\*\* TEST" | sed "s#$PWD/##" || true
