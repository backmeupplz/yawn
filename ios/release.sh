#!/bin/bash
# Builds, signs and uploads the iPhone and iPad app to App Store Connect (CI: .forgejo/workflows/release.yml).
#   ios/release.sh <version> <build number> [--no-upload]   (--no-upload stops after the export: build/export/Yawn.ipa)
# Needs node for the catalogue (ios/resources.sh, a build phase), but no node modules.
# No signing identity needed: archive unsigned, sign ad hoc with the app's identity, and App Store Connect signs it for
# distribution during the export (cloud signing with the API key in $API_PRIVATE_KEYS_DIR, default ~/.appstoreconnect/private_keys).
set -eo pipefail
cd "$(dirname "$0")"
TEAM=ACWP4F58HZ
BUNDLE=com.borodutch.yawn
KEY=${ASC_KEY_ID:-3FT23S9NSM}
ISSUER=${ASC_ISSUER_ID:-a18f42ff-6c44-410c-badf-50b11de8dbb8}
P8=${API_PRIVATE_KEYS_DIR:-$HOME/.appstoreconnect/private_keys}/AuthKey_$KEY.p8
VERSION="${1:?usage: ios/release.sh <version> <build number> [--no-upload]}"
BUILD="${2:?usage: ios/release.sh <version> <build number> [--no-upload]}"
rm -rf build/Yawn.xcarchive build/export build/sign.entitlements
xcodebuild -project Yawn.xcodeproj -scheme Yawn -configuration Release -destination 'generic/platform=iOS' \
  -archivePath build/Yawn.xcarchive -derivedDataPath build/release \
  MARKETING_VERSION="$VERSION" CURRENT_PROJECT_VERSION="$BUILD" CODE_SIGNING_ALLOWED=NO archive | grep -E 'error:|ARCHIVE'
cp Yawn.entitlements build/sign.entitlements
/usr/libexec/PlistBuddy -c "Add :application-identifier string $TEAM.$BUNDLE" \
  -c "Add :com.apple.developer.team-identifier string $TEAM" build/sign.entitlements > /dev/null
codesign -f -s - --entitlements build/sign.entitlements build/Yawn.xcarchive/Products/Applications/Yawn.app
xcodebuild -exportArchive -archivePath build/Yawn.xcarchive -exportPath build/export -exportOptionsPlist ExportOptions.plist \
  -allowProvisioningUpdates -authenticationKeyPath "$P8" -authenticationKeyID "$KEY" -authenticationKeyIssuerID "$ISSUER" | grep -E 'error:|EXPORT'
[ "${3:-}" = --no-upload ] && exit 0
xcrun altool --upload-app -f build/export/Yawn.ipa -t ios --apiKey "$KEY" --apiIssuer "$ISSUER" --p8-file-path "$P8"
