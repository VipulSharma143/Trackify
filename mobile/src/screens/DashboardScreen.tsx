import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChartContainer } from '../components/charts/ChartContainer';
import {
  ChartDetailSheet,
  type ChartDrilldownPayload,
} from '../components/charts/ChartDetailSheet';
import { InteractiveBarChart } from '../components/charts/InteractiveBarChart';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppIcon, type AppIconName } from '../components/common/AppIcon';
import { DashboardCustomizerSheet } from '../components/common/DashboardCustomizerSheet';
import {
  DotMatrixDivider,
  DotMatrixProgress,
  StatusDot,
} from '../components/common/DotMatrix';
import { EmptyState } from '../components/common/EmptyState';
import { SummaryCard } from '../components/common/SummaryCard';
import { TrackifyLogo } from '../components/common/TrackifyLogo';
import { TransactionItem } from '../components/finance/TransactionItem';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { useToast } from '../context/ToastContext';
import {
  buildTimeSeries,
  computeDashboardMetrics,
  filterTransactionsByRange,
  getPeriodBounds,
  shiftAnchorDate,
} from '../services/financeCalculations';
import {
  getGoalProgress,
  getHabitStats,
  getTasksSummary,
  toDateKey,
} from '../services/lifeCalculations';
import { DEFAULT_DASHBOARD_WIDGETS } from '../storage/seedDefaults';
import { useTheme } from '../theme/ThemeContext';
import type { TimeframeView, TransactionType } from '../types/finance.types';
import type { DashboardWidgetId } from '../types/life.types';
import { formatCurrency, formatShortDate } from '../utils/format';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../utils/haptics';

type DashboardScreenProps = {
  onOpenAddTransaction: (initialType?: TransactionType) => void;
  onOpenTransactionDetail: (transactionId: string) => void;
  onNavigateTab: (tab: 'Transactions' | 'Analytics' | 'Budgets') => void;
  onOpenReminders: () => void;
  onOpenSettings: () => void;
  onOpenTasks: () => void;
  onOpenHabits: () => void;
  onOpenCalendar: () => void;
  onOpenNotes: () => void;
  onOpenGoals: () => void;
  onOpenGlobalSearch: () => void;
  onOpenUpdates: () => void;
};

const TIMEFRAMES: ReadonlyArray<{ id: TimeframeView; label: string }> = [
  { id: 'daily', label: 'DAY' },
  { id: 'weekly', label: 'WEEK' },
  { id: 'monthly', label: 'MONTH' },
  { id: 'yearly', label: 'YEAR' },
];

export function DashboardScreen({
  onOpenAddTransaction,
  onOpenTransactionDetail,
  onNavigateTab,
  onOpenReminders,
  onOpenSettings,
  onOpenTasks,
  onOpenHabits,
  onOpenCalendar,
  onOpenNotes,
  onOpenGoals,
  onOpenGlobalSearch,
  onOpenUpdates,
}: DashboardScreenProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    transactions,
    categories,
    budgets,
    categoryMap,
    paymentMethodMap,
    alerts,
    updatePreferences,
  } = useFinance();
  const {
    tasks,
    habits,
    habitLogs,
    events,
    goals,
    otaState,
    toggleTaskStatus,
    toggleHabitDate,
  } = useLife();
  const { showToast } = useToast();

  const [timeframe, setTimeframe] = useState<TimeframeView>('monthly');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [drilldown, setDrilldown] = useState<ChartDrilldownPayload | null>(
    null,
  );
  const [customizerOpen, setCustomizerOpen] = useState(false);

  const period = useMemo(
    () => getPeriodBounds(timeframe, anchorDate),
    [timeframe, anchorDate],
  );

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(
        transactions,
        categories,
        budgets,
        timeframe,
        anchorDate,
      ),
    [transactions, categories, budgets, timeframe, anchorDate],
  );

  const periodTransactions = useMemo(
    () => filterTransactionsByRange(transactions, period.start, period.end),
    [transactions, period.start, period.end],
  );

  const periodExpenseTxs = useMemo(
    () => periodTransactions.filter(t => t.type === 'expense'),
    [periodTransactions],
  );

  const periodIncomeTxs = useMemo(
    () => periodTransactions.filter(t => t.type === 'income'),
    [periodTransactions],
  );

  const trendMode = useMemo(() => {
    switch (timeframe) {
      case 'daily':
        return 'daily_7' as const;
      case 'weekly':
        return 'weekly_8' as const;
      case 'monthly':
        return 'monthly_12' as const;
      case 'yearly':
        return 'yearly_5' as const;
    }
  }, [timeframe]);

  const trendSeries = useMemo(
    () => buildTimeSeries(transactions, trendMode, anchorDate),
    [transactions, trendMode, anchorDate],
  );

  const tasksSummary = useMemo(() => getTasksSummary(tasks), [tasks]);
  const todayKey = toDateKey(new Date());

  const habitSummaries = useMemo(
    () =>
      habits
        .filter(h => !h.isArchived)
        .map(h => ({ habit: h, stats: getHabitStats(h, habitLogs) })),
    [habitLogs, habits],
  );
  const habitsDoneToday = habitSummaries.filter(
    h => h.stats.todayCompleted,
  ).length;

  const upcomingEvents = useMemo(
    () =>
      events
        .filter(e => toDateKey(e.dateIso) >= todayKey)
        .sort((a, b) => a.dateIso.localeCompare(b.dateIso))
        .slice(0, 4),
    [events, todayKey],
  );

  const openBreakdown = (
    title: string,
    subtitle: string,
    amount: number,
    txs: typeof periodTransactions,
    percentage?: number,
  ): void => {
    setDrilldown({
      title,
      subtitle,
      amount,
      percentage,
      transactions: txs,
    });
  };

  const widgetOrder = useMemo(() => {
    const raw =
      preferences.dashboardWidgets?.length > 0
        ? preferences.dashboardWidgets
        : DEFAULT_DASHBOARD_WIDGETS;
    return [...raw].sort((a, b) => a.order - b.order);
  }, [preferences.dashboardWidgets]);

  const totalAlertsCount =
    alerts.length +
    tasksSummary.overdueCount +
    (otaState.status === 'available' || otaState.status === 'ready' ? 1 : 0);

  const quickModuleButtons: Array<{
    label: string;
    icon: AppIconName;
    onPress: () => void;
    badge?: string;
  }> = [
    {
      label: 'Tasks',
      icon: 'tasks',
      onPress: onOpenTasks,
      badge:
        tasksSummary.pendingCount > 0
          ? String(tasksSummary.pendingCount)
          : undefined,
    },
    {
      label: 'Habits',
      icon: 'habits',
      onPress: onOpenHabits,
      badge:
        habits.length > 0 ? `${habitsDoneToday}/${habits.length}` : undefined,
    },
    { label: 'Calendar', icon: 'calendar', onPress: onOpenCalendar },
    { label: 'Notes', icon: 'notes', onPress: onOpenNotes },
    {
      label: 'Goals',
      icon: 'goals',
      onPress: onOpenGoals,
      badge: goals.length > 0 ? String(goals.length) : undefined,
    },
  ];

  const renderWidget = (id: DashboardWidgetId): React.JSX.Element | null => {
    switch (id) {
      case 'todayOverview':
        return (
          <AppCard
            key="todayOverview"
            title="TODAY'S OVERVIEW"
            subtitle={formatShortDate(new Date().toISOString())}
          >
            <View style={styles.overviewRow}>
              <Pressable onPress={onOpenTasks} style={styles.overviewCell}>
                <Text style={[typography.amountRow, { color: colors.text }]}>
                  {tasksSummary.pendingCount}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  Tasks Left
                </Text>
              </Pressable>
              <Pressable onPress={onOpenHabits} style={styles.overviewCell}>
                <Text style={[typography.amountRow, { color: colors.income }]}>
                  {habitsDoneToday}/{habitSummaries.length}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  Habits
                </Text>
              </Pressable>
              <Pressable onPress={onOpenCalendar} style={styles.overviewCell}>
                <Text style={[typography.amountRow, { color: colors.info }]}>
                  {upcomingEvents.length}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  Upcoming
                </Text>
              </Pressable>
              <View style={styles.overviewCell}>
                <Text style={[typography.amountRow, { color: colors.primary }]}>
                  {formatCurrency(metrics.todaySpending, preferences.currency)}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  Spent Today
                </Text>
              </View>
            </View>
          </AppCard>
        );

      case 'balanceSummary':
        return (
          <View key="balanceSummary">
            <View
              style={[
                styles.segmented,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                  padding: 4,
                  marginBottom: spacing.sm + 4,
                },
              ]}
            >
              {TIMEFRAMES.map(item => {
                const active = item.id === timeframe;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setTimeframe(item.id)}
                    style={[
                      styles.segmentItem,
                      {
                        borderRadius: radius.pill,
                        backgroundColor: active ? colors.text : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.micro,
                        {
                          color: active ? colors.textInverse : colors.textMuted,
                          fontWeight: active ? '700' : '600',
                          letterSpacing: 1,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                openBreakdown(
                  'Total Spent',
                  `${periodExpenseTxs.length} expense${
                    periodExpenseTxs.length === 1 ? '' : 's'
                  } · ${period.label}`,
                  metrics.totalExpenses,
                  periodExpenseTxs,
                )
              }
              style={({ pressed }) => [
                styles.heroCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.xl,
                  padding: spacing.lg,
                  marginBottom: spacing.sm + 4,
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
            >
              <View style={styles.heroTop}>
                <View style={styles.heroTitleGroup}>
                  <StatusDot color={colors.primary} size={8} />
                  <Text
                    style={[
                      typography.label,
                      { color: colors.textMuted, marginLeft: 8 },
                    ]}
                  >
                    TOTAL SPENT · {period.label}
                  </Text>
                </View>
                <View style={styles.periodNav}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous period"
                    onPress={() =>
                      setAnchorDate(prev =>
                        shiftAnchorDate(timeframe, prev, -1),
                      )
                    }
                    style={[
                      styles.miniArrow,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderRadius: radius.pill,
                      },
                    ]}
                  >
                    <AppIcon name="arrow-left" size={13} color={colors.text} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next period"
                    onPress={() =>
                      setAnchorDate(prev => shiftAnchorDate(timeframe, prev, 1))
                    }
                    style={[
                      styles.miniArrow,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderRadius: radius.pill,
                      },
                    ]}
                  >
                    <AppIcon name="arrow-right" size={13} color={colors.text} />
                  </Pressable>
                </View>
              </View>

              <Text
                style={[
                  typography.amountHero,
                  { color: colors.text, marginTop: spacing.sm },
                ]}
              >
                {formatCurrency(metrics.totalExpenses, preferences.currency)}
              </Text>

              <Text
                style={[
                  typography.micro,
                  {
                    color: colors.textMuted,
                    marginTop: 4,
                    marginBottom: spacing.md,
                  },
                ]}
              >
                {periodExpenseTxs.length} EXPENSE
                {periodExpenseTxs.length === 1 ? '' : 'S'} RECORDED
                {metrics.monthlyBudgetUtilisation !== null
                  ? ` · ${metrics.monthlyBudgetUtilisation}% OF MONTHLY LIMIT`
                  : ''}
              </Text>

              {metrics.monthlyBudgetUtilisation !== null ? (
                <View style={{ marginBottom: spacing.md }}>
                  <DotMatrixProgress
                    percent={metrics.monthlyBudgetUtilisation}
                    activeColor={
                      metrics.monthlyBudgetUtilisation > 100
                        ? colors.danger
                        : colors.primary
                    }
                  />
                </View>
              ) : (
                <DotMatrixDivider />
              )}

              <View style={styles.quickActions}>
                <View style={styles.quickBtn}>
                  <AppButton
                    title="ADD EXPENSE"
                    icon="minus"
                    size="sm"
                    onPress={() => onOpenAddTransaction('expense')}
                    fullWidth
                  />
                </View>
                <View style={styles.quickBtn}>
                  <AppButton
                    title="ADD INCOME"
                    icon="plus"
                    variant="secondary"
                    size="sm"
                    onPress={() => onOpenAddTransaction('income')}
                    fullWidth
                  />
                </View>
              </View>
            </Pressable>

            <View style={[styles.gridRow, { marginBottom: spacing.sm + 4 }]}>
              <SummaryCard
                title="INCOME"
                value={formatCurrency(
                  metrics.totalIncome,
                  preferences.currency,
                )}
                subtitle={`${periodIncomeTxs.length} INFLOW${
                  periodIncomeTxs.length === 1 ? '' : 'S'
                }`}
                icon="arrow-down"
                accentColor={colors.income}
                onPress={() =>
                  openBreakdown(
                    'Income Received',
                    period.label,
                    metrics.totalIncome,
                    periodIncomeTxs,
                  )
                }
              />
              <SummaryCard
                title={
                  metrics.remainingMonthlyBudget !== null
                    ? 'BUDGET LEFT'
                    : 'NET BALANCE'
                }
                value={
                  metrics.remainingMonthlyBudget !== null
                    ? formatCurrency(
                        Math.max(0, metrics.remainingMonthlyBudget),
                        preferences.currency,
                      )
                    : formatCurrency(metrics.netCashFlow, preferences.currency)
                }
                subtitle={
                  metrics.remainingMonthlyBudget !== null
                    ? metrics.remainingMonthlyBudget < 0
                      ? `OVER BY ${formatCurrency(
                          Math.abs(metrics.remainingMonthlyBudget),
                          preferences.currency,
                        )}`
                      : 'MONTHLY CAP'
                    : metrics.totalIncome > 0
                    ? 'INCOME - SPENT'
                    : 'ADD INCOME OR BUDGET'
                }
                icon="budgets"
                accentColor={
                  metrics.remainingMonthlyBudget !== null &&
                  metrics.remainingMonthlyBudget < 0
                    ? colors.danger
                    : colors.income
                }
                onPress={() => onNavigateTab('Budgets')}
              />
            </View>
          </View>
        );

      case 'quickActions':
        return (
          <View
            key="quickActions"
            style={[styles.moduleStrip, { marginBottom: spacing.sm + 4 }]}
          >
            {quickModuleButtons.map(btn => (
              <Pressable
                key={btn.label}
                accessibilityRole="button"
                onPress={btn.onPress}
                style={({ pressed }) => [
                  styles.modulePill,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <AppIcon name={btn.icon} size={16} color={colors.primary} />
                <Text style={[typography.micro, { color: colors.text }]}>
                  {btn.label}
                </Text>
                {btn.badge ? (
                  <Text
                    style={[
                      typography.micro,
                      { color: colors.primary, fontSize: 10 },
                    ]}
                  >
                    {btn.badge}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        );

      case 'weeklyChart':
        return (
          <AppCard
            key="weeklyChart"
            title="MONTHLY OVERVIEW"
            subtitle={`Spent ${formatCurrency(
              metrics.monthSpending,
              preferences.currency,
            )} · Income ${formatCurrency(
              metrics.monthIncome,
              preferences.currency,
            )}`}
            rightSlot={
              <Pressable onPress={() => onNavigateTab('Analytics')}>
                <Text style={[typography.label, { color: colors.primary }]}>
                  CHARTS →
                </Text>
              </Pressable>
            }
          >
            <ChartContainer
              title="SPENDING PULSE"
              subtitle="Tap any bar to inspect entries"
              onExpand={() => onNavigateTab('Analytics')}
              legend={[
                { label: 'Spent', color: colors.primary },
                { label: 'Income', color: colors.income },
              ]}
            >
              <InteractiveBarChart
                data={trendSeries.map(pt => ({
                  key: pt.key,
                  label: pt.label,
                  primaryValue: pt.expense,
                  secondaryValue: pt.income,
                  color: colors.primary,
                  secondaryColor: colors.income,
                }))}
                currency={preferences.currency}
                primaryLabel="Spent"
                secondaryLabel="Income"
                onSelectBar={bar => {
                  const point = trendSeries.find(p => p.key === bar.key);
                  if (!point) return;
                  openBreakdown(
                    `Activity · ${point.label}`,
                    `${point.transactions.length} transactions`,
                    point.expense,
                    point.transactions,
                  );
                }}
              />
            </ChartContainer>
          </AppCard>
        );

      case 'budgetProgress':
        return (
          <AppCard
            key="budgetProgress"
            title="TOP CATEGORIES"
            subtitle={period.label}
            rightSlot={
              <Pressable onPress={() => onNavigateTab('Analytics')}>
                <Text style={[typography.label, { color: colors.primary }]}>
                  ALL →
                </Text>
              </Pressable>
            }
          >
            {metrics.topCategories.length === 0 ? (
              <EmptyState
                icon="tag"
                title="No expenses yet"
                description="Add an expense to track category shares with dot-matrix gauges."
                actionLabel="ADD EXPENSE"
                onAction={() => onOpenAddTransaction('expense')}
              />
            ) : (
              metrics.topCategories.map(cat => (
                <Pressable
                  key={cat.categoryId}
                  accessibilityRole="button"
                  onPress={() =>
                    openBreakdown(
                      cat.categoryName,
                      `${cat.transactionCount} expense${
                        cat.transactionCount === 1 ? '' : 's'
                      } · ${period.label}`,
                      cat.amount,
                      cat.transactions,
                      cat.percentage,
                    )
                  }
                  style={({ pressed }) => [
                    styles.catRow,
                    {
                      borderBottomColor: colors.border,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <View style={styles.catTop}>
                    <View style={styles.catLeft}>
                      <View
                        style={[
                          styles.catIcon,
                          {
                            backgroundColor: colors.surfaceMuted,
                            borderColor: colors.border,
                            borderRadius: radius.pill,
                          },
                        ]}
                      >
                        <AppIcon
                          name={cat.icon}
                          size={14}
                          color={colors.text}
                        />
                      </View>
                      <Text
                        style={[typography.bodyStrong, { color: colors.text }]}
                      >
                        {cat.categoryName}
                      </Text>
                    </View>
                    <View style={styles.catRight}>
                      <Text
                        style={[typography.amountRow, { color: colors.text }]}
                      >
                        {formatCurrency(cat.amount, preferences.currency)}
                      </Text>
                      <Text
                        style={[
                          typography.micro,
                          { color: colors.textMuted, marginLeft: 8 },
                        ]}
                      >
                        {cat.percentage}%
                      </Text>
                    </View>
                  </View>
                  <DotMatrixProgress
                    percent={cat.percentage}
                    dots={20}
                    size={5}
                    activeColor={colors.primary}
                  />
                </Pressable>
              ))
            )}
          </AppCard>
        );

      case 'pendingTasks':
        return (
          <AppCard
            key="pendingTasks"
            title="PENDING TASKS"
            subtitle={`${tasksSummary.pendingCount} active · ${tasksSummary.overdueCount} overdue`}
            rightSlot={
              <Pressable onPress={onOpenTasks}>
                <Text style={[typography.label, { color: colors.primary }]}>
                  MANAGE →
                </Text>
              </Pressable>
            }
          >
            {tasksSummary.orderedPending.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                All caught up — tap MANAGE to add new tasks or recurring
                checklists.
              </Text>
            ) : (
              tasksSummary.orderedPending.slice(0, 4).map(task => (
                <Pressable
                  key={task.id}
                  onPress={() => {
                    triggerSelectionHaptic();
                    toggleTaskStatus(task.id);
                    showToast({
                      message: `Completed "${task.title}"`,
                      kind: 'success',
                    });
                  }}
                  style={[
                    styles.miniListRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <AppIcon name="tasks" size={16} color={colors.primary} />
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.body,
                      { color: colors.text, flex: 1, marginLeft: 10 },
                    ]}
                  >
                    {task.title}
                  </Text>
                  <Text style={[typography.micro, { color: colors.textMuted }]}>
                    {task.dueAtIso
                      ? formatShortDate(task.dueAtIso)
                      : task.priority}
                  </Text>
                </Pressable>
              ))
            )}
          </AppCard>
        );

      case 'habitProgress':
        return (
          <AppCard
            key="habitProgress"
            title="DAILY HABITS"
            subtitle={`${habitsDoneToday}/${habitSummaries.length} completed today`}
            rightSlot={
              <Pressable onPress={onOpenHabits}>
                <Text style={[typography.label, { color: colors.primary }]}>
                  HABITS →
                </Text>
              </Pressable>
            }
          >
            {habitSummaries.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                No habits configured yet — track streaks & consistency daily.
              </Text>
            ) : (
              habitSummaries.slice(0, 4).map(({ habit, stats }) => (
                <Pressable
                  key={habit.id}
                  onPress={() => {
                    triggerSuccessHaptic();
                    toggleHabitDate(habit.id, todayKey);
                  }}
                  style={[
                    styles.miniListRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.habitDot,
                      {
                        backgroundColor: stats.todayCompleted
                          ? habit.color
                          : colors.surfaceMuted,
                        borderColor: habit.color,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      typography.bodyStrong,
                      { color: colors.text, flex: 1, marginLeft: 10 },
                    ]}
                  >
                    {habit.title}
                  </Text>
                  <Text style={[typography.micro, { color: colors.textMuted }]}>
                    {stats.todayCompleted
                      ? `Done • ${stats.currentStreak}d streak`
                      : `Tap to log • ${stats.currentStreak}d`}
                  </Text>
                </Pressable>
              ))
            )}
          </AppCard>
        );

      case 'upcomingEvents':
        return (
          <AppCard
            key="upcomingEvents"
            title="UPCOMING EVENTS"
            subtitle={`${upcomingEvents.length} scheduled`}
            rightSlot={
              <Pressable onPress={onOpenCalendar}>
                <Text style={[typography.label, { color: colors.primary }]}>
                  CALENDAR →
                </Text>
              </Pressable>
            }
          >
            {upcomingEvents.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                No upcoming events — schedule dates & milestones in Calendar.
              </Text>
            ) : (
              upcomingEvents.map(ev => (
                <Pressable
                  key={ev.id}
                  onPress={onOpenCalendar}
                  style={[
                    styles.miniListRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <StatusDot color={ev.color} size={8} />
                  <Text
                    style={[
                      typography.body,
                      { color: colors.text, flex: 1, marginLeft: 10 },
                    ]}
                  >
                    {ev.title}
                  </Text>
                  <Text style={[typography.micro, { color: colors.textMuted }]}>
                    {formatShortDate(ev.dateIso)}
                  </Text>
                </Pressable>
              ))
            )}
          </AppCard>
        );

      case 'savingsGoals':
        return (
          <AppCard
            key="savingsGoals"
            title="GOALS"
            subtitle={`${goals.length} active goal(s)`}
            rightSlot={
              <Pressable onPress={onOpenGoals}>
                <Text style={[typography.label, { color: colors.primary }]}>
                  GOALS →
                </Text>
              </Pressable>
            }
          >
            {goals.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Create savings or personal goals to monitor targets.
              </Text>
            ) : (
              goals.slice(0, 3).map(g => {
                const prog = getGoalProgress(g);
                return (
                  <Pressable
                    key={g.id}
                    onPress={onOpenGoals}
                    style={{ marginBottom: spacing.sm }}
                  >
                    <View style={styles.catTop}>
                      <Text
                        style={[typography.bodyStrong, { color: colors.text }]}
                      >
                        {g.title}
                      </Text>
                      <Text
                        style={[typography.micro, { color: colors.textMuted }]}
                      >
                        {prog.percent}%
                      </Text>
                    </View>
                    <DotMatrixProgress
                      percent={prog.percent}
                      dots={18}
                      size={5}
                      activeColor={g.color}
                    />
                  </Pressable>
                );
              })
            )}
          </AppCard>
        );

      case 'recentTransactions':
        return (
          <AppCard
            key="recentTransactions"
            title="RECENT ACTIVITY"
            subtitle="Tap any row to edit or duplicate"
            rightSlot={
              <Pressable onPress={() => onNavigateTab('Transactions')}>
                <Text style={[typography.label, { color: colors.primary }]}>
                  LOG →
                </Text>
              </Pressable>
            }
          >
            {metrics.recentTransactions.length === 0 ? (
              <EmptyState
                icon="transactions"
                title="Ledger ready"
                description="Record your first expense or income. Everything stays offline on your device."
                actionLabel="ADD ENTRY"
                onAction={() => onOpenAddTransaction('expense')}
              />
            ) : (
              metrics.recentTransactions.map(tx => (
                <TransactionItem
                  key={tx.id}
                  transaction={tx}
                  category={categoryMap.get(tx.categoryId)}
                  paymentMethod={paymentMethodMap.get(tx.paymentMethodId)}
                  currency={preferences.currency}
                  onPress={() => onOpenTransactionDetail(tx.id)}
                />
              ))
            )}
          </AppCard>
        );
    }
  };

  return (
    <ScreenContainer bottomPadding={20}>
      {/* Top Minimal Brand Bar */}
      <View style={[styles.topHeader, { marginBottom: spacing.md }]}>
        <TrackifyLogo
          size={34}
          showWordmark
          showBetaBadge
          tagline="PERSONAL WORKSPACE"
        />
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Global Search"
            onPress={onOpenGlobalSearch}
            style={[
              styles.iconCircleBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="search" size={15} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Customize Dashboard Widgets"
            onPress={() => setCustomizerOpen(true)}
            style={[
              styles.iconCircleBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="sliders" size={15} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Alerts (${totalAlertsCount})`}
            onPress={onOpenReminders}
            style={[
              styles.iconCircleBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="bell" size={15} color={colors.text} />
            {totalAlertsCount > 0 ? (
              <View
                style={[styles.bellDot, { backgroundColor: colors.primary }]}
              />
            ) : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={onOpenSettings}
            style={[
              styles.iconCircleBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="settings" size={15} color={colors.text} />
          </Pressable>
        </View>
      </View>

      {/* App Update Available Banner */}
      {otaState.availableManifest &&
      (otaState.status === 'available' ||
        otaState.status === 'downloading' ||
        otaState.status === 'ready') ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open App Updates for version ${otaState.availableManifest.otaVersion}`}
          onPress={onOpenUpdates}
          style={[
            styles.updateBanner,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.primary,
              borderRadius: radius.lg,
              padding: spacing.sm + 4,
              marginBottom: spacing.sm + 4,
            },
          ]}
        >
          <View
            style={[
              styles.updateIconWrap,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radius.md,
              },
            ]}
          >
            <AppIcon name="cloud-download" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.sm + 2 }}>
            <View style={styles.updateTitleRow}>
              <Text style={[typography.label, { color: colors.text }]}>
                {otaState.status === 'ready'
                  ? 'Update Ready to Apply'
                  : otaState.status === 'downloading'
                  ? `Downloading v${otaState.availableManifest.otaVersion}`
                  : `New Update Available · v${otaState.availableManifest.otaVersion}`}
              </Text>
            </View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {otaState.status === 'ready'
                ? 'Tap to open App Updates and restart Avora.'
                : otaState.status === 'downloading'
                ? `${Math.round(
                    otaState.downloadProgress * 100,
                  )}% downloaded — tap to view progress.`
                : otaState.availableManifest.updateKind === 'apk'
                ? 'Tap to open App Updates and download the new APK.'
                : 'Tap to review changelog and install inside App Updates.'}
            </Text>
          </View>
          <AppIcon name="chevron-right" size={16} color={colors.primary} />
        </Pressable>
      ) : null}

      {/* Alert Pill */}
      {alerts.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={onOpenReminders}
          style={[
            styles.alertStrip,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary,
              borderRadius: radius.md,
              padding: spacing.sm + 4,
              marginBottom: spacing.sm + 4,
            },
          ]}
        >
          <StatusDot color={colors.primary} size={8} />
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <Text style={[typography.label, { color: colors.text }]}>
              {alerts[0].title}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {alerts[0].message}
            </Text>
          </View>
          <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
        </Pressable>
      ) : null}

      {widgetOrder.map(w => (w.visible ? renderWidget(w.id) : null))}

      <DashboardCustomizerSheet
        visible={customizerOpen}
        widgets={widgetOrder}
        onClose={() => setCustomizerOpen(false)}
        onSave={next => {
          updatePreferences({ dashboardWidgets: next }).catch(() => undefined);
        }}
      />

      <ChartDetailSheet
        payload={drilldown}
        currency={preferences.currency}
        categoryMap={categoryMap}
        paymentMethodMap={paymentMethodMap}
        onClose={() => setDrilldown(null)}
        onPressTransaction={onOpenTransactionDetail}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconCircleBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  alertStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  updateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.25,
  },
  updateIconWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  overviewCell: {
    flex: 1,
    alignItems: 'center',
  },
  moduleStrip: {
    flexDirection: 'row',
    gap: 6,
  },
  modulePill: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderWidth: 1,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  periodNav: {
    flexDirection: 'row',
    gap: 6,
  },
  miniArrow: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 10,
  },
  quickBtn: {
    flex: 1,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  catRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  catTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catIcon: {
    width: 28,
    height: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  miniListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  habitDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
});
