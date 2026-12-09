# Project Structure

Every directory listed here exists and contains real files.

| Path | Responsibility |
|---|---|
| `docs/` | Project documentation (architecture, database, api, development, decisions, deployment) |
| `docs/database/mongo/` | MongoDB verification script (mongosh) |
| `scripts/` | `check-environment.sh`, `build-android-debug.sh` |
| `mobile/` | React Native app (entry `index.js`, `App.tsx`), `android/`, `ios/` native projects (committed) |
| `mobile/web/` | Browser preview entry: `index.html`, `favicon.svg`, `main.tsx`, `vite.config.ts` |
| `mobile/__tests__/` | Jest tests (7 suites: formatting, theme, database, calculations, recurring, split math, app) |
| `mobile/src/assets/images`, `assets/icons` | PNG assets plus `index.ts` (native `require`) and `index.web.ts` (web import) |
| `mobile/src/components/` | Reusable UI (`common/`, `charts/`, `finance/`, `layout/`, `navigation/`) |
| `mobile/src/context/` | `FinanceContext` (local-first reactive state) and `ThemeContext` (dynamic light/dark/accent engine) |
| `mobile/src/storage/` | Cross-platform `storageDriver` (`.ts` / `.web.ts`), schema initialization, seed defaults |
| `mobile/src/screens/`, `navigation/` | Splash, Onboarding, MainTabs (Dashboard, Transactions, Analytics, Budgets, Settings), TransactionForm, TransactionDetail, CategoryManager, RecurringManager, Reminders, Diagnostics, About, GroupRoadmap |
| `mobile/src/services/`, `hooks/` | `financeCalculations.ts`, `recurring.service.ts`, `notification.service*.ts`, HTTP client & health services |
| `mobile/src/constants/` | API configuration and route paths |
| `mobile/src/platform/` | Platform-specific values (`apiHost.ts` default, `apiHost.android.ts`) |
| `mobile/src/shared/` | App name/version shared across screens |
| `mobile/src/theme/`, `types/`, `utils/` | Design tokens, TypeScript domain contracts (personal & future group expenses), formatting, split calculator |
| `backend/` | ASP.NET Core Web API (`Program.cs`, `backend.csproj`) |
| `backend/Controllers`, `Services/{Interfaces,Implementations}`, `DTOs/Responses` | HTTP endpoints, business logic, contracts |
| `backend/Configuration`, `Extensions`, `Middleware`, `Properties` | Typed settings (incl. MongoDB), DI helpers (incl. MongoDB client registration), exception middleware, launch settings |

Not created on purpose (no content yet): `backend/Models`, `Repositories`, `Validators`, `DTOs/Requests`, `mobile/src/assets/fonts`. Add them with the first backend business feature that needs them.
