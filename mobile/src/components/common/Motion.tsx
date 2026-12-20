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

type MotionEntranceProps = PropsWithChildren<{
  index?: number;
  distance?: number;
  duration?: number;
  style?: ViewStyle | ViewStyle[];
}>;

/**
 * Lightweight GPU-accelerated entrance animation for screens, sections, and cards.
 * Stagger is capped so long lists remain instantaneous.
 */
export function MotionEntrance({
  index = 0,
  distance = 10,
  duration = 200,
  style,
  children,
}: MotionEntranceProps): React.JSX.Element {
  const useNative = Platform.OS !== 'web';
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const delay = Math.min(index, 6) * 32;
    const anim = Animated.sequence([
      ...(delay > 0 ? [Animated.delay(delay)] : []),
      Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [duration, index, progress, useNative]);

  const opacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [distance, 0],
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
  const useNative = Platform.OS !== 'web';
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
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
  }, [active, pulse, useNative]);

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
      {active ? (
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
