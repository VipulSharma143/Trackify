# Android Debug APK

A **debug APK** is for development/testing only, not a Play Store release. No release signing or store upload is configured (the project uses the standard React Native `debug.keystore`).

```
npm install --prefix mobile
npm run build:android          # runs scripts/build-android-debug.sh
```
Manual equivalent: `cd mobile/android && ./gradlew assembleDebug`

Output: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`

The script exits with a clear message if `mobile/android/gradlew`, the Android SDK (`ANDROID_HOME`) or Java is missing. Debug builds also package `index.android.bundle` (`debuggableVariants = []` in `mobile/android/app/build.gradle`) so launching directly from Android Studio works without Metro, while still supporting live Metro Fast Refresh when `npm run start --prefix mobile` and `adb reverse tcp:8081 tcp:8081` (or `npm run android:metro`) are active.
