import type {
  Category,
  PaymentMethod,
  UserPreferences,
} from '../types/finance.types';

const SEED_TIME = '2026-01-01T00:00:00.000Z';

export const DEFAULT_PREFERENCES: UserPreferences = {
  currency: 'INR',
  onboardingCompleted: false,
  betaDisclaimerAcceptedAtUtc: null,
  notificationsEnabled: true,
  budgetAlertsEnabled: true,
  recurringRemindersEnabled: true,
  schemaVersion: 2,
};

export function createDefaultCategories(): Category[] {
  const expenses: Array<
    Pick<Category, 'id' | 'name' | 'icon' | 'color' | 'sortOrder'>
  > = [
    {
      id: 'cat_exp_food',
      name: 'Food & Dining',
      icon: 'food',
      color: '#F97316',
      sortOrder: 1,
    },
    {
      id: 'cat_exp_transport',
      name: 'Transport',
      icon: 'transport',
      color: '#2563EB',
      sortOrder: 2,
    },
    {
      id: 'cat_exp_shopping',
      name: 'Shopping',
      icon: 'shopping',
      color: '#EC4899',
      sortOrder: 3,
    },
    {
      id: 'cat_exp_housing',
      name: 'Housing & Rent',
      icon: 'home',
      color: '#8B5CF6',
      sortOrder: 4,
    },
    {
      id: 'cat_exp_bills',
      name: 'Bills & Utilities',
      icon: 'bills',
      color: '#EAB308',
      sortOrder: 5,
    },
    {
      id: 'cat_exp_health',
      name: 'Health',
      icon: 'health',
      color: '#EF4444',
      sortOrder: 6,
    },
    {
      id: 'cat_exp_entertainment',
      name: 'Entertainment',
      icon: 'entertainment',
      color: '#06B6D4',
      sortOrder: 7,
    },
    {
      id: 'cat_exp_travel',
      name: 'Travel',
      icon: 'travel',
      color: '#0EA5E9',
      sortOrder: 8,
    },
    {
      id: 'cat_exp_education',
      name: 'Education',
      icon: 'education',
      color: '#6366F1',
      sortOrder: 9,
    },
    {
      id: 'cat_exp_other',
      name: 'Other Expense',
      icon: 'tag',
      color: '#64748B',
      sortOrder: 10,
    },
  ];

  const incomes: Array<
    Pick<Category, 'id' | 'name' | 'icon' | 'color' | 'sortOrder'>
  > = [
    {
      id: 'cat_inc_salary',
      name: 'Salary',
      icon: 'salary',
      color: '#059669',
      sortOrder: 1,
    },
    {
      id: 'cat_inc_freelance',
      name: 'Freelance',
      icon: 'freelance',
      color: '#0D9488',
      sortOrder: 2,
    },
    {
      id: 'cat_inc_business',
      name: 'Business',
      icon: 'bank',
      color: '#2563EB',
      sortOrder: 3,
    },
    {
      id: 'cat_inc_investment',
      name: 'Investments',
      icon: 'investment',
      color: '#7C3AED',
      sortOrder: 4,
    },
    {
      id: 'cat_inc_gifts',
      name: 'Gifts & Bonus',
      icon: 'gift',
      color: '#D97706',
      sortOrder: 5,
    },
    {
      id: 'cat_inc_other',
      name: 'Other Income',
      icon: 'wallet',
      color: '#10B981',
      sortOrder: 6,
    },
  ];

  return [
    ...expenses.map(item => ({
      ...item,
      type: 'expense' as const,
      isSystem: true,
      createdAtUtc: SEED_TIME,
      updatedAtUtc: SEED_TIME,
      deletedAtUtc: null,
      syncStatus: 'local' as const,
    })),
    ...incomes.map(item => ({
      ...item,
      type: 'income' as const,
      isSystem: true,
      createdAtUtc: SEED_TIME,
      updatedAtUtc: SEED_TIME,
      deletedAtUtc: null,
      syncStatus: 'local' as const,
    })),
  ];
}

export function createDefaultPaymentMethods(): PaymentMethod[] {
  const methods: Array<
    Pick<PaymentMethod, 'id' | 'name' | 'kind' | 'icon' | 'color'>
  > = [
    {
      id: 'pm_upi',
      name: 'UPI / Instant',
      kind: 'upi',
      icon: 'wallet',
      color: '#059669',
    },
    {
      id: 'pm_debit',
      name: 'Debit Card',
      kind: 'debit_card',
      icon: 'card',
      color: '#2563EB',
    },
    {
      id: 'pm_credit',
      name: 'Credit Card',
      kind: 'credit_card',
      icon: 'card',
      color: '#7C3AED',
    },
    {
      id: 'pm_cash',
      name: 'Cash',
      kind: 'cash',
      icon: 'cash',
      color: '#D97706',
    },
    {
      id: 'pm_bank',
      name: 'Bank Transfer',
      kind: 'bank_transfer',
      icon: 'bank',
      color: '#0D9488',
    },
  ];

  return methods.map(item => ({
    ...item,
    isSystem: true,
    createdAtUtc: SEED_TIME,
    updatedAtUtc: SEED_TIME,
    deletedAtUtc: null,
    syncStatus: 'local',
  }));
}
