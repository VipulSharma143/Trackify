import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppButton } from './AppButton';
import { AppIcon, type AppIconName } from './AppIcon';

type EmptyStateProps = {
  icon?: AppIconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = 'wallet',
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.lg,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.borderStrong,
            marginBottom: spacing.md,
          },
        ]}
      >
        <AppIcon name={icon} size={24} color={colors.primary} />
      </View>
      <Text
        style={[
          typography.heading,
          styles.centerText,
          { color: colors.text, marginBottom: spacing.xs },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          typography.caption,
          styles.centerText,
          {
            color: colors.textMuted,
            marginBottom: actionLabel ? spacing.md : 0,
          },
        ]}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <AppButton title={actionLabel} onPress={onAction} size="sm" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
});
