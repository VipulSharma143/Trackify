import type {
  Budget,
  Category,
  PaymentMethod,
  RecurringRule,
  ReminderItem,
  Transaction,
  UserPreferences,
} from '../types/finance.types';
import type { Group, GroupExpense, Settlement } from '../types/group.types';
import {
  createDefaultCategories,
  createDefaultPaymentMethods,
  DEFAULT_PREFERENCES,
} from './seedDefaults';
import { storageDriver } from './storageDriver';

export const CURRENT_SCHEMA_VERSION = 2;

export const STORAGE_KEYS = {
  meta: 'trackify.db.meta.v1',
  preferences: 'trackify.db.preferences.v1',
  categories: 'trackify.db.categories.v1',
  paymentMethods: 'trackify.db.paymentMethods.v1',
  transactions: 'trackify.db.transactions.v1',
  budgets: 'trackify.db.budgets.v1',
  recurring: 'trackify.db.recurring.v1',
  reminders: 'trackify.db.reminders.v1',
  groups: 'trackify.db.groups.v1',
} as const;

type DbMeta = {
  schemaVersion: number;
  initializedAtUtc: string;
  lastMigratedAtUtc: string;
};

export type GroupStoreSnapshot = {
  groups: Group[];
  groupExpenses: GroupExpense[];
  settlements: Settlement[];
};

export type DatabaseSnapshot = {
  meta: DbMeta;
  preferences: UserPreferences;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  reminders: ReminderItem[];
  groupStore: GroupStoreSnapshot;
};

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function readCollection<T>(key: string, fallback: T): Promise<T> {
  const raw = await storageDriver.getItem(key);
  return safeParseJson<T>(raw, fallback);
}

async function writeCollection<T>(key: string, data: T): Promise<void> {
  await storageDriver.setItem(key, JSON.stringify(data));
}

const EMPTY_GROUP_STORE: GroupStoreSnapshot = {
  groups: [],
  groupExpenses: [],
  settlements: [],
};

/**
 * Ensures the local database schema is initialized and migrated to CURRENT_SCHEMA_VERSION.
 * Never seeds fake financial transactions.
 */
export async function initializeDatabase(): Promise<DatabaseSnapshot> {
  const now = new Date().toISOString();
  const existingMeta = await readCollection<DbMeta | null>(
    STORAGE_KEYS.meta,
    null,
  );

  if (!existingMeta) {
    const initial: DatabaseSnapshot = {
      meta: {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        initializedAtUtc: now,
        lastMigratedAtUtc: now,
      },
      preferences: { ...DEFAULT_PREFERENCES },
      categories: createDefaultCategories(),
      paymentMethods: createDefaultPaymentMethods(),
      transactions: [],
      budgets: [],
      recurringRules: [],
      reminders: [],
      groupStore: { ...EMPTY_GROUP_STORE },
    };
    await Promise.all([
      writeCollection(STORAGE_KEYS.meta, initial.meta),
      writeCollection(STORAGE_KEYS.preferences, initial.preferences),
      writeCollection(STORAGE_KEYS.categories, initial.categories),
      writeCollection(STORAGE_KEYS.paymentMethods, initial.paymentMethods),
      writeCollection(STORAGE_KEYS.transactions, initial.transactions),
      writeCollection(STORAGE_KEYS.budgets, initial.budgets),
      writeCollection(STORAGE_KEYS.recurring, initial.recurringRules),
      writeCollection(STORAGE_KEYS.reminders, initial.reminders),
      writeCollection(STORAGE_KEYS.groups, initial.groupStore),
    ]);
    return initial;
  }

  const [
    rawPrefs,
    rawCategories,
    rawPaymentMethods,
    rawTransactions,
    rawBudgets,
    rawRecurring,
    rawReminders,
    rawGroups,
  ] = await Promise.all([
    readCollection<Partial<UserPreferences>>(STORAGE_KEYS.preferences, {}),
    readCollection<Category[]>(STORAGE_KEYS.categories, []),
    readCollection<PaymentMethod[]>(STORAGE_KEYS.paymentMethods, []),
    readCollection<Transaction[]>(STORAGE_KEYS.transactions, []),
    readCollection<Budget[]>(STORAGE_KEYS.budgets, []),
    readCollection<RecurringRule[]>(STORAGE_KEYS.recurring, []),
    readCollection<ReminderItem[]>(STORAGE_KEYS.reminders, []),
    readCollection<GroupStoreSnapshot>(STORAGE_KEYS.groups, EMPTY_GROUP_STORE),
  ]);

  const preferences: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    ...rawPrefs,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  const categories =
    rawCategories.length > 0 ? rawCategories : createDefaultCategories();
  const paymentMethods =
    rawPaymentMethods.length > 0
      ? rawPaymentMethods
      : createDefaultPaymentMethods();

  let meta = existingMeta;
  if (existingMeta.schemaVersion < CURRENT_SCHEMA_VERSION) {
    // v1 -> v2 migration: switch legacy v1 default currency ('USD') to 'INR' once.
    if (existingMeta.schemaVersion < 2 && rawPrefs.currency === 'USD') {
      preferences.currency = 'INR';
    }
    meta = {
      ...existingMeta,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastMigratedAtUtc: now,
    };
    await Promise.all([
      writeCollection(STORAGE_KEYS.meta, meta),
      writeCollection(STORAGE_KEYS.preferences, preferences),
    ]);
  }

  return {
    meta,
    preferences,
    categories,
    paymentMethods,
    transactions: rawTransactions,
    budgets: rawBudgets,
    recurringRules: rawRecurring,
    reminders: rawReminders,
    groupStore: rawGroups,
  };
}

export const dbCollection = {
  getPreferences: (): Promise<UserPreferences> =>
    readCollection(STORAGE_KEYS.preferences, DEFAULT_PREFERENCES),
  savePreferences: (prefs: UserPreferences): Promise<void> =>
    writeCollection(STORAGE_KEYS.preferences, prefs),

  getCategories: (): Promise<Category[]> =>
    readCollection(STORAGE_KEYS.categories, []),
  saveCategories: (items: Category[]): Promise<void> =>
    writeCollection(STORAGE_KEYS.categories, items),

  getPaymentMethods: (): Promise<PaymentMethod[]> =>
    readCollection(STORAGE_KEYS.paymentMethods, []),
  savePaymentMethods: (items: PaymentMethod[]): Promise<void> =>
    writeCollection(STORAGE_KEYS.paymentMethods, items),

  getTransactions: (): Promise<Transaction[]> =>
    readCollection(STORAGE_KEYS.transactions, []),
  saveTransactions: (items: Transaction[]): Promise<void> =>
    writeCollection(STORAGE_KEYS.transactions, items),

  getBudgets: (): Promise<Budget[]> => readCollection(STORAGE_KEYS.budgets, []),
  saveBudgets: (items: Budget[]): Promise<void> =>
    writeCollection(STORAGE_KEYS.budgets, items),

  getRecurringRules: (): Promise<RecurringRule[]> =>
    readCollection(STORAGE_KEYS.recurring, []),
  saveRecurringRules: (items: RecurringRule[]): Promise<void> =>
    writeCollection(STORAGE_KEYS.recurring, items),

  getReminders: (): Promise<ReminderItem[]> =>
    readCollection(STORAGE_KEYS.reminders, []),
  saveReminders: (items: ReminderItem[]): Promise<void> =>
    writeCollection(STORAGE_KEYS.reminders, items),

  getGroupStore: (): Promise<GroupStoreSnapshot> =>
    readCollection(STORAGE_KEYS.groups, EMPTY_GROUP_STORE),
  saveGroupStore: (store: GroupStoreSnapshot): Promise<void> =>
    writeCollection(STORAGE_KEYS.groups, store),
};

export async function exportDatabaseSnapshot(): Promise<string> {
  const snapshot = await initializeDatabase();
  return JSON.stringify(snapshot, null, 2);
}

export async function resetFinancialData(
  keepOnboardingAndTheme = true,
): Promise<DatabaseSnapshot> {
  const currentPrefs = await dbCollection.getPreferences();
  await Promise.all([
    storageDriver.removeItem(STORAGE_KEYS.meta),
    storageDriver.removeItem(STORAGE_KEYS.transactions),
    storageDriver.removeItem(STORAGE_KEYS.budgets),
    storageDriver.removeItem(STORAGE_KEYS.recurring),
    storageDriver.removeItem(STORAGE_KEYS.reminders),
    storageDriver.removeItem(STORAGE_KEYS.categories),
    storageDriver.removeItem(STORAGE_KEYS.paymentMethods),
    storageDriver.removeItem(STORAGE_KEYS.groups),
    ...(keepOnboardingAndTheme
      ? []
      : [storageDriver.removeItem(STORAGE_KEYS.preferences)]),
  ]);

  const fresh = await initializeDatabase();
  if (keepOnboardingAndTheme) {
    const preserved: UserPreferences = {
      ...fresh.preferences,
      currency: currentPrefs.currency,
      onboardingCompleted: currentPrefs.onboardingCompleted,
      betaDisclaimerAcceptedAtUtc: currentPrefs.betaDisclaimerAcceptedAtUtc,
    };
    await dbCollection.savePreferences(preserved);
    fresh.preferences = preserved;
  }
  return fresh;
}
