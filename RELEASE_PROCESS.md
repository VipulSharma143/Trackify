# Release Process

## Versioning
Semantic Versioning `MAJOR.MINOR.PATCH` with tags `vMAJOR.MINOR.PATCH`:
- `MAJOR` breaking changes, `MINOR` new features, `PATCH` fixes.
- When you place an unreleased SemVer heading directly under `<!-- release-entries -->` in [CHANGELOG.md](CHANGELOG.md) (for example `## [1.2.1] - 2026-12-12`), `scripts/release.sh` preserves that exact version (`v1.2.1`) and extracts the full written changelog section into GitHub Release notes (`release-out/release-notes.md`).
- If `CHANGELOG.md` does not already contain a newer unreleased version, `scripts/release.sh` computes the next SemVer version and fallback notes automatically from Conventional Commits since the last release tag (with `FORCE_RELEASE_ON_ANY_COMMIT=true` in `release.yml` creating at least a `PATCH` release on `main` promotions).

## How a Release Happens
1. Contributors open a PR `master` -> `main`. **Production checks** validates code quality and prints a release preview (resolved version + release notes).
2. An authorized maintainer approves and merges into `main`.
3. Pushing to `main` starts **Deploy production** (`.github/workflows/deploy-production.yml`):
   - runs `_quality.yml`,
   - syncs changelog/version targets, builds Web preview, builds the Android APK (`publish/apk/avora-release.apk`) via `scripts/build-android-release.sh` (with Gradle caching & network retry protection), and publishes the `.NET 10` backend bundle,
   - runs `deploy` when `vars.DEPLOY_ENABLED == 'true'` (otherwise skipped),
   - invokes **Release** (`.github/workflows/release.yml`).
4. **Release** (`.github/workflows/release.yml`):
   - resolves version & release notes via `scripts/release.sh`,
   - inserts generated entry only if `CHANGELOG.md` does not already contain `## [$VERSION]`, prunes older entries when >2 exist (`scripts/prune-changelog.mjs`), and syncs `version`/`buildCode` across `package.json`, `mobile/package.json`, `mobile/package-lock.json`, `mobile/android/app/build.gradle`, `mobile/ios/MyApp.xcodeproj/project.pbxproj`, `backend/backend.csproj`, and `mobile/src/shared/changelog.ts` via `scripts/sync-version.mjs`,
   - builds the release Android APK (`release-out/avora-$TAG.apk`, signed with GitHub Actions `ANDROID_KEYSTORE_*` secrets when configured, or `debug.keystore` fallback) and generates `ota-manifest.json` + `index.android.bundle` via `scripts/publish-ota.mjs`,
   - creates git tag `$TAG` and publishes the GitHub Release with `avora-$TAG.apk`, `ota-manifest.json`, `index.android.bundle`, `CHANGELOG-$TAG.md`, and full release notes,
   - opens a sync PR (`docs/changelog-$TAG`) back into `master`.
5. Merge the changelog sync PR into `master`.

## In-App Updates (OTA + GitHub Release Fallback)
Every GitHub Release automatically uploads `ota-manifest.json` and `index.android.bundle`, so **Settings → App Updates** automatically detects and installs compatible JS updates for users without requiring manual APK downloads. If native Android code changes (`OTA_RUNTIME_VERSION` is bumped in `mobile/android/app/build.gradle`), the app automatically prompts **Download App Update (APK)** pointing to the GitHub Release asset. See [OTA_UPDATE_GUIDE.md](OTA_UPDATE_GUIDE.md).

## Safety Guarantees & Rollback
- Tags are created only from `main`, never duplicated, and skipped on failed builds.
- Manual trigger: **Actions -> Release -> Run workflow** on `main`.
- Rollback procedures: [docs/deployment/ROLLBACK_PROCEDURE.md](docs/deployment/ROLLBACK_PROCEDURE.md).
