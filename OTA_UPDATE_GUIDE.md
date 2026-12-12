# Avora Automatic GitHub OTA Updates

Avora delivers compatible JavaScript & UI updates directly to installed Android APKs from GitHub Releases—no release channels or manual server configuration required.

## How Updates Work for Users

1. On launch and whenever **Settings → App Updates → Check for Updates** is tapped, Avora checks update sources in order:
   - `https://github.com/VipulSharma143/Trackify/releases/latest/download/ota-manifest.json` (primary GitHub Release OTA manifest uploaded automatically by `release.yml`),
   - `https://raw.githubusercontent.com/VipulSharma143/Trackify/main/ota-releases/manifest.json` (optional branch-hosted OTA manifest), and
   - `https://api.github.com/repos/VipulSharma143/Trackify/releases/latest` (GitHub Releases APK fallback so older APKs or native updates prompt a 1-tap APK download).
2. Compatibility checks compare semantic versions (`otaVersion` vs installed effective version) and verify `nativeRuntimeVersion` (`BuildConfig.OTA_RUNTIME_VERSION`, currently `"1"`).
   - If `nativeRuntimeVersion` matches, **Download & Install Update** fetches `index.android.bundle` (following GitHub CDN redirects), verifies its SHA-256 checksum natively in `TrackifyOtaModule`, stages it safely, and reloads Avora after confirmation.
   - If `nativeRuntimeVersion` changed (or the release only contains an APK), Avora displays **Download App Update (APK)** to open the signed release APK download directly.
3. On startup, `MainApplication.java` calls `TrackifyOtaStore.resolveActiveBundlePath(...)` and verifies both `nativeRuntimeVersion` and `apkVersionCode` (so reinstalling a newer APK automatically supersedes older OTA bundles). If an OTA bundle fails during startup, `TrackifyOtaStore` automatically rolls back to the APK's bundled JS.

## Publishing Updates via GitHub Actions (Automatic)

Every release triggered on `main` via `.github/workflows/release.yml` automatically:
1. Builds `release-out/avora-$TAG.apk`,
2. Runs `scripts/publish-ota.mjs` to generate `ota-releases/ota-manifest.json` and `index.android.bundle` with matching `OTA_RUNTIME_VERSION` and SHA-256 checksum, and
3. Attaches `avora-$TAG.apk`, `ota-manifest.json`, `index.android.bundle`, and `CHANGELOG-$TAG.md` to the GitHub Release.

## Publishing a Standalone JS-Only OTA Update

For a quick branch-hosted OTA without creating a full tag/release:
1. Update `CHANGELOG.md` under the latest release heading with user-facing notes.
2. Generate the signed-checksum bundle & manifest:
   ```bash
   node scripts/publish-ota.mjs --ota-version <X.Y.Z>
   ```
3. Commit and push `ota-releases/manifest.json` and `ota-releases/bundles/<X.Y.Z>/index.android.bundle` to `main`.

## Android Native Signing & Runtime Compatibility

- All release APKs installed over an existing APK must share the same Android signing key (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` secrets in GitHub Actions; otherwise builds fall back to committed `mobile/android/app/debug.keystore`).
- Whenever you modify native Java/Kotlin code, Gradle dependencies, app icons, or `AndroidManifest.xml`, bump `OTA_RUNTIME_VERSION` in `mobile/android/app/build.gradle` (e.g., from `"1"` to `"2"`) so older APKs prompt users to install the new APK instead of applying an incompatible JS bundle.
