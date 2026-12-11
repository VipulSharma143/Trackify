import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { AppButton } from '../components/common/AppButton';
import { AppIcon } from '../components/common/AppIcon';
import { BetaBadge } from '../components/common/BetaBadge';
import { TrackifyLogo } from '../components/common/TrackifyLogo';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../theme/ThemeContext';
import { maxContentWidth } from '../theme/spacing';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

export const BETA_DATA_DISCLAIMER =
  'Avora is currently in beta. Your data is stored locally on this device. Uninstalling the application or clearing its data may permanently delete your information — please export regular backups from Settings. Cloud backup and synchronisation are currently in development.';

type SlideSpec = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
};

const SLIDES: ReadonlyArray<SlideSpec> = [
  {
    id: 'control',
    badge: '01 // CLARITY',
    title: 'Your Money, Under Control',
    subtitle:
      'Track your everyday spending effortlessly in ₹ INR with clean totals, instant logs, and zero clutter.',
  },
  {
    id: 'analytics',
    badge: '02 // ANALYTICS',
    title: 'Understand Your Spending',
    subtitle:
      'Discover where your money goes with interactive dot-grid charts and real data-backed breakdowns.',
  },
  {
    id: 'organize',
    badge: '03 // STRUCTURE',
    title: 'Every Expense Matters',
    subtitle:
      'Organise transactions, categories, payment methods, notes, tags, and recurring bills.',
  },
  {
    id: 'privacy',
    badge: '04 // LOCAL-FIRST',
    title: 'Your Data, Your Device',
    subtitle:
      'Your information currently stays on your device. Everything works seamlessly offline.',
  },
  {
    id: 'roadmap',
    badge: '05 // ROADMAP',
    title: 'More Features Coming Soon',
    subtitle:
      'Cloud synchronisation and collaborative expense management are in development.',
  },
];

function SlideIllustration({
  slideId,
}: {
  slideId: string;
}): React.JSX.Element {
  const { colors } = useTheme();
  const primary = colors.primary;
  const ink = colors.text;
  const border = colors.borderStrong;

  switch (slideId) {
    case 'control':
      return (
        <Svg width="170" height="128" viewBox="0 0 170 128">
          <Rect
            x="15"
            y="14"
            width="140"
            height="100"
            rx="22"
            fill={colors.surfaceMuted}
            stroke={border}
            strokeWidth="1.5"
          />
          <Circle cx="45" cy="48" r="10" fill={primary} />
          <Line
            x1="65"
            y1="44"
            x2="132"
            y2="44"
            stroke={ink}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <Line
            x1="65"
            y1="56"
            x2="108"
            y2="56"
            stroke={border}
            strokeWidth="3"
            strokeLinecap="round"
          />
          {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
            <Circle
              key={i}
              cx={36 + i * 14}
              cy="88"
              r="4"
              fill={i < 5 ? primary : border}
            />
          ))}
        </Svg>
      );
    case 'analytics':
      return (
        <Svg width="170" height="128" viewBox="0 0 170 128">
          <Rect
            x="15"
            y="14"
            width="140"
            height="100"
            rx="22"
            fill={colors.surfaceMuted}
            stroke={border}
            strokeWidth="1.5"
          />
          <Rect x="36" y="70" width="16" height="28" rx="8" fill={border} />
          <Rect x="62" y="54" width="16" height="44" rx="8" fill={ink} />
          <Rect x="88" y="62" width="16" height="36" rx="8" fill={border} />
          <Rect x="114" y="34" width="16" height="64" rx="8" fill={primary} />
        </Svg>
      );
    case 'organize':
      return (
        <Svg width="170" height="128" viewBox="0 0 170 128">
          <Rect
            x="15"
            y="14"
            width="140"
            height="100"
            rx="22"
            fill={colors.surfaceMuted}
            stroke={border}
            strokeWidth="1.5"
          />
          <Circle cx="42" cy="40" r="6" fill={primary} />
          <Line
            x1="56"
            y1="40"
            x2="128"
            y2="40"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Circle cx="42" cy="64" r="6" fill={ink} />
          <Line
            x1="56"
            y1="64"
            x2="116"
            y2="64"
            stroke={border}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Circle cx="42" cy="88" r="6" fill={border} />
          <Line
            x1="56"
            y1="88"
            x2="104"
            y2="88"
            stroke={border}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'privacy':
      return (
        <Svg width="170" height="128" viewBox="0 0 170 128">
          <Rect
            x="15"
            y="14"
            width="140"
            height="100"
            rx="22"
            fill={colors.surfaceMuted}
            stroke={border}
            strokeWidth="1.5"
          />
          <Path
            d="M85 28 L118 40 V64 C118 85 103 98 85 104 C67 98 52 85 52 64 V40 Z"
            fill={colors.surface}
            stroke={ink}
            strokeWidth="2.5"
          />
          <Circle cx="85" cy="66" r="8" fill={primary} />
        </Svg>
      );
    default:
      return (
        <Svg width="170" height="128" viewBox="0 0 170 128">
          <Rect
            x="15"
            y="14"
            width="140"
            height="100"
            rx="22"
            fill={colors.surfaceMuted}
            stroke={border}
            strokeWidth="1.5"
          />
          <Circle
            cx="60"
            cy="64"
            r="14"
            fill="none"
            stroke={ink}
            strokeWidth="2.5"
          />
          <Circle
            cx="110"
            cy="64"
            r="14"
            fill="none"
            stroke={primary}
            strokeWidth="2.5"
          />
          <Circle cx="85" cy="64" r="6" fill={primary} />
        </Svg>
      );
  }
}

export function OnboardingScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { completeOnboarding } = useFinance();
  const [stepIndex, setStepIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const isLast = stepIndex === SLIDES.length - 1;
  const slide = SLIDES[stepIndex];

  const animateTo = (nextIndex: number): void => {
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0.25,
        duration: 110,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 170,
        useNativeDriver: true,
      }),
    ]).start();
    setStepIndex(nextIndex);
  };

  const finishOnboarding = async (): Promise<void> => {
    await completeOnboarding();
    navigation.replace('MainTabs');
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingHorizontal: spacing.md, paddingVertical: spacing.md },
        ]}
      >
        <View style={[styles.content, { maxWidth: maxContentWidth }]}>
          <View style={[styles.topBar, { marginBottom: spacing.lg }]}>
            <TrackifyLogo size={34} showWordmark showBetaBadge />
            {!isLast ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => animateTo(SLIDES.length - 1)}
                hitSlop={8}
              >
                <Text style={[typography.label, { color: colors.primary }]}>
                  SKIP
                </Text>
              </Pressable>
            ) : (
              <BetaBadge label="BETA" />
            )}
          </View>

          <Animated.View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.xl,
                padding: spacing.lg,
                opacity: fadeAnim,
              },
            ]}
          >
            <Text
              style={[
                typography.label,
                {
                  color: colors.primary,
                  marginBottom: spacing.md,
                  textAlign: 'center',
                },
              ]}
            >
              {slide.badge}
            </Text>

            <View
              style={[styles.illustrationWrap, { marginBottom: spacing.lg }]}
            >
              <SlideIllustration slideId={slide.id} />
            </View>

            <Text
              style={[
                typography.title,
                styles.centered,
                { color: colors.text, marginBottom: spacing.sm },
              ]}
            >
              {slide.title}
            </Text>

            <Text
              style={[
                typography.body,
                styles.centered,
                { color: colors.textMuted, marginBottom: spacing.lg },
              ]}
            >
              {slide.subtitle}
            </Text>

            <View style={styles.dotsRow}>
              {SLIDES.map((s, idx) => {
                const active = idx === stepIndex;
                return (
                  <Pressable
                    key={s.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Go to slide ${idx + 1}`}
                    onPress={() => animateTo(idx)}
                    style={[
                      styles.dot,
                      {
                        width: active ? 24 : 8,
                        backgroundColor: active
                          ? colors.primary
                          : colors.dotInactive,
                        borderRadius: radius.pill,
                      },
                    ]}
                  />
                );
              })}
            </View>
          </Animated.View>

          <View
            style={[
              styles.disclaimerBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderRadius: radius.lg,
                padding: spacing.md,
                marginTop: spacing.md,
                marginBottom: spacing.lg,
              },
            ]}
          >
            <View style={styles.disclaimerHeader}>
              <AppIcon name="warning" size={16} color={colors.primary} />
              <Text
                style={[
                  typography.label,
                  { color: colors.text, marginLeft: spacing.xs + 2 },
                ]}
              >
                BETA STORAGE NOTICE
              </Text>
            </View>
            <Text
              style={[
                typography.caption,
                { color: colors.textMuted, marginTop: spacing.xs },
              ]}
            >
              {BETA_DATA_DISCLAIMER}
            </Text>
          </View>

          <View style={styles.actionsRow}>
            {stepIndex > 0 ? (
              <View style={styles.actionCol}>
                <AppButton
                  title="BACK"
                  variant="secondary"
                  onPress={() => animateTo(stepIndex - 1)}
                  fullWidth
                />
              </View>
            ) : null}
            <View style={styles.actionCol}>
              <AppButton
                title={isLast ? 'GET STARTED' : 'CONTINUE'}
                size="lg"
                onPress={() => {
                  if (isLast) {
                    finishOnboarding().catch(() => undefined);
                  } else {
                    animateTo(stepIndex + 1);
                  }
                }}
                fullWidth
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '100%',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    borderWidth: 1,
  },
  illustrationWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
  },
  disclaimerBox: {
    borderWidth: 1,
  },
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCol: {
    flex: 1,
  },
});
