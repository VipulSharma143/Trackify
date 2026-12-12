# System Architecture (Avora)

![Avora 3D Layered Architecture](../assets/avora-architecture-3d.svg)

```mermaid
flowchart TB
    Client["Avora Mobile & Web Client (Android · iOS · Vite Web)"] --> UI["Experience Screens & Widgets"]
    UI --> Services["Finance, Life Workspace, Analytics & Backup Services"]
    Services --> Store["Local Store (Android atomic fsync / Web IndexedDB + AsyncStorage)"]
    Client --> Lock["App Lock (KeyguardManager UI-thread + SHA-256 PIN)"]
    Client --> OTA["GitHub Updater (OTA JS Bundle + SHA-256 + Release APK Fallback)"]
    Services -.->|"Next Phase (REST + JSON)"| API["ASP.NET Core Web API (.NET 10) -> MongoDB"]
```

## Components
- **Mobile & Web client (`mobile/`):** React Native + TypeScript (community CLI, no Expo). Browser preview via React Native Web + Vite.
- **Native Android Bridge (`mobile/android/.../com/example/myapp/`):**
  - `TrackifyDatabaseModule`: atomic `.tmp` + `fsync` JSON table storage (`readTable`, `writeTable`, `removeTable`, `getStorageStats`).
  - `TrackifyOtaModule` + `TrackifyOtaStore`: GitHub OTA JS bundle downloader with CDN redirect handling, SHA-256 checksum verifier, staged bundle swap, `OTA_RUNTIME_VERSION` + `apkVersionCode` checks, and crash-safe automatic rollback wired in `MainApplication.java`.
  - `TrackifySecurityModule`: UI-thread `KeyguardManager` credential prompt + salted SHA-256 PIN hashing.
- **API (`backend/`):** ASP.NET Core Web API (.NET 10) modular monolith (`Program.cs`, controllers -> services, DTOs, `/api/health`, `/api/health/database`, `/api/system/info`) + MongoDB (`MongoDB.Driver`) prepared for next-phase cloud sync.

## Current State
- The **Avora** mobile & web client implements local-first personal finance, life organization (tasks, habits, calendar, notes, goals), global search, analytics, customizable dashboard, App Lock, backup/CSV/Trash, and GitHub OTA/APK updates offline on-device.
- Cloud authentication, group expense collaboration, and multi-device MongoDB synchronization live in the planned next phase ([FUTURE_FEATURES.md](../../FUTURE_FEATURES.md)).
