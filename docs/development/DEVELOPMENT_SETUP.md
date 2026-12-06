# Development Setup

## Prerequisites
- Node.js >= 22.11 and npm
- .NET 10 SDK (backend)
- MongoDB (database): local install or Docker; `mongosh` is optional (verification script)
- Android Studio + JDK 17+ (Android); Xcode + CocoaPods on macOS (iOS)

Run `bash scripts/check-environment.sh` to see what is installed.

## Helper scripts
`scripts/build.sh`, `start-dev.sh`, `start-app.sh`, `clean.sh` (see README). `clean.sh` removes only generated folders, so the project can be shared as source.

## Mobile
```
npm install --prefix mobile
npm run typecheck
npm test
npm run dev            # browser preview, http://localhost:5173
npm run android        # needs emulator/device + Android SDK
npm run ios            # macOS only (run `cd mobile/ios && pod install` first)
```

## Backend
```
cd backend
dotnet restore
# only needed when your MongoDB requires credentials (default: mongodb://localhost:27017)
dotnet user-secrets set "Database:ConnectionString" "<your connection string>"
dotnet watch run       # http://localhost:5000/swagger
```
Or from the repo root: `npm run dev:api`, `npm run build:api`.

## Database
Start MongoDB locally (installed `mongod`, or `docker run -d --name trackify-mongo -p 27017:27017 mongo:8`). The database is created on first write; there is no create step. Verify with `mongosh "mongodb://localhost:27017/trackify_dev" --file docs/database/mongo/001_verify_database.js`.
A connection string with credentials goes only in user-secrets or the environment (`Database__ConnectionString`).

## Schema changes
There is no migration tool: MongoDB collections are created on first write. Index and data changes go in reviewed scripts and are documented in `docs/database/DATABASE_SCHEMA.md`. Never drop or reset a database or collection without approval. No collections exist yet.
