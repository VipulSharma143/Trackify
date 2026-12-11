import type { AppIconName } from '../components/common/AppIcon';
import type { DashboardWidgetConfig, FirstDayOfWeek } from './life.types';

export type TransactionType = 'expense' | 'income';

export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'INR'
  | 'CAD'
  | 'AUD'
  | 'JPY';

export type CurrencyInfo = {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
};

export const SUPPORTED_CURRENCIES: ReadonlyArray<CurrencyInfo> = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)', decimals: 2 },
  { code: 'USD', symbol: '$', label: 'US Dollar (USD)', decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)', decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP)', decimals: 2 },
  { code: 'CAD', symbol: 'CA$', label: 'Canadian Dollar (CAD)', decimals: 2 },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (AUD)', decimals: 2 },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (JPY)', decimals: 0 },
];

export type SyncStatus = 'local' | 'pending' | 'synced';

export type BaseRecord = {
  id: string;
  createdAtUtc: string;
  updatedAtUtc: string;
  deletedAtUtc: string | null;
  syncStatus: SyncStatus;
};

export type Category = BaseRecord & {
  name: string;
  type: TransactionType;
  icon: AppIconName;
  color: string;
  isSystem: boolean;
  sortOrder: number;
};

export type PaymentMethodKind =
  | 'cash'
  | 'debit_card'
  | 'credit_card'
  | 'upi'
  | 'bank_transfer'
  | 'wallet'
  | 'other';

export type PaymentMethod = BaseRecord & {
  name: string;
  kind: PaymentMethodKind;
  icon: AppIconName;
  color: string;
  isSystem: boolean;
};

export type Transaction = BaseRecord & {
  type: TransactionType;
  title: string;
  amount: number;
  categoryId: string;
  paymentMethodId: string;
  occurredAtIso: string;
  notes: string;
  merchant: string;
  tags: string[];
  recurringRuleId: string | null;
};

export type BudgetPeriod = 'monthly' | 'weekly';

export type Budget = BaseRecord & {
  name: string;
  categoryId: string | null;
  period: BudgetPeriod;
  amount: number;
  alertThresholdPercent: number;
};

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type RecurringRule = BaseRecord & {
  type: TransactionType;
  title: string;
  amount: number;
  categoryId: string;
  paymentMethodId: string;
  frequency: RecurringFrequency;
  startDateIso: string;
  nextDueDateIso: string;
  merchant: string;
  notes: string;
  tags: string[];
  autoPost: boolean;
  isActive: boolean;
};

export type ReminderItem = {
  id: string;
  title: string;
  amount: number | null;
  dueAtIso: string;
  notes: string;
  isCompleted: boolean;
  linkedRecurringId: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
};

export type UserPreferences = {
  currency: CurrencyCode;
  onboardingCompleted: boolean;
  betaDisclaimerAcceptedAtUtc: string | null;
  notificationsEnabled: boolean;
  budgetAlertsEnabled: boolean;
  recurringRemindersEnabled: boolean;
  firstDayOfWeek: FirstDayOfWeek;
  dashboardWidgets: DashboardWidgetConfig[];
  appLockEnabled: boolean;
  appLockUseDeviceAuth: boolean;
  appLockPinHash: string | null;
  appLockPinSalt: string | null;
  installedOtaVersion: string | null;
  lastBackupAtUtc: string | null;
  schemaVersion: number;
};

export type TimeframeView = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type TransactionSortField = 'date' | 'amount';
export type SortDirection = 'asc' | 'desc';

export type TransactionFilter = {
  searchQuery: string;
  type: TransactionType | 'all';
  categoryId: string | null;
  paymentMethodId: string | null;
  dateFromIso: string | null;
  dateToIso: string | null;
  sortBy: TransactionSortField;
  sortDirection: SortDirection;
};

export type AppNotificationAlert = {
  id: string;
  kind:
    | 'budget'
    | 'recurring'
    | 'reminder'
    | 'task'
    | 'habit'
    | 'event'
    | 'ota';
  severity: 'info' | 'warning' | 'danger';
  title: string;
  message: string;
  createdAtIso: string;
  relatedId?: string;
};
