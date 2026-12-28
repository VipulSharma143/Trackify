# Native Development (Android and iOS)

`mobile/android` and `mobile/ios` are standard React Native community-CLI projects and are committed. Edit them directly when native changes are needed. Identifiers: Android `com.avora.app`, iOS bundle id `com.avora.app`. Android is locked to portrait; the iPhone is portrait only.

## Android
The Android app shell is written in **Java** (`MainActivity.java`, `MainApplication.java`). The React Native template is Kotlin by default, so these two files were converted by hand; React Native's own Kotlin-only APIs (default arguments, `object` singletons) are called from Java, which is why `MainApplication.java` passes every argument of `getDefaultReactHost`. If a React Native upgrade changes those APIs, the Java files may need a matching update. The Gradle build still applies the Kotlin Gradle plugin because React Native requires it internally.

- Install Android Studio; in SDK Manager install an SDK Platform and Build-Tools; use JDK 17+.
- Set `ANDROID_HOME` (Linux `~/Android/Sdk`, macOS `~/Library/Android/sdk`) and add `platform-tools` to `PATH`.
- Emulator: Device Manager -> Create Device -> start it, then either click **Run** in Android Studio (`debuggableVariants = []` bundles `index.android.bundle` automatically) or run `npm run android:metro` (which sets `adb reverse tcp:8081 tcp:8081` and starts Metro) + `npm run android`.
- Physical device: enable Developer options and **USB debugging**, connect, accept the prompt, check `adb devices`, then `adb reverse tcp:8081 tcp:8081`. For the API set `API_HOST_OVERRIDE` in `mobile/src/constants/config.ts` to your computer's LAN IP.
- The emulator reaches the host as `10.0.2.2` (handled by `src/platform/apiHost.android.ts`).

## iOS (macOS only)
- Install Xcode, open it once, accept the license, install a simulator runtime.
- `cd mobile && bundle install && cd ios && bundle exec pod install` (or `pod install`).
- `npm run ios`, or open `mobile/ios/MyApp.xcworkspace`.
- The simulator reaches the Mac as `localhost` (default `apiHost.ts`). A physical iPhone needs the LAN IP and an App Transport Security exception for plain HTTP in development.

## Platform-specific code
Metro and Vite pick `Name.android.ts`, `Name.ios.ts` or `Name.web.ts` before `Name.ts`. Current uses: `platform/apiHost.android.ts`, `assets/*/index.web.ts`, `storage/storageDriver.web.ts`, `services/notification.service.web.ts`.

## Branding & native assets
Android `mipmap-*` launcher icons (`ic_launcher.png`, `ic_launcher_round.png`), Android `values/colors.xml` + `values/styles.xml` splash background (`#FFFFFF`), iOS `AppIcon.appiconset`, and iOS `LaunchScreen.storyboard` use Avora branding with `com.avora.app` native identifiers (while keeping internal `MyApp` module/Xcode target names).

## App updates & local storage safety
- `TrackifyDatabaseModule` writes `.json` tables atomically under `filesDir/trackify_db` and maintains rolling `.bak` / `latest_snapshot` safety copies under `filesDir/trackify_db_backups`.
- `TrackifyOtaModule` supports verified OTA JS bundles (`TrackifyOtaStore`) and in-app APK upgrades via `androidx.core.content.FileProvider` (`res/xml/file_paths.xml`, `REQUEST_INSTALL_PACKAGES`) with signing-certificate compatibility verification before launching the system installer.

## Troubleshooting
- "SDK location not found": set `ANDROID_HOME`.
- Stale cache: `npx react-native start --reset-cache`; Android clean: `cd mobile/android && ./gradlew clean`.
- Pods problems: `cd mobile/ios && pod install --repo-update`.

## Naming note
The app is called **Avora** (display name on Android, iOS and the browser), using `com.avora.app` as the Android `namespace`/`applicationId` and iOS bundle identifier. The internal native project and JavaScript module name is still `MyApp` (`mobile/ios/MyApp*`, `app.json` `name`, `AppRegistry` in `mobile/web/main.tsx`); renaming that requires renaming the Xcode project and `MainActivity.getMainComponentName()`.
