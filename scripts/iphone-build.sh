#!/bin/bash
# Builds the app for the iPhone simulator, and explains itself if that fails. Used by iphone-check.yml.
xcodebuild -workspace ios/Quests.xcworkspace -scheme Quests -configuration Release \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build \
  CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=- ONLY_ACTIVE_ARCH=NO ARCHS=arm64 > build.log 2>&1
code=$?
if [ $code -ne 0 ]; then
  echo "=== failed commands"; grep -A25 "The following build commands failed" build.log | cut -c1-500
  echo "=== errors"; grep -niE "error:|fatal|undefined symbol|not found for|exit code" build.log | grep -v "warning:" | sort -u | cut -c1-500 | head -40
  echo "=== around the first failure"; grep -n -m1 -B40 -A10 -iE "nonzero exit|^/.*error:|linker command failed" build.log | cut -c1-500
  echo "=== end"; tail -60 build.log | cut -c1-500
fi
exit $code
