import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AmountInput } from '../components/common/AmountInput';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { DatePicker } from '../components/common/DatePicker';
import { StatusDot } from '../components/common/DotMatrix';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useGroups } from '../context/GroupContext';
import { useToast } from '../context/ToastContext';
import { withAlpha } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import type { SplitMethod } from '../types/group.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency } from '../utils/format';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../utils/haptics';
import {
  calculateExpenseShares,
  type SplitInput,
  validateSplitInputs,
} from '../utils/splitCalculator';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupExpenseForm'>;

const SPLIT_METHOD_OPTIONS: ReadonlyArray<{
  id: SplitMethod;
  label: string;
}> = [
  { id: 'equal', label: 'Equal' },
  { id: 'exact', label: 'Exact' },
  { id: 'percentage', label: 'Percent %' },
  { id: 'shares', label: 'Shares' },
];

export function GroupExpenseFormScreen({
  navigation,
  route,
}: Props): React.JSX.Element {
  const { groupId, expenseId } = route.params;
  const { colors, radius, spacing, typography } = useTheme();
  const { categories } = useFinance();
  const {
    getGroupById,
    getGroupExpensesForGroup,
    addGroupExpense,
    updateGroupExpense,
  } = useGroups();
  const { showToast } = useToast();

  const group = getGroupById(groupId);
  const existingExpense = useMemo(
    () =>
      expenseId
        ? getGroupExpensesForGroup(groupId).find(e => e.id === expenseId) ??
          null
        : null,
    [expenseId, getGroupExpensesForGroup, groupId],
  );

  const [title, setTitle] = useState(existingExpense?.title ?? '');
  const [amountText, setAmountText] = useState(
    existingExpense ? String(existingExpense.totalAmount) : '',
  );
  const [paidByMemberId, setPaidByMemberId] = useState(
    existingExpense?.paidByMemberId ??
      group?.members.find(m => m.isCurrentUser)?.id ??
      group?.members[0]?.id ??
      '',
  );
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    () => existingExpense?.participants ?? group?.members.map(m => m.id) ?? [],
  );
  const [splitMethod, setSplitMethod] = useState<SplitMethod>(
    existingExpense?.splitMethod ?? 'equal',
  );
  const [customValues, setCustomValues] = useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      if (existingExpense) {
        for (const share of existingExpense.shares) {
          if (existingExpense.splitMethod === 'percentage') {
            map[share.memberId] = String(share.percentage ?? 0);
          } else if (existingExpense.splitMethod === 'shares') {
            map[share.memberId] = String(share.weightShares ?? 1);
          } else if (
            existingExpense.splitMethod === 'exact' ||
            existingExpense.splitMethod === 'unequal'
          ) {
            map[share.memberId] = String(share.amountOwed);
          }
        }
      }
      return map;
    },
  );
  const [occurredAtIso, setOccurredAtIso] = useState(
    existingExpense?.occurredAtIso ?? new Date().toISOString(),
  );
  const [categoryId, setCategoryId] = useState(
    existingExpense?.categoryId ?? 'cat_exp_food',
  );
  const [notes, setNotes] = useState(existingExpense?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const expenseCategories = useMemo(
    () => categories.filter(c => c.type === 'expense').slice(0, 6),
    [categories],
  );

  // Sync defaults if group loads asynchronously
  useEffect(() => {
    if (!group) return;
    if (!paidByMemberId && group.members.length > 0) {
      setPaidByMemberId(
        group.members.find(m => m.isCurrentUser)?.id ?? group.members[0].id,
      );
    }
    if (!existingExpense && selectedParticipants.length === 0) {
      setSelectedParticipants(group.members.map(m => m.id));
    }
  }, [existingExpense, group, paidByMemberId, selectedParticipants.length]);

  const parsedTotal = Number.parseFloat(amountText) || 0;

  const splitInputs = useMemo<SplitInput[]>(() => {
    const count = Math.max(1, selectedParticipants.length);
    return selectedParticipants.map(memberId => {
      const raw = Number.parseFloat(customValues[memberId] ?? '');
      if (splitMethod === 'percentage') {
        return {
          memberId,
          percentage: Number.isFinite(raw)
            ? raw
            : Number((100 / count).toFixed(2)),
        };
      }
      if (splitMethod === 'shares') {
        return {
          memberId,
          weightShares: Number.isFinite(raw) ? raw : 1,
        };
      }
      if (splitMethod === 'exact' || splitMethod === 'unequal') {
        return {
          memberId,
          exactAmount: Number.isFinite(raw) ? raw : 0,
        };
      }
      return { memberId };
    });
  }, [customValues, selectedParticipants, splitMethod]);

  const validation = useMemo(
    () => validateSplitInputs(parsedTotal, splitMethod, splitInputs),
    [parsedTotal, splitInputs, splitMethod],
  );

  const previewShares = useMemo(
    () =>
      parsedTotal > 0 && selectedParticipants.length > 0
        ? calculateExpenseShares(
            parsedTotal,
            paidByMemberId,
            splitMethod,
            splitInputs,
          )
        : [],
    [
      paidByMemberId,
      parsedTotal,
      selectedParticipants.length,
      splitInputs,
      splitMethod,
    ],
  );

  if (!group) {
    return (
      <ScreenContainer>
        <AppHeader
          title="Group Expense"
          showBack
          onBack={() => navigation.goBack()}
        />
        <AppCard>
          <EmptyState
            icon="users"
            title="Group not found"
            description="Return to Groups and select an active group."
            actionLabel="GO BACK"
            onAction={() => navigation.goBack()}
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  const toggleParticipant = (memberId: string) => {
    triggerSelectionHaptic();
    setSelectedParticipants(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId],
    );
  };

  const applySplitMethod = (nextMethod: SplitMethod) => {
    triggerSelectionHaptic();
    setSplitMethod(nextMethod);
    const count = Math.max(1, selectedParticipants.length);
    const seed: Record<string, string> = {};
    selectedParticipants.forEach((id, idx) => {
      if (nextMethod === 'percentage') {
        const base = Math.floor(100 / count);
        seed[id] = String(idx === 0 ? 100 - base * (count - 1) : base);
      } else if (nextMethod === 'shares') {
        seed[id] = customValues[id] || '1';
      } else if (nextMethod === 'exact') {
        const each =
          parsedTotal > 0 ? Number((parsedTotal / count).toFixed(2)) : 0;
        seed[id] = each > 0 ? String(each) : '';
      }
    });
    if (nextMethod !== 'equal') {
      setCustomValues(seed);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      showToast({ message: 'Please enter an expense title.', kind: 'error' });
      return;
    }
    if (!validation.valid) {
      showToast({
        message: validation.error || 'Please check split values.',
        kind: 'error',
      });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        groupId: group.id,
        title,
        totalAmount: parsedTotal,
        paidByMemberId,
        participants: selectedParticipants,
        splitMethod,
        splitInputs,
        occurredAtIso,
        categoryId,
        notes,
      };
      if (existingExpense) {
        await updateGroupExpense(existingExpense.id, payload);
        showToast({
          message: 'Expense updated and balances recalculated.',
          kind: 'success',
        });
      } else {
        await addGroupExpense(payload);
        showToast({
          message: 'Expense added and balances updated.',
          kind: 'success',
        });
      }
      triggerSuccessHaptic();
      navigation.goBack();
    } catch (err) {
      showToast({
        message:
          err instanceof Error ? err.message : 'Unable to save group expense.',
        kind: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const memberName = (id: string) =>
    group.members.find(m => m.id === id)?.displayName ?? 'Member';

  return (
    <ScreenContainer>
      <AppHeader
        title={existingExpense ? 'Edit Group Expense' : 'Add Group Expense'}
        subtitle={group.name}
        showBack
        onBack={() => navigation.goBack()}
      />

      <InputField
        label="Expense Title / Description"
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Dinner, Cab ride, Hotel"
      />

      <AmountInput
        label="Total Amount Paid"
        value={amountText}
        onChangeValue={setAmountText}
        currency={group.currency}
      />

      {/* Paid By */}
      <AppCard title="Paid By" subtitle="Who paid the full amount?">
        <View style={styles.chipRow}>
          {group.members.map(member => {
            const active = paidByMemberId === member.id;
            return (
              <Pressable
                key={member.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  triggerSelectionHaptic();
                  setPaidByMemberId(member.id);
                }}
                style={[
                  styles.memberChip,
                  {
                    backgroundColor: active
                      ? colors.primary
                      : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <StatusDot
                  color={active ? colors.onPrimary : member.avatarColor}
                  size={7}
                />
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.onPrimary : colors.text,
                      fontWeight: active ? '700' : '500',
                    },
                  ]}
                >
                  {member.displayName}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      {/* Participants */}
      <AppCard
        title="Split Between"
        subtitle={`Shared among ${selectedParticipants.length} of ${
          group.members.length
        } member${group.members.length === 1 ? '' : 's'}`}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              triggerSelectionHaptic();
              const allIds = group.members.map(m => m.id);
              setSelectedParticipants(
                selectedParticipants.length === group.members.length
                  ? []
                  : allIds,
              );
            }}
          >
            <Text style={[typography.micro, { color: colors.primary }]}>
              {selectedParticipants.length === group.members.length
                ? 'CLEAR ALL'
                : 'SELECT ALL'}
            </Text>
          </Pressable>
        }
      >
        <View style={styles.chipRow}>
          {group.members.map(member => {
            const included = selectedParticipants.includes(member.id);
            return (
              <Pressable
                key={member.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: included }}
                onPress={() => toggleParticipant(member.id)}
                style={[
                  styles.memberChip,
                  {
                    backgroundColor: included
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                    borderColor: included ? colors.primary : colors.border,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <AppIcon
                  name={included ? 'check' : 'plus'}
                  size={12}
                  color={included ? colors.primary : colors.textMuted}
                />
                <Text
                  style={[
                    typography.caption,
                    {
                      color: included ? colors.primary : colors.textSecondary,
                      fontWeight: included ? '700' : '500',
                    },
                  ]}
                >
                  {member.displayName}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text
          style={[
            typography.micro,
            {
              color: colors.textMuted,
              marginTop: spacing.md,
              marginBottom: spacing.xs,
            },
          ]}
        >
          SPLIT METHOD
        </Text>
        <View style={styles.chipRow}>
          {SPLIT_METHOD_OPTIONS.map(opt => {
            const active = splitMethod === opt.id;
            return (
              <Pressable
                key={opt.id}
                accessibilityRole="button"
                onPress={() => applySplitMethod(opt.id)}
                style={[
                  styles.methodChip,
                  {
                    backgroundColor: active ? colors.text : colors.surfaceMuted,
                    borderColor: active ? colors.text : colors.border,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.micro,
                    {
                      color: active ? colors.textInverse : colors.textSecondary,
                      fontWeight: active ? '700' : '600',
                    },
                  ]}
                >
                  {opt.label.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {splitMethod !== 'equal' && selectedParticipants.length > 0 ? (
          <View style={{ marginTop: spacing.md }}>
            {selectedParticipants.map(memberId => (
              <InputField
                key={memberId}
                label={
                  splitMethod === 'percentage'
                    ? `${memberName(memberId)} (%)`
                    : splitMethod === 'shares'
                    ? `${memberName(memberId)} (Weight Shares)`
                    : `${memberName(memberId)} (${group.currency})`
                }
                value={customValues[memberId] ?? ''}
                onChangeText={val =>
                  setCustomValues(prev => ({
                    ...prev,
                    [memberId]: val.replace(/[^0-9.]/g, ''),
                  }))
                }
                keyboardType="decimal-pad"
                placeholder="0"
              />
            ))}
          </View>
        ) : null}
      </AppCard>

      {/* Live Split Summary Preview */}
      <AppCard
        title="Split Breakdown"
        subtitle={
          parsedTotal > 0 && selectedParticipants.length > 0
            ? `${memberName(paidByMemberId)} paid ${formatCurrency(
                parsedTotal,
                group.currency,
              )} · Split among ${selectedParticipants.length}`
            : 'Enter total amount and select participants'
        }
        elevated
      >
        {parsedTotal > 0 && !validation.valid ? (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor: withAlpha(colors.danger, 0.12),
                borderRadius: radius.md,
                marginBottom: spacing.sm,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.danger }]}>
              {validation.error}
            </Text>
          </View>
        ) : null}

        {previewShares.length > 0 ? (
          previewShares.map(share => {
            const isPayer = share.memberId === paidByMemberId;
            return (
              <View
                key={share.memberId}
                style={[styles.shareRow, { borderBottomColor: colors.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>
                    {memberName(share.memberId)}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {isPayer
                      ? `Paid ${formatCurrency(parsedTotal, group.currency)}`
                      : `Owes ${memberName(paidByMemberId)}`}
                  </Text>
                </View>
                <Text
                  style={[
                    typography.amountRow,
                    { color: isPayer ? colors.income : colors.primary },
                  ]}
                >
                  {formatCurrency(share.amountOwed, group.currency)}
                </Text>
              </View>
            );
          })
        ) : (
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Per-person shares will calculate live here.
          </Text>
        )}
      </AppCard>

      <DatePicker
        label="Expense Date"
        valueIso={occurredAtIso}
        onChangeIso={setOccurredAtIso}
      />

      {expenseCategories.length > 0 ? (
        <View style={{ marginBottom: spacing.sm }}>
          <Text
            style={[
              typography.micro,
              { color: colors.textMuted, marginBottom: spacing.xs },
            ]}
          >
            CATEGORY
          </Text>
          <View style={styles.chipRow}>
            {expenseCategories.map(cat => {
              const active = cat.id === categoryId;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategoryId(cat.id)}
                  style={[
                    styles.methodChip,
                    {
                      backgroundColor: active
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                      borderColor: active ? colors.primary : colors.border,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.micro,
                      { color: active ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <InputField
        label="Notes (Optional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="Any helpful context about this bill"
        multiline
        numberOfLines={2}
      />

      <AppButton
        title={
          saving
            ? 'Saving…'
            : existingExpense
            ? 'Update Group Expense'
            : 'Save Group Expense'
        }
        icon="check"
        fullWidth
        disabled={saving}
        onPress={handleSave}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  methodChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  errorBanner: {
    padding: 10,
  },
  shareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
