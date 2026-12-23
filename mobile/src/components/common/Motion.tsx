import { useEffect, useRef, type PropsWithChildren } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

type MotionEntranceProps = PropsWithChildren<{
  index?: number;
  distance?: number;
  duration?: number;
  style?: ViewStyle | ViewStyle[];
}>;

/**
 * Lightweight GPU-accelerated entrance animation for screens, sections, and cards.
 * Respects `motion.enabled` (`reduced` animation style) automatically.
 */
export function MotionEntrance({
  index = 0,
  distance,
  duration,
  style,
  children,
}: MotionEntranceProps): React.JSX.Element {
  const { motion } = useTheme();
  const useNative = Platform.OS !== 'web';
  const effectiveDuration = duration ?? motion.transitionMs;
  const effectiveDistance = distance ?? motion.entranceDistance;
  const skipMotion = !motion.enabled || effectiveDuration <= 0;
  const progress = useRef(new Animated.Value(skipMotion ? 1 : 0)).current;

  useEffect(() => {
    if (skipMotion) {
      progress.setValue(1);
      return;
    }
    const delay = Math.min(index, 6) * 28;
    const anim = Animated.sequence([
      ...(delay > 0 ? [Animated.delay(delay)] : []),
      Animated.timing(progress, {
        toValue: 1,
        duration: effectiveDuration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [effectiveDuration, index, progress, skipMotion, useNative]);

  if (skipMotion) {
    return <View style={style}>{children}</View>;
  }

  const opacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [effectiveDistance, 0],
  });
  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.99, 1],
  });

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

type PulseGlowDotProps = {
  color: string;
  size?: number;
  active?: boolean;
};

/**
 * Intense live status dot with a subtle breathing halo ring.
 */
export function PulseGlowDot({
  color,
  size = 7,
  active = true,
}: PulseGlowDotProps): React.JSX.Element {
  const { motion } = useTheme();
  const useNative = Platform.OS !== 'web';
  const pulse = useRef(new Animated.Value(0)).current;
  const shouldPulse = active && motion.enabled;

  useEffect(() => {
    if (!shouldPulse) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1050,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useNative,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1050,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: useNative,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, shouldPulse, useNative]);

  const haloScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.0],
  });
  const haloOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0],
  });

  return (
    <View style={[styles.dotWrap, { width: size * 2, height: size * 2 }]}>
      {shouldPulse ? (
        <Animated.View
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: withAlpha(color, 0.5),
            opacity: haloOpacity,
            transform: [{ scale: haloScale }],
          }}
        />
      ) : null}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dotWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
