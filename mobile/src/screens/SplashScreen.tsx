import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BetaBadge } from '../components/common/BetaBadge';
import { TrackifyLogo } from '../components/common/TrackifyLogo';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, typography, spacing } = useTheme();
  const { isHydrated, preferences } = useFinance();

  const useNative = Platform.OS !== 'web';
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(0.76)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const haloScale = useRef(new Animated.Value(0.85)).current;
  const haloOpacity = useRef(new Animated.Value(0.38)).current;
  const textTranslateY = useRef(new Animated.Value(16)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const barProgress = useRef(new Animated.Value(0.08)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 62,
        useNativeDriver: useNative,
      }),
      Animated.sequence([
        Animated.delay(140),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: useNative,
          }),
          Animated.spring(textTranslateY, {
            toValue: 0,
            friction: 8,
            tension: 65,
            useNativeDriver: useNative,
          }),
        ]),
      ]),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(haloScale, {
            toValue: 1.24,
            duration: 1100,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: useNative,
          }),
          Animated.timing(haloScale, {
            toValue: 0.9,
            duration: 1100,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: useNative,
          }),
        ]),
        Animated.sequence([
          Animated.timing(haloOpacity, {
            toValue: 0.14,
            duration: 1100,
            useNativeDriver: useNative,
          }),
          Animated.timing(haloOpacity, {
            toValue: 0.36,
            duration: 1100,
            useNativeDriver: useNative,
          }),
        ]),
      ]),
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [
    haloOpacity,
    haloScale,
    logoOpacity,
    logoScale,
    textOpacity,
    textTranslateY,
    useNative,
  ]);

  useEffect(() => {
    if (!isHydrated) {
      Animated.timing(barProgress, {
        toValue: 0.52,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }).start();
      return;
    }

    Animated.timing(barProgress, {
      toValue: 1,
      duration: 460,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: useNative,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: useNative,
      }).start(() => {
        navigation.replace(
          preferences.onboardingCompleted ? 'MainTabs' : 'Onboarding',
        );
      });
    }, 680);

    return () => clearTimeout(timer);
  }, [
    barProgress,
    isHydrated,
    navigation,
    preferences.onboardingCompleted,
    screenOpacity,
    useNative,
  ]);

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: colors.background, opacity: screenOpacity },
      ]}
      accessibilityLabel="Avora startup screen"
    >
      <View style={styles.centerBlock}>
        <View style={styles.logoStage}>
          <Animated.View
            style={[
              styles.haloRing,
              {
                borderColor: colors.primary,
                backgroundColor: colors.primarySoft,
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />
          <Animated.View
            style={{
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            }}
          >
            <TrackifyLogo size={92} />
          </Animated.View>
        </View>

        <Animated.View
          style={{
            alignItems: 'center',
            opacity: textOpacity,
            transform: [{ translateY: textTranslateY }],
          }}
        >
          <View style={[styles.titleRow, { marginTop: spacing.lg }]}>
            <Text
              style={[
                typography.display,
                { color: colors.text, letterSpacing: 3.0 },
              ]}
            >
              AVORA
            </Text>
            <View style={{ marginLeft: spacing.sm }}>
              <BetaBadge />
            </View>
          </View>
          <Text
            style={[
              typography.micro,
              styles.tagline,
              { color: colors.textMuted, marginTop: spacing.xs },
            ]}
          >
            PERSONAL FINANCE · DAILY ORGANIZATION
          </Text>
        </Animated.View>

        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: colors.surfaceMuted,
              borderRadius: radius.pill,
              marginTop: spacing.lg + 4,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.pill,
                transform: [{ scaleX: barProgress }],
              },
            ]}
          />
        </View>
      </View>

      <Animated.Text
        style={[
          typography.micro,
          styles.footer,
          {
            color: colors.textMuted,
            bottom: spacing.xl,
            opacity: textOpacity,
          },
        ]}
      >
        PREPARING YOUR WORKSPACE…
      </Animated.Text>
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
  centerBlock: {
    alignItems: 'center',
  },
  logoStage: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloRing: {
    position: 'absolute',
    width: 118,
    height: 118,
    borderRadius: 40,
    borderWidth: 1.5,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagline: {
    textAlign: 'center',
    letterSpacing: 1.1,
  },
  progressTrack: {
    width: 156,
    height: 4,
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
  },
  footer: {
    position: 'absolute',
    textAlign: 'center',
    letterSpacing: 1.2,
  },
});
