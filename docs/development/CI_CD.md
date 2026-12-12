# CI/CD Pipeline

Workflows live in `.github/workflows/`. Repository rulesets and optional secrets are documented in [docs/github/GITHUB_SETUP.md](../github/GITHUB_SETUP.md).

| Workflow | Trigger | Purpose / Result |
|---|---|---|
| `_quality.yml` (reusable) | Called by CI/CD workflows | Mobile: `npm ci`, lockfile check, `typecheck`, `lint`, `format:check`, `jest --ci`, `build:web`, `npm audit --audit-level=high`. Backend: cached NuGet restore, `.NET 10` Release build, vulnerable NuGet scan. Config: `scripts/validate-config.sh`. API smoke: MongoDB 8 container up & down endpoint checks. |
| `ci.yml` | Push to `feature/**`, `bugfix/**`, `hotfix/**`, `refactor/**`, `docs/**`; PRs to `master` | Conventional Commit PR title check + reusable quality gate (`_quality.yml`). |
| `master-checks.yml` | Push to `master` | Full quality gate, `gradle/actions/setup-gradle@v4` cache, Android APK release build via `scripts/build-android-release.sh`, uploads `avora-master-apk-<sha>` + `CHANGELOG.md`. |
| `production-checks.yml` | PRs to `main` | Enforces `master -> main` branch promotion, runs full quality gate, checks versions/changelog, and outputs a release preview. |
| `deploy-production.yml` | Push to `main` | Quality gate, NuGet + Gradle cache builds (`avora-release.apk`, Web bundle, API publish), deploy (only when `DEPLOY_ENABLED=true`), and `release.yml`. |
| `release.yml` | Called by `deploy-production.yml`; manual on `main` | Resolves SemVer version (respecting explicit unreleased release entries like `X.Y.Z`) and release notes via `scripts/release.sh`, prunes older entries, syncs versions across platforms (`scripts/sync-version.mjs`), builds `avora-<tag>.apk`, publishes `ota-manifest.json` + `index.android.bundle` via `scripts/publish-ota.mjs`, creates the tag & GitHub Release, and opens a sync PR into `master`. |
| `codeql.yml` | Push/PR on `master`/`main`, weekly | CodeQL analysis for `javascript-typescript` and `csharp` with per-ref concurrency cancellation. |

Related: [Release Process](../../RELEASE_PROCESS.md) · [Deployment](../../DEPLOYMENT.md) · [GitHub Setup](../github/GITHUB_SETUP.md)

