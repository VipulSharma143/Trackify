import type { PropsWithChildren } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

type AppCardProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  elevated?: boolean;
}>;

export function AppCard({
  title,
  subtitle,
  rightSlot,
  onPress,
  style,
  elevated = false,
  children,
}: AppCardProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  const cardStyle: ViewStyle[] = [
    styles.card,
    {
      backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
      borderRadius: radius.lg,
      borderColor: colors.border,
      padding: spacing.md,
      marginBottom: spacing.sm + 4,
    },
    ...(style ? [style] : []),
  ];

  const header =
    title || subtitle || rightSlot ? (
      <View
        style={[
          styles.headerRow,
          { marginBottom: children ? spacing.sm + 2 : 0 },
        ]}
      >
        <View style={styles.headerText}>
          {title ? (
            <Text style={[typography.label, { color: colors.text }]}>
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text
              style={[
                typography.caption,
                { color: colors.textMuted, marginTop: spacing.xxs + 1 },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightSlot ? <View>{rightSlot}</View> : null}
      </View>
    ) : null;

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
        {header}
        {children}
      </Pressable>
    );
  }

  return (
    <View style={cardStyle}>
      {header}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  pressed: {
    opacity: 0.88,
  },
});
