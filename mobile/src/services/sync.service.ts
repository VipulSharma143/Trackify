import {
  dbCollection,
  initializeDatabase,
  runInTransaction,
  TABLE_NAMES,
} from '../storage/database';
import { ApiError } from '../types/api.types';
import type {
  AuthSession,
  CloudSyncSnapshot,
  CloudSyncStatus,
} from '../types/auth.types';
import type {
  BaseRecord,
  Budget,
  Category,
  PaymentMethod,
  RecurringRule,
  ReminderItem,
  Transaction,
  UserPreferences,
} from '../types/finance.types';
import type {
  CalendarEvent,
  GoalItem,
  HabitItem,
  HabitLog,
  NoteItem,
  TaskItem,
} from '../types/life.types';
import { getJson, putJson } from './api';

function parseMs(iso?: string | null): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  return Number.isFinite(t) ? t : 0;
}

/**
 * Deterministic latest-updated-wins merge by record `id`, preserving `deletedAtUtc` tombstones.
 */
export function mergeRecordArraysByIdAndTimestamp<
  T extends { id: string; updatedAtUtc: string },
>(localItems: ReadonlyArray<T>, cloudItems: ReadonlyArray<T>): T[] {
  const byId = new Map<string, T>();

  for (const item of localItems) {
    if (item?.id) {
      byId.set(item.id, item);
    }
  }

  for (const remote of cloudItems) {
    if (!remote?.id) continue;
    const local = byId.get(remote.id);
    if (!local || parseMs(remote.updatedAtUtc) > parseMs(local.updatedAtUtc)) {
      byId.set(remote.id, remote);
    }
  }

  return Array.from(byId.values());
}

function markSynced<T extends BaseRecord>(items: ReadonlyArray<T>): T[] {
  return items.map(item => ({ ...item, syncStatus: 'synced' as const }));
}

function sanitizeCloudPreferences(
  prefs: UserPreferences,
): Partial<UserPreferences> {
  return {
    currency: prefs.currency,
    onboardingCompleted: prefs.onboardingCompleted,
    betaDisclaimerAcceptedAtUtc: prefs.betaDisclaimerAcceptedAtUtc,
    notificationsEnabled: prefs.notificationsEnabled,
    budgetAlertsEnabled: prefs.budgetAlertsEnabled,
    recurringRemindersEnabled: prefs.recurringRemindersEnabled,
    firstDayOfWeek: prefs.firstDayOfWeek,
    dashboardWidgets: prefs.dashboardWidgets,
    schemaVersion: prefs.schemaVersion,
  };
}

export async function getCloudSyncStatus(
  session: AuthSession,
  baseUrl?: string,
): Promise<CloudSyncStatus> {
  const { httpStatus, body } = await getJson<CloudSyncStatus>(
    '/api/sync/status',
    { token: session.accessToken, baseUrl },
  );
  if (httpStatus !== 200) {
    throw new ApiError('http', httpStatus);
  }
  return body;
}

export async function syncSingleUserWorkspace(
  session: AuthSession,
  baseUrl?: string,
): Promise<CloudSyncSnapshot> {
  const local = await initializeDatabase();

  const { httpStatus: pullStatus, body: remote } =
    await getJson<CloudSyncSnapshot>('/api/sync/snapshot', {
      token: session.accessToken,
      baseUrl,
    });
  if (pullStatus !== 200) {
    throw new ApiError('http', pullStatus);
  }

  const hasRemote = Boolean(remote?.hasCloudSnapshot);

  const mergedCategories = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.categories,
      hasRemote ? (remote.categories as Category[]) : [],
    ),
  );
  const mergedPaymentMethods = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.paymentMethods,
      hasRemote ? (remote.paymentMethods as PaymentMethod[]) : [],
    ),
  );
  const mergedTransactions = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.transactions,
      hasRemote ? (remote.transactions as Transaction[]) : [],
    ),
  );
  const mergedBudgets = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.budgets,
      hasRemote ? (remote.budgets as Budget[]) : [],
    ),
  );
  const mergedRecurring = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.recurringRules,
      hasRemote ? (remote.recurringRules as RecurringRule[]) : [],
    ),
  );
  const mergedReminders = mergeRecordArraysByIdAndTimestamp(
    local.reminders,
    hasRemote ? (remote.reminders as ReminderItem[]) : [],
  );
  const mergedTasks = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.tasks,
      hasRemote ? (remote.tasks as TaskItem[]) : [],
    ),
  );
  const mergedHabits = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.habits,
      hasRemote ? (remote.habits as HabitItem[]) : [],
    ),
  );
  const mergedHabitLogs = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.habitLogs,
      hasRemote ? (remote.habitLogs as HabitLog[]) : [],
    ),
  );
  const mergedEvents = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.events,
      hasRemote ? (remote.events as CalendarEvent[]) : [],
    ),
  );
  const mergedNotes = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.notes,
      hasRemote ? (remote.notes as NoteItem[]) : [],
    ),
  );
  const mergedGoals = markSynced(
    mergeRecordArraysByIdAndTimestamp(
      local.goals,
      hasRemote ? (remote.goals as GoalItem[]) : [],
    ),
  );

  const mergedPreferences: UserPreferences = {
    ...local.preferences,
    ...(hasRemote && remote.preferences
      ? {
          currency: remote.preferences.currency ?? local.preferences.currency,
          firstDayOfWeek:
            remote.preferences.firstDayOfWeek ??
            local.preferences.firstDayOfWeek,
          notificationsEnabled:
            remote.preferences.notificationsEnabled ??
            local.preferences.notificationsEnabled,
          budgetAlertsEnabled:
            remote.preferences.budgetAlertsEnabled ??
            local.preferences.budgetAlertsEnabled,
          recurringRemindersEnabled:
            remote.preferences.recurringRemindersEnabled ??
            local.preferences.recurringRemindersEnabled,
        }
      : {}),
  };

  const payload = {
    schemaVersion: 3,
    preferences: sanitizeCloudPreferences(mergedPreferences),
    categories: mergedCategories,
    paymentMethods: mergedPaymentMethods,
    transactions: mergedTransactions,
    budgets: mergedBudgets,
    recurringRules: mergedRecurring,
    reminders: mergedReminders,
    tasks: mergedTasks,
    habits: mergedHabits,
    habitLogs: mergedHabitLogs,
    events: mergedEvents,
    notes: mergedNotes,
    goals: mergedGoals,
  };

  const { httpStatus: pushStatus, body: savedSnapshot } =
    await putJson<CloudSyncSnapshot>('/api/sync/snapshot', payload, {
      token: session.accessToken,
      baseUrl,
    });
  if (pushStatus !== 200) {
    throw new ApiError('http', pushStatus);
  }

  await runInTransaction(
    [
      TABLE_NAMES.categories,
      TABLE_NAMES.paymentMethods,
      TABLE_NAMES.transactions,
      TABLE_NAMES.budgets,
      TABLE_NAMES.recurringRules,
      TABLE_NAMES.reminders,
      TABLE_NAMES.tasks,
      TABLE_NAMES.habits,
      TABLE_NAMES.habitLogs,
      TABLE_NAMES.events,
      TABLE_NAMES.notes,
      TABLE_NAMES.goals,
    ],
    async () => {
      await Promise.all([
        dbCollection.savePreferences(mergedPreferences),
        dbCollection.saveCategories(mergedCategories),
        dbCollection.savePaymentMethods(mergedPaymentMethods),
        dbCollection.saveTransactions(mergedTransactions),
        dbCollection.saveBudgets(mergedBudgets),
        dbCollection.saveRecurringRules(mergedRecurring),
        dbCollection.saveReminders(mergedReminders),
        dbCollection.saveTasks(mergedTasks),
        dbCollection.saveHabits(mergedHabits),
        dbCollection.saveHabitLogs(mergedHabitLogs),
        dbCollection.saveEvents(mergedEvents),
        dbCollection.saveNotes(mergedNotes),
        dbCollection.saveGoals(mergedGoals),
      ]);
    },
  );

  return savedSnapshot;
}
