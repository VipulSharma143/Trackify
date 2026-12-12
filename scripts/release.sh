#!/usr/bin/env bash
# Resolves the next release version and release notes for GitHub Releases.
# Respects explicit unreleased versions from CHANGELOG.md when present and newer
# than the latest git tag; otherwise bumps semantically from Conventional Commits.
#
# Usage: scripts/release.sh [--dry-run]
set -euo pipefail

DRY_RUN=0
[ "${1:-}" = "--dry-run" ] && DRY_RUN=1
FORCE_ANY="${FORCE_RELEASE_ON_ANY_COMMIT:-false}"
OUT_DIR="${RELEASE_OUT_DIR:-release-out}"
REPO_URL="${RELEASE_REPO_URL:-}"
HEAD_REF="${RELEASE_HEAD_REF:-HEAD}"

emit() {
  echo "$1"
  [ -n "${GITHUB_OUTPUT:-}" ] && echo "$1" >> "$GITHUB_OUTPUT"
  return 0
}

semver_gt() {
  # Returns 0 if $1 > $2 (SemVer MAJOR.MINOR.PATCH)
  local a="$1" b="$2"
  IFS=. read -r a1 a2 a3 <<< "$a"
  IFS=. read -r b1 b2 b3 <<< "$b"
  if [ "$a1" -ne "$b1" ]; then [ "$a1" -gt "$b1" ]; return $?; fi
  if [ "$a2" -ne "$b2" ]; then [ "$a2" -gt "$b2" ]; return $?; fi
  [ "$a3" -gt "$b3" ]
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

LAST_TAG="$(git describe --tags --match 'v[0-9]*.[0-9]*.[0-9]*' --abbrev=0 "$HEAD_REF" 2>/dev/null || true)"
if [ -n "$LAST_TAG" ]; then RANGE="$LAST_TAG..$HEAD_REF"; else RANGE="$HEAD_REF"; fi

BREAKING=(); FEAT=(); FIX=(); PERF=(); SEC=(); DEPS=(); DOCS=(); REFACTOR=(); OTHER=()
SUBJECT_RE='^([a-z]+)(\(([^)]+)\))?(!)?: (.+)$'

while IFS= read -r -d $'\x1e' record; do
  record="${record#$'\n'}"
  [ -z "$record" ] && continue
  sha="${record%%$'\x1f'*}"; rest="${record#*$'\x1f'}"
  subject="${rest%%$'\x1f'*}"; body="${rest#*$'\x1f'}"
  short="${sha:0:7}"
  if [[ "$subject" =~ $SUBJECT_RE ]]; then
    type="${BASH_REMATCH[1]}"; scope="${BASH_REMATCH[3]}"; bang="${BASH_REMATCH[4]}"; desc="${BASH_REMATCH[5]}"
    line="$desc"
    [ -n "$scope" ] && line="**$scope:** $desc"
    line="$line ($short)"
    if [ -n "$bang" ] || printf '%s' "$body" | grep -qE '^BREAKING[ -]CHANGE:'; then
      BREAKING+=("$line")
    fi
    case "$type" in
      feat) FEAT+=("$line") ;;
      fix) FIX+=("$line") ;;
      perf) PERF+=("$line") ;;
      security) SEC+=("$line") ;;
      deps) DEPS+=("$line") ;;
      docs) DOCS+=("$line") ;;
      refactor) REFACTOR+=("$line") ;;
      *) OTHER+=("$line") ;;
    esac
  else
    OTHER+=("$subject ($short)")
  fi
done < <(git log --no-merges --format='%H%x1f%s%x1f%b%x1e' "$RANGE")

BUMP="none"
[ "${#FIX[@]}" -gt 0 ] || [ "${#PERF[@]}" -gt 0 ] || [ "${#SEC[@]}" -gt 0 ] || [ "${#DEPS[@]}" -gt 0 ] && BUMP="patch"
[ "${#FEAT[@]}" -gt 0 ] && BUMP="minor"
[ "${#BREAKING[@]}" -gt 0 ] && BUMP="major"

COMMIT_COUNT="$(git rev-list --count "$RANGE" 2>/dev/null || echo 0)"
if [ "$BUMP" = "none" ] && [ "$FORCE_ANY" = "true" ] && [ "$COMMIT_COUNT" -gt 0 ]; then
  BUMP="patch"
  if [ "${#DOCS[@]}" -eq 0 ] && [ "${#REFACTOR[@]}" -eq 0 ] && [ "${#OTHER[@]}" -eq 0 ]; then
    OTHER+=("Release promotion to main (${HEAD_SHA:0:7})")
  fi
fi

# Prefer explicit top SemVer entry in CHANGELOG.md when untagged and newer than LAST_TAG.
CHANGELOG_VER=""
if [ -f CHANGELOG.md ]; then
  CHANGELOG_VER="$(awk '/<!-- release-entries -->/{flag=1;next} flag && /^## \[[0-9]+\.[0-9]+\.[0-9]+\]/{ match($0, /[0-9]+\.[0-9]+\.[0-9]+/); print substr($0, RSTART, RLENGTH); exit }' CHANGELOG.md || true)"
fi

NEXT=""
if [ -n "$CHANGELOG_VER" ] && ! git rev-parse -q --verify "refs/tags/v$CHANGELOG_VER" >/dev/null; then
  if [ -z "$LAST_TAG" ] || semver_gt "$CHANGELOG_VER" "${LAST_TAG#v}"; then
    NEXT="$CHANGELOG_VER"
  fi
fi

if [ -z "$NEXT" ]; then
  if [ "$BUMP" = "none" ]; then
    echo "No releasable commits (feat/fix/perf/security/deps/breaking) since ${LAST_TAG:-the beginning}."
    emit "release=false"
    exit 0
  fi

  if [ -z "$LAST_TAG" ]; then
    NEXT="1.0.0"
  else
    IFS=. read -r MAJ MIN PAT <<< "${LAST_TAG#v}"
    case "$BUMP" in
      major) NEXT="$((MAJ + 1)).0.0" ;;
      minor) NEXT="$MAJ.$((MIN + 1)).0" ;;
      patch) NEXT="$MAJ.$MIN.$((PAT + 1))" ;;
    esac
  fi
fi

if git rev-parse -q --verify "refs/tags/v$NEXT" >/dev/null; then
  echo "ERROR: tag v$NEXT already exists but is not on this commit." >&2
  exit 1
fi

section() {
  local title="$1"; shift
  [ "$#" -eq 0 ] && return 0
  printf '### %s\n' "$title"
  printf -- '- %s\n' "$@"
  printf '\n'
}

DATE="$(date -u +%Y-%m-%d)"
COMMIT_BODY="$(
  section "Breaking Changes" "${BREAKING[@]}"
  section "Added" "${FEAT[@]}"
  section "Fixed" "${FIX[@]}"
  section "Security" "${SEC[@]}"
  section "Performance" "${PERF[@]}"
  section "Dependencies" "${DEPS[@]}"
  section "Changed" "${REFACTOR[@]}"
  section "Documentation" "${DOCS[@]}"
  section "Other Changes" "${OTHER[@]}"
)"

CHANGELOG_BODY="$(extract_changelog_section "$NEXT" || true)"
if [ -n "$CHANGELOG_BODY" ]; then
  BODY="$CHANGELOG_BODY"
else
  BODY="$COMMIT_BODY"
fi

if [ "$DRY_RUN" = 0 ]; then
  mkdir -p "$OUT_DIR"
  echo "$NEXT" > "$OUT_DIR/version.txt"
  { printf '## [%s] - %s\n\n' "$NEXT" "$DATE"; printf '%s\n' "$BODY"; } > "$OUT_DIR/changelog-entry.md"
  {
    printf '%s\n\n' "$BODY"
    if [ -n "$LAST_TAG" ] && [ -n "$REPO_URL" ]; then
      printf '**Full changelog:** %s/compare/%s...v%s\n' "$REPO_URL" "$LAST_TAG" "$NEXT"
    fi
  } > "$OUT_DIR/release-notes.md"
fi

echo "Previous tag: ${LAST_TAG:-none}; next: v$NEXT (source: $([ -n "$CHANGELOG_BODY" ] && echo "CHANGELOG.md" || echo "git-log"))"
emit "release=true"
emit "version=$NEXT"
emit "tag=v$NEXT"
