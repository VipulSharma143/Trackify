import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from '../common/AppIcon';
import { BottomSheet } from '../common/BottomSheet';
import { useTheme } from '../../theme/ThemeContext';
import { triggerSelectionHaptic } from '../../utils/haptics';

export type QuickAddTarget =
  | 'expense'
  | 'income'
  | 'group'
  | 'task'
  | 'habit'
  | 'note'
  | 'goal'
  | 'event';

type QuickAddSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (target: QuickAddTarget) => void;
};

const QUICK_ADD_OPTIONS: Array<{
  id: QuickAddTarget;
  label: string;
  subtitle: string;
  icon: AppIconName;
}> = [
  {
    id: 'expense',
    label: 'Add Expense',
    subtitle: 'Record spending with category & method',
    icon: 'arrow-up',
  },
  {
    id: 'income',
    label: 'Add Income',
    subtitle: 'Salary, freelance, or other earnings',
    icon: 'arrow-down',
  },
  {
    id: 'group',
    label: 'Group / Split Bill',
    subtitle: 'Share bills, split equally & track balances',
    icon: 'users',
  },
  {
    id: 'task',
    label: 'New Task',
    subtitle: 'Priority, due date & recurring schedule',
    icon: 'tasks',
  },
  {
    id: 'habit',
    label: 'New Habit',
    subtitle: 'Build daily streaks & track progress',
    icon: 'habits',
  },
  {
    id: 'event',
    label: 'Calendar Event',
    subtitle: 'Schedule date, reminder & deadline',
    icon: 'calendar',
  },
  {
    id: 'note',
    label: 'Quick Note',
    subtitle: 'Pin thoughts, tags & checklists',
    icon: 'notes',
  },
  {
    id: 'goal',
    label: 'Savings / Goal',
    subtitle: 'Track target milestones & deposits',
    icon: 'goals',
  },
];

export function QuickAddSheet({
  visible,
  onClose,
  onSelect,
}: QuickAddSheetProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <BottomSheet
      visible={visible}
      title="Quick Add"
      subtitle="Create any financial or personal record"
      onClose={onClose}
    >
      <View style={styles.grid}>
        {QUICK_ADD_OPTIONS.map(opt => (
          <Pressable
            key={opt.id}
            accessibilityRole="button"
            onPress={() => {
              triggerSelectionHaptic();
              onClose();
              onSelect(opt.id);
            }}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.sm + 4,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radius.sm,
                },
              ]}
            >
              <AppIcon name={opt.icon} size={18} color={colors.primary} />
            </View>
            <View style={styles.textCol}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                {opt.label}
              </Text>
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                {opt.subtitle}
              </Text>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1 },
});
