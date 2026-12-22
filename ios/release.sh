#!/bin/bash
# Builds, signs and uploads the iPhone/iPad app to App Store Connect.
#   ios/release.sh <version> <build number> [--no-upload]
# No signing identity needed: archive unsigned, sign ad hoc with the app's identity, and App Store Connect signs it for
# distribution during the export (cloud signing with the API key in $API_PRIVATE_KEYS_DIR).
set -eo pipefail
cd "$(dirname "$0")/.."
TEAM=ACWP4F58HZ
BUNDLE=com.borodutch.yawn
KEY=${ASC_KEY_ID:-3FT23S9NSM}
ISSUER=${ASC_ISSUER_ID:-a18f42ff-6c44-410c-badf-50b11de8dbb8}
P8=${API_PRIVATE_KEYS_DIR:-$HOME/.appstoreconnect/private_keys}/AuthKey_$KEY.p8
VERSION="${1:?usage: ios/release.sh <version> <build number> [--no-upload]}"
BUILD="${2:?usage: ios/release.sh <version> <build number> [--no-upload]}"
OUT=ios/build
rm -rf "$OUT/Yawn.xcarchive" "$OUT/export" "$OUT/sign.entitlements"
# The web bundle is copied into the app by Capacitor; build fresh before archiving.
npm run typecheck >/dev/null
npm run build >/dev/null
npx cap sync ios >/dev/null
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$OUT/Yawn.xcarchive" -derivedDataPath "$OUT/DerivedData" \
  MARKETING_VERSION="$VERSION" CURRENT_PROJECT_VERSION="$BUILD" CODE_SIGNING_ALLOWED=NO archive | grep -E 'error:|ARCHIVE'
/usr/libexec/PlistBuddy -c "Add :application-identifier string $TEAM.$BUNDLE" \
  -c "Add :com.apple.developer.team-identifier string $TEAM" "$OUT/sign.entitlements" > /dev/null
codesign -f -s - --entitlements "$OUT/sign.entitlements" "$OUT/Yawn.xcarchive/Products/Applications/App.app"
xcodebuild -exportArchive -archivePath "$OUT/Yawn.xcarchive" -exportPath "$OUT/export" -exportOptionsPlist ios/ExportOptions.plist \
  -allowProvisioningUpdates -authenticationKeyPath "$P8" -authenticationKeyID "$KEY" -authenticationKeyIssuerID "$ISSUER" | grep -E 'error:|EXPORT'
[ "${3:-}" = --no-upload ] && exit 0
xcrun altool --upload-app -f "$OUT/export/App.ipa" -t ios --apiKey "$KEY" --apiIssuer "$ISSUER" --p8-file-path "$P8"
