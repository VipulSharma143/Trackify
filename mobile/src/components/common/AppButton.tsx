import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon, type AppIconName } from './AppIcon';

export type AppButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  icon?: AppIconName;
  fullWidth?: boolean;
  testID?: string;
};

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  icon,
  fullWidth = false,
  testID,
}: AppButtonProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  const minHeight = size === 'sm' ? 38 : size === 'lg' ? 52 : 46;
  const horizontalPad = size === 'sm' ? spacing.md : spacing.lg;

  const containerColors = (() => {
    switch (variant) {
      case 'primary':
        return {
          bg: colors.primary,
          border: colors.primary,
          fg: colors.onPrimary,
        };
      case 'secondary':
        return {
          bg: colors.surface,
          border: colors.borderStrong,
          fg: colors.text,
        };
      case 'ghost':
        return {
          bg: 'transparent',
          border: 'transparent',
          fg: colors.textSecondary,
        };
      case 'danger':
        return {
          bg: colors.dangerSoft,
          border: colors.danger,
          fg: colors.danger,
        };
    }
  })();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight,
          paddingHorizontal: horizontalPad,
          borderRadius: radius.pill,
          backgroundColor: containerColors.bg,
          borderWidth: variant === 'ghost' ? 0 : 1,
          borderColor: containerColors.border,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
      ]}
    >
      <View style={styles.content}>
        {icon ? (
          <View style={{ marginRight: spacing.xs + 3 }}>
            <AppIcon
              name={icon}
              size={size === 'sm' ? 15 : 17}
              color={containerColors.fg}
            />
          </View>
        ) : null}
        <Text
          style={[
            size === 'sm' ? typography.label : typography.bodyStrong,
            {
              color: containerColors.fg,
              letterSpacing: size === 'sm' ? 0.9 : 0.3,
            },
          ]}
        >
          {title}
        </Text>
      </View>
    </Pressable>
  );
}

export function PrimaryButton(
  props: Omit<AppButtonProps, 'variant'>,
): React.JSX.Element {
  return <AppButton {...props} variant="primary" />;
}

export function SecondaryButton(
  props: Omit<AppButtonProps, 'variant'>,
): React.JSX.Element {
  return <AppButton {...props} variant="secondary" />;
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
