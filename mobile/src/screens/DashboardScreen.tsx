import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChartContainer } from '../components/charts/ChartContainer';
import {
  ChartDetailSheet,
  type ChartDrilldownPayload,
} from '../components/charts/ChartDetailSheet';
import { InteractiveBarChart } from '../components/charts/InteractiveBarChart';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { CircleIconButton } from '../components/common/AppHeader';
import { AppIcon, type AppIconName } from '../components/common/AppIcon';
import { DashboardCustomizerSheet } from '../components/common/DashboardCustomizerSheet';
import { DepthSurface } from '../components/common/DepthSurface';
import {
  DotMatrixDivider,
  DotMatrixProgress,
  StatusDot,
} from '../components/common/DotMatrix';
import { EmptyState } from '../components/common/EmptyState';
import { SectionHeader } from '../components/common/SectionHeader';
import { SummaryCard } from '../components/common/SummaryCard';
import { TrackifyLogo } from '../components/common/TrackifyLogo';
import { TransactionItem } from '../components/finance/TransactionItem';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { WidgetFrame } from '../components/widgets/WidgetFrame';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { useGroups } from '../context/GroupContext';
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
import { withAlpha } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import type { TimeframeView, TransactionType } from '../types/finance.types';
import type {
  DashboardWidgetConfig,
  DashboardWidgetId,
} from '../types/life.types';
import { formatCurrency, formatShortDate } from '../utils/format';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../utils/haptics';
import {
  isElementVisible,
  normalizeDashboardWidgets,
} from '../widgets/widgetRegistry';

type DashboardScreenProps = {
  onOpenAddTransaction: (initialType?: TransactionType) => void;
  onOpenTransactionDetail: (transactionId: string) => void;
  onNavigateTab: (tab: 'Transactions' | 'Analytics' | 'Budgets') => void;
  onOpenReminders: () => void;
  onOpenSettings: () => void;
  onOpenGroups: () => void;
  onOpenTasks: () => void;
  onOpenHabits: () => void;
  onOpenCalendar: () => void;
  onOpenNotes: () => void;
  onOpenGoals: () => void;
  onOpenGlobalSearch: () => void;
  onOpenUpdates: () => void;
  onOpenAccount: () => void;
  onOpenStudio: () => void;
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
  onOpenGroups,
  onOpenTasks,
  onOpenHabits,
  onOpenCalendar,
  onOpenNotes,
  onOpenGoals,
  onOpenGlobalSearch,
  onOpenUpdates,
  onOpenAccount,
  onOpenStudio,
}: DashboardScreenProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { session } = useAuth();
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
  const { groups, getGroupMetrics } = useGroups();
  const { showToast } = useToast();

  const [timeframe, setTimeframe] = useState<TimeframeView>('monthly');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [drilldown, setDrilldown] = useState<ChartDrilldownPayload | null>(
    null,
  );
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [editWidgets, setEditWidgets] = useState(false);
  const [configuringWidgetId, setConfiguringWidgetId] =
    useState<DashboardWidgetId | null>(null);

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

  const widgetOrder = useMemo(
    () =>
      normalizeDashboardWidgets(
        preferences.dashboardWidgets,
        DEFAULT_DASHBOARD_WIDGETS,
      ),
    [preferences.dashboardWidgets],
  );

  const totalAlertsCount =
    alerts.length +
    tasksSummary.overdueCount +
    (otaState.status === 'available' || otaState.status === 'ready' ? 1 : 0);

  const { groupOwedToYou, groupYouOwe } = useMemo(() => {
    let toYou = 0;
    let youOwe = 0;
    for (const g of groups) {
      const { currentUserNetBalance } = getGroupMetrics(g.id);
      if (currentUserNetBalance > 0.009) toYou += currentUserNetBalance;
      else if (currentUserNetBalance < -0.009)
        youOwe += Math.abs(currentUserNetBalance);
    }
    return { groupOwedToYou: toYou, groupYouOwe: youOwe };
  }, [getGroupMetrics, groups]);

  const quickModuleButtons: Array<{
    label: string;
    icon: AppIconName;
    tint: string;
    onPress: () => void;
    badge?: string;
  }> = [
    {
      label: 'Groups',
      icon: 'users',
      tint: colors.primary,
      onPress: onOpenGroups,
      badge: groups.length > 0 ? String(groups.length) : undefined,
    },
    {
      label: 'Tasks',
      icon: 'tasks',
      tint: colors.primary,
      onPress: onOpenTasks,
      badge:
        tasksSummary.pendingCount > 0
          ? String(tasksSummary.pendingCount)
          : undefined,
    },
    {
      label: 'Habits',
      icon: 'habits',
      tint: colors.income,
      onPress: onOpenHabits,
      badge:
        habits.length > 0 ? `${habitsDoneToday}/${habits.length}` : undefined,
    },
    {
      label: 'Calendar',
      icon: 'calendar',
      tint: colors.info,
      onPress: onOpenCalendar,
      badge:
        upcomingEvents.length > 0 ? String(upcomingEvents.length) : undefined,
    },
    {
      label: 'Notes',
      icon: 'notes',
      tint: colors.warning,
      onPress: onOpenNotes,
    },
    {
      label: 'Goals',
      icon: 'goals',
      tint: colors.income,
      onPress: onOpenGoals,
      badge: goals.length > 0 ? String(goals.length) : undefined,
    },
  ];

  const renderCardLink = (label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.cardLinkPill,
        {
          backgroundColor: colors.primarySoft,
          borderColor: withAlpha(colors.primary, 0.25),
          borderRadius: radius.pill,
          opacity: pressed ? 0.72 : 1,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          typography.micro,
          { color: colors.primary, fontWeight: '700', letterSpacing: 0.6 },
        ]}
      >
        {label}
      </Text>
      <AppIcon name="chevron-right" size={11} color={colors.primary} />
    </Pressable>
  );

  const renderWidgetContent = (
    widget: DashboardWidgetConfig,
  ): React.JSX.Element | null => {
    const { id, appearance } = widget;
    const widgetAccent = appearance?.accentColor ?? colors.primary;
    switch (id) {
      case 'netWorthSnapshot': {
        const totalIn = metrics.totalIncome;
        const totalOut = metrics.totalExpenses;
        const savingsRate =
          totalIn > 0
            ? Math.max(
                0,
                Math.min(
                  100,
                  Math.round(((totalIn - totalOut) / totalIn) * 100),
                ),
              )
            : 0;
        return (
          <AppCard
            title="CASHFLOW & SAVINGS RATE"
            subtitle={
              isElementVisible(appearance, 'subtitle')
                ? `${period.label} · Net ${formatCurrency(
                    metrics.netCashFlow,
                    preferences.currency,
                    { signed: metrics.netCashFlow > 0 },
                  )}`
                : undefined
            }
            showDot
            accentTint={widgetAccent}
            elevated
            onPress={() => onNavigateTab('Analytics')}
          >
            <View style={styles.catTop}>
              <Text style={[typography.amountCard, { color: colors.text }]}>
                {`${savingsRate}% SAVED`}
              </Text>
              <Text style={[typography.micro, { color: widgetAccent }]}>
                {totalIn > 0 ? 'OF PERIOD INCOME' : 'ADD INCOME TO TRACK'}
              </Text>
            </View>
            {isElementVisible(appearance, 'progressBar') ? (
              <View style={{ marginTop: spacing.sm }}>
                <DotMatrixProgress
                  percent={savingsRate}
                  dots={20}
                  size={5}
                  activeColor={widgetAccent}
                />
              </View>
            ) : null}
          </AppCard>
        );
      }
      case 'groupsSummary': {
        const net = groupOwedToYou - groupYouOwe;
        const netLabel =
          groups.length === 0
            ? 'No groups yet'
            : net > 0.009
            ? `You get back ${formatCurrency(net, preferences.currency)}`
            : net < -0.009
            ? `You owe ${formatCurrency(Math.abs(net), preferences.currency)}`
            : 'All groups settled';
        const netTint =
          net > 0.009
            ? colors.income
            : net < -0.009
            ? colors.danger
            : widgetAccent;
        return (
          <AppCard
            title="GROUPS & SPLIT BILLS"
            subtitle={
              isElementVisible(appearance, 'subtitle')
                ? `${groups.length} active group${
                    groups.length === 1 ? '' : 's'
                  }`
                : undefined
            }
            showDot
            accentTint={widgetAccent}
            rightSlot={renderCardLink('GROUPS', onOpenGroups)}
            onPress={onOpenGroups}
          >
            <View style={styles.catTop}>
              <Text style={[typography.amountCard, { color: netTint }]}>
                {netLabel}
              </Text>
              {groups.length > 0 && isElementVisible(appearance, 'badges') ? (
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  TAP TO MANAGE
                </Text>
              ) : null}
            </View>
          </AppCard>
        );
      }
      case 'todayOverview': {
        const snapshotTiles: Array<{
          label: string;
          value: string;
          icon: AppIconName;
          tint: string;
          onPress?: () => void;
        }> = [
          {
            label: 'SPENT TODAY',
            value: formatCurrency(metrics.todaySpending, preferences.currency),
            icon: 'arrow-up',
            tint: colors.primary,
            onPress: () => onNavigateTab('Transactions'),
          },
          {
            label: 'TASKS LEFT',
            value: String(tasksSummary.pendingCount),
            icon: 'tasks',
            tint: tasksSummary.overdueCount > 0 ? colors.danger : colors.text,
            onPress: onOpenTasks,
          },
          {
            label: 'HABITS DONE',
            value: `${habitsDoneToday}/${habitSummaries.length}`,
            icon: 'habits',
            tint: colors.income,
            onPress: onOpenHabits,
          },
          {
            label: 'UPCOMING',
            value: String(upcomingEvents.length),
            icon: 'calendar',
            tint: colors.info,
            onPress: onOpenCalendar,
          },
        ];

        return (
          <AppCard
            title="TODAY'S SNAPSHOT"
            subtitle={
              isElementVisible(appearance, 'subtitle')
                ? formatShortDate(new Date().toISOString())
                : undefined
            }
            showDot
            accentTint={appearance?.accentColor}
            elevated
          >
            <View style={styles.bentoGrid}>
              {[snapshotTiles.slice(0, 2), snapshotTiles.slice(2, 4)].map(
                (pair, rIdx) => (
                  <View key={rIdx} style={styles.bentoRow}>
                    {pair.map(tile => (
                      <Pressable
                        key={tile.label}
                        accessibilityRole="button"
                        onPress={tile.onPress}
                        style={({ pressed }) => [
                          styles.bentoTile,
                          {
                            backgroundColor: colors.surfaceMuted,
                            borderColor: colors.border,
                            borderRadius: radius.md,
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                      >
                        <View style={styles.bentoTileTop}>
                          <Text
                            numberOfLines={1}
                            style={[
                              typography.micro,
                              { color: colors.textMuted, flex: 1 },
                            ]}
                          >
                            {tile.label}
                          </Text>
                          {isElementVisible(appearance, 'icons') ? (
                            <AppIcon
                              name={tile.icon}
                              size={13}
                              color={tile.tint}
                            />
                          ) : null}
                        </View>
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.76}
                          style={[
                            typography.amountCard,
                            { color: tile.tint, marginTop: 6 },
                          ]}
                        >
                          {tile.value}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ),
              )}
            </View>
          </AppCard>
        );
      }

      case 'balanceSummary':
        return (
          <View style={{ marginBottom: spacing.xs }}>
            {isElementVisible(appearance, 'timeframeTabs') ? (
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
                        numberOfLines={1}
                        style={[
                          typography.micro,
                          {
                            color: active
                              ? colors.textInverse
                              : colors.textMuted,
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
            ) : null}

            <DepthSurface
              depthLevel="hero"
              elevated
              showGlyph
              accentTint={colors.primary}
              padding={spacing.lg}
              style={{ marginBottom: spacing.sm + 4 }}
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
            >
              <View style={styles.heroTop}>
                <View style={styles.heroTitleGroup}>
                  <StatusDot color={colors.primary} size={8} />
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.label,
                      { color: colors.textMuted, marginLeft: 8, flexShrink: 1 },
                    ]}
                  >
                    TOTAL SPENT
                  </Text>
                </View>
                <View
                  style={[
                    styles.periodNavPill,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous period"
                    onPress={() =>
                      setAnchorDate(prev =>
                        shiftAnchorDate(timeframe, prev, -1),
                      )
                    }
                    style={styles.miniArrow}
                  >
                    <AppIcon name="arrow-left" size={12} color={colors.text} />
                  </Pressable>
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.micro,
                      { color: colors.text, paddingHorizontal: 4 },
                    ]}
                  >
                    {period.label}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next period"
                    onPress={() =>
                      setAnchorDate(prev => shiftAnchorDate(timeframe, prev, 1))
                    }
                    style={styles.miniArrow}
                  >
                    <AppIcon name="arrow-right" size={12} color={colors.text} />
                  </Pressable>
                </View>
              </View>

              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
                style={[
                  typography.amountHero,
                  { color: colors.text, marginTop: spacing.sm },
                ]}
              >
                {formatCurrency(metrics.totalExpenses, preferences.currency)}
              </Text>

              <Text
                numberOfLines={1}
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
                  ? ` · ${metrics.monthlyBudgetUtilisation}% OF LIMIT`
                  : ''}
              </Text>

              {isElementVisible(appearance, 'progressBar') ? (
                metrics.monthlyBudgetUtilisation !== null ? (
                  <View style={{ marginBottom: spacing.md }}>
                    <DotMatrixProgress
                      percent={metrics.monthlyBudgetUtilisation}
                      activeColor={
                        metrics.monthlyBudgetUtilisation > 100
                          ? colors.danger
                          : widgetAccent
                      }
                    />
                  </View>
                ) : (
                  <DotMatrixDivider />
                )
              ) : null}

              {isElementVisible(appearance, 'quickButtons') ? (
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
              ) : null}
            </DepthSurface>

            {isElementVisible(appearance, 'incomeNetCards') ? (
              <View style={styles.gridRow}>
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
                      : formatCurrency(
                          metrics.netCashFlow,
                          preferences.currency,
                        )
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
            ) : null}
          </View>
        );

      case 'quickActions':
        return (
          <View style={{ marginBottom: spacing.md }}>
            <SectionHeader
              title="LIFE HUB"
              subtitle={
                isElementVisible(appearance, 'subtitle')
                  ? 'Tasks, habits, calendar, notes & goals'
                  : undefined
              }
            />
            <View style={styles.hubGrid}>
              {[
                quickModuleButtons.slice(0, 3),
                quickModuleButtons.slice(3, 6),
              ].map((row, rowIdx) => (
                <View key={rowIdx} style={styles.hubRow}>
                  {row.map(btn => (
                    <DepthSurface
                      key={btn.label}
                      depthLevel="sm"
                      elevated
                      borderRadius={radius.md}
                      padding={12}
                      accessibilityLabel={btn.label}
                      onPress={btn.onPress}
                      containerStyle={styles.moduleCol}
                      style={styles.modulePill}
                    >
                      <View style={styles.moduleTop}>
                        <View
                          style={[
                            styles.moduleIconCircle,
                            {
                              backgroundColor: withAlpha(btn.tint, 0.14),
                              borderRadius: radius.pill,
                            },
                          ]}
                        >
                          <AppIcon name={btn.icon} size={15} color={btn.tint} />
                        </View>
                        {btn.badge && isElementVisible(appearance, 'badges') ? (
                          <View
                            style={[
                              styles.moduleBadge,
                              {
                                backgroundColor: withAlpha(btn.tint, 0.14),
                                borderRadius: radius.pill,
                              },
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                typography.micro,
                                {
                                  color: btn.tint,
                                  fontSize: 10,
                                  fontWeight: '700',
                                },
                              ]}
                            >
                              {btn.badge}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text
                        numberOfLines={1}
                        style={[
                          typography.bodyStrong,
                          { color: colors.text, marginTop: 8 },
                        ]}
                      >
                        {btn.label}
                      </Text>
                    </DepthSurface>
                  ))}
                </View>
              ))}
            </View>
          </View>
        );

      case 'weeklyChart':
        return (
          <ChartContainer
            title="SPENDING PULSE"
            subtitle={
              isElementVisible(appearance, 'subtitle')
                ? `Spent ${formatCurrency(
                    metrics.monthSpending,
                    preferences.currency,
                  )} · Income ${formatCurrency(
                    metrics.monthIncome,
                    preferences.currency,
                  )}`
                : undefined
            }
            onExpand={() => onNavigateTab('Analytics')}
            legend={
              isElementVisible(appearance, 'legend')
                ? [
                    { label: 'Spent', color: widgetAccent },
                    { label: 'Income', color: colors.income },
                  ]
                : undefined
            }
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
        );

      case 'budgetProgress':
        return (
          <AppCard
            key="budgetProgress"
            title="TOP CATEGORIES"
            subtitle={period.label}
            showDot
            rightSlot={renderCardLink('ALL', () => onNavigateTab('Analytics'))}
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
              metrics.topCategories.map((cat, idx) => (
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
                      borderBottomWidth:
                        idx < metrics.topCategories.length - 1
                          ? StyleSheet.hairlineWidth
                          : 0,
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
                        numberOfLines={1}
                        style={[
                          typography.bodyStrong,
                          { color: colors.text, flexShrink: 1 },
                        ]}
                      >
                        {cat.categoryName}
                      </Text>
                    </View>
                    <View style={styles.catRight}>
                      <Text
                        numberOfLines={1}
                        style={[typography.amountRow, { color: colors.text }]}
                      >
                        {formatCurrency(cat.amount, preferences.currency)}
                      </Text>
                      <Text
                        numberOfLines={1}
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

      case 'pendingTasks': {
        const visibleTasks = tasksSummary.orderedPending.slice(0, 4);
        return (
          <AppCard
            key="pendingTasks"
            title="PENDING TASKS"
            subtitle={`${tasksSummary.pendingCount} active · ${tasksSummary.overdueCount} overdue`}
            showDot
            rightSlot={renderCardLink('MANAGE', onOpenTasks)}
          >
            {visibleTasks.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                All caught up — tap MANAGE to add tasks or recurring checklists.
              </Text>
            ) : (
              visibleTasks.map((task, idx) => (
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
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth:
                        idx < visibleTasks.length - 1
                          ? StyleSheet.hairlineWidth
                          : 0,
                    },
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
                  <Text
                    numberOfLines={1}
                    style={[typography.micro, { color: colors.textMuted }]}
                  >
                    {task.dueAtIso
                      ? formatShortDate(task.dueAtIso)
                      : task.priority.toUpperCase()}
                  </Text>
                </Pressable>
              ))
            )}
          </AppCard>
        );
      }

      case 'habitProgress': {
        const visibleHabits = habitSummaries.slice(0, 4);
        return (
          <AppCard
            key="habitProgress"
            title="DAILY HABITS"
            subtitle={`${habitsDoneToday}/${habitSummaries.length} completed today`}
            showDot
            accentTint={colors.income}
            rightSlot={renderCardLink('HABITS', onOpenHabits)}
          >
            {visibleHabits.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                No habits configured yet — track streaks & consistency daily.
              </Text>
            ) : (
              visibleHabits.map(({ habit, stats }, idx) => (
                <Pressable
                  key={habit.id}
                  onPress={() => {
                    triggerSuccessHaptic();
                    toggleHabitDate(habit.id, todayKey);
                  }}
                  style={[
                    styles.miniListRow,
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth:
                        idx < visibleHabits.length - 1
                          ? StyleSheet.hairlineWidth
                          : 0,
                    },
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
                    numberOfLines={1}
                    style={[
                      typography.bodyStrong,
                      { color: colors.text, flex: 1, marginLeft: 10 },
                    ]}
                  >
                    {habit.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[typography.micro, { color: colors.textMuted }]}
                  >
                    {stats.todayCompleted
                      ? `DONE · ${stats.currentStreak}D`
                      : `LOG · ${stats.currentStreak}D`}
                  </Text>
                </Pressable>
              ))
            )}
          </AppCard>
        );
      }

      case 'upcomingEvents':
        return (
          <AppCard
            key="upcomingEvents"
            title="UPCOMING EVENTS"
            subtitle={`${upcomingEvents.length} scheduled`}
            showDot
            accentTint={colors.info}
            rightSlot={renderCardLink('CALENDAR', onOpenCalendar)}
          >
            {upcomingEvents.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                No upcoming events — schedule dates & milestones in Calendar.
              </Text>
            ) : (
              upcomingEvents.map((ev, idx) => (
                <Pressable
                  key={ev.id}
                  onPress={onOpenCalendar}
                  style={[
                    styles.miniListRow,
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth:
                        idx < upcomingEvents.length - 1
                          ? StyleSheet.hairlineWidth
                          : 0,
                    },
                  ]}
                >
                  <StatusDot color={ev.color} size={8} />
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.body,
                      { color: colors.text, flex: 1, marginLeft: 10 },
                    ]}
                  >
                    {ev.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[typography.micro, { color: colors.textMuted }]}
                  >
                    {formatShortDate(ev.dateIso)}
                  </Text>
                </Pressable>
              ))
            )}
          </AppCard>
        );

      case 'savingsGoals': {
        const visibleGoals = goals.slice(0, 3);
        return (
          <AppCard
            key="savingsGoals"
            title="GOALS"
            subtitle={`${goals.length} active goal${
              goals.length === 1 ? '' : 's'
            }`}
            showDot
            accentTint={colors.income}
            rightSlot={renderCardLink('GOALS', onOpenGoals)}
          >
            {visibleGoals.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Create savings or personal goals to monitor targets.
              </Text>
            ) : (
              visibleGoals.map((g, idx) => {
                const prog = getGoalProgress(g);
                return (
                  <Pressable
                    key={g.id}
                    onPress={onOpenGoals}
                    style={{
                      marginBottom:
                        idx < visibleGoals.length - 1 ? spacing.sm + 2 : 0,
                    }}
                  >
                    <View style={styles.catTop}>
                      <Text
                        numberOfLines={1}
                        style={[
                          typography.bodyStrong,
                          { color: colors.text, flex: 1 },
                        ]}
                      >
                        {g.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          typography.micro,
                          { color: colors.textMuted, marginLeft: 8 },
                        ]}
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
      }

      case 'recentTransactions':
        return (
          <AppCard
            key="recentTransactions"
            title="RECENT ACTIVITY"
            subtitle="Tap any row to edit or duplicate"
            showDot
            rightSlot={renderCardLink('LOG', () =>
              onNavigateTab('Transactions'),
            )}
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
    <ScreenContainer screenId="dashboard" bottomPadding={20}>
      {/* Top Minimal Brand Bar */}
      <View style={[styles.topHeader, { marginBottom: spacing.sm + 2 }]}>
        <TrackifyLogo size={32} showWordmark showBetaBadge />
        <View style={styles.headerActions}>
          <CircleIconButton
            icon="palette"
            accessibilityLabel="Customization Studio"
            size={34}
            onPress={onOpenStudio}
          />
          <CircleIconButton
            icon="search"
            accessibilityLabel="Global Search"
            size={34}
            onPress={onOpenGlobalSearch}
          />
          <CircleIconButton
            icon="bell"
            accessibilityLabel={`Alerts (${totalAlertsCount})`}
            size={34}
            badgeDot={totalAlertsCount > 0}
            onPress={onOpenReminders}
          />
          <CircleIconButton
            icon="settings"
            accessibilityLabel="Open settings"
            size={34}
            onPress={onOpenSettings}
          />
          {session?.user.pictureUrl ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Google account ${session.user.name}`}
              onPress={onOpenAccount}
            >
              <Image
                source={{ uri: session.user.pictureUrl }}
                style={[
                  styles.avatarBtn,
                  {
                    borderColor: colors.primary,
                    borderRadius: radius.pill,
                  },
                ]}
              />
            </Pressable>
          ) : (
            <CircleIconButton
              icon="users"
              accessibilityLabel="Google Account & Sync"
              size={34}
              badgeDot={Boolean(session)}
              onPress={onOpenAccount}
            />
          )}
        </View>
      </View>

      {/* Workspace Strip + Customize Control */}
      <View
        style={[
          styles.workspaceBar,
          {
            borderBottomColor: colors.border,
            paddingBottom: spacing.sm,
            marginBottom: spacing.md,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[typography.micro, { color: colors.textMuted, flex: 1 }]}
        >
          {session
            ? `${session.user.name.toUpperCase()} · WORKSPACE`
            : 'PERSONAL WORKSPACE'}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle Widget Edit Mode"
            onPress={() => setEditWidgets(prev => !prev)}
            style={({ pressed }) => [
              styles.customizePill,
              {
                backgroundColor: editWidgets
                  ? colors.primarySoft
                  : colors.surface,
                borderColor: editWidgets ? colors.primary : colors.border,
                borderRadius: radius.pill,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <AppIcon
              name={editWidgets ? 'check' : 'edit'}
              size={12}
              color={editWidgets ? colors.primary : colors.text}
            />
            <Text
              numberOfLines={1}
              style={[
                typography.micro,
                {
                  color: editWidgets ? colors.primary : colors.text,
                  marginLeft: 5,
                },
              ]}
            >
              {editWidgets ? 'DONE' : 'EDIT'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Customize Dashboard Widgets"
            onPress={() => {
              setConfiguringWidgetId(null);
              setCustomizerOpen(true);
            }}
            style={({ pressed }) => [
              styles.customizePill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.pill,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <AppIcon name="sliders" size={12} color={colors.text} />
            <Text
              numberOfLines={1}
              style={[typography.micro, { color: colors.text, marginLeft: 5 }]}
            >
              WIDGETS
            </Text>
          </Pressable>
        </View>
      </View>

      {/* App Update Available Banner */}
      {otaState.availableManifest &&
      (otaState.status === 'available' ||
        otaState.status === 'downloading' ||
        otaState.status === 'ready') ? (
        <DepthSurface
          accessibilityLabel={`Open App Updates for version ${otaState.availableManifest.otaVersion}`}
          onPress={onOpenUpdates}
          depthLevel="md"
          elevated
          showGlyph
          accentTint={colors.primary}
          borderRadius={radius.lg}
          padding={spacing.sm + 4}
          style={{ marginBottom: spacing.sm + 4 }}
        >
          <View style={styles.bannerRow}>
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
          </View>
        </DepthSurface>
      ) : null}

      {/* Alert Pill */}
      {alerts.length > 0 ? (
        <DepthSurface
          accessibilityLabel={alerts[0].title}
          onPress={onOpenReminders}
          depthLevel="sm"
          accentTint={colors.primary}
          borderRadius={radius.md}
          padding={spacing.sm + 4}
          style={{ marginBottom: spacing.sm + 4 }}
        >
          <View style={styles.bannerRow}>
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
          </View>
        </DepthSurface>
      ) : null}

      {widgetOrder.map(w =>
        w.visible ? (
          <WidgetFrame
            key={w.id}
            title={w.label}
            appearance={w.appearance}
            editMode={editWidgets}
            onConfigure={() => {
              setConfiguringWidgetId(w.id);
              setCustomizerOpen(true);
            }}
          >
            {renderWidgetContent(w)}
          </WidgetFrame>
        ) : null,
      )}

      <DashboardCustomizerSheet
        visible={customizerOpen}
        widgets={widgetOrder}
        initialWidgetId={configuringWidgetId}
        onClose={() => {
          setCustomizerOpen(false);
          setConfiguringWidgetId(null);
        }}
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
    gap: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderWidth: 1.5,
  },
  workspaceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  customizePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexShrink: 0,
  },
  cardLinkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  bentoGrid: {
    gap: 10,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  bentoTile: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    minHeight: 74,
    justifyContent: 'space-between',
  },
  bentoTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  hubGrid: {
    gap: 8,
  },
  hubRow: {
    flexDirection: 'row',
    gap: 8,
  },
  moduleCol: {
    flex: 1,
  },
  modulePill: {
    flex: 1,
    minHeight: 74,
    justifyContent: 'space-between',
  },
  moduleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  moduleIconCircle: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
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
    minWidth: 0,
  },
  periodNavPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
    flexShrink: 0,
  },
  miniArrow: {
    width: 24,
    height: 24,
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
  },
  catTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 10,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  catIcon: {
    width: 28,
    height: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexShrink: 0,
  },
  miniListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    gap: 6,
  },
  habitDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
});
