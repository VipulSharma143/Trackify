import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useLife } from '../context/LifeContext';
import { useToast } from '../context/ToastContext';
import { getHabitStats, toDateKey } from '../services/lifeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type { HabitItem } from '../types/life.types';
import type { RootStackParamList } from '../types/navigation.types';
import { triggerSuccessHaptic } from '../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Habits'>;

const HABIT_COLORS = [
  '#D71921',
  '#059669',
  '#2563EB',
  '#D97706',
  '#7C3AED',
  '#0891B2',
];
const HABIT_CATEGORIES = [
  'Wellness',
  'Finance',
  'Learning',
  'Fitness',
  'Focus',
];

export function HabitsScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { habits, habitLogs, addHabit, toggleHabitDate, deleteHabit } =
    useLife();
  const { showToast } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<HabitItem | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Wellness');
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [reminderTime, setReminderTime] = useState('08:30');
  const [errorText, setErrorText] = useState<string | null>(null);

  const todayKey = toDateKey(new Date());

  const enriched = useMemo(
    () =>
      habits.map(h => ({
        habit: h,
        stats: getHabitStats(h, habitLogs),
      })),
    [habitLogs, habits],
  );

  const completedTodayCount = enriched.filter(
    e => e.stats.todayCompleted,
  ).length;
  const bestOverallStreak = enriched.reduce(
    (max, e) => Math.max(max, e.stats.bestStreak),
    0,
  );

  const handleSave = async () => {
    if (!title.trim()) {
      setErrorText('Enter a habit name.');
      return;
    }
    await addHabit({
      title: title.trim(),
      description: description.trim(),
      category,
      color,
      frequency: 'daily',
      targetPerPeriod: 1,
      reminderTime: reminderTime.trim() || null,
    });
    triggerSuccessHaptic();
    showToast({ message: 'Habit created.', kind: 'success' });
    setTitle('');
    setDescription('');
    setSheetOpen(false);
  };

  return (
    <ScreenContainer screenId="life">
      <AppHeader
        title="Habits"
        subtitle={`${completedTodayCount}/${habits.length} done today • Best streak ${bestOverallStreak}d`}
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

      {enriched.length === 0 ? (
        <EmptyState
          icon="habits"
          title="No habits tracked yet"
          description="Build daily discipline with streaks, weekly progress strips, and 30-day completion analytics."
          actionLabel="Add Habit"
          onAction={() => setSheetOpen(true)}
        />
      ) : (
        enriched.map(({ habit, stats }) => (
          <AppCard key={habit.id}>
            <View style={styles.headerRow}>
              <View style={styles.titleBlock}>
                <View style={styles.titleLine}>
                  <View
                    style={[styles.colorDot, { backgroundColor: habit.color }]}
                  />
                  <Text style={[typography.subheading, { color: colors.text }]}>
                    {habit.title}
                  </Text>
                </View>
                <Text
                  style={[
                    typography.micro,
                    { color: colors.textMuted, marginTop: 2 },
                  ]}
                >
                  {habit.category} • Streak {stats.currentStreak}d • Best{' '}
                  {stats.bestStreak}d • 30d: {stats.completionRate30d}%
                </Text>
              </View>

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Check in ${habit.title}`}
                  onPress={() => {
                    triggerSuccessHaptic();
                    toggleHabitDate(habit.id, todayKey);
                  }}
                  style={[
                    styles.checkPill,
                    {
                      backgroundColor: stats.todayCompleted
                        ? habit.color
                        : colors.surfaceMuted,
                      borderColor: stats.todayCompleted
                        ? habit.color
                        : colors.borderStrong,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <AppIcon
                    name="check"
                    size={15}
                    color={stats.todayCompleted ? '#FFFFFF' : colors.text}
                  />
                  <Text
                    style={[
                      typography.micro,
                      {
                        color: stats.todayCompleted ? '#FFFFFF' : colors.text,
                      },
                    ]}
                  >
                    {stats.todayCompleted ? 'Done' : 'Log'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityLabel={`Delete ${habit.title}`}
                  onPress={() => setConfirmDelete(habit)}
                  style={{ padding: 6 }}
                >
                  <AppIcon name="trash" size={16} color={colors.danger} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.weekStrip, { marginTop: spacing.md }]}>
              {stats.weeklyDots.map(dot => (
                <Pressable
                  key={dot.dateKey}
                  onPress={() => toggleHabitDate(habit.id, dot.dateKey)}
                  style={styles.dayCol}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      {
                        backgroundColor: dot.completed
                          ? habit.color
                          : colors.surfaceMuted,
                        borderColor:
                          dot.dateKey === todayKey
                            ? colors.text
                            : dot.completed
                            ? habit.color
                            : colors.border,
                      },
                    ]}
                  >
                    {dot.completed ? (
                      <AppIcon name="check" size={12} color="#FFFFFF" />
                    ) : null}
                  </View>
                  <Text style={[typography.micro, { color: colors.textMuted }]}>
                    {dot.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </AppCard>
        ))
      )}

      <BottomSheet
        visible={sheetOpen}
        title="New Daily Habit"
        subtitle="Track streaks and consistency locally"
        onClose={() => setSheetOpen(false)}
      >
        <InputField
          label="Habit Name"
          value={title}
          onChangeText={val => {
            setTitle(val);
            setErrorText(null);
          }}
          placeholder="e.g. Log expenses daily"
          error={errorText}
        />
        <InputField
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Why this habit matters…"
        />
        <InputField
          label="Reminder Time (optional)"
          value={reminderTime}
          onChangeText={setReminderTime}
          placeholder="08:30"
        />

        <Text
          style={[
            typography.label,
            styles.label,
            { color: colors.textSecondary },
          ]}
        >
          CATEGORY
        </Text>
        <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
          {HABIT_CATEGORIES.map(c => {
            const active = category === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? colors.primary
                      : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.micro,
                    { color: active ? colors.onPrimary : colors.textSecondary },
                  ]}
                >
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text
          style={[
            typography.label,
            styles.label,
            { color: colors.textSecondary },
          ]}
        >
          COLOR
        </Text>
        <View style={[styles.chipRow, { marginBottom: spacing.lg }]}>
          {HABIT_COLORS.map(hex => (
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

        <AppButton title="Create Habit" fullWidth onPress={handleSave} />
      </BottomSheet>

      <ConfirmationDialog
        visible={Boolean(confirmDelete)}
        title="Move Habit to Trash?"
        message={`"${
          confirmDelete?.title ?? ''
        }" will be moved to Trash while preserving logs if restored.`}
        confirmLabel="Move to Trash"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await deleteHabit(confirmDelete.id);
            showToast({ message: 'Habit moved to Trash.', kind: 'info' });
          }
          setConfirmDelete(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleBlock: { flex: 1, minWidth: 0 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  colorDot: { width: 10, height: 10, borderRadius: 5 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  checkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  weekStrip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayCol: { flex: 1, alignItems: 'center', gap: 5 },
  dayCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { marginBottom: 6, letterSpacing: 0.8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 2.5 },
});
