import { APP_VERSION } from '../shared/appInfo';
import {
  buildDatabaseIndexes,
  type DatabaseSnapshot,
  type GroupStoreSnapshot,
  initializeDatabase,
  normalizeGroupStoreSnapshot,
  runInTransaction,
  TABLE_NAMES,
} from '../storage/database';
import { dbCollection } from '../storage/database';
import type {
  Budget,
  Category,
  PaymentMethod,
  RecurringRule,
  ReminderItem,
  Transaction,
  UserPreferences,
} from '../types/finance.types';
import type {
  BackupDuplicateReport,
  CalendarEvent,
  ConflictStrategy,
  GoalItem,
  HabitItem,
  HabitLog,
  NoteItem,
  TaskItem,
} from '../types/life.types';
import { createId } from '../utils/id';

export type TrackifyBackupBundle = {
  app: 'Avora' | 'Trackify';
  formatVersion: 3 | 4;
  exportedAtUtc: string;
  appVersion: string;
  schemaVersion: number;
  preferences: Partial<UserPreferences>;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  reminders: ReminderItem[];
  groupStore?: GroupStoreSnapshot;
  tasks: TaskItem[];
  habits: HabitItem[];
  habitLogs: HabitLog[];
  events: CalendarEvent[];
  notes: NoteItem[];
  goals: GoalItem[];
};

function sanitizePreferencesForExport(
  prefs: UserPreferences,
): Partial<UserPreferences> {
  // Never export hashed PIN credentials or device secrets into plain JSON backups.
  const copy: Partial<UserPreferences> = { ...prefs };
  delete copy.appLockPinHash;
  delete copy.appLockPinSalt;
  delete copy.appLockEnabled;
  delete copy.appLockUseDeviceAuth;
  return copy;
}

export function buildFullBackupBundle(snapshot: DatabaseSnapshot): string {
  const payload: TrackifyBackupBundle = {
    app: 'Avora',
    formatVersion: 4,
    exportedAtUtc: new Date().toISOString(),
    appVersion: APP_VERSION,
    schemaVersion: snapshot.meta.schemaVersion,
    preferences: sanitizePreferencesForExport(snapshot.preferences),
    categories: snapshot.categories,
    paymentMethods: snapshot.paymentMethods,
    transactions: snapshot.transactions,
    budgets: snapshot.budgets,
    recurringRules: snapshot.recurringRules,
    reminders: snapshot.reminders,
    groupStore: snapshot.groupStore,
    tasks: snapshot.tasks,
    habits: snapshot.habits,
    habitLogs: snapshot.habitLogs,
    events: snapshot.events,
    notes: snapshot.notes,
    goals: snapshot.goals,
  };
  return JSON.stringify(payload, null, 2);
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildFinancialCsvExport(params: {
  transactions: Transaction[];
  categories: Category[];
  paymentMethods: PaymentMethod[];
}): string {
  const catMap = new Map(params.categories.map(c => [c.id, c.name]));
  const pmMap = new Map(params.paymentMethods.map(m => [m.id, m.name]));
  const header = [
    'ID',
    'Type',
    'Title',
    'Amount',
    'Category',
    'PaymentMethod',
    'OccurredAt',
    'Merchant',
    'Tags',
    'Notes',
  ].join(',');

  const rows = params.transactions
    .filter(tx => !tx.deletedAtUtc)
    .sort((a, b) => b.occurredAtIso.localeCompare(a.occurredAtIso))
    .map(tx =>
      [
        tx.id,
        tx.type,
        tx.title,
        tx.amount,
        catMap.get(tx.categoryId) ?? tx.categoryId,
        pmMap.get(tx.paymentMethodId) ?? tx.paymentMethodId,
        tx.occurredAtIso,
        tx.merchant,
        tx.tags.join('; '),
        tx.notes,
      ]
        .map(escapeCsvCell)
        .join(','),
    );

  return [header, ...rows].join('\r\n');
}

function txFingerprint(tx: Transaction): string {
  return `${tx.type}|${tx.title.trim().toLowerCase()}|${
    tx.amount
  }|${tx.occurredAtIso.slice(0, 16)}`;
}

function asArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

export type BackupValidationResult =
  | {
      valid: true;
      bundle: TrackifyBackupBundle;
      report: BackupDuplicateReport;
    }
  | {
      valid: false;
      error: string;
    };

export function validateAndAnalyzeBackup(
  rawJson: string,
  current: DatabaseSnapshot,
): BackupValidationResult {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return { valid: false, error: 'Backup input is empty.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { valid: false, error: 'Invalid JSON syntax in backup file.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Backup payload must be a JSON object.' };
  }
  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.transactions) && !Array.isArray(obj.categories)) {
    return {
      valid: false,
      error: 'Missing core Avora data collections (transactions/categories).',
    };
  }

  const groupStore = normalizeGroupStoreSnapshot(obj.groupStore);

  const bundle: TrackifyBackupBundle = {
    app: 'Avora',
    formatVersion: obj.formatVersion === 4 ? 4 : 3,
    exportedAtUtc:
      typeof obj.exportedAtUtc === 'string'
        ? obj.exportedAtUtc
        : new Date().toISOString(),
    appVersion:
      typeof obj.appVersion === 'string' ? obj.appVersion : APP_VERSION,
    schemaVersion:
      typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 2,
    preferences:
      obj.preferences && typeof obj.preferences === 'object'
        ? (obj.preferences as Partial<UserPreferences>)
        : {},
    categories: asArray<Category>(obj.categories),
    paymentMethods: asArray<PaymentMethod>(obj.paymentMethods),
    transactions: asArray<Transaction>(obj.transactions),
    budgets: asArray<Budget>(obj.budgets),
    recurringRules: asArray<RecurringRule>(obj.recurringRules),
    reminders: asArray<ReminderItem>(obj.reminders),
    groupStore,
    tasks: asArray<TaskItem>(obj.tasks),
    habits: asArray<HabitItem>(obj.habits),
    habitLogs: asArray<HabitLog>(obj.habitLogs),
    events: asArray<CalendarEvent>(obj.events),
    notes: asArray<NoteItem>(obj.notes),
    goals: asArray<GoalItem>(obj.goals),
  };

  // Validate transactions values
  for (const tx of bundle.transactions) {
    if (
      !tx ||
      typeof tx.id !== 'string' ||
      typeof tx.amount !== 'number' ||
      !Number.isFinite(tx.amount) ||
      tx.amount < 0
    ) {
      return {
        valid: false,
        error: `Corrupt transaction record found in backup (${
          tx?.id ?? 'unknown'
        }).`,
      };
    }
  }

  const existingTxIds = new Set(current.transactions.map(t => t.id));
  const existingTxPrints = new Set(current.transactions.map(txFingerprint));

  const analyze = <T extends { id: string }>(
    incoming: T[],
    existing: T[],
    extraDup?: (item: T) => boolean,
  ) => {
    const existingIds = new Set(existing.map(x => x.id));
    let duplicates = 0;
    for (const item of incoming) {
      if (existingIds.has(item.id) || (extraDup && extraDup(item))) {
        duplicates += 1;
      }
    }
    return {
      incoming: incoming.length,
      duplicates,
      fresh: incoming.length - duplicates,
    };
  };

  const countsByTable = {
    transactions: analyze(
      bundle.transactions,
      current.transactions,
      tx => existingTxIds.has(tx.id) || existingTxPrints.has(txFingerprint(tx)),
    ),
    budgets: analyze(bundle.budgets, current.budgets),
    groups: analyze(groupStore.groups, current.groupStore.groups),
    groupExpenses: analyze(
      groupStore.groupExpenses,
      current.groupStore.groupExpenses,
    ),
    settlements: analyze(
      groupStore.settlements,
      current.groupStore.settlements,
    ),
    tasks: analyze(bundle.tasks, current.tasks),
    habits: analyze(bundle.habits, current.habits),
    habitLogs: analyze(bundle.habitLogs, current.habitLogs),
    events: analyze(bundle.events, current.events),
    notes: analyze(bundle.notes, current.notes),
    goals: analyze(bundle.goals, current.goals),
  };

  let totalIncoming = 0;
  let duplicateCount = 0;
  let newCount = 0;
  for (const row of Object.values(countsByTable)) {
    totalIncoming += row.incoming;
    duplicateCount += row.duplicates;
    newCount += row.fresh;
  }

  return {
    valid: true,
    bundle,
    report: {
      totalIncoming,
      duplicateCount,
      newCount,
      countsByTable,
    },
  };
}

function mergeRecords<T extends { id: string }>(params: {
  existing: T[];
  incoming: T[];
  strategy: ConflictStrategy;
  idPrefix: string;
  fingerprint?: (item: T) => string;
}): { merged: T[]; added: number; skipped: number } {
  const existingIds = new Set(params.existing.map(x => x.id));
  const existingPrints = params.fingerprint
    ? new Set(params.existing.map(params.fingerprint))
    : null;

  const additions: T[] = [];
  let skipped = 0;

  for (const item of params.incoming) {
    const idCollision = existingIds.has(item.id);
    const contentMatch =
      existingPrints !== null &&
      params.fingerprint !== undefined &&
      existingPrints.has(params.fingerprint(item));

    if (idCollision || contentMatch) {
      if (params.strategy === 'skip_duplicates' || contentMatch) {
        skipped += 1;
        continue;
      }
      additions.push({ ...item, id: createId(params.idPrefix) });
    } else {
      additions.push(item);
      existingIds.add(item.id);
      if (existingPrints && params.fingerprint) {
        existingPrints.add(params.fingerprint(item));
      }
    }
  }

  return {
    merged: [...params.existing, ...additions],
    added: additions.length,
    skipped,
  };
}

export async function applyBackupRestore(params: {
  bundle: TrackifyBackupBundle;
  strategy: ConflictStrategy;
}): Promise<{
  importedCount: number;
  skippedCount: number;
  snapshot: DatabaseSnapshot;
}> {
  const current = await initializeDatabase();
  const { bundle, strategy } = params;

  const cats = mergeRecords({
    existing: current.categories,
    incoming: bundle.categories,
    strategy: 'skip_duplicates',
    idPrefix: 'cat',
  });
  const methods = mergeRecords({
    existing: current.paymentMethods,
    incoming: bundle.paymentMethods,
    strategy: 'skip_duplicates',
    idPrefix: 'pm',
  });
  const txs = mergeRecords({
    existing: current.transactions,
    incoming: bundle.transactions,
    strategy,
    idPrefix: 'tx',
    fingerprint: txFingerprint,
  });
  const budgets = mergeRecords({
    existing: current.budgets,
    incoming: bundle.budgets,
    strategy,
    idPrefix: 'bud',
  });
  const recurring = mergeRecords({
    existing: current.recurringRules,
    incoming: bundle.recurringRules,
    strategy: 'skip_duplicates',
    idPrefix: 'rec',
  });
  const reminders = mergeRecords({
    existing: current.reminders,
    incoming: bundle.reminders,
    strategy: 'skip_duplicates',
    idPrefix: 'rem',
  });
  const tasks = mergeRecords({
    existing: current.tasks,
    incoming: bundle.tasks,
    strategy,
    idPrefix: 'tsk',
  });
  const habits = mergeRecords({
    existing: current.habits,
    incoming: bundle.habits,
    strategy,
    idPrefix: 'hab',
  });
  const habitLogs = mergeRecords({
    existing: current.habitLogs,
    incoming: bundle.habitLogs,
    strategy: 'skip_duplicates',
    idPrefix: 'hlog',
    fingerprint: l => `${l.habitId}|${l.dateKey}`,
  });
  const events = mergeRecords({
    existing: current.events,
    incoming: bundle.events,
    strategy,
    idPrefix: 'evt',
  });
  const notes = mergeRecords({
    existing: current.notes,
    incoming: bundle.notes,
    strategy,
    idPrefix: 'not',
  });
  const goals = mergeRecords({
    existing: current.goals,
    incoming: bundle.goals,
    strategy,
    idPrefix: 'gol',
  });
  const incomingGroups = normalizeGroupStoreSnapshot(bundle.groupStore);
  const mergedGroups = mergeRecords({
    existing: current.groupStore.groups,
    incoming: incomingGroups.groups,
    strategy: 'skip_duplicates',
    idPrefix: 'grp',
  });
  const mergedGroupExpenses = mergeRecords({
    existing: current.groupStore.groupExpenses,
    incoming: incomingGroups.groupExpenses,
    strategy: 'skip_duplicates',
    idPrefix: 'gexp',
  });
  const mergedSettlements = mergeRecords({
    existing: current.groupStore.settlements,
    incoming: incomingGroups.settlements,
    strategy: 'skip_duplicates',
    idPrefix: 'gstl',
  });
  const nextGroupStore: GroupStoreSnapshot = {
    groups: mergedGroups.merged,
    groupExpenses: mergedGroupExpenses.merged,
    settlements: mergedSettlements.merged,
  };

  await runInTransaction(
    [
      TABLE_NAMES.categories,
      TABLE_NAMES.paymentMethods,
      TABLE_NAMES.transactions,
      TABLE_NAMES.budgets,
      TABLE_NAMES.recurringRules,
      TABLE_NAMES.reminders,
      TABLE_NAMES.groups,
      TABLE_NAMES.tasks,
      TABLE_NAMES.habits,
      TABLE_NAMES.habitLogs,
      TABLE_NAMES.events,
      TABLE_NAMES.notes,
      TABLE_NAMES.goals,
    ],
    async () => {
      await Promise.all([
        dbCollection.saveCategories(cats.merged),
        dbCollection.savePaymentMethods(methods.merged),
        dbCollection.saveTransactions(txs.merged),
        dbCollection.saveBudgets(budgets.merged),
        dbCollection.saveRecurringRules(recurring.merged),
        dbCollection.saveReminders(reminders.merged),
        dbCollection.saveGroupStore(nextGroupStore),
        dbCollection.saveTasks(tasks.merged),
        dbCollection.saveHabits(habits.merged),
        dbCollection.saveHabitLogs(habitLogs.merged),
        dbCollection.saveEvents(events.merged),
        dbCollection.saveNotes(notes.merged),
        dbCollection.saveGoals(goals.merged),
      ]);
    },
  );

  const nextSnapshot: DatabaseSnapshot = {
    ...current,
    categories: cats.merged,
    paymentMethods: methods.merged,
    transactions: txs.merged,
    budgets: budgets.merged,
    recurringRules: recurring.merged,
    reminders: reminders.merged,
    groupStore: nextGroupStore,
    tasks: tasks.merged,
    habits: habits.merged,
    habitLogs: habitLogs.merged,
    events: events.merged,
    notes: notes.merged,
    goals: goals.merged,
  };
  buildDatabaseIndexes(nextSnapshot);

  const importedCount =
    txs.added +
    budgets.added +
    mergedGroups.added +
    mergedGroupExpenses.added +
    mergedSettlements.added +
    tasks.added +
    habits.added +
    habitLogs.added +
    events.added +
    notes.added +
    goals.added;

  const skippedCount =
    txs.skipped +
    budgets.skipped +
    mergedGroups.skipped +
    mergedGroupExpenses.skipped +
    mergedSettlements.skipped +
    tasks.skipped +
    habits.skipped +
    habitLogs.skipped +
    events.skipped +
    notes.skipped +
    goals.skipped;

  return {
    importedCount,
    skippedCount,
    snapshot: nextSnapshot,
  };
}
