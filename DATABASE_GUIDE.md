# Avora Local-First Database Guide

Avora runs **offline-first** on the device, persisting every financial and personal record cleanly across app restarts without requiring any cloud dependency or fake dashboard data.

## Storage Architecture

Avora separates lightweight preferences from atomic record tables:

- **Lightweight Preferences (`storageDriver`):** Stored via `@react-native-async-storage/async-storage` on Android/iOS (`window.localStorage` on Web) under `trackify.db.preferences.v1` and `trackify.db.meta.v1` (theme, currency, first day of week, dashboard widget order, App Lock salted SHA-256 PIN hash).
- **Record Tables (`tableStorage`):**
  - **Android Native:** Atomic file-backed JSON table engine (`TrackifyDatabaseModule.java`) storing each table in `filesDir/trackify_db/*.json` using temp `.tmp` write + `FileDescriptor.sync()` + atomic rename.
  - **Web Preview:** Browser IndexedDB database (`trackify_local_db`, store `tables`) via `mobile/src/storage/tableStorage.web.ts` with `localStorage` fallback.
  - **iOS / Jest Fallback:** Isolated `AsyncStorage` keys prefixed with `trackify.table.*`.

## Entity Relationships (Local Tables)

```mermaid
erDiagram
    CATEGORY ||--o{ TRANSACTION : categorizes
    PAYMENT_METHOD ||--o{ TRANSACTION : funds
    CATEGORY ||--o{ BUDGET : monitors
    CATEGORY ||--o{ RECURRING_RULE : sets
    PAYMENT_METHOD ||--o{ RECURRING_RULE : charges
    RECURRING_RULE ||--o{ TRANSACTION : generates
    RECURRING_RULE ||--o{ REMINDER : schedules
    HABIT ||--o{ HABIT_LOG : logs
```

Tables defined in `TABLE_NAMES` (`mobile/src/storage/database.ts`):
- Finance: `categories`, `payment_methods`, `transactions`, `budgets`, `recurring_rules`, `reminders`, `groups`
- Daily Workspace: `tasks`, `habits`, `habit_logs`, `events`, `notes`, `goals`

In-memory `DatabaseIndexes` maintains $O(1)$ lookup maps:
- `transactionsById`
- `transactionsByDateKey`
- `transactionsByCategoryId`
- `habitLogsByHabitDate`
- `tasksByStatus` (`pending` / `completed`)

## Migrations, Transactions & Soft-Delete Trash

- **Automatic Schema Upgrades:** Upgrades legacy preferences to `INR` default and moves older single-key collections into atomic table storage on boot without losing existing records.
- **Transactions & Rollback:** `runInTransaction(tables, fn)` serializes multi-table mutations with write-ahead snapshots and restores prior table snapshots if validation or disk writes fail.
- **Soft-Delete Recovery (Trash):** Deleting records sets `deletedAtUtc`. Open **Settings → Backup, Export & Trash** to restore or permanently purge deleted items.

## Backup, CSV Export & Safe Restore

Implemented in `mobile/src/services/backup.service.ts` and `BackupScreen.tsx`:

- **Full JSON Backup:** Exports all financial and life collections (excluding secret App Lock PIN hashes/salts).
- **CSV Export:** RFC 4180 escaped CSV transaction export (`buildFinancialCsvExport`).
- **Duplicate Detection & Non-Destructive Merge:** Validates JSON backups (supporting both current `'Avora'` and legacy `'Trackify'` backup bundles), detects collisions by record ID and content fingerprint, and offers **Skip Duplicates** or **Keep Both Copies** without ever silently overwriting existing user data.
