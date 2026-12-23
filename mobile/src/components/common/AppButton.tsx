import { useCallback, useRef } from 'react';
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
  const {
    colors,
    isDark,
    radius,
    spacing,
    typography,
    elevation,
    buttonStyle,
    motion,
  } = useTheme();
  const pressAnim = useRef(new Animated.Value(0)).current;
  const useNative = Platform.OS !== 'web';

  const animatePress = useCallback(
    (toValue: number) => {
      if (disabled) return;
      if (!motion.enabled) {
        pressAnim.setValue(toValue);
        return;
      }
      Animated.spring(pressAnim, {
        toValue,
        friction: motion.springFriction,
        tension: motion.springTension + 60,
        useNativeDriver: useNative,
      }).start();
    },
    [
      disabled,
      motion.enabled,
      motion.springFriction,
      motion.springTension,
      pressAnim,
      useNative,
    ],
  );

  const minHeight = size === 'sm' ? 38 : size === 'lg' ? 52 : 46;
  const horizontalPad = size === 'sm' ? spacing.md : spacing.lg;
  const resolvedRadius = buttonStyle === 'pill' ? radius.pill : radius.md;

  const containerColors = (() => {
    const primaryBg = colors.buttonPrimaryBg;
    const secondaryBg = colors.buttonSecondaryBg;
    switch (variant) {
      case 'primary':
        if (buttonStyle === 'outlined') {
          return {
            bg: 'transparent',
            border: primaryBg,
            bottomLip: primaryBg,
            fg: primaryBg,
          };
        }
        if (buttonStyle === 'soft') {
          return {
            bg: withAlpha(primaryBg, isDark ? 0.22 : 0.12),
            border: withAlpha(primaryBg, 0.35),
            bottomLip: withAlpha(primaryBg, 0.45),
            fg: primaryBg,
          };
        }
        return {
          bg: primaryBg,
          border: primaryBg,
          bottomLip: isDark
            ? withAlpha('#000000', 0.45)
            : withAlpha('#000000', 0.28),
          fg: colors.onButtonPrimary,
        };
      case 'secondary':
        return {
          bg: secondaryBg,
          border: colors.borderStrong,
          bottomLip: colors.borderStrong,
          fg: colors.onButtonSecondary,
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
    outputRange: [1, 0.968],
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
          variant === 'primary' && buttonStyle !== 'outlined'
            ? elevation('md')
            : {},
          {
            minHeight,
            paddingHorizontal: horizontalPad,
            borderRadius: resolvedRadius,
            backgroundColor: containerColors.bg,
            borderWidth: variant === 'ghost' ? 0 : 1,
            borderTopColor:
              variant === 'primary' &&
              buttonStyle !== 'outlined' &&
              buttonStyle !== 'soft'
                ? withAlpha('#FFFFFF', 0.3)
                : containerColors.border,
            borderBottomWidth:
              variant === 'ghost' ? 0 : buttonStyle === 'outlined' ? 1.5 : 2.5,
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
