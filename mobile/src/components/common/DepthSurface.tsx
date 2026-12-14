import { useRef, type PropsWithChildren } from 'react';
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
import { DotMatrixGlyph } from './DotMatrix';

export type DepthLevel = 'flat' | 'sm' | 'md' | 'hero';

export type DepthSurfaceProps = PropsWithChildren<{
  onPress?: () => void;
  accessibilityLabel?: string;
  depthLevel?: DepthLevel;
  elevated?: boolean;
  accentTint?: string;
  showGlyph?: boolean;
  borderRadius?: number;
  padding?: number;
  style?: ViewStyle | ViewStyle[];
  containerStyle?: ViewStyle | ViewStyle[];
  disabled?: boolean;
}>;

/**
 * Shared Nothing-inspired 3D depth surface with glass top highlight,
 * tactile bottom lip, optional micro dot-matrix glyph, and native spring motion.
 */
export function DepthSurface({
  onPress,
  accessibilityLabel,
  depthLevel = 'sm',
  elevated = false,
  accentTint,
  showGlyph = false,
  borderRadius,
  padding,
  style,
  containerStyle,
  disabled = false,
  children,
}: DepthSurfaceProps): React.JSX.Element {
  const { colors, isDark, radius, spacing, elevation } = useTheme();
  const pressAnim = useRef(new Animated.Value(0)).current;
  const useNative = Platform.OS !== 'web';

  const animatePress = (toValue: number) => {
    Animated.spring(pressAnim, {
      toValue,
      friction: 7,
      tension: 190,
      useNativeDriver: useNative,
    }).start();
  };

  const isHero = depthLevel === 'hero';
  const effectiveElevated = elevated || depthLevel === 'md' || isHero;
  const resolvedRadius = borderRadius ?? (isHero ? radius.xl : radius.lg);
  const resolvedPadding = padding ?? spacing.md;
  const bottomLip = depthLevel === 'flat' ? 1 : isHero ? 2.5 : 2;

  const borderBottomColor = accentTint
    ? withAlpha(accentTint, isDark ? 0.55 : 0.38)
    : colors.borderStrong;
  const borderTopColor = isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(255, 255, 255, 0.92)';

  const surfaceStyle: ViewStyle[] = [
    styles.base,
    effectiveElevated ? elevation(isHero ? 'lg' : 'md') : {},
    {
      backgroundColor: effectiveElevated
        ? colors.surfaceElevated
        : colors.surface,
      borderColor: accentTint ? withAlpha(accentTint, 0.45) : colors.border,
      borderTopColor,
      borderBottomColor,
      borderBottomWidth: bottomLip,
      borderRadius: resolvedRadius,
      padding: resolvedPadding,
    },
    ...(style ? (Array.isArray(style) ? style : [style]) : []),
  ];

  const innerContent = (
    <>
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
    outputRange: [1, 0.984],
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
      onPressIn={() => animatePress(1)}
      onPressOut={() => animatePress(0)}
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
  cornerGlyph: {
    position: 'absolute',
    top: 10,
    right: 12,
    opacity: 0.7,
  },
});
