import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon, type AppIconName } from './AppIcon';
import { StatusDot } from './DotMatrix';

type SummaryCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  icon: AppIconName;
  accentColor?: string;
  softBackground?: string;
  onPress?: () => void;
  style?: ViewStyle;
};

export function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  accentColor,
  onPress,
  style,
}: SummaryCardProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const tint = accentColor ?? colors.primary;

  const content = (
    <>
      <View style={[styles.topRow, { marginBottom: spacing.sm + 2 }]}>
        <View style={styles.labelRow}>
          <StatusDot color={tint} size={6} />
          <Text
            style={[
              typography.label,
              { color: colors.textMuted, marginLeft: 6, flexShrink: 1 },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>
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
          <AppIcon name={icon} size={13} color={colors.text} />
        </View>
      </View>

      <Text
        style={[typography.amountCard, { color: colors.text }]}
        numberOfLines={1}
      >
        {value}
      </Text>

      {subtitle ? (
        <Text
          style={[typography.micro, { color: tint, marginTop: spacing.xs + 2 }]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      ) : null}
    </>
  );

  const cardStyle: ViewStyle[] = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.md,
    },
    ...(style ? [style] : []),
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          ...cardStyle,
          pressed ? styles.pressed : undefined,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    flex: 1,
    minWidth: 145,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 26,
    height: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
});
