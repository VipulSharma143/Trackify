import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AmountInput } from '../components/common/AmountInput';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { DatePicker } from '../components/common/DatePicker';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { CategorySelector } from '../components/finance/CategorySelector';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../theme/ThemeContext';
import type {
  RecurringFrequency,
  TransactionType,
} from '../types/finance.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency, formatShortDate } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'RecurringManager'>;

const FREQUENCIES: ReadonlyArray<{ id: RecurringFrequency; label: string }> = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

export function RecurringManagerScreen({
  navigation,
}: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    categories,
    paymentMethods,
    recurringRules,
    categoryMap,
    addRecurringRule,
    toggleRecurringRule,
    deleteRecurringRule,
  } = useFinance();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueDateIso, setNextDueDateIso] = useState(
    new Date().toISOString(),
  );
  const [categoryId, setCategoryId] = useState('');
  const [autoPost, setAutoPost] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filteredCats = categories.filter(c => c.type === type);
  const effectiveCatId = filteredCats.some(c => c.id === categoryId)
    ? categoryId
    : filteredCats[0]?.id ?? '';

  const handleAdd = async (): Promise<void> => {
    const amt = Number.parseFloat(amountText);
    if (!title.trim() || !Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid title and amount greater than 0.');
      return;
    }
    await addRecurringRule({
      type,
      title,
      amount: amt,
      categoryId: effectiveCatId,
      paymentMethodId: paymentMethods[0]?.id ?? '',
      frequency,
      startDateIso: nextDueDateIso,
      nextDueDateIso,
      merchant: '',
      notes: '',
      tags: [],
      autoPost,
      isActive: true,
    });
    setTitle('');
    setAmountText('');
    setError(null);
    setSheetOpen(false);
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Recurring Flows"
        subtitle="Automate recurring expenses and income"
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton
            title="New Rule"
            icon="plus"
            size="sm"
            onPress={() => setSheetOpen(true)}
          />
        }
      />

      {recurringRules.length === 0 ? (
        <EmptyState
          icon="repeat"
          title="No recurring rules yet"
          description="Set up monthly rent, salary, subscriptions, or weekly budgets so Trackify logs or reminds you on time."
          actionLabel="Create Recurring Rule"
          onAction={() => setSheetOpen(true)}
        />
      ) : (
        recurringRules.map(rule => {
          const cat = categoryMap.get(rule.categoryId);
          const isIncome = rule.type === 'income';
          return (
            <AppCard key={rule.id}>
              <View style={styles.ruleTop}>
                <View style={styles.ruleLeft}>
                  <View
                    style={[
                      styles.iconBox,
                      {
                        backgroundColor: `${cat?.color ?? colors.primary}20`,
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    <AppIcon
                      name={cat?.icon ?? 'repeat'}
                      size={18}
                      color={cat?.color ?? colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {rule.title}
                    </Text>
                    <Text
                      style={[typography.caption, { color: colors.textMuted }]}
                    >
                      {rule.frequency.toUpperCase()} · Next:{' '}
                      {formatShortDate(rule.nextDueDateIso)}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    typography.amountRow,
                    { color: isIncome ? colors.income : colors.expense },
                  ]}
                >
                  {formatCurrency(
                    isIncome ? rule.amount : -rule.amount,
                    preferences.currency,
                    { signed: true },
                  )}
                </Text>
              </View>

              <View
                style={[
                  styles.ruleActions,
                  {
                    borderTopColor: colors.border,
                    marginTop: spacing.sm,
                    paddingTop: spacing.sm,
                  },
                ]}
              >
                <View style={styles.toggleWrap}>
                  <Switch
                    value={rule.isActive}
                    onValueChange={() => {
                      toggleRecurringRule(rule.id).catch(() => undefined);
                    }}
                    trackColor={{
                      false: colors.borderStrong,
                      true: colors.primary,
                    }}
                  />
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textSecondary, marginLeft: 8 },
                    ]}
                  >
                    {rule.isActive ? 'Active' : 'Paused'}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDeleteId(rule.id)}
                >
                  <AppIcon name="trash" size={18} color={colors.danger} />
                </Pressable>
              </View>
            </AppCard>
          );
        })
      )}

      <BottomSheet
        visible={sheetOpen}
        title="New Recurring Rule"
        onClose={() => setSheetOpen(false)}
      >
        <View style={[styles.typeRow, { marginBottom: spacing.md }]}>
          {(['expense', 'income'] as const).map(item => {
            const active = type === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                onPress={() => setType(item)}
                style={[
                  styles.typeBtn,
                  {
                    borderRadius: radius.md,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {item === 'expense'
                    ? 'Recurring Expense'
                    : 'Recurring Income'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <AmountInput
          value={amountText}
          onChangeValue={v => {
            setAmountText(v);
            setError(null);
          }}
          currency={preferences.currency}
        />

        <InputField
          label="Title"
          value={title}
          onChangeText={t => {
            setTitle(t);
            setError(null);
          }}
          placeholder="e.g. Apartment Rent, Monthly Salary"
        />

        <CategorySelector
          categories={filteredCats}
          selectedCategoryId={effectiveCatId}
          onSelect={setCategoryId}
        />

        <Text
          style={[
            typography.label,
            { color: colors.textSecondary, marginBottom: spacing.xs + 2 },
          ]}
        >
          Frequency
        </Text>
        <View style={[styles.freqRow, { marginBottom: spacing.md }]}>
          {FREQUENCIES.map(f => {
            const active = frequency === f.id;
            return (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                onPress={() => setFrequency(f.id)}
                style={[
                  styles.freqChip,
                  {
                    borderRadius: radius.pill,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <DatePicker
          label="Next Due Date"
          valueIso={nextDueDateIso}
          onChangeIso={setNextDueDateIso}
          includeTime={false}
        />

        <View style={[styles.autoRow, { marginBottom: spacing.md }]}>
          <Text style={[typography.body, { color: colors.text }]}>
            Auto-create transaction when due
          </Text>
          <Switch
            value={autoPost}
            onValueChange={setAutoPost}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
          />
        </View>

        {error ? (
          <Text
            style={[
              typography.caption,
              { color: colors.danger, marginBottom: spacing.sm },
            ]}
          >
            {error}
          </Text>
        ) : null}

        <AppButton
          title="Save Recurring Rule"
          onPress={() => {
            handleAdd().catch(() => undefined);
          }}
          fullWidth
        />
      </BottomSheet>

      <ConfirmationDialog
        visible={deleteId !== null}
        title="Delete Recurring Rule?"
        message="Past transactions already logged will stay in your ledger."
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          const target = deleteId;
          setDeleteId(null);
          if (target) {
            deleteRecurringRule(target).catch(() => undefined);
          }
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  ruleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  ruleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  toggleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  typeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 1.5,
  },
  freqRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  freqChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  autoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
