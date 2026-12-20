#!/usr/bin/env bash
# Installs mobile dependencies, type-checks mobile, builds the backend, and starts all services.
# Usage: ./scripts/build-and-run.sh [--android] [--no-api]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT"

echo "==> Installing mobile dependencies"
npm install --prefix mobile

echo "==> Type-checking mobile"
npm run typecheck --prefix mobile

echo "==> Building backend"
dotnet build backend

exec bash "$SCRIPT_DIR/start-all.sh" "$@" --no-build
