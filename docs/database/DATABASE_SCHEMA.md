# Database Schema

**Database:** MongoDB (only). Access via the official MongoDB .NET driver (`MongoDB.Driver`).

## Current state
**No collections exist yet.** MongoDB creates the database and collections on first write; nothing has to be created or migrated up front.

## Naming conventions (defaults for the first feature; change them here if you decide otherwise)
- Collections: plural, `snake_case` (e.g. `order_items`). Fields: `camelCase`.
- Primary key: `_id` (`ObjectId` unless a feature needs another type). References to other documents: `<referenced>Id`.
- Indexes: name them explicitly, `ix_<collection>_<fields>`; unique: `ux_<collection>_<fields>`.
- Timestamps: stored in UTC (`createdAtUtc`, `updatedAtUtc`).

## Keys and indexes
Choose keys deliberately per collection. Index every field used to look documents up or reference other documents, and every frequently filtered or sorted field; document why.

## Configuration
Connection settings: `Database:Name` in `backend/appsettings.json`; `Database:ConnectionString` defaults to `mongodb://localhost:27017` and, when it contains credentials, comes from user-secrets or the `Database__ConnectionString` environment variable. Never drop or reset a database or collection without explicit approval. Verification script: `docs/database/mongo/001_verify_database.js`.

## Documenting future changes
Every change to a collection's document shape or indexes must, in the same PR: update this file and `DATABASE_RELATIONS.md`, and add a CHANGELOG entry.
