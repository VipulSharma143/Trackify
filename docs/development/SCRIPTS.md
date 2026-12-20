# Scripts Reference

Local development scripts live in `scripts/` as Bash `.sh` scripts (for Git Bash on Windows, Linux, and macOS), alongside the CI/CD and release scripts used by GitHub Actions. You can run them directly from the repo root (`./scripts/<name>.sh`) or from inside `scripts/` (`./<name>.sh`), or via `npm run ...`.

## Root `package.json` Scripts
| Command | Script | Purpose |
|---|---|---|
| `npm run build:run` | `./scripts/build-and-run.sh` | Install mobile dependencies, run TypeScript typecheck, build the C# backend, and start backend + app (`--android` for Android, `--no-api` to skip backend) |
| `npm run start:all` | `./scripts/start-all.sh` | Start the C# backend (`http://localhost:5000`) and Vite Web preview (`http://localhost:5173`), or Android (`--android`) |
| `npm run start:backend` | `./scripts/start-backend.sh` | Start only the C# ASP.NET Core backend API (`http://localhost:5000`, supports `--watch` and `--no-build`) |

## CI/CD & Release Scripts (`scripts/`)
Used by `.github/workflows/` (Android APKs are built in CI/CD via `build-android-release.sh`):
- `scripts/build-android-release.sh`: Release APK build used by CI/CD workflows.
- `scripts/release.sh`: Extracts the release version and notes from `CHANGELOG.md`.
- `scripts/sync-version.mjs`: Syncs version and changelog metadata across `package.json`, `mobile/`, and `backend/`.
- `scripts/publish-ota.mjs`: Generates `ota-manifest.json` and `index.android.bundle` for GitHub Releases.
- `scripts/validate-config.sh`: Validates committed config and `.env.example` in CI.
- `scripts/api-smoke-test.sh`: API smoke test used by CI quality checks.
