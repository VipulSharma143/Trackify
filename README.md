# Avora (`v1.2.1`)

Cross-platform **local-first personal finance and daily organization application** (Android, iOS, and Web preview) built with React Native + TypeScript, alongside an ASP.NET Core (.NET 10) + MongoDB cloud foundation in `backend/`.

**Current Release (`v1.2.1` Beta):** Offline-first personal finance, tasks, habits, calendar, notes, goals, interactive analytics, customizable dashboard, PIN/device App Lock, JSON/CSV backup & Trash recovery, and automatic GitHub OTA updates.

---

## Quick Start

```bash
npm install --prefix mobile
npm run dev --prefix mobile         # Browser preview (Vite) at http://localhost:5173
npm start --prefix mobile           # Metro bundler for Android / iOS
```

Detailed guides:
- [Build & Run Guide](BUILD_GUIDE.md)
- [Database Architecture Guide](DATABASE_GUIDE.md)
- [Automatic GitHub OTA Update Guide](OTA_UPDATE_GUIDE.md)
- [Getting Started](docs/development/GETTING_STARTED.md)

---

## What Has Been Built (Up to `v1.2.1`)

- **Avora Brand & Native Icons:** Avora monogram icon (`#EADACA` + espresso ink) across Android APK launcher icons (`mipmap-*`), iOS `AppIcon.appiconset`, Web favicon, and in-app emblem/wordmark, plus fluid animated `SplashScreen` and 5-slide Beta `OnboardingScreen`.
- **Personal Finance Workspace:** INR (`₹`) default with multi-currency support, expenses & income CRUD, recurring rules, category & overall budgets, smart insights, and 10+ interactive SVG analytics charts.
- **Life Organization Modules:** `TasksScreen` (priorities, categories, due dates, recurring schedules), `HabitsScreen` (7-day progress strips, streaks, 30d consistency), `CalendarScreen` (month/week grid, combined timeline), `NotesScreen` (pinning, categories, `#tags`), `GoalsScreen` (savings & personal milestones), and `GlobalSearchScreen`.
- **Customizable Dashboard & Consumer Settings:** Reorderable/toggleable dashboard widgets, centered `[+]` Quick Add sheet, Notification Center, searchable Settings, What's New screen, and Help & Support.
- **Local-First Persistence & Security:** Schema-v3 table engine (`TrackifyDatabaseModule` atomic `fsync` on Android, IndexedDB on Web, `runInTransaction` rollback), JSON/CSV backup & duplicate-safe restore, Recently Deleted Trash recovery, and crash-safe PIN + Android Device Auth App Lock (`TrackifySecurityModule`).
- **Automatic GitHub OTA Updates & CI/CD:** Native `TrackifyOtaModule` + `TrackifyOtaStore` checking `ota-releases/manifest.json` with SHA-256 verification and automatic boot crash rollback, plus cached Gradle/NuGet CI/CD workflows and `CHANGELOG.md`-driven GitHub Releases.

---

## Next Phase Roadmap

Planned capabilities (not yet implemented in beta):
- Cloud synchronization & user authentication via ASP.NET Core (.NET 10) + MongoDB
- Shared group expenses, custom splits, and settlement workflows
- Receipt photo attachments & cloud media storage
- Background OS push reminders & multi-language localization

Full roadmap details: [Future Features](FUTURE_FEATURES.md).

---

## Technology & Architecture
React Native `0.88.1` + TypeScript (React Native Web + Vite for browser) · ASP.NET Core Web API (C#, .NET 10) · MongoDB (`MongoDB.Driver`) · REST/JSON · GitHub Actions.

```text
.github/   workflows, rulesets, templates      mobile/    Avora React Native app (+ android/, ios/, web/)
backend/   ASP.NET Core Web API                docs/      architecture, CI/CD, setup & status documentation
scripts/   OTA publisher, release, version sync & build helpers
```

[Architecture & versions](docs/architecture/SYSTEM_ARCHITECTURE.md) · [Project structure](docs/architecture/PROJECT_STRUCTURE.md) · [Design decisions](docs/decisions/ARCHITECTURE_DECISIONS.md) · [API](docs/api/API_DOCUMENTATION.md) · [Database](docs/database/DATABASE_SCHEMA.md)

---

## Releases, Workflow & Verification
Two protected branches: `master` (development) and `main` (production).
- [Release Process](RELEASE_PROCESS.md) · [Changelog](CHANGELOG.md) · [Development Workflow](DEVELOPMENT_WORKFLOW.md) · [Deployment](DEPLOYMENT.md) · [Rollback](docs/deployment/ROLLBACK_PROCEDURE.md)
- Mobile checks (`typecheck`, `eslint`, `format:check`, `8` Jest suites / `25` tests, `build:web`, Android Metro bundle) are verified locally after `v1.2.1` changes; native Gradle APK build (`./gradlew assembleRelease`), `.NET 10` backend compile, and iOS Xcode builds are **Not Verified** in this Windows JS sandbox and build via CI or native toolchains. Details: [Project Status](docs/PROJECT_STATUS.md) · [All Docs](docs/README.md).
- Contact: Vipul Sharma (`vipulxharma@gmail.com`). Security: [SECURITY.md](SECURITY.md).
