import { Pressable, StyleSheet, Text, View } from 'react-native';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon } from './AppIcon';
import { StatusDot } from './DotMatrix';

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  dotColor?: string;
  actionLabel?: string;
  onAction?: () => void;
  marginBottom?: number;
};

/**
 * Consistent Nothing-style section header with status dot, mono eyebrow label,
 * optional subtitle, and pill action trigger.
 */
export function SectionHeader({
  title,
  subtitle,
  dotColor,
  actionLabel,
  onAction,
  marginBottom,
}: SectionHeaderProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const tint = dotColor ?? colors.primary;

  return (
    <View
      style={[styles.row, { marginBottom: marginBottom ?? spacing.sm + 2 }]}
    >
      <View style={styles.left}>
        <View style={styles.titleLine}>
          <StatusDot color={tint} size={6} />
          <Text
            numberOfLines={1}
            style={[
              typography.label,
              { color: colors.text, marginLeft: 7, flexShrink: 1 },
            ]}
          >
            {title}
          </Text>
        </View>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[
              typography.caption,
              { color: colors.textMuted, marginTop: 2 },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [
            styles.actionPill,
            {
              backgroundColor: withAlpha(tint, 0.1),
              borderColor: withAlpha(tint, 0.28),
              borderRadius: radius.pill,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              typography.micro,
              { color: tint, fontWeight: '700', letterSpacing: 0.6 },
            ]}
          >
            {actionLabel}
          </Text>
          <AppIcon name="chevron-right" size={12} color={tint} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  left: {
    flex: 1,
    minWidth: 0,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexShrink: 0,
  },
});
