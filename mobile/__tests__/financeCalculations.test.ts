import {
  buildNotificationAlerts,
  buildTimeSeries,
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computeDashboardMetrics,
  computePaymentMethodBreakdown,
  generateSmartInsights,
  queryTransactions,
} from '../src/services/financeCalculations';
import {
  createDefaultCategories,
  createDefaultPaymentMethods,
} from '../src/storage/seedDefaults';
import type { Budget, Transaction } from '../src/types/finance.types';

const categories = createDefaultCategories();
const paymentMethods = createDefaultPaymentMethods();
const catMap = new Map(categories.map(c => [c.id, c]));
const pmMap = new Map(paymentMethods.map(p => [p.id, p]));

const now = new Date('2026-12-09T12:00:00.000Z');

const sampleTransactions: Transaction[] = [
  {
    id: 't1',
    type: 'income',
    title: 'December Salary',
    amount: 4000,
    categoryId: 'cat_inc_salary',
    paymentMethodId: 'pm_bank',
    occurredAtIso: '2026-12-01T09:00:00.000Z',
    notes: '',
    merchant: 'Acme Corp',
    tags: ['salary'],
    recurringRuleId: null,
    createdAtUtc: '2026-12-01T09:00:00.000Z',
    updatedAtUtc: '2026-12-01T09:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  },
  {
    id: 't2',
    type: 'expense',
    title: 'Weekly Groceries',
    amount: 150,
    categoryId: 'cat_exp_food',
    paymentMethodId: 'pm_debit',
    occurredAtIso: '2026-12-09T10:00:00.000Z',
    notes: 'Fresh produce',
    merchant: 'Whole Foods',
    tags: ['food'],
    recurringRuleId: null,
    createdAtUtc: '2026-12-09T10:00:00.000Z',
    updatedAtUtc: '2026-12-09T10:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  },
  {
    id: 't3',
    type: 'expense',
    title: 'Metro Pass',
    amount: 50,
    categoryId: 'cat_exp_transport',
    paymentMethodId: 'pm_upi',
    occurredAtIso: '2026-12-08T08:00:00.000Z',
    notes: '',
    merchant: 'City Transit',
    tags: ['commute'],
    recurringRuleId: null,
    createdAtUtc: '2026-12-08T08:00:00.000Z',
    updatedAtUtc: '2026-12-08T08:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  },
  {
    id: 't4',
    type: 'expense',
    title: 'Last Month Dining',
    amount: 100,
    categoryId: 'cat_exp_food',
    paymentMethodId: 'pm_credit',
    occurredAtIso: '2026-11-15T19:00:00.000Z',
    notes: '',
    merchant: 'Bistro',
    tags: [],
    recurringRuleId: null,
    createdAtUtc: '2026-11-15T19:00:00.000Z',
    updatedAtUtc: '2026-11-15T19:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  },
];

const sampleBudgets: Budget[] = [
  {
    id: 'b1',
    name: 'Monthly Overall',
    categoryId: null,
    period: 'monthly',
    amount: 1000,
    alertThresholdPercent: 80,
    createdAtUtc: '2026-12-01T00:00:00.000Z',
    updatedAtUtc: '2026-12-01T00:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  },
  {
    id: 'b2',
    name: 'Food Cap',
    categoryId: 'cat_exp_food',
    period: 'monthly',
    amount: 160,
    alertThresholdPercent: 80,
    createdAtUtc: '2026-12-01T00:00:00.000Z',
    updatedAtUtc: '2026-12-01T00:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  },
];

test('computes accurate dashboard metrics and category/payment breakdowns', () => {
  const metrics = computeDashboardMetrics(
    sampleTransactions,
    categories,
    sampleBudgets,
    'monthly',
    now,
  );
  expect(metrics.totalIncome).toBe(4000);
  expect(metrics.totalExpenses).toBe(200);
  expect(metrics.netCashFlow).toBe(3800);
  expect(metrics.remainingMonthlyBudget).toBe(800);
  expect(metrics.monthlyBudgetUtilisation).toBe(20);

  const catBreak = computeCategoryBreakdown(
    sampleTransactions.filter(t => t.occurredAtIso.startsWith('2026-12')),
    categories,
    'expense',
  );
  expect(catBreak[0].categoryId).toBe('cat_exp_food');
  expect(catBreak[0].percentage).toBe(75);

  const pmBreak = computePaymentMethodBreakdown(
    sampleTransactions.filter(t => t.occurredAtIso.startsWith('2026-12')),
    paymentMethods,
    'expense',
  );
  expect(pmBreak).toHaveLength(2);
});

test('queries transactions by search text, type, and amount sort', () => {
  const filtered = queryTransactions(
    sampleTransactions,
    {
      searchQuery: 'whole',
      type: 'expense',
      categoryId: null,
      paymentMethodId: null,
      dateFromIso: null,
      dateToIso: null,
      sortBy: 'amount',
      sortDirection: 'desc',
    },
    catMap,
    pmMap,
  );
  expect(filtered).toHaveLength(1);
  expect(filtered[0].id).toBe('t2');
});

test('evaluates budget utilisation, smart insights, time series, and alerts', () => {
  const statuses = computeBudgetStatuses(
    sampleBudgets,
    sampleTransactions,
    categories,
    now,
  );
  const foodBudget = statuses.find(s => s.budget.id === 'b2');
  expect(foodBudget?.spent).toBe(150);
  expect(foodBudget?.isNearLimit).toBe(true);

  const alerts = buildNotificationAlerts(
    sampleBudgets,
    sampleTransactions,
    categories,
    [],
    [],
    'USD',
    { budgetAlertsEnabled: true, recurringRemindersEnabled: true, now },
  );
  expect(alerts.some(a => a.relatedId === 'b2')).toBe(true);

  const insights = generateSmartInsights(
    sampleTransactions,
    categories,
    'USD',
    now,
  );
  expect(insights.some(i => i.id === 'top_category')).toBe(true);
  expect(insights.some(i => i.id === 'savings_rate')).toBe(true);

  const series = buildTimeSeries(sampleTransactions, 'monthly_12', now);
  expect(series).toHaveLength(12);
});
