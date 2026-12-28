<div align="center">
  <img src="mobile/src/assets/images/logo.png" alt="Avora Logo" width="88" />
  <h1>Avora</h1>
  <p><strong>Private, offline-first personal finance &amp; daily life organizer</strong></p>
  <p>Track expenses, budgets, tasks, habits, notes, goals, and your calendar in one calm workspace — stored right on your device.</p>
</div>

---

## Why Avora?

Avora brings everyday money tracking and personal organization together without requiring an account, subscription, or internet connection. Everything stays on your device with fast local storage, optional PIN / device lock security, full backups, and automatic app updates delivered directly from GitHub.

---

## Architecture Overview (3D Layered View)

![Avora 3D Layered Architecture](docs/assets/avora-architecture-3d.svg)

---

## How Everything Connects (User & App Flow)

```mermaid
flowchart LR
    Launch(["Open Avora"]) --> Splash["Animated Splash & Lock Check"]
    Splash -->|Unlocked| Dash["Personal Dashboard"]
    Dash --> QuickAdd["[+] Quick Add Sheet"]
    QuickAdd --> Fin["Expenses & Income"]
    QuickAdd --> Life["Tasks, Habits, Notes & Goals"]

    Fin --> Store[("On-Device Atomic Storage")]
    Life --> Store

    Store --> Insights["Charts, Budgets & Insights"]
    Store --> Search["Global Search"]
    Store --> Backup["JSON / CSV Export & Trash"]

    Updater["In-App Update Checker"] -->|JS Bundle Match| OtaApply["Download & Reload In-App"]
    Updater -->|Native Update| ApkInstall["Download Latest APK"]
```

---

## Data Model & Entity Relationships (ER Diagram)

```mermaid
erDiagram
    CATEGORY ||--o{ TRANSACTION : categorizes
    PAYMENT_METHOD ||--o{ TRANSACTION : funds
    CATEGORY ||--o{ BUDGET : caps
    CATEGORY ||--o{ RECURRING_RULE : templates
    PAYMENT_METHOD ||--o{ RECURRING_RULE : schedules
    RECURRING_RULE ||--o{ TRANSACTION : generates
    RECURRING_RULE ||--o{ REMINDER : notifies

    HABIT ||--o{ HABIT_LOG : tracks

    USER_PREFERENCES {
        string currency
        string firstDayOfWeek
        boolean appLockEnabled
        boolean appLockUseDeviceAuth
    }

    CATEGORY {
        string id PK
        string name
        string type
        string color
    }

    PAYMENT_METHOD {
        string id PK
        string name
        string kind
    }

    TRANSACTION {
        string id PK
        string type
        string title
        number amount
        string categoryId FK
        string paymentMethodId FK
        string recurringRuleId FK
        string occurredAtIso
        string deletedAtUtc
    }

    BUDGET {
        string id PK
        string name
        string categoryId FK
        string period
        number amount
    }

    RECURRING_RULE {
        string id PK
        string title
        number amount
        string frequency
        string nextDueDateIso
    }

    REMINDER {
        string id PK
        string title
        string dueAtIso
        string linkedRecurringId FK
        boolean isCompleted
    }

    TASK {
        string id PK
        string title
        string priority
        string status
        string dueAtIso
        string recurring
    }

    HABIT {
        string id PK
        string title
        string frequency
        number targetPerPeriod
    }

    HABIT_LOG {
        string id PK
        string habitId FK
        string dateKey
        number count
    }

    EVENT {
        string id PK
        string title
        string dateIso
        string kind
    }

    NOTE {
        string id PK
        string title
        boolean isPinned
    }

    GOAL {
        string id PK
        string title
        string kind
        number targetAmount
        number currentAmount
    }
```

---

## Key Capabilities

- **Personal Finance & Group Bill Splitting:** Track expenses and income (INR default with multi-currency support), manage categories and payment methods, automate recurring entries, monitor weekly/monthly budgets, explore interactive charts and real-data spending insights, and create offline **Groups** to split shared expenses, calculate member balances, and track simplified settlements.
- **Daily Workspace:** Stay on top of tasks (priorities, deadlines, recurring schedules), daily/weekly habits with streak tracking, calendar timelines, pinned `#tag` notes, savings/personal goals, and unified global search.
- **Customizable Dashboard & Appearance Studio:** Pure white (`#FFFFFF`) default canvas with a full Customization Studio (HEX/RGB/HSL color picker, solid & multi-direction gradient backgrounds globally or per screen, independent color roles, typography/shape/density/motion controls, light/dark custom variants, and live preview), plus modular drag-and-drop dashboard widgets (add, remove, reorder, resize, layout styles, per-widget colors, and element toggles).
- **Privacy & Security:** Keep data offline on your device, lock access with a numeric PIN or your phone's screen lock/biometrics, export full JSON or spreadsheet CSV backups, restore safely without silent overwrites, and recover items from Trash.
- **Seamless App Updates:** Automatically download and verify compatible updates with pre-update safety snapshots, database schema migrations, and in-app APK upgrade checks that preserve your existing local data.

---

## Coming in Future Releases

- **Cloud Account & Sync (Preview):** Google Sign-In (Firebase Auth & OAuth) with single-user MongoDB backup via the ASP.NET Core API in `backend/`.
- **Coming Next:** Collaborative multi-device group syncing, receipt photo attachments, background native reminders, and multi-language support.

See [Future Features](FUTURE_FEATURES.md) for the full roadmap breakdown.

---

## Run Locally

```bash
npm install --prefix mobile
npm run dev --prefix mobile         # Browser preview (Vite) at http://localhost:5173
npm start --prefix mobile           # Metro bundler for Android / iOS
dotnet run --project backend/backend.csproj --no-launch-profile  # Backend API at http://localhost:5000
```

More guides:
- [Build & Run Guide](BUILD_GUIDE.md) · [Database Guide](DATABASE_GUIDE.md) · [OTA Update Guide](OTA_UPDATE_GUIDE.md)
- [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md) · [Project Structure](docs/architecture/PROJECT_STRUCTURE.md) · [All Docs](docs/README.md)
- Contact: Vipul Sharma (`vipulxharma@gmail.com`) · [Security Policy](SECURITY.md)
