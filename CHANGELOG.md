# Changelog

All notable changes to this project are documented here.

Release entries are generated from Conventional Commits by the release workflow and added through a pull request (see [RELEASE_PROCESS.md](RELEASE_PROCESS.md)). Historical entries are kept; do not rewrite them. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

<!-- release-entries -->

## [1.3.5] - 2026-12-28

### New Features
- **Groups & Split Expenses**: Create local groups for trips, roommates, or shared bills, add and manage members, split expenses equally or by exact amounts, percentages, or shares across selected participants, edit or delete expenses anytime, view paid totals and overall balances, record full or partial payments, and see simplified settlement suggestions—all completely offline on your device.
- **Dashboard Groups Widget & Quick Add**: Track what you are owed or owe across groups right from your Home dashboard, Life Hub, Global Search, and the `[+]` Quick Add menu.

### Improvements
- **Seamless Automatic Updates Without Data Loss**: Compatible updates now download and verify automatically in the background, Android app updates install directly inside Avora with safety checks, and database upgrades protect and preserve all your existing expenses, groups, settings, and themes automatically.
- **Complete Backup & Security Fixes**: Backups now include your groups, expenses, and settlements alongside personal finance and daily records, and mobile package dependencies were updated to resolve security advisories.

## [1.3.4] - 2026-12-23

### New Features
- **Refreshed Pure White Design**: Enjoy a cleaner, brighter look with a pure white starting theme, refined cards, clearer spacing, smoother animations, and polished dialogs and alerts across every screen.
- **Customization Studio**: Personalize virtually every part of Avora from Settings with full live previews—pick any color with the visual color picker or custom HEX/RGB/HSL values, style buttons, cards, navigation bars, typography, corner roundness, and spacing, and save or duplicate your favorite themes.
- **Custom Solid & Gradient Backgrounds**: Set solid colors or multi-color gradients globally across the app or give individual screens their own look.
- **Automatic System Theme & Custom Variants**: Switch effortlessly between Follow System, Light, Dark, and Custom themes, with separate Light and Dark custom styles that adapt automatically with your device.
- **Interactive Home Widgets**: Add, remove, resize, and drag-and-drop widgets on your Home dashboard—including a live Net Worth & Cashflow Snapshot—and customize each widget's colors, layout style, and visible details.

### Improvements
- **Custom Accent Colors Everywhere**: Your chosen accent color now applies consistently across buttons, highlights, status badges, confirmation popups, and notification banners.
- **Smoother Everyday Experience**: Preview theme changes live before applying them, enjoy more responsive charts and sheets, and jump straight to personalization from your dashboard or Settings.

## [1.3.3] - 2026-12-20

### Bug Fixes
- **Fixed Backend `.env` Preloading & Startup Resilience**: Preloaded `.env` before `WebApplication.CreateBuilder(args)` in `backend/Program.cs` (`EnvironmentExtensions.PreloadLocalEnvFile`) so `ASPNETCORE_ENVIRONMENT=Development` and `ASPNETCORE_URLS` take effect during host creation (fixing 500 `SessionTokenService` errors on `/api/auth/config` and `/api/auth/*`), and deferred MongoDB connection string parsing (`IMongoDatabaseProvider` / `MongoDatabaseProvider`) so `/api/health`, `/api/system/info`, and `/api/auth/config` remain responsive even when MongoDB DNS is unreachable.

### New Features
- **Firebase Google Sign-In & Profile Extraction**: Added `firebase` Web SDK (`firebase/app`, `firebase/auth`) sign-in (`GoogleAuthProvider` + `signInWithPopup` in `auth.service.web.ts` and `firebaseAuth.ts`) plus backend `FirebaseAuthSettings` and RS256 `FirebaseTokenVerifier` (`POST /api/auth/firebase` and `POST /api/auth/google` accepting `firebaseIdToken`, plus `firebase` public config in `GET /api/auth/config`) to extract verified Google `email`, `name`, `pictureUrl`, and subject into MongoDB `users`.

### Improvements
- **Updated App Package Identifier to `com.avora.app`**: Replaced the placeholder `com.example.myapp` identifier across Android (`namespace`, `applicationId`, `settings.gradle`, `AndroidManifest.xml` OAuth redirect scheme, and `com.avora.app` Java package), `auth.service.ts` (`com.avora.app:/oauth2redirect`), iOS (`PRODUCT_BUNDLE_IDENTIFIER`), and documentation, bumping `OTA_RUNTIME_VERSION` to `"2"`.
- **Streamlined Root & Development Scripts**: Simplified root `package.json` scripts to `build:run`, `start:all`, and `start:backend` backed by Bash scripts (`build-and-run.sh`, `start-all.sh`, `start-backend.sh`), and removed redundant local helper/APK scripts while keeping all CI/CD scripts.
- **Zero-Delay Kinetic Startup & Whole-UI Motion Upgrade**: Removed the splash fade-in delay and launch color flash (`values/colors.xml`, `values-night/colors.xml`, `web/index.html`) with a compact `52px` orbital-arc `SplashScreen` (`splash_icon_inset.xml` on Android 12+), added shared GPU-driven `MotionEntrance` and `PulseGlowDot` primitives (`Motion.tsx`), upgraded `DepthSurface` (memoized styles/callbacks), `AppButton`, `CircleIconButton`, `SummaryCard`, `SectionHeader`, `BottomNavigation`, `BottomSheet`, `QuickAddSheet`, `ScreenContainer`, `MainTabsScreen`, `DotMatrix`, and `TransactionItem`, throttled `InteractiveBarChart` frame updates, and removed unused files (`HomeScreen.tsx`, `LoadingState.tsx`, `SkeletonLoader.tsx`, `ExpenseCard.tsx`, `IncomeCard.tsx`, `favicon.svg`).



## [1.3.2] - 2026-12-14

### New Features
- **Google Account Sign-In & Single-User MongoDB Cloud Sync**: Added Google OAuth sign-in (`POST /api/auth/google`, `GET /api/auth/me`, Android PKCE deep-link `com.example.myapp:/oauth2redirect` + Web OAuth) fetching verified `email`, `name`, and `pictureUrl` into MongoDB `users`, plus single-user workspace sync (`GET/PUT /api/sync/snapshot` into `user_workspaces`), `AuthContext`, and consumer `AccountScreen` with profile photo display and deterministic timestamp-based cloud merge.
- **Automatic Backend Google Client-ID Discovery**: Added `GET /api/auth/config` (`GoogleAuthConfigResponse`) and `resolveGoogleClientId` across Android and Web auth services plus `EnvironmentExtensions.AddLocalEnvFile` so `.env` (`GoogleAuth__ClientIds__0`) configures Google sign-in automatically without exposing secrets or requiring source edits.
- **Redesigned Home Dashboard & Shared Section System**: Added reusable `SectionHeader`, upgraded `DashboardScreen` with a compact brand/workspace bar + **Customize** pill, a symmetrical **2×2 Today's Snapshot** bento grid, a **3×2 Life Hub** module grid, a clean period stepper pill, single-card `ChartContainer` on `DepthSurface`, and clean pill links (`ALL`, `MANAGE`, `HABITS`, `CALENDAR`, `GOALS`, `LOG`).
- **Unified Build & Launch Script**: Added `scripts/build-and-run.sh` to build and run the C# backend API alongside the Web preview (`--no-api` / `--android` supported), backed by `.env.example`.

### Improvements
- **Instant Theme & Switch Application in Settings**: Tapping `SYSTEM`, `LIGHT`, `DARK`, accent swatches, or typing a valid 6-digit custom hex colour in **Appearance & Themes** now applies immediately without extra confirmation buttons, switches in **Notifications & Reminders** and **Privacy & Security** save immediately, and **Currency & Regional** retains its explicit **Apply** button.
- **Consistent Multi-Screen UI & Flex Alignment**: Unified top-right settings controls across `TransactionsScreen`, `AnalyticsScreen`, and `BudgetsScreen` with `CircleIconButton`; added `containerStyle` forwarding on `DepthSurface` so `SummaryCard` and grid tiles align equally; refined `TasksScreen` KPI cells, `HabitsScreen` 7-day dots, `TransactionItem` truncation, and `AppCard`/`EmptyState` spacing.
- **Clean Consumer Account Copy**: Removed technical backend URL/port setup wording from `AccountScreen` so everyday users see straightforward sign-in and cloud backup controls.

### Bug Fixes
- **Fixed Calendar & Date Picker Grid Alignment**: Updated `CalendarScreen` and `DatePicker` to render dates inside strict 7-column `weekRows` (`flex: 1`) with centered day headers, a **TODAY** quick-jump pill, and full-height vertical agenda bars so numbers and labels never wrap or sink vertically.
- **Fixed Web Preview Crash (`global is not defined`)**: Added safe `global` browser polyfill in `mobile/web/index.html` and `mobile/web/vite.config.ts`.

### Security
- **Signed Bearer Session & Token Validation**: Added HMAC-SHA256 session tokens (`SessionTokenService`), server-side Google token verification (`GoogleTokenVerifier`), and explicit CORS origin handling while keeping `.env` secrets isolated on the backend.

## [1.3.1] - 2026-12-12

### New Features
- **Nothing OS 5.0 Inspired 3D UI & Charts**: Sharpened Light/Dark color tokens (`#000000` OLED carbon & `#F6F6F4` matte paper), added `DotMatrixGlyph` corner badges and `DepthSurface` glass bevels with `perspective` + `rotateX` spring press physics across `AppCard`, `SummaryCard`, `AppButton`, `CircleIconButton`, `BottomNavigation`, and 3D isometric `InteractiveBarChart` bars.
- **Explicit Apply Controls & Confirmation in Settings**: Added staged selection state, dedicated **Apply** buttons, inline `"Applied"` status pills, and confirmation toasts across Appearance & Themes, Currency & Regional, Notifications & Reminders, and Privacy & Security in `SettingsScreen`.
- **C# ASP.NET Core & MongoDB Storage Foundation**: Added `MongoDiagnosticsService`, `IMongoDiagnosticsService`, `MongoStorageOverviewResponse`, and `GET /api/system/storage` in `backend/` (with matching `getStorageOverview` TypeScript client types/service) to expose live MongoDB connectivity, ping latency, and sync-ready collection schemas for future cloud sync.

### Improvements
- **Shared Component Optimization**: Extracted reusable `CircleIconButton` into `AppHeader.tsx` and unified `DashboardScreen` hero cards, update banners, alert pills, and quick action tiles on `DepthSurface` to eliminate duplicated card and button styling across screens.
- **Zero Sample/Hardcoded Data**: Removed hardcoded preview demo members and prefilled bill numbers from `GroupRoadmapScreen` so every calculation and metric across the app reflects only user-entered values.

### Bug Fixes
- **Fixed Currency & Regional Settings Selection**: Fixed search token filtering (`matchesSection`), serialized `FinanceContext.updatePreferences` updates via `preferencesRef` to prevent race reverts, and added high-contrast active pill states with explicit `APPLY CURRENCY & REGIONAL` persistence so selections never disappear or fail silently.

## [1.2.4] - 2026-12-12

### New Features
- **Dashboard Update Banner & Foreground Auto-Check**: Avora now checks GitHub automatically on startup and whenever returning to the app after idle time, displaying a prominent **New Update Available** card on `DashboardScreen` (`available`, `downloading`, or `ready`) that opens **Settings → App Updates** in one tap.

### Improvements
- **Android OTA Bundled Image Compatibility**: Added startup `configureOtaAndroidAssets` registration in `App.tsx` (with clean `.web.ts` counterpart) so Android OTA bundles running from `file://` storage resolve all static images natively from the installed APK's drawable resources without extra asset bundle downloads.

### Bug Fixes
- **Fixed Blank Images After Android OTA Updates**: Added `configureOtaAndroidAssets` (`Image.resolveAssetSource.addCustomSourceTransformer`) so static bundled images (`logo.png`, status icons, and navigation icons) resolve cleanly from the APK's `res/drawable-*` resources instead of looking for missing `drawable-*` files beside `file://` OTA bundles.

## [1.2.3] - 2026-12-12

### New Features
- **Automatic GitHub OTA & APK Fallback Updates**: Upgraded **Settings → App Updates** (`otaConfig.ts`, `otaUpdate.service.ts`, `otaUpdate.service.web.ts`, `UpdatesScreen.tsx`) to inspect both the GitHub Release OTA manifest (`ota-manifest.json` and `ota-releases/manifest.json`) and the GitHub Releases API (`releases/latest`) so newer releases always appear automatically inside Avora.
- **One-Tap Release APK Prompt for Native Changes**: Added `updateKind` (`'ota'` vs `'apk'`) detection in `LifeContext` and `UpdatesScreen` so releases requiring native Android updates switch cleanly to **Download App Update (APK)** while JS/UI updates continue applying in-app without reinstalling an APK.
- **Automated Release OTA Bundle Publishing**: Updated `.github/workflows/release.yml` and `scripts/publish-ota.mjs` to generate and attach `ota-manifest.json` and `index.android.bundle` (with `OTA_RUNTIME_VERSION` and SHA-256 verification) alongside `avora-$TAG.apk` on every GitHub Release.
- **Private Release Keystore Signing Support**: Added optional `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` secret handling in `build.gradle`, `scripts/build-android-release.sh`, and CI workflows with automatic cleanup and safe `debug.keystore` fallback.

### Improvements
- **Cross-Version OTA Compatibility Guard**: Added `BuildConfig.OTA_RUNTIME_VERSION`, `apkVersionCode` validation in `TrackifyOtaStore.java`, and redirect-following HTTPS downloads (supporting GitHub CDN redirects) in `TrackifyOtaModule.java` so compatible APKs receive seamless OTA updates without stale bundle overrides.
- **Permission-Safe Tactile Feedback**: Enhanced `haptics.ts` to verify Android `VIBRATE` permission status via `PermissionsAndroid.check` before calling `Vibration.vibrate`, protecting both native APK installs and older APK shells updated over OTA.

### Bug Fixes
- **Fixed App Lock PIN Entry Crash (`SecurityException`)**: Added `<uses-permission android:name="android.permission.VIBRATE" />` to `mobile/android/app/src/main/AndroidManifest.xml` and permission-gated `triggerSelectionHaptic` / `triggerSuccessHaptic` so tapping digits on `AppLockScreen` (as well as actions in `DashboardScreen`, `TasksScreen`, `HabitsScreen`, and `GoalsScreen`) never throws `Neither current process has android.permission.VIBRATE` on React Native Bridgeless mode.
- **Fixed Silent `404` Update Misses**: Resolved the bug where Check for Updates reported `"You're already on the latest version."` whenever no branch manifest existed instead of falling back to published GitHub Releases.

### Security
- **Signed Release Isolation & Bundle Integrity**: Preserved strict SHA-256 checksum validation across redirected bundle downloads and ensured temporary decoded CI keystores are stripped immediately on exit (`trap rm`).

## [1.2.1] - 2026-12-12

### New Features
- **Rebranded to Avora**: Updated the application identity from Trackify to **Avora** across Android (`strings.xml`, APK launcher icons, splash background `#EADACA`), iOS (`Info.plist`, `AppIcon.appiconset`), Web (`index.html`, `favicon.png`), and in-app emblem/wordmarks (`logo.png`, `TrackifyLogo`).
- **Complete Personal Workspace**: Added `TasksScreen` (priorities, categories, due dates, recurring tasks), `HabitsScreen` (custom habits, daily tracking, 7-day strip, streaks, 30d consistency), `CalendarScreen` (month/week grid, combined timeline of events/deadlines/recurring bills), `NotesScreen` (pinning, categories, `#tags`, search), and `GoalsScreen` (savings & personal targets with incremental deposits).
- **Global Search & Customizable Dashboard**: Added `GlobalSearchScreen` across transactions, tasks, habits, notes, goals, and events; customizable dashboard widget visibility and ordering (`DashboardCustomizerSheet`); Today's Overview widget; Quick Actions module strip; and centered `[+]` `QuickAddSheet`.
- **Automatic GitHub App Updates**: Added native Android OTA bundle updates (`TrackifyOtaModule`, `TrackifyOtaStore`, `MainApplication.java`) backed by a single GitHub release manifest (`ota-releases/manifest.json`), SHA-256 verification, background progress UI (`UpdatesScreen`), automatic startup crash-guard fallback, and `scripts/publish-ota.mjs`.
- **Dedicated What's New Screen**: Added `WhatsNewScreen` showing clear, categorized release updates (`New Features`, `Improvements`, `Bug Fixes`, `Performance`, `Security`).
- **Data Backup, CSV Export & Trash Recovery**: Added `BackupScreen` with full JSON backup export, RFC 4180 financial CSV export, backup validation with duplicate detection (`skip_duplicates` vs `import_as_copy`), and Recently Deleted recovery/removal.

### Improvements
- **Fluid Startup & App Lock UI**: Upgraded `SplashScreen` with halo aura animation, spring emblem entrance, staggered headline reveal, eased progress bar, and smooth fade transition; enhanced `AppLockScreen` with a tactile `0–9` keypad, animated PIN dots, auto-verify, and shake feedback.
- **Consumer-Focused Settings & Updates**: Simplified `UpdatesScreen`, `SettingsScreen`, `BackupScreen`, and `AboutScreen` for everyday users by removing developer-only channels, server configs, build numbers, diagnostics, and raw inspection clutter while keeping Appearance, Currency & Regional, Notifications, Privacy & Security, Backup, App Updates, What's New, About Avora, and Help & Support.
- **Local Database Engine v3**: Added native Android atomic `fsync` table store (`TrackifyDatabaseModule`), Web IndexedDB storage (`tableStorage.web.ts`), in-memory `DatabaseIndexes`, and `runInTransaction` rollback protection while preserving existing user records and legacy `'Trackify'` backups.
- **Settings Search, Week Start & Notification Center**: Added live settings search, Monday/Sunday first-day-of-week selection, Welcome Guide replay & feedback notes, and unified budget/task/habit/event alerts in `RemindersScreen` plus productivity charts in `AnalyticsScreen`.
- **CI/CD & Release Pipeline Optimization**: Added Gradle caching (`gradle/actions/setup-gradle@v4`), NuGet caching, `60s` Gradle wrapper timeout, resilient APK release build retries (`scripts/build-android-release.sh`), explicit version preservation in `scripts/release.sh`, and full `CHANGELOG.md` sync into GitHub Release notes.

### Bug Fixes
- **App Lock Crash Fixes**: Resolved native thread/race crashes in `TrackifySecurityModule.authenticateWithDevice` by dispatching credential prompts on the UI thread, synchronizing `Promise` settlement, preventing OS lock prompts from re-locking on background, and deferring lock triggers until cold start or real background transitions.
- **Android OTA Java Compilation**: Caught unreported `JSONException` calls inside `TrackifyOtaStore.resolveActiveBundlePath` during emergency rollback metadata updates so `:app:compileDebugJavaWithJavac` compiles cleanly.

### Security
- **App Lock & Privacy Safeguards**: Added `TrackifySecurityModule` (Android device credential authentication + salted SHA-256 PIN verification), blocking `AppLockScreen` overlay, `secureTextEntry` PIN setup input, and sanitized JSON backups that strip secret PIN hashes and salts.

### Performance
- **Render & Error Resilience**: Added `ErrorBoundary`, `SkeletonBlock` / `DashboardSkeleton`, `ToastProvider`, lightweight haptic feedback utilities, and memoized selectors.

## [1.0.1] - 2026-12-09

### Added
- **Branding & Identity**: New Trackify vector SVG mark (`TrackifyLogo`), cohesive SVG icon system (`AppIcon`), updated Android `mipmap-*` launcher icons, iOS `AppIcon.appiconset` PNGs, Vite `favicon.svg`, and updated native launch/splash styling.
- **Dynamic Theme Engine**: `ThemeProvider` supporting `system`, `light`, and `dark` modes, 6 accent presets plus custom hex accent colours, centralized typography/spacing/elevation tokens, and instant persistence.
- **Beta Onboarding & Startup**: Animated `SplashScreen`, 5-slide `OnboardingScreen` with custom SVG illustrations, explicit local-storage beta disclaimer, and `BetaBadge` indicators.
- **Personal Finance Dashboard**: Interactive `DashboardScreen` with daily/weekly/monthly/yearly views, net cash flow, income/expense summary cards, remaining monthly budget, today/week/month spending, top categories, recent transactions, and drill-down sheets.
- **Expense, Income & Recurring Management**: Unified `TransactionFormScreen` (add/edit/duplicate, tags, merchant, notes, date/time, optional recurring schedule), `TransactionsScreen` (debounced search, multi-facet `FilterPanel`, sort, pagination), `TransactionDetailScreen`, `CategoryManagerScreen` (default + custom categories), and `RecurringManagerScreen`.
- **Interactive Analytics**: `AnalyticsScreen` with 10 interactive SVG charts (daily, weekly, monthly, yearly, income vs expenses, category-wise, spending distribution donut, payment method donut, monthly savings trend line, budget utilisation) and transaction drill-down sheets.
- **Budgets, Smart Insights & Reminders**: `BudgetsScreen` (overall & category-specific monthly/weekly budgets, threshold alerts, deterministic insights from real user records) and `RemindersScreen`.
- **Local-First Persistence & Future Group Architecture**: Versioned storage layer (`@react-native-async-storage/async-storage` on native, `localStorage` adapter on web) with zero mock transactions, JSON snapshot export, and Phase 9 group expense/split/settlement domain models (`group.types.ts`, `splitCalculator.ts`, `GroupRoadmapScreen`).
- **In-App Release History**: `AboutScreen` now displays the synced version, build number, and current + previous changelog entries from `mobile/src/shared/changelog.ts`.
- **Tests**: Expanded Jest suite to 7 suites (20 tests) covering theme contrast, formatting, local DB initialization/reset, financial calculations, recurring schedules, split math, and root app render.

### Changed
- **CI/CD & Release Automation**: Updated `release.yml`, `deploy-production.yml`, and `master-checks.yml` to build the Android release APK after all checks pass and attach both the APK and `CHANGELOG.md` to releases/artifacts.
- **Version & Changelog Tooling**: Added `scripts/sync-version.mjs` (and `.sh`) to sync the changelog version across `package.json`, `mobile/package.json`, `mobile/package-lock.json`, Android `build.gradle`, iOS `project.pbxproj`, `backend/backend.csproj`, and device changelog data, plus `scripts/prune-changelog.mjs` (and `.sh`) to prune 2 old changelog entries during releases.

## [1.0.0] - 2026-12-09

### Changes
- fix(mobile): update cross-spawn to resolve critical audit advisory (6c9a92e)
- chore(backend): remove leftover EF Core context and SQL scripts (1f7c74b)
- refactor(backend)!: replace PostgreSQL/EF Core with MongoDB (9630dcc)
- feat: update Trackify with new changes and documentation (ccb208e)
- chore: initialize Trackify repository (e93be95)

## Pre-release foundation work (before v1.0.0)

### Added
- Documentation set, AGENTS.md/CONTRIBUTING.md, `.gitignore`, `.editorconfig`.
- `mobile/`: plain React Native 0.88 (community CLI) TypeScript app with committed `android/` and `ios/` projects (`com.example.myapp`, portrait), no Expo.
- Browser preview with react-native-web + Vite (`mobile/web/`).
- Theme tokens, shared components, Home/Settings/About screens, React Navigation (native-stack) with web deep links.
- API client (`fetch` with timeout), health/system services, `useApiHealth` hook, live status on Home.
- Platform-specific files: `platform/apiHost.android.ts`, `assets/*/index.web.ts`; PNG logo and status icons.
- Jest tests (`__tests__/`).
- `backend/`: ASP.NET Core (.NET 10) API source with `/api/health`, `/api/health/database`, `/api/system/info`, EF Core + Npgsql context, CORS, Swagger, exception middleware. **Not compiled or run.**
- `docs/database/sql/` create/verify scripts (not run).
- `scripts/build.sh`, `clean.sh`, `start-dev.sh`, `start-app.sh`.
- Root `package.json` scripts, `scripts/check-environment.sh`, `scripts/build-android-debug.sh`.

### Changed
- Browser preview port is now 5173 (Metro keeps 8081); backend CORS origin updated.
- Replaced the earlier Expo-based mobile project with plain React Native.
- Replaced PostgreSQL + EF Core + Npgsql with MongoDB (`MongoDB.Driver`): typed `Database` settings (`ConnectionString`, `Name`, `ServerSelectionTimeoutSeconds`) validated on startup, one shared `IMongoClient`/`IMongoDatabase`, `/api/health/database` now pings MongoDB, `HealthService` registered as a singleton, CI uses a MongoDB service container, `docs/database/sql/` replaced by `docs/database/mongo/`. **Not compiled or run.**

### Added (CI/CD and repository workflow)
- GitHub Actions: reusable quality gate, `ci.yml`, `master-checks.yml`, `production-checks.yml`, `deploy-production.yml`, `release.yml`, `codeql.yml`; Dependabot; CODEOWNERS; PR and issue templates.
- Importable ruleset definitions for `master` and `main` in `.github/rulesets/`.
- `scripts/release.sh`, `scripts/validate-config.sh`, `scripts/api-smoke-test.sh`; `.env.example`.
- Documentation: CODE_OF_CONDUCT, SECURITY, DEVELOPMENT_WORKFLOW, RELEASE_PROCESS, DEPLOYMENT, docs/github/GITHUB_SETUP, docs/deployment/ROLLBACK_PROCEDURE.
- Mobile `lint`, `format`, `format:check` scripts; ESLint ignores generated folders.

### Changed
- Android app shell converted from Kotlin to Java (`MainActivity.java`, `MainApplication.java`); not compiled in the authoring environment.
- Mobile source formatted with Prettier.
- README shortened to a compact overview with links; detailed content moved to `docs/` (getting started, scripts, CI/CD, project status) and a documentation index added.
