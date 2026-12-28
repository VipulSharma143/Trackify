import type {
  Budget,
  Category,
  CurrencyCode,
  PaymentMethod,
  RecurringRule,
  ReminderItem,
  Transaction,
  UserPreferences,
} from '../types/finance.types';
import type { Group, GroupExpense, Settlement } from '../types/group.types';
import type {
  CalendarEvent,
  DeletedRecordEntity,
  DeletedRecordSummary,
  GoalItem,
  HabitItem,
  HabitLog,
  NoteItem,
  TaskItem,
} from '../types/life.types';
import {
  createDefaultCategories,
  createDefaultPaymentMethods,
  DEFAULT_DASHBOARD_WIDGETS,
  DEFAULT_PREFERENCES,
} from './seedDefaults';
import { storageDriver } from './storageDriver';
import { tableStorage, type TableStorageStats } from './tableStorage';

export const CURRENT_SCHEMA_VERSION = 4;

const META_MIRROR_TABLE = 'db_meta';
const PREFS_MIRROR_TABLE = 'preferences_mirror';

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

export const TABLE_NAMES = {
  categories: 'categories',
  paymentMethods: 'payment_methods',
  transactions: 'transactions',
  budgets: 'budgets',
  recurringRules: 'recurring_rules',
  reminders: 'reminders',
  groups: 'groups',
  tasks: 'tasks',
  habits: 'habits',
  habitLogs: 'habit_logs',
  events: 'events',
  notes: 'notes',
  goals: 'goals',
} as const;

export type TableName = (typeof TABLE_NAMES)[keyof typeof TABLE_NAMES];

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
  tasks: TaskItem[];
  habits: HabitItem[];
  habitLogs: HabitLog[];
  events: CalendarEvent[];
  notes: NoteItem[];
  goals: GoalItem[];
};

export type DatabaseIndexes = {
  transactionsById: Map<string, Transaction>;
  transactionsByDateKey: Map<string, Transaction[]>;
  transactionsByCategoryId: Map<string, Transaction[]>;
  habitLogsByHabitDate: Map<string, HabitLog>;
  tasksByStatus: { pending: TaskItem[]; completed: TaskItem[] };
};

const EMPTY_GROUP_STORE: GroupStoreSnapshot = {
  groups: [],
  groupExpenses: [],
  settlements: [],
};

let cachedIndexes: DatabaseIndexes | null = null;
let txQueue: Promise<unknown> = Promise.resolve();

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

export function normalizeGroupStoreSnapshot(raw: unknown): GroupStoreSnapshot {
  if (!raw || typeof raw !== 'object') {
    return { groups: [], groupExpenses: [], settlements: [] };
  }
  const obj = raw as Partial<GroupStoreSnapshot>;
  const groups = Array.isArray(obj.groups)
    ? obj.groups.map(g => ({
        ...g,
        description: g.description ?? '',
        imageUri: g.imageUri ?? null,
        currency: (g.currency as CurrencyCode) || 'INR',
        members: Array.isArray(g.members)
          ? g.members.map(m => ({
              ...m,
              emailOrHandle: m.emailOrHandle ?? null,
              avatarColor: m.avatarColor || '#0D9488',
              isCurrentUser: Boolean(m.isCurrentUser),
            }))
          : [],
        deletedAtUtc: g.deletedAtUtc ?? null,
        syncStatus: g.syncStatus ?? 'local',
      }))
    : [];
  const groupExpenses = Array.isArray(obj.groupExpenses)
    ? obj.groupExpenses.map(e => ({
        ...e,
        participants: Array.isArray(e.participants) ? e.participants : [],
        shares: Array.isArray(e.shares) ? e.shares : [],
        description: e.description ?? '',
        notes: e.notes ?? '',
        location: e.location ?? '',
        tags: Array.isArray(e.tags) ? e.tags : [],
        attachments: Array.isArray(e.attachments) ? e.attachments : [],
        context: e.context ?? { whereMade: '', whyMade: '', whatPurchased: '' },
        deletedAtUtc: e.deletedAtUtc ?? null,
        syncStatus: e.syncStatus ?? 'local',
      }))
    : [];
  const settlements = Array.isArray(obj.settlements)
    ? obj.settlements.map(s => ({
        ...s,
        notes: s.notes ?? '',
        deletedAtUtc: s.deletedAtUtc ?? null,
        syncStatus: s.syncStatus ?? 'local',
      }))
    : [];

  return { groups, groupExpenses, settlements };
}

async function readPrefCollection<T>(key: string, fallback: T): Promise<T> {
  const raw = await storageDriver.getItem(key);
  return safeParseJson<T>(raw, fallback);
}

async function writePrefCollection<T>(key: string, data: T): Promise<void> {
  await storageDriver.setItem(key, JSON.stringify(data));
}

async function readMirroredMeta(): Promise<DbMeta | null> {
  const raw = await tableStorage.readTable(META_MIRROR_TABLE);
  return safeParseJson<DbMeta | null>(raw, null);
}

async function persistMetaAndPreferences(
  meta: DbMeta,
  preferences: UserPreferences,
): Promise<void> {
  await Promise.all([
    writePrefCollection(STORAGE_KEYS.meta, meta),
    writePrefCollection(STORAGE_KEYS.preferences, preferences),
    tableStorage.writeTable(META_MIRROR_TABLE, JSON.stringify(meta)),
    tableStorage.writeTable(PREFS_MIRROR_TABLE, JSON.stringify(preferences)),
  ]);
}

async function readTableCollection<T>(
  tableName: TableName,
  fallback: T,
): Promise<T> {
  const raw = await tableStorage.readTable(tableName);
  return safeParseJson<T>(raw, fallback);
}

async function writeTableCollection<T>(
  tableName: TableName,
  data: T,
): Promise<void> {
  if (tableName === TABLE_NAMES.transactions && Array.isArray(data)) {
    for (const row of data as Transaction[]) {
      if (
        !row.id ||
        typeof row.amount !== 'number' ||
        !Number.isFinite(row.amount) ||
        row.amount < 0
      ) {
        throw new Error(
          `Invalid transaction record detected (${row?.id ?? 'unknown'}).`,
        );
      }
    }
  }
  await tableStorage.writeTable(tableName, JSON.stringify(data));
  if (tableName === TABLE_NAMES.transactions) {
    cachedIndexes = null;
  }
}

/**
 * Serializes mutations across one or more tables and rolls back all touched tables if any write fails.
 */
export async function runInTransaction<T>(
  tables: TableName[],
  fn: () => Promise<T>,
): Promise<T> {
  const run = txQueue.then(async () => {
    const snapshots = new Map<TableName, string | null>();
    for (const table of tables) {
      snapshots.set(table, await tableStorage.readTable(table));
    }
    try {
      const result = await fn();
      cachedIndexes = null;
      return result;
    } catch (error) {
      for (const [table, previousRaw] of snapshots.entries()) {
        if (previousRaw === null) {
          await tableStorage.removeTable(table);
        } else {
          await tableStorage.writeTable(table, previousRaw);
        }
      }
      cachedIndexes = null;
      throw error;
    }
  });
  txQueue = run.catch(() => undefined);
  return run;
}

export function buildDatabaseIndexes(params: {
  transactions: Transaction[];
  habitLogs: HabitLog[];
  tasks: TaskItem[];
}): DatabaseIndexes {
  const transactionsById = new Map<string, Transaction>();
  const transactionsByDateKey = new Map<string, Transaction[]>();
  const transactionsByCategoryId = new Map<string, Transaction[]>();

  for (const tx of params.transactions) {
    if (tx.deletedAtUtc) {
      continue;
    }
    transactionsById.set(tx.id, tx);
    const dateKey = tx.occurredAtIso.slice(0, 10);
    const dateBucket = transactionsByDateKey.get(dateKey);
    if (dateBucket) {
      dateBucket.push(tx);
    } else {
      transactionsByDateKey.set(dateKey, [tx]);
    }
    const catBucket = transactionsByCategoryId.get(tx.categoryId);
    if (catBucket) {
      catBucket.push(tx);
    } else {
      transactionsByCategoryId.set(tx.categoryId, [tx]);
    }
  }

  const habitLogsByHabitDate = new Map<string, HabitLog>();
  for (const log of params.habitLogs) {
    if (!log.deletedAtUtc) {
      habitLogsByHabitDate.set(`${log.habitId}:${log.dateKey}`, log);
    }
  }

  const pending: TaskItem[] = [];
  const completed: TaskItem[] = [];
  for (const task of params.tasks) {
    if (task.deletedAtUtc) {
      continue;
    }
    if (task.status === 'completed') {
      completed.push(task);
    } else {
      pending.push(task);
    }
  }

  const built: DatabaseIndexes = {
    transactionsById,
    transactionsByDateKey,
    transactionsByCategoryId,
    habitLogsByHabitDate,
    tasksByStatus: { pending, completed },
  };
  cachedIndexes = built;
  return built;
}

export function getCachedIndexes(): DatabaseIndexes | null {
  return cachedIndexes;
}

function mergeDashboardWidgets(
  rawWidgets?: UserPreferences['dashboardWidgets'],
): UserPreferences['dashboardWidgets'] {
  if (!Array.isArray(rawWidgets) || rawWidgets.length === 0) {
    return DEFAULT_DASHBOARD_WIDGETS.map(w => ({ ...w }));
  }
  const byId = new Map(rawWidgets.map(w => [w.id, w]));
  const merged = DEFAULT_DASHBOARD_WIDGETS.map(def => {
    const existing = byId.get(def.id);
    return existing
      ? {
          ...def,
          visible: Boolean(existing.visible),
          order: existing.order,
          ...(existing.appearance ? { appearance: existing.appearance } : {}),
        }
      : { ...def };
  });
  return merged.sort((a, b) => a.order - b.order);
}

async function detectExistingDataOnMissingMeta(
  now: string,
): Promise<DbMeta | null> {
  const mirroredMeta = await readMirroredMeta();
  if (mirroredMeta && typeof mirroredMeta.schemaVersion === 'number') {
    return mirroredMeta;
  }

  // Probe tableStorage (atomic JSON files / IndexedDB) and legacy AsyncStorage keys
  // so missing meta NEVER wipes existing user data on app upgrades or storage hiccups.
  const [
    tableTxs,
    tableBudgets,
    tableGroups,
    tableTasks,
    tableHabits,
    tableNotes,
    tableGoals,
    tableEvents,
    legacyTxs,
    legacyPrefs,
  ] = await Promise.all([
    tableStorage.readTable(TABLE_NAMES.transactions),
    tableStorage.readTable(TABLE_NAMES.budgets),
    tableStorage.readTable(TABLE_NAMES.groups),
    tableStorage.readTable(TABLE_NAMES.tasks),
    tableStorage.readTable(TABLE_NAMES.habits),
    tableStorage.readTable(TABLE_NAMES.notes),
    tableStorage.readTable(TABLE_NAMES.goals),
    tableStorage.readTable(TABLE_NAMES.events),
    storageDriver.getItem(STORAGE_KEYS.transactions),
    storageDriver.getItem(STORAGE_KEYS.preferences),
  ]);

  const hasNonEmptyArrayJson = (raw: string | null): boolean => {
    const parsed = safeParseJson<unknown>(raw, null);
    return Array.isArray(parsed) && parsed.length > 0;
  };
  const parsedGroups = normalizeGroupStoreSnapshot(
    safeParseJson<unknown>(tableGroups, null),
  );
  const hasModernTables =
    hasNonEmptyArrayJson(tableTxs) ||
    hasNonEmptyArrayJson(tableBudgets) ||
    hasNonEmptyArrayJson(tableTasks) ||
    hasNonEmptyArrayJson(tableHabits) ||
    hasNonEmptyArrayJson(tableNotes) ||
    hasNonEmptyArrayJson(tableGoals) ||
    hasNonEmptyArrayJson(tableEvents) ||
    parsedGroups.groups.length > 0 ||
    parsedGroups.groupExpenses.length > 0;

  if (hasModernTables) {
    return {
      schemaVersion: 3,
      initializedAtUtc: now,
      lastMigratedAtUtc: now,
    };
  }

  if (hasNonEmptyArrayJson(legacyTxs) || Boolean(legacyPrefs)) {
    return {
      schemaVersion: 1,
      initializedAtUtc: now,
      lastMigratedAtUtc: now,
    };
  }

  return null;
}

/**
 * Ensures local database schema is initialized and migrated cleanly up to v4.
 * Non-destructively recovers existing tableStorage/AsyncStorage data even if meta was lost,
 * snapshots existing tables before migrating, and runs schema upgrades inside a transaction.
 * Never seeds fake transactions, tasks, habits, events, notes, goals, or groups.
 */
export async function initializeDatabase(): Promise<DatabaseSnapshot> {
  const now = new Date().toISOString();
  const primaryMeta = await readPrefCollection<DbMeta | null>(
    STORAGE_KEYS.meta,
    null,
  );
  const existingMeta =
    primaryMeta ?? (await detectExistingDataOnMissingMeta(now));

  if (!existingMeta) {
    const initial: DatabaseSnapshot = {
      meta: {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        initializedAtUtc: now,
        lastMigratedAtUtc: now,
      },
      preferences: {
        ...DEFAULT_PREFERENCES,
        dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS.map(w => ({ ...w })),
      },
      categories: createDefaultCategories(),
      paymentMethods: createDefaultPaymentMethods(),
      transactions: [],
      budgets: [],
      recurringRules: [],
      reminders: [],
      groupStore: { ...EMPTY_GROUP_STORE },
      tasks: [],
      habits: [],
      habitLogs: [],
      events: [],
      notes: [],
      goals: [],
    };
    await Promise.all([
      persistMetaAndPreferences(initial.meta, initial.preferences),
      writeTableCollection(TABLE_NAMES.categories, initial.categories),
      writeTableCollection(TABLE_NAMES.paymentMethods, initial.paymentMethods),
      writeTableCollection(TABLE_NAMES.transactions, initial.transactions),
      writeTableCollection(TABLE_NAMES.budgets, initial.budgets),
      writeTableCollection(TABLE_NAMES.recurringRules, initial.recurringRules),
      writeTableCollection(TABLE_NAMES.reminders, initial.reminders),
      writeTableCollection(TABLE_NAMES.groups, initial.groupStore),
      writeTableCollection(TABLE_NAMES.tasks, initial.tasks),
      writeTableCollection(TABLE_NAMES.habits, initial.habits),
      writeTableCollection(TABLE_NAMES.habitLogs, initial.habitLogs),
      writeTableCollection(TABLE_NAMES.events, initial.events),
      writeTableCollection(TABLE_NAMES.notes, initial.notes),
      writeTableCollection(TABLE_NAMES.goals, initial.goals),
    ]);
    buildDatabaseIndexes(initial);
    return initial;
  }

  const rawPrefsPrimary = await readPrefCollection<Partial<UserPreferences>>(
    STORAGE_KEYS.preferences,
    {},
  );
  const rawPrefsMirror = safeParseJson<Partial<UserPreferences>>(
    await tableStorage.readTable(PREFS_MIRROR_TABLE),
    {},
  );
  const rawPrefs: Partial<UserPreferences> =
    Object.keys(rawPrefsPrimary).length > 0 ? rawPrefsPrimary : rawPrefsMirror;

  const needsMigration =
    existingMeta.schemaVersion < CURRENT_SCHEMA_VERSION || !primaryMeta;

  if (existingMeta.schemaVersion < CURRENT_SCHEMA_VERSION) {
    try {
      await tableStorage.createSafetyBackup(
        `pre_migration_v${existingMeta.schemaVersion}_to_v${CURRENT_SCHEMA_VERSION}`,
      );
    } catch {
      // Non-fatal: transaction rollback still protects tables during migration.
    }
  }

  // Step v2 -> v3: non-destructively migrate legacy AsyncStorage collections ONLY where
  // atomic tableStorage does not already contain records. Never overwrite existing v3/v4 tables.
  if (existingMeta.schemaVersion < 3) {
    await runInTransaction(Object.values(TABLE_NAMES), async () => {
      const [
        existingCats,
        existingMethods,
        existingTxs,
        existingBudgets,
        existingRecurring,
        existingReminders,
        existingGroups,
        legacyCats,
        legacyMethods,
        legacyTxs,
        legacyBudgets,
        legacyRecurring,
        legacyReminders,
        legacyGroups,
      ] = await Promise.all([
        readTableCollection<Category[]>(TABLE_NAMES.categories, []),
        readTableCollection<PaymentMethod[]>(TABLE_NAMES.paymentMethods, []),
        readTableCollection<Transaction[]>(TABLE_NAMES.transactions, []),
        readTableCollection<Budget[]>(TABLE_NAMES.budgets, []),
        readTableCollection<RecurringRule[]>(TABLE_NAMES.recurringRules, []),
        readTableCollection<ReminderItem[]>(TABLE_NAMES.reminders, []),
        readTableCollection<GroupStoreSnapshot>(
          TABLE_NAMES.groups,
          EMPTY_GROUP_STORE,
        ),
        readPrefCollection<Category[]>(STORAGE_KEYS.categories, []),
        readPrefCollection<PaymentMethod[]>(STORAGE_KEYS.paymentMethods, []),
        readPrefCollection<Transaction[]>(STORAGE_KEYS.transactions, []),
        readPrefCollection<Budget[]>(STORAGE_KEYS.budgets, []),
        readPrefCollection<RecurringRule[]>(STORAGE_KEYS.recurring, []),
        readPrefCollection<ReminderItem[]>(STORAGE_KEYS.reminders, []),
        readPrefCollection<GroupStoreSnapshot>(
          STORAGE_KEYS.groups,
          EMPTY_GROUP_STORE,
        ),
      ]);

      const cats =
        existingCats.length > 0
          ? existingCats
          : legacyCats.length > 0
          ? legacyCats
          : createDefaultCategories();
      const methods =
        existingMethods.length > 0
          ? existingMethods
          : legacyMethods.length > 0
          ? legacyMethods
          : createDefaultPaymentMethods();
      const normalizedLegacyGroups = normalizeGroupStoreSnapshot(legacyGroups);
      const normalizedExistingGroups =
        normalizeGroupStoreSnapshot(existingGroups);
      const mergedGroups =
        normalizedExistingGroups.groups.length > 0 ||
        normalizedExistingGroups.groupExpenses.length > 0
          ? normalizedExistingGroups
          : normalizedLegacyGroups;

      await Promise.all([
        writeTableCollection(TABLE_NAMES.categories, cats),
        writeTableCollection(TABLE_NAMES.paymentMethods, methods),
        writeTableCollection(
          TABLE_NAMES.transactions,
          existingTxs.length > 0 ? existingTxs : legacyTxs,
        ),
        writeTableCollection(
          TABLE_NAMES.budgets,
          existingBudgets.length > 0 ? existingBudgets : legacyBudgets,
        ),
        writeTableCollection(
          TABLE_NAMES.recurringRules,
          existingRecurring.length > 0 ? existingRecurring : legacyRecurring,
        ),
        writeTableCollection(
          TABLE_NAMES.reminders,
          existingReminders.length > 0 ? existingReminders : legacyReminders,
        ),
        writeTableCollection(TABLE_NAMES.groups, mergedGroups),
      ]);
    });
  }

  const [
    rawCategories,
    rawPaymentMethods,
    rawTransactions,
    rawBudgets,
    rawRecurring,
    rawReminders,
    rawGroups,
    rawTasks,
    rawHabits,
    rawHabitLogs,
    rawEvents,
    rawNotes,
    rawGoals,
  ] = await Promise.all([
    readTableCollection<Category[]>(TABLE_NAMES.categories, []),
    readTableCollection<PaymentMethod[]>(TABLE_NAMES.paymentMethods, []),
    readTableCollection<Transaction[]>(TABLE_NAMES.transactions, []),
    readTableCollection<Budget[]>(TABLE_NAMES.budgets, []),
    readTableCollection<RecurringRule[]>(TABLE_NAMES.recurringRules, []),
    readTableCollection<ReminderItem[]>(TABLE_NAMES.reminders, []),
    readTableCollection<GroupStoreSnapshot>(
      TABLE_NAMES.groups,
      EMPTY_GROUP_STORE,
    ),
    readTableCollection<TaskItem[]>(TABLE_NAMES.tasks, []),
    readTableCollection<HabitItem[]>(TABLE_NAMES.habits, []),
    readTableCollection<HabitLog[]>(TABLE_NAMES.habitLogs, []),
    readTableCollection<CalendarEvent[]>(TABLE_NAMES.events, []),
    readTableCollection<NoteItem[]>(TABLE_NAMES.notes, []),
    readTableCollection<GoalItem[]>(TABLE_NAMES.goals, []),
  ]);

  const groupStore = normalizeGroupStoreSnapshot(rawGroups);

  // Step v3 -> v4: normalize GroupStoreSnapshot shape & widget configuration safely.
  if (existingMeta.schemaVersion < 4) {
    await runInTransaction([TABLE_NAMES.groups], async () => {
      await writeTableCollection(TABLE_NAMES.groups, groupStore);
    });
  }

  const preferences: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    ...rawPrefs,
    dashboardWidgets: mergeDashboardWidgets(rawPrefs.dashboardWidgets),
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  const categories =
    rawCategories.length > 0 ? rawCategories : createDefaultCategories();
  const paymentMethods =
    rawPaymentMethods.length > 0
      ? rawPaymentMethods
      : createDefaultPaymentMethods();

  let meta = existingMeta;
  if (needsMigration) {
    if (existingMeta.schemaVersion < 2 && rawPrefs.currency === 'USD') {
      preferences.currency = 'INR';
    }
    meta = {
      ...existingMeta,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastMigratedAtUtc: now,
    };
    await persistMetaAndPreferences(meta, preferences);
  }

  const snapshot: DatabaseSnapshot = {
    meta,
    preferences,
    categories,
    paymentMethods,
    transactions: rawTransactions,
    budgets: rawBudgets,
    recurringRules: rawRecurring,
    reminders: rawReminders,
    groupStore,
    tasks: rawTasks,
    habits: rawHabits,
    habitLogs: rawHabitLogs,
    events: rawEvents,
    notes: rawNotes,
    goals: rawGoals,
  };

  buildDatabaseIndexes(snapshot);
  return snapshot;
}

export const dbCollection = {
  getPreferences: async (): Promise<UserPreferences> => {
    const rawPrimary = await readPrefCollection<Partial<UserPreferences>>(
      STORAGE_KEYS.preferences,
      {},
    );
    const raw =
      Object.keys(rawPrimary).length > 0
        ? rawPrimary
        : safeParseJson<Partial<UserPreferences>>(
            await tableStorage.readTable(PREFS_MIRROR_TABLE),
            {},
          );
    return {
      ...DEFAULT_PREFERENCES,
      ...raw,
      dashboardWidgets: mergeDashboardWidgets(raw.dashboardWidgets),
    };
  },
  savePreferences: async (prefs: UserPreferences): Promise<void> => {
    await Promise.all([
      writePrefCollection(STORAGE_KEYS.preferences, prefs),
      tableStorage.writeTable(PREFS_MIRROR_TABLE, JSON.stringify(prefs)),
    ]);
  },

  getCategories: (): Promise<Category[]> =>
    readTableCollection(TABLE_NAMES.categories, []),
  saveCategories: (items: Category[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.categories, items),

  getPaymentMethods: (): Promise<PaymentMethod[]> =>
    readTableCollection(TABLE_NAMES.paymentMethods, []),
  savePaymentMethods: (items: PaymentMethod[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.paymentMethods, items),

  getTransactions: (): Promise<Transaction[]> =>
    readTableCollection(TABLE_NAMES.transactions, []),
  saveTransactions: (items: Transaction[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.transactions, items),

  getBudgets: (): Promise<Budget[]> =>
    readTableCollection(TABLE_NAMES.budgets, []),
  saveBudgets: (items: Budget[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.budgets, items),

  getRecurringRules: (): Promise<RecurringRule[]> =>
    readTableCollection(TABLE_NAMES.recurringRules, []),
  saveRecurringRules: (items: RecurringRule[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.recurringRules, items),

  getReminders: (): Promise<ReminderItem[]> =>
    readTableCollection(TABLE_NAMES.reminders, []),
  saveReminders: (items: ReminderItem[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.reminders, items),

  getGroupStore: (): Promise<GroupStoreSnapshot> =>
    readTableCollection(TABLE_NAMES.groups, EMPTY_GROUP_STORE),
  saveGroupStore: (store: GroupStoreSnapshot): Promise<void> =>
    writeTableCollection(TABLE_NAMES.groups, store),

  getTasks: (): Promise<TaskItem[]> =>
    readTableCollection(TABLE_NAMES.tasks, []),
  saveTasks: (items: TaskItem[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.tasks, items),

  getHabits: (): Promise<HabitItem[]> =>
    readTableCollection(TABLE_NAMES.habits, []),
  saveHabits: (items: HabitItem[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.habits, items),

  getHabitLogs: (): Promise<HabitLog[]> =>
    readTableCollection(TABLE_NAMES.habitLogs, []),
  saveHabitLogs: (items: HabitLog[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.habitLogs, items),

  getEvents: (): Promise<CalendarEvent[]> =>
    readTableCollection(TABLE_NAMES.events, []),
  saveEvents: (items: CalendarEvent[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.events, items),

  getNotes: (): Promise<NoteItem[]> =>
    readTableCollection(TABLE_NAMES.notes, []),
  saveNotes: (items: NoteItem[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.notes, items),

  getGoals: (): Promise<GoalItem[]> =>
    readTableCollection(TABLE_NAMES.goals, []),
  saveGoals: (items: GoalItem[]): Promise<void> =>
    writeTableCollection(TABLE_NAMES.goals, items),
};

export async function getDatabaseStorageInfo(): Promise<
  TableStorageStats & { schemaVersion: number }
> {
  const [stats, meta] = await Promise.all([
    tableStorage.getStats(),
    readPrefCollection<DbMeta | null>(STORAGE_KEYS.meta, null),
  ]);
  return {
    ...stats,
    schemaVersion: meta?.schemaVersion ?? CURRENT_SCHEMA_VERSION,
  };
}

export async function listDeletedRecords(): Promise<DeletedRecordSummary[]> {
  const snap = await initializeDatabase();
  const rows: DeletedRecordSummary[] = [];

  for (const tx of snap.transactions) {
    if (tx.deletedAtUtc) {
      rows.push({
        id: tx.id,
        entity: 'transaction',
        title: tx.title,
        subtitle: `${tx.type.toUpperCase()} • ${tx.amount}`,
        deletedAtUtc: tx.deletedAtUtc,
      });
    }
  }
  for (const b of snap.budgets) {
    if (b.deletedAtUtc) {
      rows.push({
        id: b.id,
        entity: 'budget',
        title: b.name,
        subtitle: `${b.period} budget • ${b.amount}`,
        deletedAtUtc: b.deletedAtUtc,
      });
    }
  }
  for (const t of snap.tasks) {
    if (t.deletedAtUtc) {
      rows.push({
        id: t.id,
        entity: 'task',
        title: t.title,
        subtitle: `Task • ${t.priority}`,
        deletedAtUtc: t.deletedAtUtc,
      });
    }
  }
  for (const h of snap.habits) {
    if (h.deletedAtUtc) {
      rows.push({
        id: h.id,
        entity: 'habit',
        title: h.title,
        subtitle: `Habit • ${h.frequency}`,
        deletedAtUtc: h.deletedAtUtc,
      });
    }
  }
  for (const e of snap.events) {
    if (e.deletedAtUtc) {
      rows.push({
        id: e.id,
        entity: 'event',
        title: e.title,
        subtitle: `Event • ${e.dateIso.slice(0, 10)}`,
        deletedAtUtc: e.deletedAtUtc,
      });
    }
  }
  for (const n of snap.notes) {
    if (n.deletedAtUtc) {
      rows.push({
        id: n.id,
        entity: 'note',
        title: n.title || 'Untitled Note',
        subtitle: `Note • ${n.category}`,
        deletedAtUtc: n.deletedAtUtc,
      });
    }
  }
  for (const g of snap.goals) {
    if (g.deletedAtUtc) {
      rows.push({
        id: g.id,
        entity: 'goal',
        title: g.title,
        subtitle: `Goal • ${g.currentAmount}/${g.targetAmount}`,
        deletedAtUtc: g.deletedAtUtc,
      });
    }
  }

  return rows.sort((a, b) => b.deletedAtUtc.localeCompare(a.deletedAtUtc));
}

export async function restoreDeletedRecord(
  entity: DeletedRecordEntity,
  id: string,
): Promise<void> {
  const now = new Date().toISOString();
  const tableMap: Record<DeletedRecordEntity, TableName> = {
    transaction: TABLE_NAMES.transactions,
    budget: TABLE_NAMES.budgets,
    task: TABLE_NAMES.tasks,
    habit: TABLE_NAMES.habits,
    event: TABLE_NAMES.events,
    note: TABLE_NAMES.notes,
    goal: TABLE_NAMES.goals,
  };
  const table = tableMap[entity];
  await runInTransaction([table], async () => {
    const items = await readTableCollection<
      Array<{ id: string; deletedAtUtc: string | null; updatedAtUtc: string }>
    >(table, []);
    const updated = items.map(item =>
      item.id === id
        ? { ...item, deletedAtUtc: null, updatedAtUtc: now }
        : item,
    );
    await tableStorage.writeTable(table, JSON.stringify(updated));
  });
}

export async function purgeDeletedRecord(
  entity: DeletedRecordEntity,
  id: string,
): Promise<void> {
  const tableMap: Record<DeletedRecordEntity, TableName> = {
    transaction: TABLE_NAMES.transactions,
    budget: TABLE_NAMES.budgets,
    task: TABLE_NAMES.tasks,
    habit: TABLE_NAMES.habits,
    event: TABLE_NAMES.events,
    note: TABLE_NAMES.notes,
    goal: TABLE_NAMES.goals,
  };
  const table = tableMap[entity];
  await runInTransaction([table], async () => {
    const items = await readTableCollection<Array<{ id: string }>>(table, []);
    const filtered = items.filter(item => item.id !== id);
    await tableStorage.writeTable(table, JSON.stringify(filtered));
  });
}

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
    tableStorage.removeTable(META_MIRROR_TABLE),
    ...Object.values(TABLE_NAMES).map(t => tableStorage.removeTable(t)),
    ...(keepOnboardingAndTheme
      ? []
      : [
          storageDriver.removeItem(STORAGE_KEYS.preferences),
          tableStorage.removeTable(PREFS_MIRROR_TABLE),
        ]),
  ]);

  const fresh = await initializeDatabase();
  if (keepOnboardingAndTheme) {
    const preserved: UserPreferences = {
      ...fresh.preferences,
      currency: currentPrefs.currency,
      onboardingCompleted: currentPrefs.onboardingCompleted,
      betaDisclaimerAcceptedAtUtc: currentPrefs.betaDisclaimerAcceptedAtUtc,
      firstDayOfWeek: currentPrefs.firstDayOfWeek,
    };
    await dbCollection.savePreferences(preserved);
    fresh.preferences = preserved;
  }
  return fresh;
}
