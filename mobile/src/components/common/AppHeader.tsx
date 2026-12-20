import { useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon, type AppIconName } from './AppIcon';
import { BetaBadge } from './BetaBadge';
import { PulseGlowDot } from './Motion';

type CircleIconButtonProps = {
  icon: AppIconName;
  accessibilityLabel: string;
  onPress: () => void;
  size?: number;
  iconSize?: number;
  badgeDot?: boolean;
  rightGap?: number;
};

/**
 * Shared tactile 3D circular icon button used across headers and toolbars.
 */
export function CircleIconButton({
  icon,
  accessibilityLabel,
  onPress,
  size = 36,
  iconSize = 15,
  badgeDot = false,
  rightGap = 0,
}: CircleIconButtonProps): React.JSX.Element {
  const { colors, radius, elevation } = useTheme();
  const pressAnim = useRef(new Animated.Value(0)).current;
  const useNative = Platform.OS !== 'web';

  const animatePress = (toValue: number) => {
    Animated.spring(pressAnim, {
      toValue,
      friction: 8,
      tension: 260,
      useNativeDriver: useNative,
    }).start();
  };

  const scale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.9],
  });
  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2],
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={() => animatePress(1)}
      onPressOut={() => animatePress(0)}
      style={rightGap > 0 ? { marginRight: rightGap } : undefined}
    >
      <Animated.View
        style={[
          styles.circleBtn,
          elevation('md'),
          {
            width: size,
            height: size,
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
            borderBottomColor: colors.borderStrong,
            borderBottomWidth: 2.5,
            borderRadius: radius.pill,
            transform: [{ scale }, { translateY }],
          },
        ]}
      >
        <AppIcon name={icon} size={iconSize} color={colors.text} />
        {badgeDot ? (
          <View style={styles.badgeDotWrap}>
            <PulseGlowDot color={colors.primary} size={6} />
          </View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  showBetaBadge?: boolean;
  rightSlot?: React.ReactNode;
};

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  showBetaBadge = false,
  rightSlot,
}: AppHeaderProps): React.JSX.Element {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={[styles.container, { marginBottom: spacing.md }]}>
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          {showBack && onBack ? (
            <CircleIconButton
              icon="arrow-left"
              accessibilityLabel="Go back"
              onPress={onBack}
              rightGap={spacing.sm + 2}
            />
          ) : null}
          <View style={styles.titleBlock}>
            <View style={styles.titleRow}>
              <Text
                accessibilityRole="header"
                style={[typography.title, { color: colors.text }]}
                numberOfLines={1}
              >
                {title}
              </Text>
              {showBetaBadge ? (
                <View style={{ marginLeft: spacing.sm }}>
                  <BetaBadge />
                </View>
              ) : null}
            </View>
            {subtitle ? (
              <Text
                style={[
                  typography.micro,
                  { color: colors.textMuted, marginTop: spacing.xxs + 1 },
                ]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  circleBtn: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDotWrap: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
