import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  buildNotificationAlerts,
  isActiveRecord,
} from '../services/financeCalculations';
import { dispatchLocalNotification } from '../services/notification.service';
import { processDueRecurringRules } from '../services/recurring.service';
import {
  dbCollection,
  exportDatabaseSnapshot,
  initializeDatabase,
  resetFinancialData,
} from '../storage/database';
import { DEFAULT_PREFERENCES } from '../storage/seedDefaults';
import type {
  AppNotificationAlert,
  Budget,
  Category,
  CurrencyCode,
  PaymentMethod,
  RecurringRule,
  ReminderItem,
  Transaction,
  UserPreferences,
} from '../types/finance.types';
import { roundMoney } from '../utils/format';
import { createId } from '../utils/id';

export type TransactionInput = {
  type: Transaction['type'];
  title: string;
  amount: number;
  categoryId: string;
  paymentMethodId: string;
  occurredAtIso: string;
  notes: string;
  merchant: string;
  tags: string[];
  recurringRuleId?: string | null;
};

export type BudgetInput = {
  name: string;
  categoryId: string | null;
  period: Budget['period'];
  amount: number;
  alertThresholdPercent: number;
};

export type RecurringRuleInput = {
  type: RecurringRule['type'];
  title: string;
  amount: number;
  categoryId: string;
  paymentMethodId: string;
  frequency: RecurringRule['frequency'];
  startDateIso: string;
  nextDueDateIso: string;
  merchant: string;
  notes: string;
  tags: string[];
  autoPost: boolean;
  isActive: boolean;
};

export type CategoryInput = {
  name: string;
  type: Category['type'];
  icon: Category['icon'];
  color: string;
};

export type PaymentMethodInput = {
  name: string;
  kind: PaymentMethod['kind'];
  icon: PaymentMethod['icon'];
  color: string;
};

export type ReminderInput = {
  title: string;
  amount: number | null;
  dueAtIso: string;
  notes: string;
  linkedRecurringId?: string | null;
};

export type FinanceContextValue = {
  isHydrated: boolean;
  preferences: UserPreferences;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  reminders: ReminderItem[];
  categoryMap: ReadonlyMap<string, Category>;
  paymentMethodMap: ReadonlyMap<string, PaymentMethod>;
  alerts: AppNotificationAlert[];
  addTransaction: (input: TransactionInput) => Promise<Transaction>;
  updateTransaction: (
    id: string,
    input: Partial<TransactionInput>,
  ) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  duplicateTransaction: (id: string) => Promise<Transaction | null>;
  addCategory: (input: CategoryInput) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
  addPaymentMethod: (input: PaymentMethodInput) => Promise<PaymentMethod>;
  addBudget: (input: BudgetInput) => Promise<Budget>;
  updateBudget: (id: string, input: Partial<BudgetInput>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addRecurringRule: (input: RecurringRuleInput) => Promise<RecurringRule>;
  toggleRecurringRule: (id: string) => Promise<void>;
  deleteRecurringRule: (id: string) => Promise<void>;
  addReminder: (input: ReminderInput) => Promise<ReminderItem>;
  toggleReminderCompleted: (id: string) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  updatePreferences: (partial: Partial<UserPreferences>) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  setCurrency: (currency: CurrencyCode) => Promise<void>;
  exportSnapshot: () => Promise<string>;
  reloadDatabase: () => Promise<void>;
  resetAllFinancialData: (keepSettings?: boolean) => Promise<void>;
};

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const [isHydrated, setIsHydrated] = useState(false);
  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [categories, setCategories] = useState<Category[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  useEffect(() => {
    let active = true;
    initializeDatabase()
      .then(async snapshot => {
        if (!active) return;

        const { generatedTransactions, updatedRules } =
          processDueRecurringRules(snapshot.recurringRules);

        let mergedTransactions = snapshot.transactions;
        let finalRules = snapshot.recurringRules;

        if (generatedTransactions.length > 0) {
          mergedTransactions = [
            ...generatedTransactions,
            ...snapshot.transactions,
          ];
          finalRules = updatedRules;
          await Promise.all([
            dbCollection.saveTransactions(mergedTransactions),
            dbCollection.saveRecurringRules(finalRules),
          ]);
        }

        if (!active) return;
        setPreferences(snapshot.preferences);
        setCategories(snapshot.categories);
        setPaymentMethods(snapshot.paymentMethods);
        setTransactions(mergedTransactions);
        setBudgets(snapshot.budgets);
        setRecurringRules(finalRules);
        setReminders(snapshot.reminders);
        setIsHydrated(true);
      })
      .catch(() => {
        if (active) setIsHydrated(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const activeCategories = useMemo(
    () =>
      categories
        .filter(isActiveRecord)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [categories],
  );

  const activePaymentMethods = useMemo(
    () => paymentMethods.filter(isActiveRecord),
    [paymentMethods],
  );

  const activeTransactions = useMemo(
    () =>
      transactions
        .filter(isActiveRecord)
        .sort(
          (a, b) =>
            new Date(b.occurredAtIso).getTime() -
            new Date(a.occurredAtIso).getTime(),
        ),
    [transactions],
  );

  const activeBudgets = useMemo(
    () => budgets.filter(isActiveRecord),
    [budgets],
  );

  const activeRecurringRules = useMemo(
    () => recurringRules.filter(isActiveRecord),
    [recurringRules],
  );

  const categoryMap = useMemo(
    () => new Map(activeCategories.map(c => [c.id, c])),
    [activeCategories],
  );

  const paymentMethodMap = useMemo(
    () => new Map(activePaymentMethods.map(p => [p.id, p])),
    [activePaymentMethods],
  );

  const alerts = useMemo(() => {
    if (!preferences.notificationsEnabled) {
      return [];
    }
    return buildNotificationAlerts(
      activeBudgets,
      activeTransactions,
      activeCategories,
      activeRecurringRules,
      reminders,
      preferences.currency,
      {
        budgetAlertsEnabled: preferences.budgetAlertsEnabled,
        recurringRemindersEnabled: preferences.recurringRemindersEnabled,
      },
    );
  }, [
    preferences.notificationsEnabled,
    preferences.budgetAlertsEnabled,
    preferences.recurringRemindersEnabled,
    preferences.currency,
    activeBudgets,
    activeTransactions,
    activeCategories,
    activeRecurringRules,
    reminders,
  ]);

  const addTransaction = useCallback(
    async (input: TransactionInput): Promise<Transaction> => {
      const now = new Date().toISOString();
      const record: Transaction = {
        id: createId('tx'),
        type: input.type,
        title: input.title.trim(),
        amount: roundMoney(input.amount),
        categoryId: input.categoryId,
        paymentMethodId: input.paymentMethodId,
        occurredAtIso: input.occurredAtIso,
        notes: input.notes.trim(),
        merchant: input.merchant.trim(),
        tags: input.tags.map(t => t.trim()).filter(Boolean),
        recurringRuleId: input.recurringRuleId ?? null,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };

      const nextList = [record, ...transactions];
      setTransactions(nextList);
      await dbCollection.saveTransactions(nextList);

      if (
        record.type === 'expense' &&
        preferences.notificationsEnabled &&
        preferences.budgetAlertsEnabled
      ) {
        const nextAlerts = buildNotificationAlerts(
          activeBudgets,
          nextList,
          activeCategories,
          activeRecurringRules,
          reminders,
          preferences.currency,
          {
            budgetAlertsEnabled: true,
            recurringRemindersEnabled: false,
          },
        );
        const topAlert = nextAlerts.find(a => a.severity !== 'info');
        if (topAlert) {
          dispatchLocalNotification(topAlert);
        }
      }

      return record;
    },
    [
      transactions,
      preferences,
      activeBudgets,
      activeCategories,
      activeRecurringRules,
      reminders,
    ],
  );

  const updateTransaction = useCallback(
    async (id: string, input: Partial<TransactionInput>): Promise<void> => {
      const now = new Date().toISOString();
      const nextList = transactions.map(tx => {
        if (tx.id !== id) return tx;
        return {
          ...tx,
          ...input,
          title: input.title !== undefined ? input.title.trim() : tx.title,
          amount:
            input.amount !== undefined ? roundMoney(input.amount) : tx.amount,
          notes: input.notes !== undefined ? input.notes.trim() : tx.notes,
          merchant:
            input.merchant !== undefined ? input.merchant.trim() : tx.merchant,
          tags:
            input.tags !== undefined
              ? input.tags.map(t => t.trim()).filter(Boolean)
              : tx.tags,
          updatedAtUtc: now,
          syncStatus: 'pending' as const,
        };
      });
      setTransactions(nextList);
      await dbCollection.saveTransactions(nextList);
    },
    [transactions],
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<void> => {
      const now = new Date().toISOString();
      const nextList = transactions.map(tx =>
        tx.id === id ? { ...tx, deletedAtUtc: now, updatedAtUtc: now } : tx,
      );
      setTransactions(nextList);
      await dbCollection.saveTransactions(nextList);
    },
    [transactions],
  );

  const duplicateTransaction = useCallback(
    async (id: string): Promise<Transaction | null> => {
      const existing = transactions.find(t => t.id === id && isActiveRecord(t));
      if (!existing) return null;
      return addTransaction({
        type: existing.type,
        title: `${existing.title} (Copy)`,
        amount: existing.amount,
        categoryId: existing.categoryId,
        paymentMethodId: existing.paymentMethodId,
        occurredAtIso: new Date().toISOString(),
        notes: existing.notes,
        merchant: existing.merchant,
        tags: [...existing.tags],
      });
    },
    [transactions, addTransaction],
  );

  const addCategory = useCallback(
    async (input: CategoryInput): Promise<Category> => {
      const now = new Date().toISOString();
      const record: Category = {
        id: createId('cat'),
        name: input.name.trim(),
        type: input.type,
        icon: input.icon,
        color: input.color,
        isSystem: false,
        sortOrder: categories.length + 1,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const nextList = [...categories, record];
      setCategories(nextList);
      await dbCollection.saveCategories(nextList);
      return record;
    },
    [categories],
  );

  const deleteCategory = useCallback(
    async (id: string): Promise<void> => {
      const target = categories.find(c => c.id === id);
      if (!target || target.isSystem) return;
      const now = new Date().toISOString();
      const nextList = categories.map(c =>
        c.id === id ? { ...c, deletedAtUtc: now, updatedAtUtc: now } : c,
      );
      setCategories(nextList);
      await dbCollection.saveCategories(nextList);
    },
    [categories],
  );

  const addPaymentMethod = useCallback(
    async (input: PaymentMethodInput): Promise<PaymentMethod> => {
      const now = new Date().toISOString();
      const record: PaymentMethod = {
        id: createId('pm'),
        name: input.name.trim(),
        kind: input.kind,
        icon: input.icon,
        color: input.color,
        isSystem: false,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const nextList = [...paymentMethods, record];
      setPaymentMethods(nextList);
      await dbCollection.savePaymentMethods(nextList);
      return record;
    },
    [paymentMethods],
  );

  const addBudget = useCallback(
    async (input: BudgetInput): Promise<Budget> => {
      const now = new Date().toISOString();
      const record: Budget = {
        id: createId('bdg'),
        name: input.name.trim(),
        categoryId: input.categoryId,
        period: input.period,
        amount: roundMoney(input.amount),
        alertThresholdPercent: input.alertThresholdPercent,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const nextList = [...budgets, record];
      setBudgets(nextList);
      await dbCollection.saveBudgets(nextList);
      return record;
    },
    [budgets],
  );

  const updateBudget = useCallback(
    async (id: string, input: Partial<BudgetInput>): Promise<void> => {
      const now = new Date().toISOString();
      const nextList = budgets.map(b =>
        b.id === id
          ? {
              ...b,
              ...input,
              name: input.name !== undefined ? input.name.trim() : b.name,
              amount:
                input.amount !== undefined
                  ? roundMoney(input.amount)
                  : b.amount,
              updatedAtUtc: now,
            }
          : b,
      );
      setBudgets(nextList);
      await dbCollection.saveBudgets(nextList);
    },
    [budgets],
  );

  const deleteBudget = useCallback(
    async (id: string): Promise<void> => {
      const now = new Date().toISOString();
      const nextList = budgets.map(b =>
        b.id === id ? { ...b, deletedAtUtc: now, updatedAtUtc: now } : b,
      );
      setBudgets(nextList);
      await dbCollection.saveBudgets(nextList);
    },
    [budgets],
  );

  const addRecurringRule = useCallback(
    async (input: RecurringRuleInput): Promise<RecurringRule> => {
      const now = new Date().toISOString();
      const record: RecurringRule = {
        id: createId('rec'),
        type: input.type,
        title: input.title.trim(),
        amount: roundMoney(input.amount),
        categoryId: input.categoryId,
        paymentMethodId: input.paymentMethodId,
        frequency: input.frequency,
        startDateIso: input.startDateIso,
        nextDueDateIso: input.nextDueDateIso,
        merchant: input.merchant.trim(),
        notes: input.notes.trim(),
        tags: input.tags,
        autoPost: input.autoPost,
        isActive: input.isActive,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const nextList = [record, ...recurringRules];
      setRecurringRules(nextList);
      await dbCollection.saveRecurringRules(nextList);
      return record;
    },
    [recurringRules],
  );

  const toggleRecurringRule = useCallback(
    async (id: string): Promise<void> => {
      const now = new Date().toISOString();
      const nextList = recurringRules.map(rule =>
        rule.id === id
          ? { ...rule, isActive: !rule.isActive, updatedAtUtc: now }
          : rule,
      );
      setRecurringRules(nextList);
      await dbCollection.saveRecurringRules(nextList);
    },
    [recurringRules],
  );

  const deleteRecurringRule = useCallback(
    async (id: string): Promise<void> => {
      const now = new Date().toISOString();
      const nextList = recurringRules.map(rule =>
        rule.id === id
          ? { ...rule, deletedAtUtc: now, updatedAtUtc: now }
          : rule,
      );
      setRecurringRules(nextList);
      await dbCollection.saveRecurringRules(nextList);
    },
    [recurringRules],
  );

  const addReminder = useCallback(
    async (input: ReminderInput): Promise<ReminderItem> => {
      const now = new Date().toISOString();
      const record: ReminderItem = {
        id: createId('rem'),
        title: input.title.trim(),
        amount: input.amount !== null ? roundMoney(input.amount) : null,
        dueAtIso: input.dueAtIso,
        notes: input.notes.trim(),
        isCompleted: false,
        linkedRecurringId: input.linkedRecurringId ?? null,
        createdAtUtc: now,
        updatedAtUtc: now,
      };
      const nextList = [record, ...reminders];
      setReminders(nextList);
      await dbCollection.saveReminders(nextList);
      return record;
    },
    [reminders],
  );

  const toggleReminderCompleted = useCallback(
    async (id: string): Promise<void> => {
      const now = new Date().toISOString();
      const nextList = reminders.map(item =>
        item.id === id
          ? { ...item, isCompleted: !item.isCompleted, updatedAtUtc: now }
          : item,
      );
      setReminders(nextList);
      await dbCollection.saveReminders(nextList);
    },
    [reminders],
  );

  const deleteReminder = useCallback(
    async (id: string): Promise<void> => {
      const nextList = reminders.filter(item => item.id !== id);
      setReminders(nextList);
      await dbCollection.saveReminders(nextList);
    },
    [reminders],
  );

  const updatePreferences = useCallback(
    async (partial: Partial<UserPreferences>): Promise<void> => {
      const next: UserPreferences = { ...preferencesRef.current, ...partial };
      preferencesRef.current = next;
      setPreferences(next);
      await dbCollection.savePreferences(next);
    },
    [],
  );

  const completeOnboarding = useCallback(async (): Promise<void> => {
    await updatePreferences({
      onboardingCompleted: true,
      betaDisclaimerAcceptedAtUtc:
        preferences.betaDisclaimerAcceptedAtUtc ?? new Date().toISOString(),
    });
  }, [preferences.betaDisclaimerAcceptedAtUtc, updatePreferences]);

  const setCurrency = useCallback(
    async (currency: CurrencyCode): Promise<void> => {
      await updatePreferences({ currency });
    },
    [updatePreferences],
  );

  const exportSnapshot = useCallback((): Promise<string> => {
    return exportDatabaseSnapshot();
  }, []);

  const reloadDatabase = useCallback(async (): Promise<void> => {
    const fresh = await initializeDatabase();
    setPreferences(fresh.preferences);
    setCategories(fresh.categories);
    setPaymentMethods(fresh.paymentMethods);
    setTransactions(fresh.transactions);
    setBudgets(fresh.budgets);
    setRecurringRules(fresh.recurringRules);
    setReminders(fresh.reminders);
  }, []);

  const resetAllFinancialData = useCallback(
    async (keepSettings = true): Promise<void> => {
      const fresh = await resetFinancialData(keepSettings);
      setPreferences(fresh.preferences);
      setCategories(fresh.categories);
      setPaymentMethods(fresh.paymentMethods);
      setTransactions(fresh.transactions);
      setBudgets(fresh.budgets);
      setRecurringRules(fresh.recurringRules);
      setReminders(fresh.reminders);
    },
    [],
  );

  const value = useMemo<FinanceContextValue>(
    () => ({
      isHydrated,
      preferences,
      categories: activeCategories,
      paymentMethods: activePaymentMethods,
      transactions: activeTransactions,
      budgets: activeBudgets,
      recurringRules: activeRecurringRules,
      reminders,
      categoryMap,
      paymentMethodMap,
      alerts,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      duplicateTransaction,
      addCategory,
      deleteCategory,
      addPaymentMethod,
      addBudget,
      updateBudget,
      deleteBudget,
      addRecurringRule,
      toggleRecurringRule,
      deleteRecurringRule,
      addReminder,
      toggleReminderCompleted,
      deleteReminder,
      updatePreferences,
      completeOnboarding,
      setCurrency,
      exportSnapshot,
      reloadDatabase,
      resetAllFinancialData,
    }),
    [
      isHydrated,
      preferences,
      activeCategories,
      activePaymentMethods,
      activeTransactions,
      activeBudgets,
      activeRecurringRules,
      reminders,
      categoryMap,
      paymentMethodMap,
      alerts,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      duplicateTransaction,
      addCategory,
      deleteCategory,
      addPaymentMethod,
      addBudget,
      updateBudget,
      deleteBudget,
      addRecurringRule,
      toggleRecurringRule,
      deleteRecurringRule,
      addReminder,
      toggleReminderCompleted,
      deleteReminder,
      updatePreferences,
      completeOnboarding,
      setCurrency,
      exportSnapshot,
      reloadDatabase,
      resetAllFinancialData,
    ],
  );

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
