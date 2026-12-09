import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AmountInput } from '../components/common/AmountInput';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { DotMatrixProgress } from '../components/common/DotMatrix';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import {
  computeBudgetStatuses,
  generateSmartInsights,
} from '../services/financeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type { Budget, BudgetPeriod } from '../types/finance.types';
import { formatCurrency } from '../utils/format';

type BudgetsScreenProps = {
  onOpenReminders: () => void;
  onOpenSettings: () => void;
};

export function BudgetsScreen({
  onOpenReminders,
  onOpenSettings,
}: BudgetsScreenProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    budgets,
    transactions,
    categories,
    alerts,
    addBudget,
    updateBudget,
    deleteBudget,
  } = useFinance();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [period, setPeriod] = useState<BudgetPeriod>('monthly');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [thresholdText, setThresholdText] = useState('80');
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const expenseCategories = useMemo(
    () => categories.filter(c => c.type === 'expense'),
    [categories],
  );

  const budgetStatuses = useMemo(
    () => computeBudgetStatuses(budgets, transactions, categories),
    [budgets, transactions, categories],
  );

  const insights = useMemo(
    () => generateSmartInsights(transactions, categories, preferences.currency),
    [transactions, categories, preferences.currency],
  );

  const openCreate = (): void => {
    setEditingBudget(null);
    setName('');
    setAmountText('');
    setPeriod('monthly');
    setCategoryId(null);
    setThresholdText('80');
    setError(null);
    setSheetOpen(true);
  };

  const openEdit = (budget: Budget): void => {
    setEditingBudget(budget);
    setName(budget.name);
    setAmountText(String(budget.amount));
    setPeriod(budget.period);
    setCategoryId(budget.categoryId);
    setThresholdText(String(budget.alertThresholdPercent));
    setError(null);
    setSheetOpen(true);
  };

  const handleSave = async (): Promise<void> => {
    const parsedAmount = Number.parseFloat(amountText);
    const threshold = Math.min(
      100,
      Math.max(10, Number.parseInt(thresholdText, 10) || 80),
    );
    const autoName =
      name.trim() ||
      (categoryId
        ? `${
            expenseCategories.find(c => c.id === categoryId)?.name ?? 'Category'
          } Limit`
        : `${period === 'monthly' ? 'Monthly' : 'Weekly'} Overall Limit`);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid budget limit greater than 0.');
      return;
    }

    if (editingBudget) {
      await updateBudget(editingBudget.id, {
        name: autoName,
        amount: parsedAmount,
        period,
        categoryId,
        alertThresholdPercent: threshold,
      });
    } else {
      await addBudget({
        name: autoName,
        amount: parsedAmount,
        period,
        categoryId,
        alertThresholdPercent: threshold,
      });
    }
    setSheetOpen(false);
  };

  return (
    <ScreenContainer bottomPadding={24}>
      <AppHeader
        title="Limits & Insights"
        subtitle="SPENDING CAPS & REAL TELEMETRY"
        rightSlot={
          <View style={styles.headerActions}>
            <AppButton title="NEW" icon="plus" size="sm" onPress={openCreate} />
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
          </View>
        }
      />

      <AppCard
        title="ALERTS & REMINDERS"
        subtitle={
          alerts.length > 0
            ? `${alerts.length} active alert${alerts.length === 1 ? '' : 's'}`
            : 'All limits and recurring bills on track'
        }
        rightSlot={<AppIcon name="bell" size={18} color={colors.primary} />}
        onPress={onOpenReminders}
      >
        <Text style={[typography.label, { color: colors.primary }]}>
          OPEN REMINDERS →
        </Text>
      </AppCard>

      <Text
        style={[
          typography.label,
          { color: colors.textMuted, marginBottom: spacing.sm },
        ]}
      >
        BUDGET CAPS ({budgetStatuses.length})
      </Text>

      {budgetStatuses.length === 0 ? (
        <View style={{ marginBottom: spacing.lg }}>
          <EmptyState
            icon="budgets"
            title="No spending limits yet"
            description="Create a monthly overall cap, weekly cap, or category-specific limit."
            actionLabel="SET BUDGET"
            onAction={openCreate}
          />
        </View>
      ) : (
        budgetStatuses.map(status => {
          const barColor = status.isExceeded
            ? colors.danger
            : status.isNearLimit
            ? colors.warning
            : colors.primary;
          return (
            <AppCard key={status.budget.id}>
              <View style={styles.budgetHead}>
                <View style={styles.budgetLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                        borderRadius: radius.pill,
                      },
                    ]}
                  >
                    <AppIcon
                      name={status.category?.icon ?? 'budgets'}
                      size={16}
                      color={colors.text}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {status.budget.name}
                    </Text>
                    <Text
                      style={[typography.micro, { color: colors.textMuted }]}
                    >
                      {status.budget.period.toUpperCase()} ·{' '}
                      {status.category?.name ?? 'All Categories'}
                    </Text>
                  </View>
                </View>

                <View style={styles.budgetActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${status.budget.name}`}
                    onPress={() => openEdit(status.budget)}
                    hitSlop={8}
                  >
                    <AppIcon
                      name="edit"
                      size={16}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${status.budget.name}`}
                    onPress={() => setDeleteId(status.budget.id)}
                    hitSlop={8}
                  >
                    <AppIcon name="trash" size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </View>

              <View style={[styles.amountsRow, { marginTop: spacing.sm }]}>
                <Text
                  style={[typography.amountCompact, { color: colors.text }]}
                >
                  Spent {formatCurrency(status.spent, preferences.currency)} /{' '}
                  {formatCurrency(status.budget.amount, preferences.currency)}
                </Text>
                <Text style={[typography.amountCompact, { color: barColor }]}>
                  {status.utilisationPercent}%
                </Text>
              </View>

              <View style={{ marginVertical: spacing.sm }}>
                <DotMatrixProgress
                  percent={status.utilisationPercent}
                  dots={20}
                  size={6}
                  activeColor={barColor}
                />
              </View>

              <Text style={[typography.micro, { color: barColor }]}>
                {status.remaining >= 0
                  ? `${formatCurrency(
                      status.remaining,
                      preferences.currency,
                    )} REMAINING`
                  : `EXCEEDED BY ${formatCurrency(
                      Math.abs(status.remaining),
                      preferences.currency,
                    )}`}
              </Text>
            </AppCard>
          );
        })
      )}

      <Text
        style={[
          typography.label,
          {
            color: colors.textMuted,
            marginTop: spacing.sm,
            marginBottom: spacing.sm,
          },
        ]}
      >
        DATA INSIGHTS
      </Text>

      {insights.length === 0 ? (
        <EmptyState
          icon="sparkles"
          title="Insights generate automatically"
          description="Record expenses and income to see averages, month-over-month deltas, and savings rates."
        />
      ) : (
        insights.map(insight => {
          const badgeFg =
            insight.tone === 'positive'
              ? colors.income
              : insight.tone === 'warning'
              ? colors.warning
              : insight.tone === 'danger'
              ? colors.danger
              : colors.primary;

          return (
            <AppCard key={insight.id}>
              <View style={styles.insightHead}>
                <View style={styles.insightTitleRow}>
                  <AppIcon name="sparkles" size={15} color={badgeFg} />
                  <Text
                    style={[
                      typography.bodyStrong,
                      { color: colors.text, marginLeft: 8, flex: 1 },
                    ]}
                  >
                    {insight.title}
                  </Text>
                </View>
                <View
                  style={[
                    styles.metricPill,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <Text style={[typography.amountCompact, { color: badgeFg }]}>
                    {insight.metricLabel}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  typography.caption,
                  { color: colors.textMuted, marginTop: spacing.xs },
                ]}
              >
                {insight.description}
              </Text>
            </AppCard>
          );
        })
      )}

      <BottomSheet
        visible={sheetOpen}
        title={editingBudget ? 'Edit Budget Limit' : 'New Budget Limit'}
        onClose={() => setSheetOpen(false)}
      >
        <Text
          style={[
            typography.label,
            { color: colors.textMuted, marginBottom: spacing.xs + 2 },
          ]}
        >
          PERIOD
        </Text>
        <View style={[styles.periodRow, { marginBottom: spacing.md }]}>
          {(['monthly', 'weekly'] as const).map(p => {
            const active = period === p;
            return (
              <Pressable
                key={p}
                accessibilityRole="button"
                onPress={() => setPeriod(p)}
                style={[
                  styles.periodBtn,
                  {
                    borderRadius: radius.pill,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surface,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.label,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {p.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <AmountInput
          label="SPENDING CAP"
          value={amountText}
          onChangeValue={v => {
            setAmountText(v);
            setError(null);
          }}
          currency={preferences.currency}
          error={error}
        />

        <InputField
          label="BUDGET NAME (OPTIONAL)"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Monthly Living Cap, Dining Limit"
        />

        <Text
          style={[
            typography.label,
            { color: colors.textMuted, marginBottom: spacing.xs + 2 },
          ]}
        >
          SCOPE
        </Text>
        <View style={[styles.scopeGrid, { marginBottom: spacing.md }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCategoryId(null)}
            style={[
              styles.scopeChip,
              {
                borderRadius: radius.pill,
                borderColor:
                  categoryId === null ? colors.primary : colors.border,
                backgroundColor:
                  categoryId === null ? colors.primarySoft : colors.surface,
              },
            ]}
          >
            <Text
              style={[
                typography.caption,
                {
                  color:
                    categoryId === null ? colors.primary : colors.textSecondary,
                  fontWeight: categoryId === null ? '700' : '500',
                },
              ]}
            >
              All Categories
            </Text>
          </Pressable>
          {expenseCategories.map(cat => {
            const active = categoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                accessibilityRole="button"
                onPress={() => setCategoryId(cat.id)}
                style={[
                  styles.scopeChip,
                  {
                    borderRadius: radius.pill,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surface,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.primary : colors.textSecondary,
                      fontWeight: active ? '700' : '500',
                    },
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <InputField
          label="ALERT THRESHOLD (%)"
          value={thresholdText}
          onChangeText={setThresholdText}
          keyboardType="numeric"
          placeholder="80"
          helperText="Warn when spending reaches this percentage of your cap"
        />

        <AppButton
          title={editingBudget ? 'UPDATE BUDGET' : 'SAVE BUDGET'}
          onPress={() => {
            handleSave().catch(() => undefined);
          }}
          fullWidth
        />
      </BottomSheet>

      <ConfirmationDialog
        visible={deleteId !== null}
        title="Remove Budget?"
        message="This removes the spending cap without deleting any transactions."
        confirmLabel="REMOVE"
        destructive
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          const target = deleteId;
          setDeleteId(null);
          if (target) {
            deleteBudget(target).catch(() => undefined);
          }
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  budgetLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetActions: {
    flexDirection: 'row',
    gap: 14,
  },
  amountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  insightHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  insightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metricPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 10,
  },
  periodBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 1.5,
  },
  scopeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  scopeChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
});
