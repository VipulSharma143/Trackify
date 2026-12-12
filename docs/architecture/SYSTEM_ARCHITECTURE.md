# System Architecture (`Avora v1.2.1`)

```text
Avora Mobile & Web Client (Android, iOS, Browser)
  ├── Local-First Store (Schema v3: Android atomic fsync files / Web IndexedDB + AsyncStorage)
  ├── Automatic GitHub OTA Updater (ota-releases/manifest.json + SHA-256 + boot crash guard)
  ├── Local App Lock (Android KeyguardManager on UI thread + salted SHA-256 PIN keypad)
  └── REST + JSON Foundation (future cloud sync -> ASP.NET Core Web API -> MongoDB)
```

## Components
- **Mobile & Web client (`mobile/`):** React Native `0.88.1` + TypeScript (community CLI, no Expo). Browser preview via React Native Web `0.21.4` + Vite `8.3.8`.
- **Native Android Bridge (`mobile/android/.../com/example/myapp/`):**
  - `TrackifyDatabaseModule`: atomic `.tmp` + `fsync` JSON table storage (`readTable`, `writeTable`, `removeTable`, `getStorageStats`).
  - `TrackifyOtaModule` + `TrackifyOtaStore`: GitHub OTA JS bundle downloader, SHA-256 checksum verifier, staged bundle swap, and crash-safe automatic rollback wired in `MainApplication.java`.
  - `TrackifySecurityModule`: UI-thread `KeyguardManager` credential prompt + salted SHA-256 PIN hashing.
- **API (`backend/`):** ASP.NET Core Web API (.NET 10) modular monolith (`Program.cs`, controllers -> services, DTOs, `/api/health`, `/api/health/database`, `/api/system/info`) + MongoDB (`MongoDB.Driver`) prepared for the next-phase cloud sync.

## Current State (`v1.2.1`)
- The **Avora** mobile & web client implements the full local-first personal finance, life organization (tasks, habits, calendar, notes, goals), global search, analytics, customizable dashboard, App Lock, backup/CSV/Trash, and GitHub OTA systems offline on-device.
- Cloud authentication, group expense collaboration, and multi-device MongoDB synchronization live in the planned next phase ([FUTURE_FEATURES.md](../../FUTURE_FEATURES.md)).

## Technology Stack
React Native `0.88.1` · React `19.3.0` · TypeScript `^6.0.3` · React Native Web `^0.21.4` · Vite `^8.3.8` · React Navigation `^7` · `react-native-svg` · `@react-native-async-storage/async-storage` · ASP.NET Core (.NET 10) · MongoDB (`MongoDB.Driver`) · GitHub Actions.
