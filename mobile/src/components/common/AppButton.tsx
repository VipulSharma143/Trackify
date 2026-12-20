import { useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { withAlpha } from '../../theme/colors';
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
  const { colors, isDark, radius, spacing, typography, elevation } = useTheme();
  const pressAnim = useRef(new Animated.Value(0)).current;
  const useNative = Platform.OS !== 'web';

  const animatePress = (toValue: number) => {
    if (disabled) return;
    Animated.spring(pressAnim, {
      toValue,
      friction: 8,
      tension: 280,
      useNativeDriver: useNative,
    }).start();
  };

  const minHeight = size === 'sm' ? 38 : size === 'lg' ? 52 : 46;
  const horizontalPad = size === 'sm' ? spacing.md : spacing.lg;

  const containerColors = (() => {
    switch (variant) {
      case 'primary':
        return {
          bg: colors.primary,
          border: colors.primary,
          bottomLip: isDark
            ? withAlpha('#000000', 0.45)
            : withAlpha('#000000', 0.28),
          fg: colors.onPrimary,
        };
      case 'secondary':
        return {
          bg: colors.surfaceElevated,
          border: colors.borderStrong,
          bottomLip: colors.borderStrong,
          fg: colors.text,
        };
      case 'ghost':
        return {
          bg: 'transparent',
          border: 'transparent',
          bottomLip: 'transparent',
          fg: colors.textSecondary,
        };
      case 'danger':
        return {
          bg: colors.dangerSoft,
          border: colors.danger,
          bottomLip: withAlpha(colors.danger, 0.55),
          fg: colors.danger,
        };
    }
  })();

  const scale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.965],
  });
  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2],
  });

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animatePress(1)}
      onPressOut={() => animatePress(0)}
      style={{ alignSelf: fullWidth ? 'stretch' : 'auto' }}
    >
      <Animated.View
        style={[
          styles.base,
          variant === 'primary' ? elevation('lg') : {},
          {
            minHeight,
            paddingHorizontal: horizontalPad,
            borderRadius: radius.pill,
            backgroundColor: containerColors.bg,
            borderWidth: variant === 'ghost' ? 0 : 1,
            borderTopColor:
              variant === 'primary'
                ? withAlpha('#FFFFFF', 0.35)
                : containerColors.border,
            borderBottomWidth: variant === 'ghost' ? 0 : 3,
            borderColor: containerColors.border,
            borderBottomColor: containerColors.bottomLip,
            opacity: disabled ? 0.45 : 1,
            transform: [{ scale }, { translateY }],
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
      </Animated.View>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
