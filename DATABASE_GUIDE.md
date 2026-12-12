# Avora Local-First Database Guide

Avora runs **100% offline-first** on the device, persisting every financial and personal record cleanly across app restarts without requiring any cloud dependency or fake dashboard data.

## Storage Architecture (Schema v3)

Trackify separates lightweight preferences from atomic record tables:

- **Lightweight Preferences (`storageDriver`):** Stored via `@react-native-async-storage/async-storage` on Android/iOS (`window.localStorage` on Web) under `trackify.db.preferences.v1` and `trackify.db.meta.v1` (theme, currency, first day of week, dashboard widget order, OTA channel config, App Lock salted SHA-256 PIN hash).
- **Record Tables (`tableStorage`):**
  - **Android Native:** Atomic file-backed JSON table engine (`TrackifyDatabaseModule.java`) storing each table in `filesDir/trackify_db/*.json` using temp `.tmp` write + `FileDescriptor.sync()` + atomic rename (`Files` swap).
  - **Web Preview:** Browser IndexedDB database (`trackify_local_db`, store `tables`) via `mobile/src/storage/tableStorage.web.ts` with `localStorage` fallback.
  - **iOS / Jest Fallback:** Isolated `AsyncStorage` keys prefixed with `trackify.table.*`.

## Tables & Indexing

Tables defined in `TABLE_NAMES` (`mobile/src/storage/database.ts`):

- `categories`, `payment_methods`, `transactions`, `budgets`, `recurring_rules`, `reminders`, `groups`
- `tasks`, `habits`, `habit_logs`, `events`, `notes`, `goals`

In-memory `DatabaseIndexes` provides $O(1)$ lookup maps:
- `transactionsById`
- `transactionsByDateKey`
- `transactionsByCategoryId`
- `habitLogsByHabitDate`
- `tasksByStatus` (`pending` / `completed`)

## Migrations, Transactions & Soft-Delete Trash

- **Schema Migrations (`v1 -> v2 -> v3`):** Automatically upgrades legacy `USD` v1 preferences to `INR` (`v2`), and migrates AsyncStorage collection records into native `tableStorage` tables (`v3`) on first boot without losing existing records.
- **Transactions & Rollback:** `runInTransaction(tables, fn)` serializes multi-table mutations with write-ahead snapshots and automatically restores prior table snapshots if validation or disk writes fail.
- **Soft-Delete Recovery (Trash):** Deleting records sets `deletedAtUtc`. Open **Settings → Backup, Export & Trash** to restore or permanently purge deleted items.

## Backup, CSV Export & Safe Restore

Implemented in `mobile/src/services/backup.service.ts` and `BackupScreen.tsx`:

- **Full JSON Backup:** Exports all financial and life collections (excluding secret App Lock PIN hashes/salts).
- **CSV Export:** RFC 4180 escaped CSV transaction export (`buildFinancialCsvExport`).
- **Duplicate Detection & Non-Destructive Merge:** Validates JSON backups (supporting both current `'Avora'` and legacy `'Trackify'` backup bundles), detects collisions by record ID and content fingerprint, and offers **Skip Duplicates** or **Keep Both Copies** without ever silently overwriting existing user data.
