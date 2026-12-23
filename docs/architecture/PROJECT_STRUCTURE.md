# Project Structure (Avora)

Every directory listed here exists and contains source or native project files.

| Path | Responsibility |
|---|---|
| `docs/` | Project documentation (architecture, database, api, development, decisions, deployment, status) |
| `docs/database/mongo/` | MongoDB verification script (`001_verify_database.js`) |
| `scripts/` | Local runner scripts (`build-and-run.sh`, `start-all.sh`, `start-backend.sh`) and CI/CD release tooling (`publish-ota.mjs`, `release.sh`, `sync-version.mjs`, `build-android-release.sh`, `validate-config.sh`, `api-smoke-test.sh`) |
| `mobile/` | Avora React Native app (`index.js`, `App.tsx`, `app.json`), committed `android/` and `ios/` native projects |
| `mobile/android/app/src/main/java/com/avora/app/` | Android shell (`MainActivity.java`, `MainApplication.java`) and native bridges (`TrackifyDatabaseModule.java`, `TrackifyOtaModule.java`, `TrackifyOtaStore.java`, `TrackifySecurityModule.java`, `TrackifyPackage.java`) |
| `mobile/web/` | Browser preview entry: `index.html`, `favicon.png`, `main.tsx`, `vite.config.ts` |
| `mobile/__tests__/` | Jest tests (`8` suites: app, database, financeCalculations, format, lifeAndOta, recurring, splitCalculator, theme) |
| `mobile/src/assets/` | Avora PNG emblem (`images/logo.png`) + `.ts` / `.web.ts` asset loaders |
| `mobile/src/components/` | Shared UI (`common/`, `charts/`, `customization/`, `finance/`, `layout/`, `navigation/`, `widgets/`) including `BackgroundSurface`, `ColorPickerControl`, `BackgroundCustomizer`, `WidgetFrame`, `ErrorBoundary`, `Motion`, `QuickAddSheet`, `DashboardCustomizerSheet`, `TrackifyLogo` |
| `mobile/src/context/` | `FinanceContext`, `LifeContext`, `ToastContext`, and `ThemeContext` |
| `mobile/src/storage/` | Atomic table storage (`tableStorage.ts` / `.web.ts`), lightweight pref driver (`storageDriver.ts` / `.web.ts`), Schema v3 migrations, `runInTransaction`, indexes & soft-delete Trash recovery (`database.ts`) |
| `mobile/src/screens/` & `navigation/` | `SplashScreen`, `OnboardingScreen`, `MainTabsScreen` (`Dashboard`, `Transactions`, `Analytics`, `Budgets`), `TasksScreen`, `HabitsScreen`, `CalendarScreen`, `NotesScreen`, `GoalsScreen`, `GlobalSearchScreen`, `SettingsScreen`, `UpdatesScreen`, `WhatsNewScreen`, `BackupScreen`, `AppLockScreen`, `AboutScreen`, `RemindersScreen`, `CategoryManagerScreen`, `RecurringManagerScreen`, `TransactionFormScreen`, `TransactionDetailScreen` |
| `mobile/src/services/` & `hooks/` | `financeCalculations.ts`, `lifeCalculations.ts`, `backup.service.ts`, `otaUpdate.service*.ts`, `security.service.ts`, `recurring.service.ts`, `notification.service*.ts`, and REST API client (`api.ts`, `health.service.ts`, `system.service.ts`) |
| `mobile/src/constants/` & `shared/` | `otaConfig.ts` (GitHub OTA URL), `config.ts`, `routes.ts`, `appInfo.ts` (`APP_NAME = 'Avora'`), auto-generated `changelog.ts` |
| `mobile/src/theme/`, `types/`, `utils/` | Design tokens, `finance.types.ts`, `life.types.ts`, `group.types.ts`, formatting, haptics, and `splitCalculator.ts` |
| `backend/` | ASP.NET Core Web API (.NET 10) + MongoDB health/system foundation for next-phase cloud sync |
