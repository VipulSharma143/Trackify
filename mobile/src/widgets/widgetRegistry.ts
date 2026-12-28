import type {
  DashboardWidgetConfig,
  DashboardWidgetId,
  WidgetAppearance,
  WidgetLayoutStyle,
  WidgetSize,
} from '../types/life.types';

export type WidgetElementSpec = {
  id: string;
  label: string;
};

export type WidgetDefinition = {
  id: DashboardWidgetId;
  label: string;
  description: string;
  supportedSizes: ReadonlyArray<WidgetSize>;
  supportedLayouts: ReadonlyArray<WidgetLayoutStyle>;
  elements: ReadonlyArray<WidgetElementSpec>;
};

/**
 * Extensible widget registry: defines capabilities, layouts, sizes, and
 * toggleable sub-elements for every dashboard widget type.
 */
export const WIDGET_REGISTRY: Record<DashboardWidgetId, WidgetDefinition> = {
  todayOverview: {
    id: 'todayOverview',
    label: "Today's Snapshot",
    description: 'Live spending, tasks left, habits done & upcoming count',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'grid', 'accented', 'minimal'],
    elements: [
      { id: 'subtitle', label: 'Date Subtitle' },
      { id: 'icons', label: 'Tile Icons' },
    ],
  },
  balanceSummary: {
    id: 'balanceSummary',
    label: 'Financial Overview',
    description: 'Period total spent, income, net balance & progress bar',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'accented', 'minimal'],
    elements: [
      { id: 'timeframeTabs', label: 'Timeframe Switcher' },
      { id: 'progressBar', label: 'Budget Progress Gauge' },
      { id: 'quickButtons', label: 'Expense/Income Buttons' },
      { id: 'incomeNetCards', label: 'Income & Net Cards' },
    ],
  },
  netWorthSnapshot: {
    id: 'netWorthSnapshot',
    label: 'Cashflow & Savings Rate',
    description: 'Live savings rate percentage & all-time net cashflow',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'accented', 'minimal'],
    elements: [
      { id: 'subtitle', label: 'Cashflow Summary' },
      { id: 'progressBar', label: 'Savings Rate Gauge' },
    ],
  },
  groupsSummary: {
    id: 'groupsSummary',
    label: 'Groups & Split Bills',
    description: 'Active shared groups, balances & split settlements',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'accented', 'minimal'],
    elements: [
      { id: 'subtitle', label: 'Group Summary' },
      { id: 'badges', label: 'Active Balance Pill' },
    ],
  },
  quickActions: {
    id: 'quickActions',
    label: 'Life Hub Shortcuts',
    description:
      'Quick launchers for Tasks, Habits, Calendar, Notes, Goals & Alerts',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['grid', 'card', 'minimal'],
    elements: [
      { id: 'badges', label: 'Live Count Badges' },
      { id: 'subtitle', label: 'Section Subtitle' },
    ],
  },
  weeklyChart: {
    id: 'weeklyChart',
    label: 'Spending & Income Chart',
    description: 'Interactive trend bar chart backed by live transactions',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'accented', 'minimal'],
    elements: [
      { id: 'subtitle', label: 'Period Subtitle' },
      { id: 'legend', label: 'Chart Legend' },
    ],
  },
  budgetProgress: {
    id: 'budgetProgress',
    label: 'Budget & Insights',
    description: 'Real-time budget pace, alerts & top category breakdown',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'accented', 'minimal'],
    elements: [
      { id: 'progressBar', label: 'Budget Gauge' },
      { id: 'subtitle', label: 'Remaining Summary' },
    ],
  },
  pendingTasks: {
    id: 'pendingTasks',
    label: 'Pending Tasks',
    description: 'Actionable tasks with one-tap completion',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'minimal', 'accented'],
    elements: [
      { id: 'subtitle', label: 'Pending Count' },
      { id: 'dueDates', label: 'Due Dates' },
    ],
  },
  habitProgress: {
    id: 'habitProgress',
    label: 'Daily Habits',
    description: 'Today habit check-ins & live streak counters',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'minimal', 'accented'],
    elements: [
      { id: 'streaks', label: 'Streak Badges' },
      { id: 'subtitle', label: 'Done Counter' },
    ],
  },
  upcomingEvents: {
    id: 'upcomingEvents',
    label: 'Upcoming Events',
    description: 'Chronological agenda from your local calendar',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'minimal', 'accented'],
    elements: [{ id: 'dates', label: 'Event Dates' }],
  },
  savingsGoals: {
    id: 'savingsGoals',
    label: 'Goals Progress',
    description: 'Target progress bars across savings & personal goals',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'accented', 'minimal'],
    elements: [
      { id: 'progressBar', label: 'Progress Bars' },
      { id: 'amounts', label: 'Amount Counters' },
    ],
  },
  recentTransactions: {
    id: 'recentTransactions',
    label: 'Recent Activity',
    description: 'Latest transactions with tap-to-inspect details',
    supportedSizes: ['compact', 'standard', 'expanded'],
    supportedLayouts: ['card', 'minimal'],
    elements: [{ id: 'subtitle', label: 'Count Subtitle' }],
  },
};

export const ALL_WIDGET_IDS = Object.keys(
  WIDGET_REGISTRY,
) as DashboardWidgetId[];

export function isElementVisible(
  appearance: WidgetAppearance | undefined,
  elementId: string,
): boolean {
  return !appearance?.hiddenElements?.includes(elementId);
}

export function normalizeDashboardWidgets(
  raw: DashboardWidgetConfig[] | undefined,
  defaults: DashboardWidgetConfig[],
): DashboardWidgetConfig[] {
  const source = raw && raw.length > 0 ? raw : defaults;
  const knownIds = new Set(ALL_WIDGET_IDS);
  const filtered = source.filter(w => knownIds.has(w.id));
  const presentIds = new Set(filtered.map(w => w.id));

  // Append newly introduced widget types (hidden by default if user already customized).
  const additions: DashboardWidgetConfig[] = ALL_WIDGET_IDS.filter(
    id => !presentIds.has(id),
  ).map((id, idx) => ({
    id,
    label: WIDGET_REGISTRY[id].label,
    visible: id === 'netWorthSnapshot' || id === 'groupsSummary',
    order: filtered.length + idx,
  }));

  return [...filtered, ...additions]
    .sort((a, b) => a.order - b.order)
    .map((w, idx) => ({
      ...w,
      label: WIDGET_REGISTRY[w.id]?.label ?? w.label,
      order: idx,
    }));
}
