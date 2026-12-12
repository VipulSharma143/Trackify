# Release Process

## Versioning
Semantic Versioning `MAJOR.MINOR.PATCH` with tags `vMAJOR.MINOR.PATCH`:
- `MAJOR` breaking changes, `MINOR` new features, `PATCH` fixes.
- Only the maintainer-written SemVer heading directly under `<!-- release-entries -->` in [CHANGELOG.md](CHANGELOG.md) (for example `## [X.Y.Z] - YYYY-MM-DD`) drives releases: `scripts/release.sh` reads that exact version (`vX.Y.Z`) and extracts the exact release notes into `release-out/release-notes.md`.
- If the top entry in `CHANGELOG.md` is already tagged in git (or empty), `scripts/release.sh` emits `release=false` and skips creating a release. CI never auto-bumps versions, never generates commit-log changelogs, and never opens bot PRs editing `CHANGELOG.md`.

## How a Release Happens
1. Before releasing, write the new `## [X.Y.Z] - YYYY-MM-DD` section directly under `<!-- release-entries -->` in [CHANGELOG.md](CHANGELOG.md) and run `node scripts/sync-version.mjs` (or let CI sync build files from your `CHANGELOG.md`).
2. Contributors open a PR `master` -> `main`. **Production checks** validates code quality and prints the release preview from `CHANGELOG.md`.
3. An authorized maintainer merges into `main`, starting **Deploy production** (`.github/workflows/deploy-production.yml`):
   - runs `_quality.yml`,
   - syncs device version targets (`scripts/sync-version.mjs`), builds Web preview, builds the Android APK (`publish/apk/avora-release.apk`) via `scripts/build-android-release.sh`, and publishes the `.NET 10` backend bundle,
   - runs `deploy` when `vars.DEPLOY_ENABLED == 'true'` (otherwise skipped),
   - invokes **Release** (`.github/workflows/release.yml`).
4. **Release** (`.github/workflows/release.yml`):
   - reads the exact version & notes from `CHANGELOG.md` via `scripts/release.sh` (skips if that tag already exists),
   - syncs `version`/`buildCode` across app configs via `scripts/sync-version.mjs`,
   - builds the release Android APK (`release-out/avora-$TAG.apk`) and generates `ota-manifest.json` + `index.android.bundle` via `scripts/publish-ota.mjs`,
   - creates git tag `$TAG` and publishes the GitHub Release with `avora-$TAG.apk`, `ota-manifest.json`, `index.android.bundle`, `CHANGELOG-$TAG.md`, and your exact release notes from `CHANGELOG.md`.

## In-App Updates (OTA + GitHub Release Fallback)
Every GitHub Release automatically uploads `ota-manifest.json` and `index.android.bundle`, so **Settings → App Updates** automatically detects and installs compatible JS updates for users without requiring manual APK downloads. If native Android code changes (`OTA_RUNTIME_VERSION` is bumped in `mobile/android/app/build.gradle`), the app automatically prompts **Download App Update (APK)** pointing to the GitHub Release asset. See [OTA_UPDATE_GUIDE.md](OTA_UPDATE_GUIDE.md).

## Safety Guarantees & Rollback
- Tags are created only from `main`, never duplicated, and skipped on failed builds.
- Manual trigger: **Actions -> Release -> Run workflow** on `main`.
- Rollback procedures: [docs/deployment/ROLLBACK_PROCEDURE.md](docs/deployment/ROLLBACK_PROCEDURE.md).
