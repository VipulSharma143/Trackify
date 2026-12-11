import { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

type SkeletonBlockProps = {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
};

export function SkeletonBlock({
  width = '100%',
  height = 16,
  borderRadius,
}: SkeletonBlockProps): React.JSX.Element {
  const { colors, radius } = useTheme();
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: borderRadius ?? radius.md,
        backgroundColor: colors.surfaceMuted,
        opacity: pulse,
      }}
    />
  );
}

export function DashboardSkeleton(): React.JSX.Element {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={[styles.container, { padding: spacing.md, gap: spacing.md }]}>
      <SkeletonBlock height={28} width="55%" />
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            borderColor: colors.border,
            padding: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <SkeletonBlock height={14} width="35%" />
        <SkeletonBlock height={34} width="65%" />
        <SkeletonBlock height={12} width="80%" />
      </View>
      <View
        style={[
          styles.card,
          {
            borderColor: colors.border,
            padding: spacing.md,
            gap: spacing.sm,
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
          },
        ]}
      >
        <SkeletonBlock height={16} width="40%" />
        <SkeletonBlock height={88} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: { borderWidth: 1 },
});
