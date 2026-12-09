import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { BetaBadge } from '../components/common/BetaBadge';
import { DotMatrixProgress } from '../components/common/DotMatrix';
import { TrackifyLogo } from '../components/common/TrackifyLogo';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props): React.JSX.Element {
  const { colors, typography, spacing } = useTheme();
  const { isHydrated, preferences } = useFinance();
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    const timer = setTimeout(() => {
      navigation.replace(
        preferences.onboardingCompleted ? 'MainTabs' : 'Onboarding',
      );
    }, 550);

    return () => clearTimeout(timer);
  }, [isHydrated, navigation, preferences.onboardingCompleted]);

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      accessibilityLabel="Trackify startup screen"
    >
      <Animated.View
        style={[styles.centerBlock, { opacity, transform: [{ scale }] }]}
      >
        <TrackifyLogo size={84} />
        <View style={[styles.titleRow, { marginTop: spacing.lg }]}>
          <Text
            style={[
              typography.display,
              { color: colors.text, letterSpacing: 2.2 },
            ]}
          >
            TRACKIFY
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
          MINIMAL PERSONAL FINANCE · LOCAL-FIRST
        </Text>
        <View style={[styles.dotLoader, { marginTop: spacing.lg }]}>
          <DotMatrixProgress
            percent={isHydrated ? 100 : 55}
            dots={12}
            size={6}
          />
        </View>
      </Animated.View>

      <Text
        style={[
          typography.micro,
          styles.footer,
          { color: colors.textMuted, bottom: spacing.xl },
        ]}
      >
        INITIALIZING DEVICE LEDGER…
      </Text>
    </View>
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagline: {
    textAlign: 'center',
    letterSpacing: 1.1,
  },
  dotLoader: {
    width: 150,
  },
  footer: {
    position: 'absolute',
    textAlign: 'center',
    letterSpacing: 1.2,
  },
});
