import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AmountInput } from '../components/common/AmountInput';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { useToast } from '../context/ToastContext';
import { getGoalProgress } from '../services/lifeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type { GoalItem, GoalKind } from '../types/life.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency } from '../utils/format';
import { triggerSuccessHaptic } from '../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Goals'>;

const GOAL_COLORS = ['#059669', '#2563EB', '#D71921', '#D97706', '#7C3AED'];

export function GoalsScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { preferences } = useFinance();
  const { goals, addGoal, contributeToGoal, deleteGoal } = useLife();
  const { showToast } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [contributeGoal, setContributeGoal] = useState<GoalItem | null>(null);
  const [deltaAmount, setDeltaAmount] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<GoalItem | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<GoalKind>('savings');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [unitLabel, setUnitLabel] = useState('milestones');
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleSave = async () => {
    const targetNum = Number(targetAmount);
    const currentNum = Number(currentAmount || '0');
    if (!title.trim()) {
      setErrorText('Enter a goal title.');
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      setErrorText('Enter a valid target > 0.');
      return;
    }
    await addGoal({
      title: title.trim(),
      description: description.trim(),
      kind,
      targetAmount: targetNum,
      currentAmount: Number.isFinite(currentNum) ? Math.max(0, currentNum) : 0,
      unitLabel: kind === 'personal' ? unitLabel.trim() || 'steps' : '',
      color,
    });
    triggerSuccessHaptic();
    showToast({ message: 'Goal created.', kind: 'success' });
    setTitle('');
    setDescription('');
    setTargetAmount('');
    setCurrentAmount('0');
    setSheetOpen(false);
  };

  const handleContribute = async () => {
    if (!contributeGoal) return;
    const val = Number(deltaAmount);
    if (!Number.isFinite(val) || val === 0) return;
    await contributeToGoal(contributeGoal.id, val);
    triggerSuccessHaptic();
    showToast({ message: 'Goal progress updated.', kind: 'success' });
    setDeltaAmount('');
    setContributeGoal(null);
  };

  const formatGoalAmount = (goal: GoalItem, amount: number) =>
    goal.kind === 'savings'
      ? formatCurrency(amount, preferences.currency)
      : `${amount} ${goal.unitLabel || 'units'}`;

  return (
    <ScreenContainer screenId="life">
      <AppHeader
        title="Goals"
        subtitle={`${
          goals.filter(g => getGoalProgress(g).isCompleted).length
        }/${goals.length} completed`}
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton
            title="New"
            size="sm"
            icon="plus"
            onPress={() => {
              setErrorText(null);
              setSheetOpen(true);
            }}
          />
        }
      />

      {goals.length === 0 ? (
        <EmptyState
          icon="goals"
          title="No goals yet"
          description="Set savings targets or personal milestones and track progress over time."
          actionLabel="Create Goal"
          onAction={() => setSheetOpen(true)}
        />
      ) : (
        goals.map(goal => {
          const prog = getGoalProgress(goal);
          return (
            <AppCard key={goal.id}>
              <View style={styles.topRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleLine}>
                    <Text
                      style={[typography.subheading, { color: colors.text }]}
                    >
                      {goal.title}
                    </Text>
                    {prog.isCompleted ? (
                      <View
                        style={[
                          styles.doneTag,
                          {
                            backgroundColor: colors.incomeSoft,
                            borderRadius: radius.pill,
                          },
                        ]}
                      >
                        <Text
                          style={[typography.micro, { color: colors.success }]}
                        >
                          DONE
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    style={[
                      typography.micro,
                      { color: colors.textMuted, marginTop: 2 },
                    ]}
                  >
                    {goal.kind === 'savings' ? 'Savings Goal' : 'Personal Goal'}
                  </Text>
                </View>

                <Pressable
                  onPress={() => setConfirmDelete(goal)}
                  style={{ padding: 6 }}
                >
                  <AppIcon name="trash" size={16} color={colors.danger} />
                </Pressable>
              </View>

              <View style={[styles.amountsRow, { marginTop: spacing.sm }]}>
                <Text style={[typography.amountRow, { color: colors.text }]}>
                  {formatGoalAmount(goal, goal.currentAmount)}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  of {formatGoalAmount(goal, goal.targetAmount)} ({prog.percent}
                  %)
                </Text>
              </View>

              <View
                style={[
                  styles.track,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderRadius: radius.pill,
                    marginVertical: spacing.sm,
                  },
                ]}
              >
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${prog.percent}%`,
                      backgroundColor: prog.isCompleted
                        ? colors.success
                        : goal.color,
                      borderRadius: radius.pill,
                    },
                  ]}
                />
              </View>

              <View style={styles.footerRow}>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {prog.isCompleted
                    ? 'Target reached'
                    : `${formatGoalAmount(
                        goal,
                        prog.remainingAmount,
                      )} remaining`}
                </Text>
                <AppButton
                  title="Add Progress"
                  size="sm"
                  variant="secondary"
                  icon="plus"
                  onPress={() => {
                    setContributeGoal(goal);
                    setDeltaAmount('');
                  }}
                />
              </View>
            </AppCard>
          );
        })
      )}

      <BottomSheet
        visible={sheetOpen}
        title="New Goal"
        subtitle="Track financial savings or personal targets"
        onClose={() => setSheetOpen(false)}
      >
        <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
          {(['savings', 'personal'] as const).map(k => (
            <Pressable
              key={k}
              onPress={() => setKind(k)}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    kind === k ? colors.primary : colors.surfaceMuted,
                  borderColor: kind === k ? colors.primary : colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  {
                    color: kind === k ? colors.onPrimary : colors.textSecondary,
                    textTransform: 'capitalize',
                  },
                ]}
              >
                {k} Goal
              </Text>
            </Pressable>
          ))}
        </View>

        <InputField
          label="Title"
          value={title}
          onChangeText={val => {
            setTitle(val);
            setErrorText(null);
          }}
          placeholder={kind === 'savings' ? 'Emergency Fund' : 'Read 24 Books'}
          error={errorText}
        />

        {kind === 'savings' ? (
          <AmountInput
            label="Target Amount"
            value={targetAmount}
            onChangeValue={setTargetAmount}
            currency={preferences.currency}
          />
        ) : (
          <>
            <InputField
              label="Target Value"
              value={targetAmount}
              onChangeText={setTargetAmount}
              keyboardType="numeric"
              placeholder="24"
            />
            <InputField
              label="Unit Label"
              value={unitLabel}
              onChangeText={setUnitLabel}
              placeholder="books / km / hours"
            />
          </>
        )}

        <InputField
          label="Starting Progress"
          value={currentAmount}
          onChangeText={setCurrentAmount}
          keyboardType="numeric"
        />

        <InputField
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Optional target notes…"
        />

        <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
          {GOAL_COLORS.map(hex => (
            <Pressable
              key={hex}
              onPress={() => setColor(hex)}
              style={[
                styles.swatch,
                {
                  backgroundColor: hex,
                  borderColor: color === hex ? colors.text : 'transparent',
                },
              ]}
            />
          ))}
        </View>

        <AppButton title="Create Goal" fullWidth onPress={handleSave} />
      </BottomSheet>

      <BottomSheet
        visible={Boolean(contributeGoal)}
        title="Add Progress"
        subtitle={contributeGoal?.title}
        onClose={() => setContributeGoal(null)}
      >
        {contributeGoal?.kind === 'savings' ? (
          <AmountInput
            label="Deposit Amount"
            value={deltaAmount}
            onChangeValue={setDeltaAmount}
            currency={preferences.currency}
          />
        ) : (
          <InputField
            label="Increment Value"
            value={deltaAmount}
            onChangeText={setDeltaAmount}
            keyboardType="numeric"
            placeholder="1"
          />
        )}
        <AppButton title="Save Progress" fullWidth onPress={handleContribute} />
      </BottomSheet>

      <ConfirmationDialog
        visible={Boolean(confirmDelete)}
        title="Move Goal to Trash?"
        message={`"${confirmDelete?.title ?? ''}" will be moved to Trash.`}
        confirmLabel="Move to Trash"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await deleteGoal(confirmDelete.id);
            showToast({ message: 'Goal moved to Trash.', kind: 'info' });
          }
          setConfirmDelete(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  doneTag: { paddingHorizontal: 8, paddingVertical: 2 },
  amountsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  track: { height: 8, overflow: 'hidden' },
  fill: { height: '100%' },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  swatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 2 },
});
