#!/usr/bin/env bash
# Resolves the release version and release notes strictly from CHANGELOG.md.
# Never auto-bumps versions or generates changelog entries from git commits:
# only releases when the top `## [X.Y.Z]` heading under `<!-- release-entries -->`
# is not yet tagged in git.
#
# Usage: scripts/release.sh [--dry-run]
set -euo pipefail

DRY_RUN=0
[ "${1:-}" = "--dry-run" ] && DRY_RUN=1
OUT_DIR="${RELEASE_OUT_DIR:-release-out}"
HEAD_REF="${RELEASE_HEAD_REF:-HEAD}"

emit() {
  echo "$1"
  [ -n "${GITHUB_OUTPUT:-}" ] && echo "$1" >> "$GITHUB_OUTPUT"
  return 0
}

extract_changelog_section() {
  local ver="$1"
  [ -f CHANGELOG.md ] || return 1
  awk -v target="## [$ver]" '
    index($0, target) == 1 { in_sec = 1; next }
    in_sec && /^## / { exit }
    in_sec { print }
  ' CHANGELOG.md | sed -e '/./,$!d' -e :a -e '/^\n*$/{$d;N;ba' -e '}'
}

HEAD_SHA="$(git rev-parse "$HEAD_REF")"

# Idempotency: if this commit already carries a release tag, do nothing.
EXISTING_TAG="$(git tag --points-at "$HEAD_SHA" --list 'v[0-9]*.[0-9]*.[0-9]*' | head -n1)"
if [ -n "$EXISTING_TAG" ]; then
  echo "Commit $HEAD_SHA is already released as $EXISTING_TAG."
  emit "release=false"
  exit 0
fi

CHANGELOG_VER=""
if [ -f CHANGELOG.md ]; then
  CHANGELOG_VER="$(awk '/<!-- release-entries -->/{flag=1;next} flag && /^## \[[0-9]+\.[0-9]+\.[0-9]+\]/{ match($0, /[0-9]+\.[0-9]+\.[0-9]+/); print substr($0, RSTART, RLENGTH); exit }' CHANGELOG.md || true)"
fi

if [ -z "$CHANGELOG_VER" ]; then
  echo "No SemVer release heading found under <!-- release-entries --> in CHANGELOG.md. Skipping release."
  emit "release=false"
  exit 0
fi

if git rev-parse -q --verify "refs/tags/v$CHANGELOG_VER" >/dev/null; then
  echo "Top CHANGELOG.md version v$CHANGELOG_VER is already tagged. Add a new ## [X.Y.Z] entry to release."
  emit "release=false"
  exit 0
fi

BODY="$(extract_changelog_section "$CHANGELOG_VER" || true)"
if [ -z "$BODY" ]; then
  echo "ERROR: CHANGELOG.md section ## [$CHANGELOG_VER] is empty. Write your changelog notes before releasing." >&2
  emit "release=false"
  exit 1
fi

if [ "$DRY_RUN" = 0 ]; then
  mkdir -p "$OUT_DIR"
  echo "$CHANGELOG_VER" > "$OUT_DIR/version.txt"
  printf '%s\n' "$BODY" > "$OUT_DIR/release-notes.md"
fi

echo "Resolved release v$CHANGELOG_VER directly from CHANGELOG.md."
emit "release=true"
emit "version=$CHANGELOG_VER"
emit "tag=v$CHANGELOG_VER"
