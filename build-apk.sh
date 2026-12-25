#!/usr/bin/env bash
set -euo pipefail

# Build a signed, self-contained offline Android APK for Grandmaster Coach
# Uses Android SDK CLI tools directly (aapt2, javac, d8, zipalign, apksigner).

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
SDK="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="$SDK/build-tools/35.0.0"
PLATFORM_JAR="$SDK/platforms/android-35/android.jar"

OUT_DIR="$ROOT_DIR/dist"
WORK_DIR="$ANDROID_DIR/.build"
KEYSTORE="$ANDROID_DIR/release-key.jks"
APK_UNSIGNED="$WORK_DIR/app-unsigned.apk"
APK_ALIGNED="$WORK_DIR/app-aligned.apk"
APK_FINAL="$OUT_DIR/grandmaster-coach.apk"

echo "==> 1. Cleaning build directories & copying web assets..."
rm -rf "$WORK_DIR" "$ANDROID_DIR/assets/www"
mkdir -p "$WORK_DIR/compiled_res" "$WORK_DIR/gen" "$WORK_DIR/classes" "$WORK_DIR/dex" "$OUT_DIR" "$ANDROID_DIR/assets/www"

cp "$ROOT_DIR/index.html" "$ANDROID_DIR/assets/www/"
cp -r "$ROOT_DIR/css" "$ANDROID_DIR/assets/www/"
cp -r "$ROOT_DIR/js" "$ANDROID_DIR/assets/www/"

echo "==> 2. Compiling Android resources with aapt2..."
"$BUILD_TOOLS/aapt2" compile --dir "$ANDROID_DIR/res" -o "$WORK_DIR/compiled_res/res.zip"

echo "==> 3. Linking resources, manifest, and offline web assets..."
"$BUILD_TOOLS/aapt2" link \
  -I "$PLATFORM_JAR" \
  --manifest "$ANDROID_DIR/AndroidManifest.xml" \
  --java "$WORK_DIR/gen" \
  -A "$ANDROID_DIR/assets" \
  -o "$APK_UNSIGNED" \
  "$WORK_DIR/compiled_res/res.zip" \
  --auto-add-overlay

echo "==> 4. Compiling Java sources..."
javac \
  --release 11 \
  -cp "$PLATFORM_JAR" \
  -d "$WORK_DIR/classes" \
  "$WORK_DIR/gen/com/grandmastercoach/app/R.java" \
  "$ANDROID_DIR/src/com/grandmastercoach/app/MainActivity.java"

echo "==> 5. Converting bytecode to classes.dex with d8..."
find "$WORK_DIR/classes" -name '*.class' > "$WORK_DIR/classes.list"
"$BUILD_TOOLS/d8" \
  --lib "$PLATFORM_JAR" \
  --min-api 23 \
  --output "$WORK_DIR/dex" \
  @"$WORK_DIR/classes.list"

echo "==> 6. Adding classes.dex into APK..."
(cd "$WORK_DIR/dex" && zip -q "$APK_UNSIGNED" classes.dex)

echo "==> 7. Zipaligning APK..."
"$BUILD_TOOLS/zipalign" -f -p 4 "$APK_UNSIGNED" "$APK_ALIGNED"

echo "==> 8. Signing APK (v1 + v2 + v3)..."
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass "grandmaster123" \
    -keypass "grandmaster123" \
    -alias "gmcoach" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=Grandmaster Coach, OU=Chess, O=GrandmasterCoach, L=Cairo, S=Cairo, C=EG"
fi

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass "pass:grandmaster123" \
  --key-pass "pass:grandmaster123" \
  --ks-key-alias "gmcoach" \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "$APK_FINAL" \
  "$APK_ALIGNED"

echo "==> 9. Verifying APK signature..."
"$BUILD_TOOLS/apksigner" verify --print-certs "$APK_FINAL"
ls -lh "$APK_FINAL"
echo "DONE: $APK_FINAL"
