import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton } from './AppButton';
import { AppIcon } from './AppIcon';
import { BottomSheet } from './BottomSheet';
import { DEFAULT_DASHBOARD_WIDGETS } from '../../storage/seedDefaults';
import { useTheme } from '../../theme/ThemeContext';
import type { DashboardWidgetConfig } from '../../types/life.types';

type DashboardCustomizerSheetProps = {
  visible: boolean;
  widgets: DashboardWidgetConfig[];
  onClose: () => void;
  onSave: (nextWidgets: DashboardWidgetConfig[]) => void;
};

export function DashboardCustomizerSheet({
  visible,
  widgets,
  onClose,
  onSave,
}: DashboardCustomizerSheetProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const sorted = [...widgets].sort((a, b) => a.order - b.order);

  const toggleWidget = (id: DashboardWidgetConfig['id']) => {
    const next = sorted.map(w =>
      w.id === id ? { ...w, visible: !w.visible } : w,
    );
    onSave(next);
  };

  const moveWidget = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const copy = [...sorted];
    const [picked] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, picked);
    onSave(copy.map((w, idx) => ({ ...w, order: idx })));
  };

  return (
    <BottomSheet
      visible={visible}
      title="Customize Dashboard"
      subtitle="Show, hide, and reorder personal widgets"
      onClose={onClose}
    >
      <View style={styles.list}>
        {sorted.map((w, idx) => (
          <View
            key={w.id}
            style={[
              styles.row,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.md,
                paddingHorizontal: spacing.sm + 4,
                paddingVertical: spacing.sm,
              },
            ]}
          >
            <View style={styles.orderBtns}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${w.label} up`}
                disabled={idx === 0}
                onPress={() => moveWidget(idx, -1)}
                style={[styles.orderBtn, { opacity: idx === 0 ? 0.3 : 1 }]}
              >
                <AppIcon name="chevron-up" size={14} color={colors.text} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${w.label} down`}
                disabled={idx === sorted.length - 1}
                onPress={() => moveWidget(idx, 1)}
                style={[
                  styles.orderBtn,
                  { opacity: idx === sorted.length - 1 ? 0.3 : 1 },
                ]}
              >
                <AppIcon name="chevron-down" size={14} color={colors.text} />
              </Pressable>
            </View>
            <Text
              style={[
                typography.bodyStrong,
                styles.label,
                { color: colors.text },
              ]}
            >
              {w.label}
            </Text>
            <Switch
              value={w.visible}
              onValueChange={() => toggleWidget(w.id)}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        ))}
      </View>
      <View style={styles.footer}>
        <AppButton
          title="Reset Default"
          variant="secondary"
          size="sm"
          onPress={() => onSave(DEFAULT_DASHBOARD_WIDGETS.map(w => ({ ...w })))}
        />
        <AppButton title="Done" size="sm" onPress={onClose} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8, marginBottom: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 10,
  },
  orderBtns: { flexDirection: 'row', gap: 4 },
  orderBtn: { padding: 4 },
  label: { flex: 1 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
});
