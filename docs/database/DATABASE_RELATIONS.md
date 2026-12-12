# Database Relations

## Client Local-First Entity Relationships (Implemented)

Avora stores all current beta data on-device across normalized local tables (`mobile/src/storage/database.ts`):

```mermaid
erDiagram
    CATEGORY ||--o{ TRANSACTION : categorizes
    PAYMENT_METHOD ||--o{ TRANSACTION : funds
    CATEGORY ||--o{ BUDGET : caps
    CATEGORY ||--o{ RECURRING_RULE : templates
    PAYMENT_METHOD ||--o{ RECURRING_RULE : schedules
    RECURRING_RULE ||--o{ TRANSACTION : generates
    RECURRING_RULE ||--o{ REMINDER : schedules
    HABIT ||--o{ HABIT_LOG : logs
```

| Parent | Child | Key Reference | Cardinality | On Delete |
|---|---|---|---|---|
| `categories` | `transactions` | `categoryId` | 1 to many | Soft-deleted independently or reassigned in category manager |
| `payment_methods` | `transactions` | `paymentMethodId` | 1 to many | Soft-deleted independently |
| `categories` | `budgets` | `categoryId` | 1 to many (optional overall) | Overall budget uses `null` |
| `recurring_rules` | `transactions` | `recurringRuleId` | 1 to many | Existing transactions kept cleanly (`null` or preserved) |
| `recurring_rules` | `reminders` | `linkedRecurringId` | 1 to many | Optional link |
| `habits` | `habit_logs` | `habitId` | 1 to many | Purged/filtered by `habitId` |

## Backend MongoDB Collections (Next Phase)

**No cloud collections exist yet, therefore no server-side MongoDB relationships are active yet.**

### Rules for future MongoDB relations
- Decide on purpose, per relationship, between embedding (data is read together and bounded in size) and referencing by `<referenced>Id` (data is shared, large or changes independently).
- MongoDB does not enforce references: the service layer owns consistency and decides what happens to dependents on delete (default: refuse to delete a parent that still has children).
- Index every referencing field.
- Document each relationship here: parent, child, embed or reference, cardinality, delete behavior, index.
- Avoid many-to-many without an explicit link collection.
