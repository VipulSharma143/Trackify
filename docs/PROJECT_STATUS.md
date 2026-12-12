# Project Status (`Avora v1.2.1`)

## Completed and Verified (`v1.2.1`)
- **Mobile & Web Application (`mobile/`):**
  - `npm run typecheck --prefix mobile` (`tsc --noEmit`) passes with `0` errors.
  - `npm run lint --prefix mobile` (`eslint .`) passes with `0` errors.
  - `npm run format:check --prefix mobile` passes (`All matched files use Prettier code style!`).
  - `npm test --prefix mobile` passes all `8` Jest suites (`25` tests) covering theme contrast, formatting, schema v3 local DB initialization/migrations/transactions/Trash, finance calculations, recurring schedules, split math, life workspace calculations, backup validation/duplicate detection, OTA compatibility, SHA-256 PIN lock, and root `<App />` render.
  - `npm run build:web --prefix mobile` (`vite build`) bundles cleanly with Avora assets (`logo.png`, `favicon.png`).
  - Android production Metro bundle (`npx react-native bundle --platform android`) writes `index.android.bundle` cleanly.
- **Dependencies Added (`mobile/package.json`):** `@react-native-async-storage/async-storage` (preferences & persistence fallback) and `react-native-svg` (vector UI icons, charts, and illustrations).
- **Automation & Release Scripts:** `sync-version.mjs` (`1.2.1`, `buildCode=10201`), `release.sh` (explicit `CHANGELOG.md` version + full release notes extraction), `prune-changelog.mjs`, `publish-ota.mjs`, `build-android-release.sh`, `validate-config.sh`, `api-smoke-test.sh`.

## Written but Not Verified in This Environment
- **Android Native Compilation & Device Runtime:** `TrackifyDatabaseModule.java`, `TrackifyOtaModule.java`, `TrackifyOtaStore.java`, `TrackifySecurityModule.java`, `TrackifyPackage.java`, `MainApplication.java`, and Avora launcher icons (`mipmap-*`) are **Not Verified** via Gradle in this sandbox (`JAVA_HOME`/Android SDK unavailable inside sandbox). They build on GitHub Actions (`scripts/build-android-release.sh`) or locally with JDK 17+ and Android SDK.
- **Backend C# (`dotnet build backend`):** **Blocked / Not Verified in sandbox** (NuGet restore/config outside sandbox); `backend/` was kept unchanged for future cloud sync.
- **iOS Xcode build & live GitHub Actions execution after latest edits:** **Not Verified** locally (CI runs on push to `master` / `main`).

## Next Phase (Planned)
- See [Future Features](../FUTURE_FEATURES.md) for cloud authentication, ASP.NET Core + MongoDB synchronization, group expenses & settlements, receipt photo attachments, and live hosting deployment (`docs/github/GITHUB_SETUP.md`).
