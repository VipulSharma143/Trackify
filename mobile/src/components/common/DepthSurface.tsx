import { useCallback, useMemo, useRef, type PropsWithChildren } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import type { BackgroundSpec } from '../../theme/themeTypes';
import { BackgroundSurface } from './BackgroundSurface';
import { DotMatrixGlyph } from './DotMatrix';

export type DepthLevel = 'flat' | 'sm' | 'md' | 'hero';

export type DepthSurfaceProps = PropsWithChildren<{
  onPress?: () => void;
  accessibilityLabel?: string;
  depthLevel?: DepthLevel;
  elevated?: boolean;
  accentTint?: string;
  backgroundColorOverride?: string;
  backgroundSpecOverride?: BackgroundSpec;
  showGlyph?: boolean;
  borderRadius?: number;
  padding?: number;
  style?: ViewStyle | ViewStyle[];
  containerStyle?: ViewStyle | ViewStyle[];
  disabled?: boolean;
}>;

/**
 * Shared 3D depth surface powered by centralized theme tokens,
 * optional solid/gradient overrides, glass specular bevel, and spring physics.
 */
export function DepthSurface({
  onPress,
  accessibilityLabel,
  depthLevel = 'sm',
  elevated = false,
  accentTint,
  backgroundColorOverride,
  backgroundSpecOverride,
  showGlyph = false,
  borderRadius,
  padding,
  style,
  containerStyle,
  disabled = false,
  children,
}: DepthSurfaceProps): React.JSX.Element {
  const { colors, isDark, radius, spacing, elevation, motion } = useTheme();
  const pressAnim = useRef(new Animated.Value(0)).current;
  const useNative = Platform.OS !== 'web';

  const animatePress = useCallback(
    (toValue: number) => {
      if (!motion.enabled) {
        pressAnim.setValue(toValue);
        return;
      }
      Animated.spring(pressAnim, {
        toValue,
        friction: motion.springFriction,
        tension: motion.springTension + 50,
        useNativeDriver: useNative,
      }).start();
    },
    [
      motion.enabled,
      motion.springFriction,
      motion.springTension,
      pressAnim,
      useNative,
    ],
  );

  const handlePressIn = useCallback(() => animatePress(1), [animatePress]);
  const handlePressOut = useCallback(() => animatePress(0), [animatePress]);

  const isHero = depthLevel === 'hero';
  const effectiveElevated = elevated || depthLevel === 'md' || isHero;
  const resolvedRadius = borderRadius ?? (isHero ? radius.xl : radius.lg);
  const resolvedPadding = padding ?? spacing.md;
  const bottomLip = depthLevel === 'flat' ? 1 : isHero ? 3 : 2;

  const surfaceStyle = useMemo<ViewStyle[]>(() => {
    const borderBottomColor = accentTint
      ? withAlpha(accentTint, isDark ? 0.62 : 0.45)
      : colors.borderStrong;
    const borderTopColor = isDark
      ? 'rgba(255, 255, 255, 0.16)'
      : 'rgba(255, 255, 255, 0.96)';

    return [
      styles.base,
      effectiveElevated ? elevation(isHero ? 'lg' : 'md') : elevation('sm'),
      {
        backgroundColor:
          backgroundColorOverride ??
          (effectiveElevated ? colors.surfaceElevated : colors.surface),
        borderColor: accentTint
          ? withAlpha(accentTint, isDark ? 0.48 : 0.36)
          : colors.border,
        borderTopColor,
        borderBottomColor,
        borderBottomWidth: bottomLip,
        borderRadius: resolvedRadius,
        padding: resolvedPadding,
      },
      ...(style ? (Array.isArray(style) ? style : [style]) : []),
    ];
  }, [
    accentTint,
    backgroundColorOverride,
    bottomLip,
    colors.border,
    colors.borderStrong,
    colors.surface,
    colors.surfaceElevated,
    effectiveElevated,
    elevation,
    isDark,
    isHero,
    resolvedPadding,
    resolvedRadius,
    style,
  ]);

  const innerContent = (
    <>
      {backgroundSpecOverride ? (
        <BackgroundSurface
          spec={backgroundSpecOverride}
          borderRadius={resolvedRadius}
        />
      ) : null}
      {accentTint || isHero ? (
        <View
          pointerEvents="none"
          style={[
            styles.accentStrip,
            {
              backgroundColor: accentTint ?? colors.primary,
              opacity: isDark ? 0.85 : 0.72,
            },
          ]}
        />
      ) : null}
      {showGlyph ? (
        <View style={styles.cornerGlyph}>
          <DotMatrixGlyph color={accentTint ?? colors.primary} />
        </View>
      ) : null}
      {children}
    </>
  );

  if (!onPress) {
    return (
      <View
        style={[
          ...surfaceStyle,
          ...(containerStyle
            ? Array.isArray(containerStyle)
              ? containerStyle
              : [containerStyle]
            : []),
        ]}
      >
        {innerContent}
      </View>
    );
  }

  const scale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.98],
  });
  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1.5],
  });
  const rotateX = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '2deg'],
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={containerStyle}
    >
      <Animated.View
        style={[
          ...surfaceStyle,
          {
            transform: [
              { perspective: 900 },
              { scale },
              { translateY },
              { rotateX },
            ],
          },
        ]}
      >
        {innerContent}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  accentStrip: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 2,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  cornerGlyph: {
    position: 'absolute',
    top: 10,
    right: 12,
    opacity: 0.78,
  },
});
