#!/usr/bin/env bash
# Builds mobile + C# backend and starts both together (Web preview by default, or Android).
# Usage:
#   bash scripts/build-and-run.sh            # Build & run C# API + Web browser app
#   bash scripts/build-and-run.sh --android  # Build & run C# API + Android app
#   bash scripts/build-and-run.sh --no-api   # Build & run Web browser app without starting API
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

TARGET="web"
NO_API=0

for arg in "$@"; do
  case "$arg" in
    --android) TARGET="android" ;;
    --no-api) NO_API=1 ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: $0 [--android] [--no-api]" >&2
      exit 1
      ;;
  esac
done

# Step 1: Build mobile + backend cleanly via existing helper.
bash scripts/build.sh

# Step 2: Launch requested target.
if [ "$TARGET" = "android" ]; then
  API_PID=""
  cleanup() {
    trap - EXIT INT TERM
    [ -n "$API_PID" ] && kill "$API_PID" 2>/dev/null || true
  }
  trap cleanup EXIT INT TERM

  if [ "$NO_API" = 0 ] && command -v dotnet >/dev/null 2>&1; then
    echo "==> Starting C# API at http://localhost:5000"
    ( cd backend && ASPNETCORE_ENVIRONMENT=Development ASPNETCORE_URLS="http://localhost:5000" \
        exec dotnet run --no-build --no-launch-profile ) &
    API_PID=$!
    if command -v adb >/dev/null 2>&1; then
      adb reverse tcp:5000 tcp:5000 >/dev/null 2>&1 || true
    fi
  fi

  bash scripts/start-app.sh
else
  if [ "$NO_API" = 1 ]; then
    exec bash scripts/start-dev.sh --no-api
  else
    exec bash scripts/start-dev.sh
  fi
fi
