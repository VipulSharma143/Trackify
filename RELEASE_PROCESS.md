# Release Process

## Versioning
Semantic Versioning `MAJOR.MINOR.PATCH` with tags `vMAJOR.MINOR.PATCH`:
- `MAJOR` breaking changes, `MINOR` new features, `PATCH` fixes.
- The first release is `v1.0.0`. Versions are computed automatically from Conventional Commits by `scripts/release.sh`; nobody picks a version by hand.
- In `release.yml` and `production-checks.yml` (`FORCE_RELEASE_ON_ANY_COMMIT=true`), every `master -> main` promotion with new commits creates at least a `PATCH` release (even for `docs`/`chore`/`refactor` commits), while `feat` creates a `MINOR` release and breaking changes create a `MAJOR` release. Running `scripts/release.sh` without `FORCE_RELEASE_ON_ANY_COMMIT=true` keeps strict Conventional Commit gating.

## How a release happens
1. Maintainers open a PR `master` -> `main`. The **Production checks** workflow runs the full quality gate and shows a *release preview* (next version and notes) in the run summary.
2. An authorized maintainer approves and merges it using **Create a merge commit** (squashing would hide the individual commit types from the version calculation).
3. The merge to `main` starts **Deploy production**: quality gate, build artifacts, deploy (only if `DEPLOY_ENABLED` is `true`, see [DEPLOYMENT.md](DEPLOYMENT.md)), then the **Release** workflow.
4. **Release** (`.github/workflows/release.yml`):
   - computes the version and notes with `scripts/release.sh`,
   - inserts the new entry into `CHANGELOG.md` and prunes 2 old changelog entries via `scripts/prune-changelog.mjs` (keeping at least the 2 most recent entries),
   - syncs the version across all platforms (`package.json`, `mobile/package.json`, `mobile/package-lock.json`, `mobile/android/app/build.gradle`, `mobile/ios/MyApp.xcodeproj/project.pbxproj`, `backend/backend.csproj`) and generates `mobile/src/shared/changelog.ts` (current + previous changelogs) via `scripts/sync-version.mjs`,
   - builds the version-synced Android release APK (`trackify-vX.Y.Z.apk`),
   - creates the git tag and the GitHub Release with the APK and changelog attached,
   - opens a PR into `master` with the updated/pruned `CHANGELOG.md` and synced version files (branch `docs/changelog-vX.Y.Z`).
5. Merge the changelog PR into `master` (if its checks did not start, close and reopen it; see below).

## Safety guarantees
- Tags are created only from `main` and never twice: the workflow does nothing if the commit already has a release tag, errors if the computed tag exists elsewhere, and skips an existing GitHub Release. Re-running it is safe.
- A release is **not** created if the quality gate, the build or an enabled deployment fails.
- Feature branches and `master` never create releases or deployments.

## Manual run
Actions > Release > Run workflow on `main` (for example after fixing a failed run).

## Changelog PR note
Pull requests opened by the default `GITHUB_TOKEN` do not start other workflows. Either close and reopen the changelog PR, or create a fine-grained personal access token with *Contents* and *Pull requests* write access and save it as the repository secret `RELEASE_PR_TOKEN`.

## Commit and label conventions
Release categories come from Conventional Commit types (squash-merged PR titles are checked by CI). Suggested PR labels for triage: `feature`, `bugfix`, `breaking-change`, `documentation`, `security`, `performance`, `refactor`, `dependencies`.

## Rollback
See [docs/deployment/ROLLBACK_PROCEDURE.md](docs/deployment/ROLLBACK_PROCEDURE.md).
