import type { BaseRecord } from './finance.types';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'completed';
export type TaskRecurring = 'none' | 'daily' | 'weekly' | 'monthly';

export type TaskItem = BaseRecord & {
  title: string;
  notes: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: string;
  dueAtIso: string | null;
  reminderAtIso: string | null;
  recurring: TaskRecurring;
  completedAtUtc: string | null;
};

export type HabitFrequency = 'daily' | 'weekly';

export type HabitItem = BaseRecord & {
  title: string;
  description: string;
  category: string;
  color: string;
  frequency: HabitFrequency;
  targetPerPeriod: number;
  reminderTime: string | null; // HH:mm
  isArchived: boolean;
};

export type HabitLog = BaseRecord & {
  habitId: string;
  dateKey: string; // YYYY-MM-DD
  count: number;
  notes: string;
};

export type CalendarEventKind = 'event' | 'important' | 'reminder';

export type CalendarEvent = BaseRecord & {
  title: string;
  notes: string;
  dateIso: string;
  endDateIso: string | null;
  allDay: boolean;
  kind: CalendarEventKind;
  category: string;
  reminderAtIso: string | null;
  color: string;
};

export type NoteItem = BaseRecord & {
  title: string;
  content: string;
  category: string;
  tags: string[];
  isPinned: boolean;
  color: string;
};

export type GoalKind = 'savings' | 'personal';

export type GoalItem = BaseRecord & {
  title: string;
  description: string;
  kind: GoalKind;
  targetAmount: number;
  currentAmount: number;
  unitLabel: string;
  deadlineIso: string | null;
  color: string;
  isCompleted: boolean;
};

export type DashboardWidgetId =
  | 'todayOverview'
  | 'balanceSummary'
  | 'groupsSummary'
  | 'weeklyChart'
  | 'budgetProgress'
  | 'recentTransactions'
  | 'pendingTasks'
  | 'habitProgress'
  | 'upcomingEvents'
  | 'savingsGoals'
  | 'quickActions'
  | 'netWorthSnapshot';

export type WidgetSize = 'compact' | 'standard' | 'expanded';
export type WidgetLayoutStyle = 'card' | 'minimal' | 'accented' | 'grid';

export type WidgetAppearance = {
  size?: WidgetSize;
  layout?: WidgetLayoutStyle;
  backgroundColor?: string;
  gradientEnd?: string;
  accentColor?: string;
  hiddenElements?: string[];
};

export type DashboardWidgetConfig = {
  id: DashboardWidgetId;
  label: string;
  visible: boolean;
  order: number;
  appearance?: WidgetAppearance;
};

export type FirstDayOfWeek = 'monday' | 'sunday';

export type OtaUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'ready'
  | 'up_to_date'
  | 'error';

export type OtaCategorizedNotes = {
  newFeatures?: string[];
  improvements?: string[];
  bugFixes?: string[];
  security?: string[];
  performance?: string[];
};

export type OtaManifest = {
  updateKind: 'ota' | 'apk';
  otaVersion: string;
  nativeAppVersion: string;
  nativeRuntimeVersion: string;
  releasedAtUtc: string;
  bundleUrl: string;
  apkUrl?: string;
  sha256: string;
  releaseNotes: OtaCategorizedNotes;
};

export type OtaState = {
  currentVersion: string;
  nativeRuntimeVersion: string;
  installedOtaVersion: string | null;
  lastCheckedAtUtc: string | null;
  status: OtaUpdateStatus;
  downloadProgress: number;
  availableManifest: OtaManifest | null;
  errorMessage: string | null;
};

export type DeletedRecordEntity =
  | 'transaction'
  | 'task'
  | 'habit'
  | 'event'
  | 'note'
  | 'goal'
  | 'budget';

export type DeletedRecordSummary = {
  id: string;
  entity: DeletedRecordEntity;
  title: string;
  subtitle: string;
  deletedAtUtc: string;
};

export type ConflictStrategy = 'skip_duplicates' | 'import_as_copy';

export type BackupDuplicateReport = {
  totalIncoming: number;
  duplicateCount: number;
  newCount: number;
  countsByTable: Record<
    string,
    { incoming: number; duplicates: number; fresh: number }
  >;
};
