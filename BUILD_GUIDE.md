# Avora Build, Run & Verification Guide

All commands run from the repository root or `mobile/`.

## 1. Install Dependencies

```bash
npm install --prefix mobile
```

## 2. Start Development Servers

- **Mobile Metro Bundler (Android/iOS):**
  ```bash
  npm start --prefix mobile
  ```
- **Web Browser Preview (React Native Web + Vite at `http://localhost:5173`):**
  ```bash
  npm run dev --prefix mobile
  ```

## 3. Run & Build Android

Requires Android SDK + JDK 17+ (`JAVA_HOME` & `ANDROID_HOME` configured):

```bash
npm run android --prefix mobile
```

Build a standalone release APK (includes bundled JS):

```powershell
cd mobile\android
.\gradlew.bat assembleRelease
```

APK output path: `mobile/android/app/build/outputs/apk/release/app-release.apk`

## 4. Publish GitHub OTA Update (No APK Rebuild)

```bash
node scripts/publish-ota.mjs --ota-version <X.Y.Z>
```

Commit and push `ota-releases/manifest.json` and `ota-releases/bundles/<X.Y.Z>/index.android.bundle` to `main`, or let `.github/workflows/release.yml` attach `ota-manifest.json` and `index.android.bundle` to each GitHub Release automatically.

## 5. Quality Verification & Bundle Check

```bash
npm run format --prefix mobile
npm run typecheck --prefix mobile
npm run lint --prefix mobile
npm run format:check --prefix mobile
npm test --prefix mobile
npm run build:web --prefix mobile
cd mobile
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle
```

## 6. Sync App & Device Targets

```bash
node scripts/sync-version.mjs
```
