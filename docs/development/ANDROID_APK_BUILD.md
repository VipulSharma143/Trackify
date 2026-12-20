# Android Debug APK

A **debug APK** is for development/testing only, not a Play Store release. No release signing or store upload is configured (the project uses the standard React Native `debug.keystore`).

Release APKs are built in CI/CD via `scripts/build-android-release.sh`. For a local debug APK:

```
npm install --prefix mobile
cd mobile/android && ./gradlew assembleDebug
```

Output: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`

Debug builds also package `index.android.bundle` (`debuggableVariants = []` in `mobile/android/app/build.gradle`) so launching directly from Android Studio works without Metro, while still supporting live Metro Fast Refresh when `npm run start --prefix mobile` and `adb reverse tcp:8081 tcp:8081` are active.
