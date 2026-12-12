#!/usr/bin/env bash
# Shared CI helper to accept Android SDK licenses and build the signed release APK
# with retry protection against transient Gradle Plugin Portal network failures.
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <output-apk-path>" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT_PATH="$1"
case "$OUT_PATH" in
  /*) ABS_OUT="$OUT_PATH" ;;
  *)  ABS_OUT="$ROOT/$OUT_PATH" ;;
esac

SDK_DIR="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
if [ -d "$SDK_DIR/cmdline-tools" ]; then
  yes | "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" --sdk_root="$SDK_DIR" --licenses >/dev/null 2>&1 || true
fi

KEYSTORE_PATH="$ROOT/mobile/android/app/release.keystore"
cleanup_keystore() {
  rm -f "$KEYSTORE_PATH"
}
trap cleanup_keystore EXIT

if [ -n "${ANDROID_KEYSTORE_BASE64:-}" ]; then
  if printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$KEYSTORE_PATH" 2>/dev/null; then
    echo "Decoded ANDROID_KEYSTORE_BASE64 into release.keystore for signed build."
  else
    printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 -D > "$KEYSTORE_PATH"
    echo "Decoded ANDROID_KEYSTORE_BASE64 into release.keystore for signed build."
  fi
fi

cd "$ROOT/mobile/android"
chmod +x ./gradlew

attempt=1
max_attempts=3
while [ "$attempt" -le "$max_attempts" ]; do
  extra_flags=""
  if [ "$attempt" -gt 1 ]; then
    echo "Retrying Gradle release build (attempt $attempt/$max_attempts)..."
    extra_flags="--refresh-dependencies"
  fi
  if ./gradlew assembleRelease --no-daemon --stacktrace $extra_flags; then
    break
  fi
  if [ "$attempt" -eq "$max_attempts" ]; then
    echo "::error::Gradle assembleRelease failed after $max_attempts attempts." >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  sleep 10
done

mkdir -p "$(dirname "$ABS_OUT")"
cp app/build/outputs/apk/release/app-release.apk "$ABS_OUT"
echo "Built release APK at $ABS_OUT"
