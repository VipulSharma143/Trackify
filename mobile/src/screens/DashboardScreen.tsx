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
import { AppIcon } from '../components/common/AppIcon';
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
import {
  buildTimeSeries,
  computeDashboardMetrics,
  filterTransactionsByRange,
  getPeriodBounds,
  shiftAnchorDate,
} from '../services/financeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type { TimeframeView, TransactionType } from '../types/finance.types';
import { formatCurrency } from '../utils/format';

type DashboardScreenProps = {
  onOpenAddTransaction: (initialType?: TransactionType) => void;
  onOpenTransactionDetail: (transactionId: string) => void;
  onNavigateTab: (tab: 'Transactions' | 'Analytics' | 'Budgets') => void;
  onOpenReminders: () => void;
  onOpenSettings: () => void;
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
  } = useFinance();

  const [timeframe, setTimeframe] = useState<TimeframeView>('monthly');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [drilldown, setDrilldown] = useState<ChartDrilldownPayload | null>(
    null,
  );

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

  return (
    <ScreenContainer bottomPadding={20}>
      {/* Top Minimal Brand Bar */}
      <View style={[styles.topHeader, { marginBottom: spacing.md }]}>
        <TrackifyLogo
          size={34}
          showWordmark
          showBetaBadge
          tagline="PERSONAL LEDGER"
        />
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Alerts (${alerts.length})`}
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
            {alerts.length > 0 ? (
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

      {/* Minimal Pill Timeframe Switcher */}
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

      {/* Main Bento Widget: TOTAL SPENT (positive spend, never negative) */}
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
                setAnchorDate(prev => shiftAnchorDate(timeframe, prev, -1))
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
            { color: colors.textMuted, marginTop: 4, marginBottom: spacing.md },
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

      {/* Separate Bento Row 1: INCOME & NET / BUDGET */}
      <View style={[styles.gridRow, { marginBottom: spacing.sm + 4 }]}>
        <SummaryCard
          title="INCOME"
          value={formatCurrency(metrics.totalIncome, preferences.currency)}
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
              : 'NET SAVED'
          }
          value={
            metrics.remainingMonthlyBudget !== null
              ? formatCurrency(
                  Math.max(0, metrics.remainingMonthlyBudget),
                  preferences.currency,
                )
              : formatCurrency(
                  Math.max(0, metrics.netCashFlow),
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

      {/* Separate Bento Row 2: TODAY & THIS WEEK */}
      <View style={[styles.gridRow, { marginBottom: spacing.sm + 4 }]}>
        <SummaryCard
          title="TODAY"
          value={formatCurrency(metrics.todaySpending, preferences.currency)}
          subtitle="SPENT TODAY"
          icon="clock"
          accentColor={colors.primary}
          onPress={() => {
            const b = getPeriodBounds('daily', new Date());
            openBreakdown(
              "Today's Spending",
              b.label,
              metrics.todaySpending,
              filterTransactionsByRange(transactions, b.start, b.end).filter(
                t => t.type === 'expense',
              ),
            );
          }}
        />
        <SummaryCard
          title="THIS WEEK"
          value={formatCurrency(metrics.weekSpending, preferences.currency)}
          subtitle="WEEKLY SPENT"
          icon="calendar"
          accentColor={colors.info}
          onPress={() => {
            const b = getPeriodBounds('weekly', new Date());
            openBreakdown(
              "This Week's Spending",
              b.label,
              metrics.weekSpending,
              filterTransactionsByRange(transactions, b.start, b.end).filter(
                t => t.type === 'expense',
              ),
            );
          }}
        />
      </View>

      {/* Monthly Overview Strip */}
      <AppCard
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

      {/* Top Spending Categories */}
      <AppCard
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
                    <AppIcon name={cat.icon} size={14} color={colors.text} />
                  </View>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>
                    {cat.categoryName}
                  </Text>
                </View>
                <View style={styles.catRight}>
                  <Text style={[typography.amountRow, { color: colors.text }]}>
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

      {/* Recent Activity */}
      <AppCard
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
            description="Record your first ₹ expense or income. Everything stays offline on your device."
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
    gap: 8,
  },
  iconCircleBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  alertStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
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
});
