import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChartContainer } from '../components/charts/ChartContainer';
import {
  ChartDetailSheet,
  type ChartDrilldownPayload,
} from '../components/charts/ChartDetailSheet';
import { InteractiveBarChart } from '../components/charts/InteractiveBarChart';
import { InteractiveDonutChart } from '../components/charts/InteractiveDonutChart';
import { InteractiveLineChart } from '../components/charts/InteractiveLineChart';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { DotMatrixProgress } from '../components/common/DotMatrix';
import { EmptyState } from '../components/common/EmptyState';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import {
  buildTimeSeries,
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computePaymentMethodBreakdown,
  filterTransactionsByRange,
  getPeriodBounds,
  shiftAnchorDate,
} from '../services/financeCalculations';
import { getProductivityAnalytics } from '../services/lifeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type { TimeframeView } from '../types/finance.types';
import { formatCurrency } from '../utils/format';

type AnalyticsScreenProps = {
  onOpenTransactionDetail: (transactionId: string) => void;
  onOpenAddTransaction: () => void;
  onOpenSettings: () => void;
};

type AnalyticsSection = 'all' | 'spending' | 'breakdown' | 'savings' | 'life';

const PERIOD_MODES: ReadonlyArray<{ id: TimeframeView; label: string }> = [
  { id: 'daily', label: 'DAY' },
  { id: 'weekly', label: 'WEEK' },
  { id: 'monthly', label: 'MONTH' },
  { id: 'yearly', label: 'YEAR' },
];

const SECTIONS: ReadonlyArray<{ id: AnalyticsSection; label: string }> = [
  { id: 'all', label: 'ALL CHARTS' },
  { id: 'spending', label: 'TIMELINE' },
  { id: 'breakdown', label: 'SHARES' },
  { id: 'savings', label: 'SAVINGS' },
  { id: 'life', label: 'PRODUCTIVITY' },
];

export function AnalyticsScreen({
  onOpenTransactionDetail,
  onOpenAddTransaction,
  onOpenSettings,
}: AnalyticsScreenProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    transactions,
    categories,
    paymentMethods,
    budgets,
    categoryMap,
    paymentMethodMap,
  } = useFinance();
  const { tasks, habits, habitLogs, goals } = useLife();

  const lifeStats = useMemo(
    () =>
      getProductivityAnalytics({
        tasks,
        habits,
        habitLogs,
        goals,
      }),
    [goals, habitLogs, habits, tasks],
  );

  const [periodView, setPeriodView] = useState<TimeframeView>('monthly');
  const [section, setSection] = useState<AnalyticsSection>('all');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [dailySpan, setDailySpan] = useState<'daily_7' | 'daily_30'>('daily_7');
  const [drilldown, setDrilldown] = useState<ChartDrilldownPayload | null>(
    null,
  );

  const period = useMemo(
    () => getPeriodBounds(periodView, anchorDate),
    [periodView, anchorDate],
  );
  const prevAnchor = useMemo(
    () => shiftAnchorDate(periodView, anchorDate, -1),
    [periodView, anchorDate],
  );
  const prevPeriod = useMemo(
    () => getPeriodBounds(periodView, prevAnchor),
    [periodView, prevAnchor],
  );

  const periodTxs = useMemo(
    () => filterTransactionsByRange(transactions, period.start, period.end),
    [transactions, period.start, period.end],
  );
  const prevPeriodTxs = useMemo(
    () =>
      filterTransactionsByRange(transactions, prevPeriod.start, prevPeriod.end),
    [transactions, prevPeriod.start, prevPeriod.end],
  );

  const dailySeries = useMemo(
    () => buildTimeSeries(transactions, dailySpan, anchorDate),
    [transactions, dailySpan, anchorDate],
  );
  const weeklySeries = useMemo(
    () => buildTimeSeries(transactions, 'weekly_8', anchorDate),
    [transactions, anchorDate],
  );
  const monthlySeries = useMemo(
    () => buildTimeSeries(transactions, 'monthly_12', anchorDate),
    [transactions, anchorDate],
  );
  const yearlySeries = useMemo(
    () => buildTimeSeries(transactions, 'yearly_5', anchorDate),
    [transactions, anchorDate],
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(periodTxs, categories, 'expense'),
    [periodTxs, categories],
  );
  const paymentBreakdown = useMemo(
    () => computePaymentMethodBreakdown(periodTxs, paymentMethods, 'expense'),
    [periodTxs, paymentMethods],
  );
  const budgetStatuses = useMemo(
    () => computeBudgetStatuses(budgets, transactions, categories, anchorDate),
    [budgets, transactions, categories, anchorDate],
  );

  const periodExpenseTotal = useMemo(
    () =>
      periodTxs
        .filter(t => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0),
    [periodTxs],
  );
  const prevExpenseTotal = useMemo(
    () =>
      prevPeriodTxs
        .filter(t => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0),
    [prevPeriodTxs],
  );

  const comparisonLabel = useMemo(() => {
    if (prevExpenseTotal === 0) {
      return `PREV (${prevPeriod.label}): ${formatCurrency(
        0,
        preferences.currency,
      )}`;
    }
    const diff = periodExpenseTotal - prevExpenseTotal;
    const pct = Math.round((diff / prevExpenseTotal) * 100);
    const sign = pct > 0 ? '+' : '';
    return `VS ${prevPeriod.label}: ${sign}${pct}% (${formatCurrency(
      diff,
      preferences.currency,
      { signed: true },
    )})`;
  }, [
    periodExpenseTotal,
    prevExpenseTotal,
    prevPeriod.label,
    preferences.currency,
  ]);

  const openSeriesDrilldown = (
    title: string,
    point: {
      label: string;
      expense: number;
      income: number;
      transactions: typeof periodTxs;
    },
    totalInSeries: number,
  ): void => {
    setDrilldown({
      title: `${title} · ${point.label}`,
      subtitle: `${point.transactions.length} transactions`,
      amount: point.expense,
      percentage:
        totalInSeries > 0
          ? Math.round((point.expense / totalInSeries) * 100)
          : 0,
      comparisonText: `Income: ${formatCurrency(
        point.income,
        preferences.currency,
      )} · Net: ${formatCurrency(
        point.income - point.expense,
        preferences.currency,
        { signed: true },
      )}`,
      transactions: point.transactions,
    });
  };

  if (transactions.length === 0) {
    return (
      <ScreenContainer>
        <AppHeader
          title="Analytics"
          subtitle="INTERACTIVE TELEMETRY"
          rightSlot={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              onPress={onOpenSettings}
              style={[
                styles.settingsBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <AppIcon name="settings" size={15} color={colors.text} />
            </Pressable>
          }
        />
        <EmptyState
          icon="analytics"
          title="No telemetry yet"
          description="Record expenses and income to unlock daily, weekly, monthly, yearly, category, payment method, savings, and budget charts."
          actionLabel="ADD ENTRY"
          onAction={onOpenAddTransaction}
        />
      </ScreenContainer>
    );
  }

  const showSpending = section === 'all' || section === 'spending';
  const showBreakdown = section === 'all' || section === 'breakdown';
  const showSavings = section === 'all' || section === 'savings';

  return (
    <ScreenContainer bottomPadding={24}>
      <AppHeader
        title="Analytics"
        subtitle="TAP ANY ELEMENT TO INSPECT"
        rightSlot={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={onOpenSettings}
            style={[
              styles.settingsBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="settings" size={15} color={colors.text} />
          </Pressable>
        }
      />

      {/* Section Focus Pills */}
      <View style={[styles.sectionRow, { marginBottom: spacing.sm }]}>
        {SECTIONS.map(item => {
          const active = section === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => setSection(item.id)}
              style={[
                styles.sectionPill,
                {
                  borderRadius: radius.pill,
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  {
                    color: active ? colors.onPrimary : colors.textMuted,
                    fontWeight: active ? '700' : '600',
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Period Mode Switcher */}
      <View
        style={[
          styles.segmented,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.pill,
            padding: 4,
            marginBottom: spacing.sm,
          },
        ]}
      >
        {PERIOD_MODES.map(item => {
          const active = periodView === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => setPeriodView(item.id)}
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
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <AppCard>
        <View style={styles.periodHeader}>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              setAnchorDate(prev => shiftAnchorDate(periodView, prev, -1))
            }
            style={[
              styles.arrowBox,
              {
                backgroundColor: colors.surfaceMuted,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="arrow-left" size={14} color={colors.text} />
          </Pressable>
          <View style={styles.periodCenter}>
            <Text style={[typography.subheading, { color: colors.text }]}>
              {period.label}
            </Text>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {comparisonLabel}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              setAnchorDate(prev => shiftAnchorDate(periodView, prev, 1))
            }
            style={[
              styles.arrowBox,
              {
                backgroundColor: colors.surfaceMuted,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="arrow-right" size={14} color={colors.text} />
          </Pressable>
        </View>
      </AppCard>

      {showSpending ? (
        <>
          <ChartContainer
            title="01 // DAILY SPENDING"
            subtitle={dailySpan === 'daily_7' ? 'Last 7 days' : 'Last 14 days'}
            onExpand={() =>
              setDrilldown({
                title: 'Daily Spending Breakdown',
                subtitle: period.label,
                amount: dailySeries.reduce((s, d) => s + d.expense, 0),
                comparisonText: comparisonLabel,
                transactions: dailySeries.flatMap(d => d.transactions),
              })
            }
            legend={[{ label: 'Daily Spent', color: colors.primary }]}
          >
            <View style={[styles.inlineToggle, { marginBottom: spacing.sm }]}>
              {(['daily_7', 'daily_30'] as const).map(span => {
                const active = dailySpan === span;
                return (
                  <Pressable
                    key={span}
                    accessibilityRole="button"
                    onPress={() => setDailySpan(span)}
                    style={[
                      styles.miniPill,
                      {
                        borderRadius: radius.pill,
                        backgroundColor: active
                          ? colors.primarySoft
                          : colors.surfaceMuted,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.micro,
                        { color: active ? colors.primary : colors.textMuted },
                      ]}
                    >
                      {span === 'daily_7' ? '7 DAYS' : '14 DAYS'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <InteractiveBarChart
              data={dailySeries.map(pt => ({
                key: pt.key,
                label: pt.label,
                primaryValue: pt.expense,
                color: colors.primary,
              }))}
              currency={preferences.currency}
              primaryLabel="Spent"
              onSelectBar={bar => {
                const pt = dailySeries.find(p => p.key === bar.key);
                if (!pt) return;
                openSeriesDrilldown(
                  'Daily Spending',
                  pt,
                  dailySeries.reduce((s, d) => s + d.expense, 0),
                );
              }}
            />
          </ChartContainer>

          <ChartContainer
            title="02 // WEEKLY SPENDING"
            subtitle="Rolling 8-week spend"
            onExpand={() =>
              setDrilldown({
                title: 'Weekly Spending',
                subtitle: 'Last 8 weeks',
                amount: weeklySeries.reduce((s, d) => s + d.expense, 0),
                transactions: weeklySeries.flatMap(d => d.transactions),
              })
            }
            legend={[{ label: 'Weekly Spent', color: colors.text }]}
          >
            <InteractiveBarChart
              data={weeklySeries.map(pt => ({
                key: pt.key,
                label: pt.label,
                primaryValue: pt.expense,
                color: colors.text,
              }))}
              currency={preferences.currency}
              primaryLabel="Weekly Spent"
              onSelectBar={bar => {
                const pt = weeklySeries.find(p => p.key === bar.key);
                if (!pt) return;
                openSeriesDrilldown(
                  'Week of',
                  pt,
                  weeklySeries.reduce((s, d) => s + d.expense, 0),
                );
              }}
            />
          </ChartContainer>

          <ChartContainer
            title="03 // MONTHLY SPENDING"
            subtitle="12-month expenditure trajectory"
            onExpand={() =>
              setDrilldown({
                title: 'Monthly Spending (12 Months)',
                subtitle: 'All monthly expenses',
                amount: monthlySeries.reduce((s, d) => s + d.expense, 0),
                transactions: monthlySeries.flatMap(d => d.transactions),
              })
            }
            legend={[{ label: 'Monthly Spent', color: colors.primary }]}
          >
            <InteractiveBarChart
              data={monthlySeries.map(pt => ({
                key: pt.key,
                label: pt.label,
                primaryValue: pt.expense,
                color: colors.primary,
              }))}
              currency={preferences.currency}
              primaryLabel="Monthly Spent"
              onSelectBar={bar => {
                const pt = monthlySeries.find(p => p.key === bar.key);
                if (!pt) return;
                openSeriesDrilldown(
                  'Month',
                  pt,
                  monthlySeries.reduce((s, d) => s + d.expense, 0),
                );
              }}
            />
          </ChartContainer>

          <ChartContainer
            title="04 // YEARLY SPENDING"
            subtitle="5-year annual overview"
            legend={[{ label: 'Annual Spent', color: colors.warning }]}
          >
            <InteractiveBarChart
              data={yearlySeries.map(pt => ({
                key: pt.key,
                label: pt.label,
                primaryValue: pt.expense,
                color: colors.warning,
              }))}
              currency={preferences.currency}
              primaryLabel="Annual Spent"
              onSelectBar={bar => {
                const pt = yearlySeries.find(p => p.key === bar.key);
                if (!pt) return;
                openSeriesDrilldown(
                  'Year',
                  pt,
                  yearlySeries.reduce((s, d) => s + d.expense, 0),
                );
              }}
            />
          </ChartContainer>

          <ChartContainer
            title="05 // INCOME VS SPENT"
            subtitle="Monthly inflow compared to outflow"
            legend={[
              { label: 'Spent', color: colors.primary },
              { label: 'Income', color: colors.income },
            ]}
          >
            <InteractiveBarChart
              data={monthlySeries.slice(-6).map(pt => ({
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
                const pt = monthlySeries.find(p => p.key === bar.key);
                if (!pt) return;
                openSeriesDrilldown(
                  'Cash Flow',
                  pt,
                  monthlySeries.reduce((s, d) => s + d.expense, 0),
                );
              }}
            />
          </ChartContainer>
        </>
      ) : null}

      {showBreakdown ? (
        <>
          <ChartContainer
            title="06 // CATEGORY SPENDING"
            subtitle={`${period.label} · Tap to view transactions`}
            periodLabel={period.label}
            onPrevPeriod={() =>
              setAnchorDate(prev => shiftAnchorDate(periodView, prev, -1))
            }
            onNextPeriod={() =>
              setAnchorDate(prev => shiftAnchorDate(periodView, prev, 1))
            }
          >
            {categoryBreakdown.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                No expenses recorded in {period.label}.
              </Text>
            ) : (
              categoryBreakdown.map(cat => (
                <Pressable
                  key={cat.categoryId}
                  accessibilityRole="button"
                  onPress={() =>
                    setDrilldown({
                      title: cat.categoryName,
                      subtitle: `${cat.transactionCount} transactions · ${period.label}`,
                      amount: cat.amount,
                      percentage: cat.percentage,
                      comparisonText: comparisonLabel,
                      transactions: cat.transactions,
                    })
                  }
                  style={styles.barListItem}
                >
                  <View style={styles.barListHead}>
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {cat.categoryName}
                    </Text>
                    <Text
                      style={[typography.amountCompact, { color: colors.text }]}
                    >
                      {formatCurrency(cat.amount, preferences.currency)} (
                      {cat.percentage}%)
                    </Text>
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
          </ChartContainer>

          <ChartContainer
            title="07 // SPENDING DISTRIBUTION"
            subtitle={`Share by category · ${period.label}`}
          >
            <InteractiveDonutChart
              slices={categoryBreakdown.map((c, idx) => ({
                id: c.categoryId,
                label: c.categoryName,
                amount: c.amount,
                percentage: c.percentage,
                color:
                  colors.chartPalette[idx % colors.chartPalette.length] ??
                  c.color,
                count: c.transactionCount,
              }))}
              currency={preferences.currency}
              centerLabel="SPENT"
              onSelectSlice={slice => {
                const found = categoryBreakdown.find(
                  c => c.categoryId === slice.id,
                );
                if (!found) return;
                setDrilldown({
                  title: found.categoryName,
                  subtitle: `${found.transactionCount} transactions · ${period.label}`,
                  amount: found.amount,
                  percentage: found.percentage,
                  transactions: found.transactions,
                });
              }}
            />
          </ChartContainer>

          <ChartContainer
            title="08 // PAYMENT METHODS"
            subtitle={`Method breakdown · ${period.label}`}
          >
            <InteractiveDonutChart
              slices={paymentBreakdown.map((pm, idx) => ({
                id: pm.paymentMethodId,
                label: pm.name,
                amount: pm.amount,
                percentage: pm.percentage,
                color:
                  colors.chartPalette[idx % colors.chartPalette.length] ??
                  pm.color,
                count: pm.transactionCount,
              }))}
              currency={preferences.currency}
              centerLabel="METHODS"
              onSelectSlice={slice => {
                const matching = periodTxs.filter(
                  t => t.type === 'expense' && t.paymentMethodId === slice.id,
                );
                setDrilldown({
                  title: slice.label,
                  subtitle: `${matching.length} expenses · ${period.label}`,
                  amount: slice.amount,
                  percentage: slice.percentage,
                  transactions: matching,
                });
              }}
            />
          </ChartContainer>
        </>
      ) : null}

      {showSavings ? (
        <>
          <ChartContainer
            title="09 // MONTHLY SAVINGS TREND"
            subtitle="Income minus spent across 12 months"
            legend={[{ label: 'Net Savings', color: colors.income }]}
          >
            <InteractiveLineChart
              data={monthlySeries.map(pt => ({
                key: pt.key,
                label: pt.label,
                value: pt.savings,
              }))}
              currency={preferences.currency}
              lineColor={colors.income}
              onSelectPoint={point => {
                const found = monthlySeries.find(m => m.key === point.key);
                if (!found) return;
                openSeriesDrilldown(
                  'Savings Month',
                  found,
                  monthlySeries.reduce((s, d) => s + d.expense, 0),
                );
              }}
            />
          </ChartContainer>

          <ChartContainer
            title="10 // BUDGET UTILISATION"
            subtitle="Actual spent against configured limits"
          >
            {budgetStatuses.length === 0 ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                No budgets configured yet. Visit Limits tab to create one.
              </Text>
            ) : (
              budgetStatuses.map(status => {
                const barColor = status.isExceeded
                  ? colors.danger
                  : status.isNearLimit
                  ? colors.warning
                  : colors.income;
                return (
                  <View key={status.budget.id} style={styles.barListItem}>
                    <View style={styles.barListHead}>
                      <Text
                        style={[typography.bodyStrong, { color: colors.text }]}
                      >
                        {status.budget.name} ({status.budget.period})
                      </Text>
                      <Text
                        style={[typography.amountCompact, { color: barColor }]}
                      >
                        {status.utilisationPercent}% ·{' '}
                        {formatCurrency(status.spent, preferences.currency)} /{' '}
                        {formatCurrency(
                          status.budget.amount,
                          preferences.currency,
                        )}
                      </Text>
                    </View>
                    <DotMatrixProgress
                      percent={status.utilisationPercent}
                      dots={20}
                      size={5}
                      activeColor={barColor}
                    />
                  </View>
                );
              })
            )}
          </ChartContainer>
        </>
      ) : null}

      {section === 'all' || section === 'life' ? (
        <ChartContainer
          title="11 // HABITS, TASKS & GOALS"
          subtitle="Live productivity & consistency analytics"
        >
          <View style={styles.barListItem}>
            <View style={styles.barListHead}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                30-Day Habit Consistency ({lifeStats.habitsCompletedToday}/
                {lifeStats.activeHabitsCount} today)
              </Text>
              <Text
                style={[typography.amountCompact, { color: colors.primary }]}
              >
                {lifeStats.averageHabitRate30d}%
              </Text>
            </View>
            <DotMatrixProgress
              percent={lifeStats.averageHabitRate30d}
              dots={20}
              size={5}
              activeColor={colors.primary}
            />
          </View>

          <View style={styles.barListItem}>
            <View style={styles.barListHead}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                Task Completion ({lifeStats.tasksCompleted}/
                {lifeStats.tasksTotal} done)
              </Text>
              <Text
                style={[typography.amountCompact, { color: colors.income }]}
              >
                {lifeStats.taskCompletionPercent}%
              </Text>
            </View>
            <DotMatrixProgress
              percent={lifeStats.taskCompletionPercent}
              dots={20}
              size={5}
              activeColor={colors.income}
            />
          </View>

          {lifeStats.insights.map((insight, idx) => (
            <Text
              key={idx}
              style={[
                typography.caption,
                { color: colors.textSecondary, marginBottom: 4 },
              ]}
            >
              • {insight}
            </Text>
          ))}
        </ChartContainer>
      ) : null}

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
  settingsBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionPill: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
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
  periodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  periodCenter: {
    flex: 1,
    alignItems: 'center',
  },
  arrowBox: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  miniPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  barListItem: {
    marginBottom: 14,
  },
  barListHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
});
