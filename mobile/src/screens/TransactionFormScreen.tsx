import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AmountInput } from '../components/common/AmountInput';
import { AppButton } from '../components/common/AppButton';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { DatePicker } from '../components/common/DatePicker';
import { InputField } from '../components/common/InputField';
import { CategorySelector } from '../components/finance/CategorySelector';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { advanceRecurringDate } from '../services/recurring.service';
import { useTheme } from '../theme/ThemeContext';
import type {
  RecurringFrequency,
  TransactionType,
} from '../types/finance.types';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionForm'>;

const FREQUENCIES: ReadonlyArray<{ id: RecurringFrequency; label: string }> = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

export function TransactionFormScreen({
  navigation,
  route,
}: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    categories,
    paymentMethods,
    transactions,
    addTransaction,
    updateTransaction,
    addRecurringRule,
  } = useFinance();

  const editingId = route.params?.transactionId;
  const duplicateId = route.params?.duplicateFromId;
  const sourceTx = useMemo(
    () => transactions.find(t => t.id === (editingId ?? duplicateId)) ?? null,
    [transactions, editingId, duplicateId],
  );

  const isEditing = Boolean(editingId && sourceTx);

  const [type, setType] = useState<TransactionType>(
    sourceTx?.type ?? route.params?.initialType ?? 'expense',
  );
  const [title, setTitle] = useState(
    sourceTx ? (duplicateId ? `${sourceTx.title} (Copy)` : sourceTx.title) : '',
  );
  const [amountText, setAmountText] = useState(
    sourceTx ? String(sourceTx.amount) : '',
  );
  const [categoryId, setCategoryId] = useState(
    sourceTx?.categoryId ?? route.params?.initialCategoryId ?? '',
  );
  const [paymentMethodId, setPaymentMethodId] = useState(
    sourceTx?.paymentMethodId ?? paymentMethods[0]?.id ?? '',
  );
  const [occurredAtIso, setOccurredAtIso] = useState(
    sourceTx && !duplicateId
      ? sourceTx.occurredAtIso
      : new Date().toISOString(),
  );
  const [merchant, setMerchant] = useState(sourceTx?.merchant ?? '');
  const [tagsText, setTagsText] = useState(
    sourceTx ? sourceTx.tags.join(', ') : '',
  );
  const [notes, setNotes] = useState(sourceTx?.notes ?? '');

  const [makeRecurring, setMakeRecurring] = useState(false);
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    title?: string;
    amount?: string;
    category?: string;
  }>({});

  const filteredCategories = useMemo(
    () => categories.filter(c => c.type === type),
    [categories, type],
  );

  useEffect(() => {
    const valid = filteredCategories.some(c => c.id === categoryId);
    if (!valid && filteredCategories.length > 0) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [filteredCategories, categoryId]);

  useEffect(() => {
    if (!paymentMethodId && paymentMethods.length > 0) {
      setPaymentMethodId(paymentMethods[0].id);
    }
  }, [paymentMethodId, paymentMethods]);

  const handleSave = async (): Promise<void> => {
    const parsedAmount = Number.parseFloat(amountText);
    const nextErrors: typeof errors = {};

    if (!title.trim()) {
      nextErrors.title = 'Please enter a title.';
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0.';
    }
    if (!categoryId) {
      nextErrors.category = 'Select a category.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsText
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);

      if (isEditing && editingId) {
        await updateTransaction(editingId, {
          type,
          title,
          amount: parsedAmount,
          categoryId,
          paymentMethodId,
          occurredAtIso,
          merchant,
          notes,
          tags,
        });
      } else {
        let recurringRuleId: string | null = null;
        if (makeRecurring) {
          const rule = await addRecurringRule({
            type,
            title,
            amount: parsedAmount,
            categoryId,
            paymentMethodId,
            frequency,
            startDateIso: occurredAtIso,
            nextDueDateIso: advanceRecurringDate(occurredAtIso, frequency),
            merchant,
            notes,
            tags,
            autoPost: true,
            isActive: true,
          });
          recurringRuleId = rule.id;
        }
        await addTransaction({
          type,
          title,
          amount: parsedAmount,
          categoryId,
          paymentMethodId,
          occurredAtIso,
          merchant,
          notes,
          tags,
          recurringRuleId,
        });
      }
      navigation.goBack();
    } finally {
      setSubmitting(false);
    }
  };

  const accent = type === 'income' ? colors.income : colors.expense;

  return (
    <ScreenContainer bottomPadding={40}>
      <AppHeader
        title={
          isEditing
            ? 'Edit Transaction'
            : duplicateId
            ? 'Duplicate Transaction'
            : type === 'income'
            ? 'Record Income'
            : 'Add Expense'
        }
        subtitle="Saved locally on your device"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Expense vs Income Switcher */}
      <View
        style={[
          styles.typeSwitch,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.pill,
            padding: 4,
            marginBottom: spacing.md,
          },
        ]}
      >
        {(['expense', 'income'] as const).map(item => {
          const active = type === item;
          const itemAccent = item === 'income' ? colors.income : colors.primary;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setType(item)}
              style={[
                styles.typeBtn,
                {
                  borderRadius: radius.pill,
                  backgroundColor: active ? itemAccent : 'transparent',
                },
              ]}
            >
              <AppIcon
                name={item === 'income' ? 'arrow-down' : 'arrow-up'}
                size={15}
                color={active ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  typography.label,
                  {
                    color: active ? '#FFFFFF' : colors.textSecondary,
                    marginLeft: 6,
                  },
                ]}
              >
                {item === 'income' ? 'INCOME' : 'EXPENSE'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <AmountInput
        value={amountText}
        onChangeValue={v => {
          setAmountText(v);
          setErrors(prev => ({ ...prev, amount: undefined }));
        }}
        currency={preferences.currency}
        accentColor={accent}
        error={errors.amount}
      />

      <InputField
        label={type === 'income' ? 'Income Source / Title' : 'Expense Title'}
        value={title}
        onChangeText={v => {
          setTitle(v);
          setErrors(prev => ({ ...prev, title: undefined }));
        }}
        placeholder={
          type === 'income'
            ? 'e.g. Monthly Salary, Design Retainer'
            : 'e.g. Groceries, Coffee, Electricity Bill'
        }
        error={errors.title}
        leftIcon="edit"
      />

      <CategorySelector
        categories={filteredCategories}
        selectedCategoryId={categoryId}
        onSelect={id => {
          setCategoryId(id);
          setErrors(prev => ({ ...prev, category: undefined }));
        }}
        onAddCategory={() => navigation.navigate('CategoryManager')}
      />
      {errors.category ? (
        <Text
          style={[
            typography.caption,
            { color: colors.danger, marginBottom: spacing.sm },
          ]}
        >
          {errors.category}
        </Text>
      ) : null}

      <DatePicker
        label="Date & Time"
        valueIso={occurredAtIso}
        onChangeIso={setOccurredAtIso}
      />

      {/* Payment Method */}
      <View style={{ marginBottom: spacing.md }}>
        <Text
          style={[
            typography.label,
            { color: colors.textSecondary, marginBottom: spacing.sm },
          ]}
        >
          Payment Method
        </Text>
        <View style={styles.pmRow}>
          {paymentMethods.map(pm => {
            const active = pm.id === paymentMethodId;
            return (
              <Pressable
                key={pm.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setPaymentMethodId(pm.id)}
                style={[
                  styles.pmChip,
                  {
                    borderRadius: radius.md,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surface,
                  },
                ]}
              >
                <AppIcon
                  name={pm.icon}
                  size={15}
                  color={active ? colors.primary : colors.textMuted}
                />
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.primary : colors.textSecondary,
                      fontWeight: active ? '700' : '500',
                    },
                  ]}
                >
                  {pm.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <InputField
        label="Merchant / Payer (Optional)"
        value={merchant}
        onChangeText={setMerchant}
        placeholder={
          type === 'income' ? 'e.g. Acme Corp' : 'e.g. Trader Joe’s, Amazon'
        }
        leftIcon="wallet"
      />

      <InputField
        label="Tags (Optional, comma-separated)"
        value={tagsText}
        onChangeText={setTagsText}
        placeholder="e.g. work, lunch, essential"
        leftIcon="tag"
        autoCapitalize="none"
      />

      <InputField
        label="Description / Notes (Optional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="Add any extra context or receipt notes…"
        multiline
        numberOfLines={3}
      />

      {!isEditing ? (
        <View
          style={[
            styles.recurringBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: spacing.md,
              marginBottom: spacing.lg,
            },
          ]}
        >
          <View style={styles.recurringTop}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                Repeat as recurring {type}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Automatically log future occurrences on schedule
              </Text>
            </View>
            <Switch
              value={makeRecurring}
              onValueChange={setMakeRecurring}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
            />
          </View>
          {makeRecurring ? (
            <View style={[styles.freqRow, { marginTop: spacing.sm }]}>
              {FREQUENCIES.map(freq => {
                const active = frequency === freq.id;
                return (
                  <Pressable
                    key={freq.id}
                    accessibilityRole="button"
                    onPress={() => setFrequency(freq.id)}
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
                        {
                          color: active ? colors.primary : colors.textSecondary,
                          fontWeight: active ? '700' : '500',
                        },
                      ]}
                    >
                      {freq.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      <AppButton
        title={
          isEditing
            ? 'Save Changes'
            : `Save ${type === 'income' ? 'Income' : 'Expense'}`
        }
        size="lg"
        disabled={submitting}
        onPress={() => {
          handleSave().catch(() => undefined);
        }}
        fullWidth
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  typeSwitch: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  pmRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pmChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 6,
  },
  recurringBox: {
    borderWidth: 1,
  },
  recurringTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
});
