import type {
  AppNotificationAlert,
  Budget,
  Category,
  CurrencyCode,
  PaymentMethod,
  RecurringRule,
  ReminderItem,
  TimeframeView,
  Transaction,
  TransactionFilter,
} from '../types/finance.types';
import { formatCurrency, roundMoney } from '../utils/format';

export type CategoryBreakdownItem = {
  categoryId: string;
  categoryName: string;
  color: string;
  icon: Category['icon'];
  amount: number;
  percentage: number;
  transactionCount: number;
  transactions: Transaction[];
};

export type PaymentMethodBreakdownItem = {
  paymentMethodId: string;
  name: string;
  color: string;
  icon: PaymentMethod['icon'];
  amount: number;
  percentage: number;
  transactionCount: number;
};

export type PeriodSeriesPoint = {
  key: string;
  label: string;
  expense: number;
  income: number;
  savings: number;
  transactions: Transaction[];
};

export type BudgetStatusItem = {
  budget: Budget;
  category: Category | null;
  spent: number;
  remaining: number;
  utilisationPercent: number;
  isExceeded: boolean;
  isNearLimit: boolean;
};

export type SmartInsight = {
  id: string;
  title: string;
  description: string;
  metricLabel: string;
  tone: 'neutral' | 'positive' | 'warning' | 'danger';
};

export type DashboardMetrics = {
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  todaySpending: number;
  weekSpending: number;
  monthSpending: number;
  monthIncome: number;
  monthlyBudgetTotal: number;
  remainingMonthlyBudget: number | null;
  monthlyBudgetUtilisation: number | null;
  recentTransactions: Transaction[];
  topCategories: CategoryBreakdownItem[];
};

export function isActiveRecord<T extends { deletedAtUtc: string | null }>(
  record: T,
): boolean {
  return record.deletedAtUtc === null;
}

export function startOfDay(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0,
  );
}

export function endOfDay(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999,
  );
}

export function startOfWeek(date: Date): Date {
  // Monday as start of week
  const d = startOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function endOfWeek(date: Date): Date {
  const start = startOfWeek(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return endOfDay(end);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function startOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1, 0, 0, 0, 0);
}

export function endOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
}

export function getPeriodBounds(
  timeframe: TimeframeView,
  anchorDate: Date,
): { start: Date; end: Date; label: string } {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const shortMonths = months.map(m => m.slice(0, 3));

  switch (timeframe) {
    case 'daily': {
      const start = startOfDay(anchorDate);
      const end = endOfDay(anchorDate);
      return {
        start,
        end,
        label: `${
          shortMonths[anchorDate.getMonth()]
        } ${anchorDate.getDate()}, ${anchorDate.getFullYear()}`,
      };
    }
    case 'weekly': {
      const start = startOfWeek(anchorDate);
      const end = endOfWeek(anchorDate);
      return {
        start,
        end,
        label: `${shortMonths[start.getMonth()]} ${start.getDate()} – ${
          shortMonths[end.getMonth()]
        } ${end.getDate()}`,
      };
    }
    case 'monthly': {
      const start = startOfMonth(anchorDate);
      const end = endOfMonth(anchorDate);
      return {
        start,
        end,
        label: `${months[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`,
      };
    }
    case 'yearly': {
      const start = startOfYear(anchorDate);
      const end = endOfYear(anchorDate);
      return {
        start,
        end,
        label: `${anchorDate.getFullYear()}`,
      };
    }
  }
}

export function shiftAnchorDate(
  timeframe: TimeframeView,
  anchorDate: Date,
  delta: number,
): Date {
  const next = new Date(anchorDate);
  switch (timeframe) {
    case 'daily':
      next.setDate(next.getDate() + delta);
      return next;
    case 'weekly':
      next.setDate(next.getDate() + delta * 7);
      return next;
    case 'monthly':
      next.setMonth(next.getMonth() + delta);
      return next;
    case 'yearly':
      next.setFullYear(next.getFullYear() + delta);
      return next;
  }
}

export function filterTransactionsByRange(
  transactions: ReadonlyArray<Transaction>,
  start: Date,
  end: Date,
): Transaction[] {
  const startMs = start.getTime();
  const endMs = end.getTime();
  return transactions.filter(tx => {
    if (tx.deletedAtUtc !== null) return false;
    const ms = new Date(tx.occurredAtIso).getTime();
    return ms >= startMs && ms <= endMs;
  });
}

export function queryTransactions(
  transactions: ReadonlyArray<Transaction>,
  filter: TransactionFilter,
  categoryMap: ReadonlyMap<string, Category>,
  paymentMethodMap: ReadonlyMap<string, PaymentMethod>,
): Transaction[] {
  const q = filter.searchQuery.trim().toLowerCase();
  const fromMs = filter.dateFromIso
    ? startOfDay(new Date(filter.dateFromIso)).getTime()
    : null;
  const toMs = filter.dateToIso
    ? endOfDay(new Date(filter.dateToIso)).getTime()
    : null;

  const filtered = transactions.filter(tx => {
    if (tx.deletedAtUtc !== null) return false;
    if (filter.type !== 'all' && tx.type !== filter.type) return false;
    if (filter.categoryId && tx.categoryId !== filter.categoryId) return false;
    if (
      filter.paymentMethodId &&
      tx.paymentMethodId !== filter.paymentMethodId
    ) {
      return false;
    }

    const ms = new Date(tx.occurredAtIso).getTime();
    if (fromMs !== null && !Number.isNaN(fromMs) && ms < fromMs) return false;
    if (toMs !== null && !Number.isNaN(toMs) && ms > toMs) return false;

    if (q.length > 0) {
      const catName = categoryMap.get(tx.categoryId)?.name.toLowerCase() ?? '';
      const pmName =
        paymentMethodMap.get(tx.paymentMethodId)?.name.toLowerCase() ?? '';
      const haystack = [
        tx.title,
        tx.merchant,
        tx.notes,
        catName,
        pmName,
        ...tx.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const dir = filter.sortDirection === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    if (filter.sortBy === 'amount') {
      return (a.amount - b.amount) * dir;
    }
    return (
      (new Date(a.occurredAtIso).getTime() -
        new Date(b.occurredAtIso).getTime()) *
      dir
    );
  });
}

export function computeCategoryBreakdown(
  transactions: ReadonlyArray<Transaction>,
  categories: ReadonlyArray<Category>,
  type: 'expense' | 'income' = 'expense',
): CategoryBreakdownItem[] {
  const catMap = new Map(categories.map(c => [c.id, c]));
  const grouped = new Map<string, Transaction[]>();
  let total = 0;

  for (const tx of transactions) {
    if (tx.deletedAtUtc !== null || tx.type !== type) continue;
    total += tx.amount;
    const list = grouped.get(tx.categoryId);
    if (list) {
      list.push(tx);
    } else {
      grouped.set(tx.categoryId, [tx]);
    }
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [categoryId, txs] of grouped.entries()) {
    const cat = catMap.get(categoryId);
    const amount = roundMoney(txs.reduce((sum, item) => sum + item.amount, 0));
    items.push({
      categoryId,
      categoryName: cat?.name ?? 'Uncategorized',
      color: cat?.color ?? '#64748B',
      icon: cat?.icon ?? 'tag',
      amount,
      percentage: total > 0 ? roundMoney((amount / total) * 100) : 0,
      transactionCount: txs.length,
      transactions: [...txs].sort(
        (a, b) =>
          new Date(b.occurredAtIso).getTime() -
          new Date(a.occurredAtIso).getTime(),
      ),
    });
  }

  return items.sort((a, b) => b.amount - a.amount);
}

export function computePaymentMethodBreakdown(
  transactions: ReadonlyArray<Transaction>,
  paymentMethods: ReadonlyArray<PaymentMethod>,
  type: 'expense' | 'income' = 'expense',
): PaymentMethodBreakdownItem[] {
  const pmMap = new Map(paymentMethods.map(p => [p.id, p]));
  const grouped = new Map<string, Transaction[]>();
  let total = 0;

  for (const tx of transactions) {
    if (tx.deletedAtUtc !== null || tx.type !== type) continue;
    total += tx.amount;
    const list = grouped.get(tx.paymentMethodId);
    if (list) {
      list.push(tx);
    } else {
      grouped.set(tx.paymentMethodId, [tx]);
    }
  }

  const items: PaymentMethodBreakdownItem[] = [];
  for (const [paymentMethodId, txs] of grouped.entries()) {
    const pm = pmMap.get(paymentMethodId);
    const amount = roundMoney(txs.reduce((sum, item) => sum + item.amount, 0));
    items.push({
      paymentMethodId,
      name: pm?.name ?? 'Other',
      color: pm?.color ?? '#64748B',
      icon: pm?.icon ?? 'wallet',
      amount,
      percentage: total > 0 ? roundMoney((amount / total) * 100) : 0,
      transactionCount: txs.length,
    });
  }

  return items.sort((a, b) => b.amount - a.amount);
}

export function computeBudgetStatuses(
  budgets: ReadonlyArray<Budget>,
  transactions: ReadonlyArray<Transaction>,
  categories: ReadonlyArray<Category>,
  now: Date = new Date(),
): BudgetStatusItem[] {
  const catMap = new Map(categories.map(c => [c.id, c]));
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);

  const monthExpenses = filterTransactionsByRange(
    transactions,
    monthStart,
    monthEnd,
  ).filter(t => t.type === 'expense');
  const weekExpenses = filterTransactionsByRange(
    transactions,
    weekStart,
    weekEnd,
  ).filter(t => t.type === 'expense');

  return budgets
    .filter(isActiveRecord)
    .map(budget => {
      const pool = budget.period === 'weekly' ? weekExpenses : monthExpenses;
      const relevant =
        budget.categoryId === null
          ? pool
          : pool.filter(t => t.categoryId === budget.categoryId);
      const spent = roundMoney(relevant.reduce((s, t) => s + t.amount, 0));
      const remaining = roundMoney(budget.amount - spent);
      const utilisationPercent =
        budget.amount > 0 ? roundMoney((spent / budget.amount) * 100) : 0;

      return {
        budget,
        category: budget.categoryId
          ? catMap.get(budget.categoryId) ?? null
          : null,
        spent,
        remaining,
        utilisationPercent,
        isExceeded: spent > budget.amount,
        isNearLimit:
          spent <= budget.amount &&
          utilisationPercent >= budget.alertThresholdPercent,
      };
    })
    .sort((a, b) => b.utilisationPercent - a.utilisationPercent);
}

export function computeDashboardMetrics(
  transactions: ReadonlyArray<Transaction>,
  categories: ReadonlyArray<Category>,
  budgets: ReadonlyArray<Budget>,
  timeframe: TimeframeView,
  anchorDate: Date = new Date(),
): DashboardMetrics {
  const active = transactions.filter(isActiveRecord);
  const { start, end } = getPeriodBounds(timeframe, anchorDate);
  const periodTxs = filterTransactionsByRange(active, start, end);

  const totalIncome = roundMoney(
    periodTxs
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const totalExpenses = roundMoney(
    periodTxs
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const netCashFlow = roundMoney(totalIncome - totalExpenses);

  const now = new Date();
  const todayTxs = filterTransactionsByRange(
    active,
    startOfDay(now),
    endOfDay(now),
  );
  const weekTxs = filterTransactionsByRange(
    active,
    startOfWeek(now),
    endOfWeek(now),
  );
  const monthTxs = filterTransactionsByRange(
    active,
    startOfMonth(now),
    endOfMonth(now),
  );

  const todaySpending = roundMoney(
    todayTxs
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const weekSpending = roundMoney(
    weekTxs
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const monthSpending = roundMoney(
    monthTxs
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0),
  );
  const monthIncome = roundMoney(
    monthTxs
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0),
  );

  const monthlyBudgets = budgets.filter(
    b => isActiveRecord(b) && b.period === 'monthly',
  );
  const overallMonthlyBudget = monthlyBudgets.find(b => b.categoryId === null);
  const monthlyBudgetTotal = overallMonthlyBudget
    ? overallMonthlyBudget.amount
    : roundMoney(monthlyBudgets.reduce((sum, b) => sum + b.amount, 0));

  const remainingMonthlyBudget =
    monthlyBudgetTotal > 0
      ? roundMoney(monthlyBudgetTotal - monthSpending)
      : null;
  const monthlyBudgetUtilisation =
    monthlyBudgetTotal > 0
      ? roundMoney((monthSpending / monthlyBudgetTotal) * 100)
      : null;

  const recentTransactions = [...active]
    .sort(
      (a, b) =>
        new Date(b.occurredAtIso).getTime() -
        new Date(a.occurredAtIso).getTime(),
    )
    .slice(0, 6);

  const topCategories = computeCategoryBreakdown(
    periodTxs,
    categories,
    'expense',
  ).slice(0, 5);

  return {
    totalIncome,
    totalExpenses,
    netCashFlow,
    todaySpending,
    weekSpending,
    monthSpending,
    monthIncome,
    monthlyBudgetTotal,
    remainingMonthlyBudget,
    monthlyBudgetUtilisation,
    recentTransactions,
    topCategories,
  };
}

/**
 * Generates daily/weekly/monthly/yearly time-series points for interactive charts.
 */
export function buildTimeSeries(
  transactions: ReadonlyArray<Transaction>,
  mode: 'daily_30' | 'daily_7' | 'weekly_8' | 'monthly_12' | 'yearly_5',
  anchorDate: Date = new Date(),
): PeriodSeriesPoint[] {
  const active = transactions.filter(isActiveRecord);
  const points: PeriodSeriesPoint[] = [];
  const shortMonths = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  const summarize = (
    key: string,
    label: string,
    start: Date,
    end: Date,
  ): PeriodSeriesPoint => {
    const txs = filterTransactionsByRange(active, start, end);
    const expense = roundMoney(
      txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    );
    const income = roundMoney(
      txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    );
    return {
      key,
      label,
      expense,
      income,
      savings: roundMoney(income - expense),
      transactions: txs,
    };
  };

  if (mode === 'daily_7' || mode === 'daily_30') {
    const days = mode === 'daily_7' ? 7 : 14;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(anchorDate);
      d.setDate(d.getDate() - i);
      const label =
        mode === 'daily_7'
          ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]
          : `${d.getDate()}/${d.getMonth() + 1}`;
      points.push(
        summarize(
          `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
          label,
          startOfDay(d),
          endOfDay(d),
        ),
      );
    }
    return points;
  }

  if (mode === 'weekly_8') {
    for (let i = 7; i >= 0; i--) {
      const d = new Date(anchorDate);
      d.setDate(d.getDate() - i * 7);
      const s = startOfWeek(d);
      const e = endOfWeek(d);
      points.push(
        summarize(
          `w-${s.getFullYear()}-${s.getMonth()}-${s.getDate()}`,
          `${s.getDate()} ${shortMonths[s.getMonth()]}`,
          s,
          e,
        ),
      );
    }
    return points;
  }

  if (mode === 'monthly_12') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(
        anchorDate.getFullYear(),
        anchorDate.getMonth() - i,
        1,
      );
      points.push(
        summarize(
          `m-${d.getFullYear()}-${d.getMonth()}`,
          shortMonths[d.getMonth()],
          startOfMonth(d),
          endOfMonth(d),
        ),
      );
    }
    return points;
  }

  // yearly_5
  for (let i = 4; i >= 0; i--) {
    const year = anchorDate.getFullYear() - i;
    const d = new Date(year, 0, 1);
    points.push(
      summarize(`y-${year}`, String(year), startOfYear(d), endOfYear(d)),
    );
  }
  return points;
}

/**
 * Generates deterministic, data-backed financial insights strictly from actual user records.
 */
export function generateSmartInsights(
  transactions: ReadonlyArray<Transaction>,
  categories: ReadonlyArray<Category>,
  currency: CurrencyCode,
  now: Date = new Date(),
): SmartInsight[] {
  const active = transactions.filter(isActiveRecord);
  const currentMonthStart = startOfMonth(now);
  const currentMonthEnd = endOfMonth(now);
  const prevMonthAnchor = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthStart = startOfMonth(prevMonthAnchor);
  const prevMonthEnd = endOfMonth(prevMonthAnchor);

  const curTxs = filterTransactionsByRange(
    active,
    currentMonthStart,
    currentMonthEnd,
  );
  const prevTxs = filterTransactionsByRange(
    active,
    prevMonthStart,
    prevMonthEnd,
  );

  const curExpenses = curTxs.filter(t => t.type === 'expense');
  const curIncome = curTxs.filter(t => t.type === 'income');
  const prevExpenses = prevTxs.filter(t => t.type === 'expense');

  const curSpendTotal = roundMoney(
    curExpenses.reduce((s, t) => s + t.amount, 0),
  );
  const curIncomeTotal = roundMoney(
    curIncome.reduce((s, t) => s + t.amount, 0),
  );
  const prevSpendTotal = roundMoney(
    prevExpenses.reduce((s, t) => s + t.amount, 0),
  );

  if (curTxs.length === 0 && prevTxs.length === 0) {
    return [];
  }

  const insights: SmartInsight[] = [];

  // 1. Highest spending category this month
  const curCats = computeCategoryBreakdown(curTxs, categories, 'expense');
  if (curCats.length > 0) {
    const top = curCats[0];
    insights.push({
      id: 'top_category',
      title: 'Top spending category',
      description: `${top.categoryName} accounts for ${
        top.percentage
      }% of your expenses this month across ${
        top.transactionCount
      } transaction${top.transactionCount === 1 ? '' : 's'}.`,
      metricLabel: formatCurrency(top.amount, currency),
      tone: 'neutral',
    });
  }

  // 2. Month-over-month spending comparison
  if (prevSpendTotal > 0 || curSpendTotal > 0) {
    if (prevSpendTotal > 0) {
      const delta = roundMoney(curSpendTotal - prevSpendTotal);
      const pct = Math.round((delta / prevSpendTotal) * 100);
      const sign = pct > 0 ? '+' : '';
      insights.push({
        id: 'mom_comparison',
        title: 'Compared with last month',
        description:
          delta > 0
            ? `Your spending is up ${sign}${pct}% (${formatCurrency(
                delta,
                currency,
              )}) compared with last month's ${formatCurrency(
                prevSpendTotal,
                currency,
              )}.`
            : delta < 0
            ? `You have spent ${formatCurrency(
                Math.abs(delta),
                currency,
              )} less (${pct}%) than last month so far.`
            : 'Your spending matches last month exactly.',
        metricLabel: `${sign}${pct}%`,
        tone: delta > 0 ? 'warning' : 'positive',
      });
    } else if (curSpendTotal > 0) {
      insights.push({
        id: 'mom_comparison',
        title: 'First tracked month',
        description: `You have recorded ${formatCurrency(
          curSpendTotal,
          currency,
        )} in expenses this month. Next month will show month-over-month trends.`,
        metricLabel: formatCurrency(curSpendTotal, currency),
        tone: 'neutral',
      });
    }
  }

  // 3. Category with largest increase vs last month
  const prevCats = computeCategoryBreakdown(prevTxs, categories, 'expense');
  const prevCatMap = new Map(prevCats.map(c => [c.categoryId, c.amount]));
  let steepestIncrease: { name: string; diff: number } | null = null;
  for (const cat of curCats) {
    const prevAmount = prevCatMap.get(cat.categoryId) ?? 0;
    const diff = roundMoney(cat.amount - prevAmount);
    if (diff > 0 && prevAmount > 0) {
      if (!steepestIncrease || diff > steepestIncrease.diff) {
        steepestIncrease = { name: cat.categoryName, diff };
      }
    }
  }
  if (steepestIncrease) {
    insights.push({
      id: 'category_increase',
      title: 'Category spending increase',
      description: `${steepestIncrease.name} increased by ${formatCurrency(
        steepestIncrease.diff,
        currency,
      )} compared with last month.`,
      metricLabel: `+${formatCurrency(steepestIncrease.diff, currency)}`,
      tone: 'warning',
    });
  }

  // 4. Average daily spend & projected month-end spend
  if (curSpendTotal > 0) {
    const dayOfMonth = Math.max(1, now.getDate());
    const daysInMonth = endOfMonth(now).getDate();
    const avgDaily = roundMoney(curSpendTotal / dayOfMonth);
    const projected = roundMoney(avgDaily * daysInMonth);
    insights.push({
      id: 'daily_avg_projection',
      title: 'Daily pace & monthly estimate',
      description: `Averaging ${formatCurrency(
        avgDaily,
        currency,
      )}/day over ${dayOfMonth} day${
        dayOfMonth === 1 ? '' : 's'
      }, your estimated month-end spending is ${formatCurrency(
        projected,
        currency,
      )}.`,
      metricLabel: `${formatCurrency(avgDaily, currency)}/d`,
      tone: 'neutral',
    });
  }

  // 5. Highest single expense
  if (curExpenses.length > 0) {
    const highest = [...curExpenses].sort((a, b) => b.amount - a.amount)[0];
    insights.push({
      id: 'highest_expense',
      title: 'Highest single expense',
      description: `${highest.title} was your largest recorded expense this month.`,
      metricLabel: formatCurrency(highest.amount, currency),
      tone: 'neutral',
    });
  }

  // 6. Savings percentage
  if (curIncomeTotal > 0) {
    const saved = roundMoney(curIncomeTotal - curSpendTotal);
    const savingsRate = Math.round((saved / curIncomeTotal) * 100);
    insights.push({
      id: 'savings_rate',
      title: 'Monthly savings rate',
      description:
        saved >= 0
          ? `You are retaining ${savingsRate}% (${formatCurrency(
              saved,
              currency,
            )}) of your ${formatCurrency(
              curIncomeTotal,
              currency,
            )} income this month.`
          : `Expenses exceed recorded income by ${formatCurrency(
              Math.abs(saved),
              currency,
            )} this month.`,
      metricLabel: `${savingsRate}%`,
      tone:
        savingsRate >= 20
          ? 'positive'
          : savingsRate >= 0
          ? 'warning'
          : 'danger',
    });
  }

  return insights;
}

export function buildNotificationAlerts(
  budgets: ReadonlyArray<Budget>,
  transactions: ReadonlyArray<Transaction>,
  categories: ReadonlyArray<Category>,
  recurringRules: ReadonlyArray<RecurringRule>,
  reminders: ReadonlyArray<ReminderItem>,
  currency: CurrencyCode,
  options: {
    budgetAlertsEnabled: boolean;
    recurringRemindersEnabled: boolean;
    now?: Date;
  },
): AppNotificationAlert[] {
  const now = options.now ?? new Date();
  const alerts: AppNotificationAlert[] = [];

  if (options.budgetAlertsEnabled) {
    const statuses = computeBudgetStatuses(
      budgets,
      transactions,
      categories,
      now,
    );
    for (const status of statuses) {
      if (status.isExceeded) {
        alerts.push({
          id: `alert_budget_over_${status.budget.id}`,
          kind: 'budget',
          severity: 'danger',
          title: `${status.budget.name} exceeded`,
          message: `Spent ${formatCurrency(
            status.spent,
            currency,
          )} of ${formatCurrency(status.budget.amount, currency)} (${
            status.utilisationPercent
          }%).`,
          createdAtIso: now.toISOString(),
          relatedId: status.budget.id,
        });
      } else if (status.isNearLimit) {
        alerts.push({
          id: `alert_budget_near_${status.budget.id}`,
          kind: 'budget',
          severity: 'warning',
          title: `${status.budget.name} at ${status.utilisationPercent}%`,
          message: `${formatCurrency(
            status.remaining,
            currency,
          )} remaining before reaching your ${status.budget.period} limit.`,
          createdAtIso: now.toISOString(),
          relatedId: status.budget.id,
        });
      }
    }
  }

  if (options.recurringRemindersEnabled) {
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    for (const rule of recurringRules) {
      if (rule.deletedAtUtc !== null || !rule.isActive) continue;
      const dueMs = new Date(rule.nextDueDateIso).getTime();
      if (dueMs <= now.getTime() + threeDaysMs) {
        const isOverdue = dueMs <= now.getTime();
        alerts.push({
          id: `alert_rec_${rule.id}`,
          kind: 'recurring',
          severity: isOverdue ? 'warning' : 'info',
          title: isOverdue
            ? `Due recurring ${rule.type}: ${rule.title}`
            : `Upcoming ${rule.type}: ${rule.title}`,
          message: `${formatCurrency(rule.amount, currency)} (${
            rule.frequency
          })`,
          createdAtIso: rule.nextDueDateIso,
          relatedId: rule.id,
        });
      }
    }
  }

  for (const rem of reminders) {
    if (rem.isCompleted) continue;
    const dueMs = new Date(rem.dueAtIso).getTime();
    if (dueMs <= now.getTime() + 2 * 24 * 60 * 60 * 1000) {
      alerts.push({
        id: `alert_rem_${rem.id}`,
        kind: 'reminder',
        severity: dueMs <= now.getTime() ? 'warning' : 'info',
        title: rem.title,
        message: rem.amount
          ? `Payment reminder · ${formatCurrency(rem.amount, currency)}`
          : rem.notes || 'Scheduled reminder',
        createdAtIso: rem.dueAtIso,
        relatedId: rem.id,
      });
    }
  }

  return alerts;
}
