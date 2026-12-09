import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon } from '../common/AppIcon';

export type LegendItem = {
  label: string;
  color: string;
};

type ChartContainerProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  periodLabel?: string;
  onPrevPeriod?: () => void;
  onNextPeriod?: () => void;
  onExpand?: () => void;
  legend?: ReadonlyArray<LegendItem>;
}>;

export function ChartContainer({
  title,
  subtitle,
  periodLabel,
  onPrevPeriod,
  onNextPeriod,
  onExpand,
  legend,
  children,
}: ChartContainerProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.md,
          marginBottom: spacing.sm + 4,
        },
      ]}
    >
      <View style={[styles.headerRow, { marginBottom: spacing.sm }]}>
        <View style={styles.titleCol}>
          <Text style={[typography.label, { color: colors.text }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                typography.caption,
                { color: colors.textMuted, marginTop: 2 },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {onExpand ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Expand ${title}`}
            onPress={onExpand}
            style={[
              styles.iconBtn,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="expand" size={14} color={colors.text} />
          </Pressable>
        ) : null}
      </View>

      {periodLabel ? (
        <View
          style={[
            styles.periodBar,
            {
              backgroundColor: colors.surfaceMuted,
              borderRadius: radius.pill,
              marginBottom: spacing.sm,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous period"
            onPress={onPrevPeriod}
            disabled={!onPrevPeriod}
            style={styles.periodArrow}
          >
            <AppIcon
              name="arrow-left"
              size={14}
              color={onPrevPeriod ? colors.text : colors.neutral}
            />
          </Pressable>
          <Text style={[typography.micro, { color: colors.text }]}>
            {periodLabel}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next period"
            onPress={onNextPeriod}
            disabled={!onNextPeriod}
            style={styles.periodArrow}
          >
            <AppIcon
              name="arrow-right"
              size={14}
              color={onNextPeriod ? colors.text : colors.neutral}
            />
          </Pressable>
        </View>
      ) : null}

      {children}

      {legend && legend.length > 0 ? (
        <View style={[styles.legendRow, { marginTop: spacing.sm }]}>
          {legend.map(item => (
            <View key={item.label} style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: item.color }]}
              />
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleCol: {
    flex: 1,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  periodArrow: {
    width: 28,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
