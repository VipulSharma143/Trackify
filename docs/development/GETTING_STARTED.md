# Getting Started

From zero to a running app. Helper scripts are described in [SCRIPTS.md](SCRIPTS.md); configuration details in the sections below.

## Prerequisites
Node.js >= 22.11 and npm, .NET 10 SDK, MongoDB (local install or Docker; `mongosh` optional), Java 17+ (Android), Android Studio (Android), Xcode + CocoaPods (iOS, macOS only), `jq` and `curl` (for CI scripts `scripts/validate-config.sh` and `scripts/api-smoke-test.sh`).

## Installation
```
git clone https://github.com/VipulSharma143/Trackify.git
cd Trackify
npm run build:run            # npm install, type-check, dotnet build, and start backend + browser app
```

## Local development setup
1. Start MongoDB: a local `mongod`, or `docker run -d --name trackify-mongo -p 27017:27017 mongo:8`. The database `trackify_dev` is created on first write; there is no create step.
2. Only if your MongoDB needs credentials (e.g. Atlas), give the API its connection string (stored outside the repo):
   ```
   cd backend
   dotnet user-secrets set "Database:ConnectionString" "<connection string>"
   ```
3. Verify with `mongosh "mongodb://localhost:27017/trackify_dev" --file docs/database/mongo/001_verify_database.js`.

## Environment variables
The backend reads configuration from `appsettings*.json`, user-secrets and environment variables. All variables are listed in [`.env.example`](../../.env.example) (no values): `Database__ConnectionString`, `Database__Name`, `Database__ServerSelectionTimeoutSeconds`, `Cors__AllowedOrigins__N`, `ASPNETCORE_ENVIRONMENT`, `ASPNETCORE_URLS`. The mobile app has no environment variables; its API address is in `mobile/src/constants/config.ts` (set `API_HOST_OVERRIDE` for a physical device). Never commit real values.

## Running the application
```
npm run start:all            # API (http://localhost:5000/swagger) + browser app (http://localhost:5173)
npm run start:all -- --android  # API + Metro + Android app (needs the Android SDK)
npm run start:backend        # API only (http://localhost:5000)
npm run ios --prefix mobile  # iOS, macOS only (cd mobile/ios && pod install first)
```

Next: [Development workflow](../../DEVELOPMENT_WORKFLOW.md) · [Troubleshooting](TROUBLESHOOTING.md)
