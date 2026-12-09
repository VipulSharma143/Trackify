# Changelog

All notable changes to this project are documented here.

Release entries are generated from Conventional Commits by the release workflow and added through a pull request (see [RELEASE_PROCESS.md](RELEASE_PROCESS.md)). Historical entries are kept; do not rewrite them. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

<!-- Add upcoming changes here before the next release. -->

<!-- release-entries -->

## [1.0.0] - 2026-12-09

### Changes
- fix(mobile): update cross-spawn to resolve critical audit advisory (6c9a92e)
- chore(backend): remove leftover EF Core context and SQL scripts (1f7c74b)
- refactor(backend)!: replace PostgreSQL/EF Core with MongoDB (9630dcc)
- feat: update Trackify with new changes and documentation (ccb208e)
- chore: initialize Trackify repository (e93be95)

## [1.1.0] - 2026-12-09

### Added
- **mobile:** build personal finance beta with INR default and APK release (c9158f2)

### Other Changes
- Potential fix for pull request finding 'CodeQL / Incomplete string escaping or encoding' (2e57b3c)
- - Add Trackify branding, dynamic light/dark/accent theme engine, splash, and beta onboarding - Implement Dashboard (Total Spent hero), Expense/Income CRUD, search/filter, Categories, Recurring, Budgets, Insights, and 10 interactive SVG charts - Default currency to INR (₹) with v1-to-v2 storage migration and centered symmetric bottom navigation - Configure Android debug bundle packaging (debuggableVariants = []) and CI/CD APK + version/changelog sync scripts (a4a8111)
