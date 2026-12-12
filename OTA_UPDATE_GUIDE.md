# Avora Automatic GitHub OTA Updates

Avora delivers compatible JavaScript & UI updates directly to users from a single GitHub-hosted update manifest—no release channels or manual server configuration required.

## How Updates Work for Users

1. Avora checks `https://raw.githubusercontent.com/VipulSharma143/Trackify/main/ota-releases/manifest.json` automatically on launch and manually from **Settings → App Updates**.
2. Compatibility checks confirm the update targets the user's installed native APK version (`nativeAppVersion`) and has a newer semantic version (`otaVersion`).
3. Tapping **Download & Install Update** fetches the bundle, verifies its SHA-256 checksum natively in `TrackifyOtaModule`, stages it safely, and prompts the user to restart Avora.
4. On restart, `MainApplication.java` loads the updated bundle and calls `markBootConfirmed()`. If a staged bundle fails during startup, `TrackifyOtaStore` automatically falls back to the previous working version.

## Publishing an Update to GitHub

1. Update `CHANGELOG.md` under the latest release heading with user-facing notes.
2. Generate the signed-checksum bundle & manifest (for example `1.2.2` targeting APK `1.2.1`):
   ```bash
   node scripts/publish-ota.mjs --ota-version 1.2.2
   ```
3. Commit and push `ota-releases/` (`ota-releases/manifest.json` and `ota-releases/bundles/1.1.2/index.android.bundle`) to `main`. Every user running the compatible native version will automatically see the update in **Settings → App Updates**.

## Android Native Boundary

OTA updates can deliver JavaScript logic, screens, themes, and bundled JS assets. Changes to native Java modules, Gradle dependencies, permissions, or app icons require building and distributing a new Android APK.
