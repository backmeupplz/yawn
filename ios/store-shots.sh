#!/bin/bash
# Takes the five App Store screenshots of the real app in every language, into $OUT/<language>/<display>/<n>.png, and puts them
# under the captions of appstore/<locale>/listing.md with ios/compose.mjs. The debug app's launch arguments (Hooks.swift) open
# each screen, so nothing depends on translated labels.
#   DEVICE   simulator udid: an iPhone 17 Pro Max (6.9"), an iPad Pro 13-inch, or an iPhone Duo
#   DISPLAY_NAME  iphone | ipad-13 | duo-outer | duo-inner
#   HINGE    path to duo-hinge (github.com/tosbaha/duo-fold-control), for the two displays of a Duo
#   LANGS    languages to take, e.g. "de ar" (default: every language in Localizable.xcstrings)
#   BASE     where the recordings are (default https://useyawn.com; ios/serve.mjs serves local ones)
#   OUT      folder for the raw pictures (default build/store)
#   RAW=1    stop before the captions
set -e
cd "$(dirname "$0")"
: "${DEVICE:?a simulator udid}" "${DISPLAY_NAME:?iphone, ipad-13, duo-outer or duo-inner}"
LANGS="${LANGS:-$(node -p 'const s = JSON.parse(require("fs").readFileSync("Yawn/Localizable.xcstrings")).strings; [...new Set(Object.values(s).flatMap((v) => Object.keys(v.localizations)))].join(" ")')}"
OUT="$(mkdir -p "${OUT:-build/store}" && cd "${OUT:-build/store}" && pwd)"
ID=com.borodutch.yawn
xcrun simctl boot "$DEVICE" 2>/dev/null || true
xcrun simctl bootstatus "$DEVICE" > /dev/null
xcrun simctl status_bar "$DEVICE" override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100
xcodebuild -project Yawn.xcodeproj -scheme Yawn -destination "id=$DEVICE" -derivedDataPath "${DD:=build/dd}" build > "$OUT/build.log" 2>&1 || { tail -30 "$OUT/build.log"; exit 1; }
xcrun simctl install "$DEVICE" "$DD"/Build/Products/Debug-iphonesimulator/Yawn.app
SCREEN=()
case "$DISPLAY_NAME" in
  duo-outer) "${HINGE:?path to duo-hinge}" -d "$DEVICE" closed; SCREEN=(--display=1) ;;
  duo-inner) "${HINGE:?path to duo-hinge}" -d "$DEVICE" flat; SCREEN=(--display=3) ;; # as `simctl io enumerate` numbers them
esac
for lang in $LANGS; do
  mkdir -p "$OUT/$lang/$DISPLAY_NAME"
  shot() { # <n> <seconds> <launch arguments>
    local n=$1 wait=$2; shift 2
    xcrun simctl terminate "$DEVICE" $ID 2>/dev/null || true
    xcrun simctl launch "$DEVICE" $ID -AppleLanguages "($lang)" -AppleLocale "$lang" -base "${BASE:-https://useyawn.com}" -nomail 1 "$@" > /dev/null
    sleep "$wait"
    xcrun simctl io "$DEVICE" screenshot "${SCREEN[@]}" "$OUT/$lang/$DISPLAY_NAME/$n.png" > /dev/null 2>&1
  }
  shot 1 "${WAIT:-8}" -fresh 1 -dark 0 -hour 13 -page nsdr -minutes 20
  shot 2 "${WAIT:-8}" -fresh 1 -dark 0 -hour 13 -page nsdr -playlong nsdr -part 0.55 -awake 1
  shot 3 "${WAIT:-8}" -fresh 1 -dark 0 -hour 19 -page hypnosis -minutes 10
  shot 4 "${WAIT:-8}" -fresh 1 -dark 0 -hour 13 -page timer -minutes 60 -bell 15 -ambience rain
  shot 5 "${WAIT:-8}" -fresh 1 -dark 0 -hour 13 -page you -week 1 -loved yawn-nightfall-15,yawn-deep-rest-20
  echo "$lang: $(ls "$OUT/$lang/$DISPLAY_NAME" | tr '\n' ' ')"
done
xcrun simctl terminate "$DEVICE" $ID 2>/dev/null || true
xcrun simctl status_bar "$DEVICE" clear
[ -n "$RAW" ] || node compose.mjs "$OUT" $LANGS
