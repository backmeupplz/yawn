#!/bin/bash
# Captures native App Store screenshots on the 6.9" iPhone 17 Pro Max and 13" iPad Pro
# simulators with a clean app install and a 9:41 status bar.
# Output: appstore/screenshots/en-US/*.png and appstore/screenshots/en-US/ipad-13/*.png
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="$(pwd)/appstore/screenshots/en-US"
mkdir -p "$OUT/ipad-13"
APP="ios/build/DerivedData-debug/Build/Products/Debug-iphonesimulator/App.app"
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath ios/build/DerivedData-debug build >/tmp/yawn_ios_store_build.log 2>&1 \
  || { tail -30 /tmp/yawn_ios_store_build.log; exit 1; }
echo "built $APP"
cd ios/UITests
xcodegen generate >/dev/null
cd ../..

capture() {
  local udid="$1" dest="$2" label="$3"
  xcrun simctl boot "$udid" 2>/dev/null || true
  xcrun simctl bootstatus "$udid" -b >/dev/null 2>&1 || true
  xcrun simctl terminate "$udid" com.borodutch.yawn 2>/dev/null || true
  xcrun simctl uninstall "$udid" com.borodutch.yawn 2>/dev/null || true
  xcrun simctl install "$udid" "$APP"
  xcrun simctl status_bar "$udid" override --time "9:41" --dataNetwork wifi --wifiMode active --wifiBars 3 \
    --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100 >/dev/null 2>&1 || true
  rm -f "$dest"/*.png
  TEST_RUNNER_SHOTS_DIR="$dest" xcodebuild test -project ios/UITests/YawnUITests.xcodeproj -scheme YawnUITests \
    -destination "platform=iOS Simulator,id=$udid" -derivedDataPath ios/UITests/build \
    -only-testing:YawnUITests/StoreShots/testStoreShots 2>&1 | grep -E 'Test Case|error:|TEST (SUCCEEDED|FAILED)' || true
  echo "$label: $(ls "$dest"/*.png 2>/dev/null | wc -l | tr -d ' ') shots -> $dest"
  for f in "$dest"/*.png; do sips -g pixelWidth -g pixelHeight "$f" 2>/dev/null | grep pixel | awk '{print $2}' | tr '\n' 'x'; echo " $(basename "$f")"; done
  xcrun simctl status_bar "$udid" clear >/dev/null 2>&1 || true
}

PHONE=$(xcrun simctl list devices | sed -n 's/.*Yawn iPhone 17 Pro Max (\([0-9A-F-]*\)).*/\1/p' | head -1)
IPAD=$(xcrun simctl list devices | sed -n 's/.*Yawn iPad Pro 13 (\([0-9A-F-]*\)).*/\1/p' | head -1)
[ -n "$PHONE" ] || { echo "Create the Yawn iPhone 17 Pro Max simulator first"; exit 1; }
[ -n "$IPAD" ] || { echo "Create the Yawn iPad Pro 13 simulator first"; exit 1; }
capture "$PHONE" "$OUT" "iPhone 17 Pro Max"
capture "$IPAD" "$OUT/ipad-13" "iPad Pro 13"
