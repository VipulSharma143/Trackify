# Future Features & Next-Phase Roadmap

Items below track what is already **Implemented Locally (`v1.2.1` Beta)** versus what is **Planned for Future Phases**. Do not implement planned items without an explicit request.

## Already Implemented Locally (`v1.2.1` Beta)

| Feature | Summary | Status |
|---|---|---|
| Local-first database & backups | Schema v3 atomic Android file tables, Web IndexedDB, rollback transactions, JSON/CSV export, duplicate-safe restore, and Trash recovery | Implemented (Local Only) |
| Personal finance & analytics | Expenses, income, categories, payment methods, recurring rules, budgets, and interactive SVG charts (`₹ INR` default) | Implemented |
| Daily life workspace | Tasks, habits with streaks, calendar timeline, pinned notes, savings/personal goals, and global search | Implemented |
| Local app lock & security | Numeric keypad PIN (salted SHA-256) + Android Device Credential unlock overlay | Implemented |
| In-app notification center | Budget alerts, overdue tasks, remaining daily habits, upcoming events, custom reminders, and OTA alerts | Implemented |
| Automatic GitHub OTA updates | Android JS/asset bundle updater reading `ota-releases/manifest.json` with SHA-256 verification and boot crash fallback | Implemented |

---

## Planned / Next Phase (Not Implemented Yet)

| Phase / Area | Examples | Status |
|---|---|---|
| Cloud authentication & accounts | User sign-in, session tokens, profile & encrypted cloud identity | Planned / Not Implemented |
| Cross-device cloud synchronization | Syncing transactions, budgets, tasks, habits, notes, and goals with ASP.NET Core + MongoDB backend | Planned / Not Implemented |
| Group expenses & settlements | Multi-member groups, split allocation methods (`group.types.ts` / `splitCalculator.ts` domain foundation exists), balance tracking, and settlements | Planned / Not Implemented |
| Receipt photos & attachments | Attaching receipt images to expenses, uploading media, and viewing evidence | Planned / Not Implemented |
| OS push & background alarms | Scheduled native Android notification channels / alarms when app is closed | Planned / Not Implemented |
| Localization | Multi-language UI and region formatting beyond currency presets | Planned / Not Implemented |
| Automated cloud hosting & deploy | Target hosting provider and live deploy step in `deploy-production.yml` (`DEPLOY_ENABLED=true`) | Planned / Not Implemented (see [DEPLOYMENT.md](DEPLOYMENT.md)) |
| End-to-end & backend test suites | Detox/Maestro E2E tests and xUnit backend integration tests beyond `api-smoke-test.sh` | Planned / Not Implemented |
