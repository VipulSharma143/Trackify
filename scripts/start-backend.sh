#!/usr/bin/env bash
# Starts the Avora ASP.NET Core backend API (http://localhost:5000).
# Usage: ./scripts/start-backend.sh [--watch] [--no-build]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT"

command -v dotnet >/dev/null 2>&1 || {
  echo "ERROR: .NET 10 SDK (dotnet) is required." >&2
  exit 1
}

WATCH=0
NO_BUILD=0
for arg in "$@"; do
  case "$arg" in
    --watch) WATCH=1 ;;
    --no-build) NO_BUILD=1 ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: $0 [--watch] [--no-build]" >&2
      exit 1
      ;;
  esac
done

echo "==> Starting backend API (http://localhost:5000)"
if [ "$WATCH" = 1 ]; then
  exec dotnet watch run --project backend --no-launch-profile
elif [ "$NO_BUILD" = 1 ]; then
  exec dotnet run --project backend --no-launch-profile --no-build
else
  exec dotnet run --project backend --no-launch-profile
fi
