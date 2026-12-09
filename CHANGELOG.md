# Changelog

All notable changes to this project are documented here.

Release entries are generated from Conventional Commits by the release workflow and added through a pull request (see [RELEASE_PROCESS.md](RELEASE_PROCESS.md)). Historical entries are kept; do not rewrite them. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

<!-- Add upcoming changes here before the next release. -->

<!-- release-entries -->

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
