#!/usr/bin/env bash
# Starts the backend API and Avora app (Vite web preview by default, or Android with --android).
# Usage: ./scripts/start-all.sh [--android] [--no-api] [--no-build]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT"

TARGET="web"
NO_API=0
NO_BUILD=0

for arg in "$@"; do
  case "$arg" in
    --android) TARGET="android" ;;
    --no-api) NO_API=1 ;;
    --no-build) NO_BUILD=1 ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: $0 [--android] [--no-api] [--no-build]" >&2
      exit 1
      ;;
  esac
done

if [ ! -d mobile/node_modules ]; then
  echo "==> mobile/node_modules missing; running npm install --prefix mobile"
  npm install --prefix mobile
fi

PIDS=()
cleanup() {
  trap - EXIT INT TERM
  for pid in "${PIDS[@]:-}"; do
    if [ -n "$pid" ]; then
      if command -v taskkill >/dev/null 2>&1; then
        taskkill //PID "$pid" //T //F >/dev/null 2>&1 || true
      fi
      kill "$pid" >/dev/null 2>&1 || true
    fi
  done
}
trap cleanup EXIT INT TERM

if [ "$NO_API" = 0 ]; then
  API_ARGS=()
  [ "$NO_BUILD" = 1 ] && API_ARGS+=(--no-build)
  bash "$SCRIPT_DIR/start-backend.sh" "${API_ARGS[@]}" &
  PIDS+=("$!")
fi

if [ "$TARGET" = "android" ]; then
  SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
  if [ -z "$SDK" ] && [ -n "${LOCALAPPDATA:-}" ] && [ -d "$LOCALAPPDATA/Android/Sdk" ]; then
    SDK="$LOCALAPPDATA/Android/Sdk"
    export ANDROID_HOME="$SDK"
  fi
  ADB_BIN="adb"
  if [ -n "$SDK" ] && [ -f "$SDK/platform-tools/adb.exe" ]; then
    ADB_BIN="$SDK/platform-tools/adb.exe"
  elif [ -n "$SDK" ] && [ -f "$SDK/platform-tools/adb" ]; then
    ADB_BIN="$SDK/platform-tools/adb"
  fi

  if command -v "$ADB_BIN" >/dev/null 2>&1 || [ -f "$ADB_BIN" ]; then
    [ "$NO_API" = 0 ] && "$ADB_BIN" reverse tcp:5000 tcp:5000 >/dev/null 2>&1 || true
    "$ADB_BIN" reverse tcp:8081 tcp:8081 >/dev/null 2>&1 || true
  fi

  echo "==> Starting Metro bundler"
  npm run start --prefix mobile &
  METRO_PID=$!
  PIDS+=("$METRO_PID")
  sleep 3

  echo "==> Launching Android app"
  npm run android --prefix mobile
  wait "$METRO_PID"
else
  echo "==> Starting Web preview (http://localhost:5173)"
  npm run dev --prefix mobile &
  WEB_PID=$!
  PIDS+=("$WEB_PID")
  wait "$WEB_PID"
fi
