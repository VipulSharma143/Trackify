import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { logo } from '../assets/images';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

const ORBIT_SIZE = 76;
const ORBIT_RADIUS = 35;
const ORBIT_CIRC = 2 * Math.PI * ORBIT_RADIUS;

/**
 * Minimalist orbital launch screen:
 * compact 52px emblem framed by a rotating SVG precision arc, center-out hairline,
 * editorial wordmark, and 3-dot cascade — zero oversized icons or jarring flashes.
 */
export function SplashScreen({ navigation }: Props): React.JSX.Element {
  const {
    colors,
    elevation,
    isReady: isThemeReady,
    spacing,
    typography,
  } = useTheme();
  const { isHydrated, preferences } = useFinance();

  const useNative = Platform.OS !== 'web';
  const startedAtRef = useRef(Date.now());
  const exitingRef = useRef(false);

  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenShiftY = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.96)).current;
  const orbitRotate = useRef(new Animated.Value(0)).current;
  const hairlineScaleX = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(10)).current;
  const dot0 = useRef(new Animated.Value(0.3)).current;
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

    const spin = Animated.loop(
      Animated.timing(orbitRotate, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: useNative,
      }),
    );

    const dotsLoop = Animated.loop(
      Animated.stagger(110, [
        Animated.sequence([
          Animated.timing(dot0, {
            toValue: 1,
            duration: 240,
            useNativeDriver: useNative,
          }),
          Animated.timing(dot0, {
            toValue: 0.25,
            duration: 240,
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(dot1, {
            toValue: 1,
            duration: 240,
            useNativeDriver: useNative,
          }),
          Animated.timing(dot1, {
            toValue: 0.25,
            duration: 240,
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(dot2, {
            toValue: 1,
            duration: 240,
            useNativeDriver: useNative,
          }),
          Animated.timing(dot2, {
            toValue: 0.25,
            duration: 240,
            useNativeDriver: useNative,
          }),
        ]),
      ]),
    );

    const intro = Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 9,
        tension: 180,
        useNativeDriver: useNative,
      }),
      Animated.timing(hairlineScaleX, {
        toValue: 1,
        duration: 280,
        easing: easeOut,
        useNativeDriver: useNative,
      }),
      Animated.sequence([
        Animated.delay(50),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 260,
            easing: easeOut,
            useNativeDriver: useNative,
          }),
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 260,
            easing: easeOut,
            useNativeDriver: useNative,
          }),
        ]),
      ]),
    ]);

    spin.start();
    dotsLoop.start();
    intro.start();

    return () => {
      spin.stop();
      dotsLoop.stop();
      intro.stop();
    };
  }, [
    dot0,
    dot1,
    dot2,
    hairlineScaleX,
    logoScale,
    orbitRotate,
    textOpacity,
    textTranslateY,
    useNative,
  ]);

  useEffect(() => {
    if (!isHydrated || !isThemeReady || exitingRef.current) {
      return;
    }

    const elapsed = Date.now() - startedAtRef.current;
    const minBeatMs = 520;
    const remaining = Math.max(0, minBeatMs - elapsed);

    const timer = setTimeout(() => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      Animated.parallel([
        Animated.timing(screenShiftY, {
          toValue: -14,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useNative,
        }),
        Animated.timing(screenOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useNative,
        }),
      ]).start(() => {
        navigation.replace(
          preferences.onboardingCompleted ? 'MainTabs' : 'Onboarding',
        );
      });
    }, remaining);

    return () => clearTimeout(timer);
  }, [
    isHydrated,
    isThemeReady,
    navigation,
    preferences.onboardingCompleted,
    screenOpacity,
    screenShiftY,
    useNative,
  ]);

  const spinDeg = orbitRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          opacity: screenOpacity,
          transform: [{ translateY: screenShiftY }],
        },
      ]}
      accessibilityLabel="Avora startup screen"
    >
      {/* Compact 52px emblem inside 76px precision orbital ring */}
      <View style={styles.orbitStage}>
        <Animated.View
          pointerEvents="none"
          style={[styles.orbitSvgWrap, { transform: [{ rotate: spinDeg }] }]}
        >
          <Svg width={ORBIT_SIZE} height={ORBIT_SIZE}>
            <Circle
              cx={ORBIT_SIZE / 2}
              cy={ORBIT_SIZE / 2}
              r={ORBIT_RADIUS}
              stroke={colors.border}
              strokeWidth={1.75}
              fill="none"
            />
            <Circle
              cx={ORBIT_SIZE / 2}
              cy={ORBIT_SIZE / 2}
              r={ORBIT_RADIUS}
              stroke={colors.primary}
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeDasharray={`${ORBIT_CIRC * 0.28} ${ORBIT_CIRC}`}
              fill="none"
            />
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.emblemWrap,
            elevation('md'),
            {
              borderColor: colors.border,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image
            source={logo}
            accessibilityLabel="Avora logo"
            resizeMode="cover"
            style={styles.emblemImg}
          />
        </Animated.View>
      </View>

      <View style={styles.brandCluster}>
        <Animated.View
          style={[
            styles.hairline,
            {
              backgroundColor: colors.primary,
              transform: [{ scaleX: hairlineScaleX }],
            },
          ]}
        />

        <Animated.View
          style={{
            alignItems: 'center',
            opacity: textOpacity,
            transform: [{ translateY: textTranslateY }],
          }}
        >
          <Text
            style={[
              typography.heading,
              styles.wordmark,
              { color: colors.text, marginTop: spacing.md },
            ]}
          >
            AVORA
          </Text>
          <Text
            style={[
              typography.micro,
              styles.tagline,
              { color: colors.textMuted, marginTop: 4 },
            ]}
          >
            PRIVATE FINANCE · LIFE
          </Text>
        </Animated.View>

        <View style={styles.dotsRow}>
          {[dot0, dot1, dot2].map((anim, idx) => (
            <Animated.View
              key={idx}
              style={[
                styles.dot,
                {
                  backgroundColor: colors.primary,
                  opacity: anim,
                  transform: [{ scale: anim }],
                },
              ]}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  orbitStage: {
    width: ORBIT_SIZE,
    height: ORBIT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitSvgWrap: {
    position: 'absolute',
    width: ORBIT_SIZE,
    height: ORBIT_SIZE,
  },
  emblemWrap: {
    width: 52,
    height: 52,
    borderRadius: 15,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emblemImg: {
    width: 50,
    height: 50,
    borderRadius: 14,
  },
  brandCluster: {
    position: 'absolute',
    top: '50%',
    marginTop: 52,
    alignItems: 'center',
  },
  hairline: {
    width: 36,
    height: 2,
    borderRadius: 1,
  },
  wordmark: {
    fontSize: 22,
    letterSpacing: 7,
    fontWeight: '700',
  },
  tagline: {
    letterSpacing: 1.8,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});
