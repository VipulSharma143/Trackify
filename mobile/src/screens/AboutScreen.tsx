import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { TrackifyLogo } from '../components/common/TrackifyLogo';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { APP_BUILD_NUMBER, APP_VERSION } from '../shared/appInfo';
import { CHANGELOG_ENTRIES } from '../shared/changelog';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { BETA_DATA_DISCLAIMER } from './OnboardingScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'About'>;

export function AboutScreen({ navigation }: Props): React.JSX.Element {
  const { colors, spacing, typography } = useTheme();

  return (
    <ScreenContainer>
      <AppHeader
        title="About Trackify"
        showBack
        onBack={() => navigation.goBack()}
      />

      <AppCard elevated>
        <View style={[styles.brandBlock, { marginBottom: spacing.sm }]}>
          <TrackifyLogo
            size={54}
            showWordmark
            showBetaBadge
            tagline={`Version ${APP_VERSION} (Build ${APP_BUILD_NUMBER}) · Local-First Beta`}
          />
        </View>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Trackify is a personal finance and expense management application
          built to give you immediate clarity over your spending, income,
          budgets, and financial habits.
        </Text>
      </AppCard>

      <AppCard title="Beta Data Policy">
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {BETA_DATA_DISCLAIMER}
        </Text>
      </AppCard>

      <AppCard
        title="Release History & Changelog"
        subtitle="Synced across Android, iOS, and Web"
      >
        {CHANGELOG_ENTRIES.map((entry, idx) => (
          <View
            key={entry.version}
            style={[
              styles.changelogBlock,
              {
                borderBottomColor: colors.border,
                borderBottomWidth:
                  idx === CHANGELOG_ENTRIES.length - 1
                    ? 0
                    : StyleSheet.hairlineWidth,
                paddingBottom:
                  idx === CHANGELOG_ENTRIES.length - 1 ? 0 : spacing.sm,
                marginBottom:
                  idx === CHANGELOG_ENTRIES.length - 1 ? 0 : spacing.sm,
              },
            ]}
          >
            <Text
              style={[
                typography.bodyStrong,
                { color: colors.primary, marginBottom: spacing.xs },
              ]}
            >
              {entry.version}
              {entry.date ? ` · ${entry.date}` : ''}
            </Text>
            {entry.highlights.slice(0, 5).map(item => (
              <Text
                key={item}
                style={[
                  typography.caption,
                  { color: colors.textMuted, marginBottom: 3 },
                ]}
              >
                • {item.replace(/\*\*/g, '')}
              </Text>
            ))}
          </View>
        ))}
      </AppCard>

      <AppCard title="Technology & Architecture">
        <Text style={[typography.body, { color: colors.textMuted }]}>
          React Native + TypeScript (Android, iOS, React Native Web) · ASP.NET
          Core Web API (.NET 10) · MongoDB (cloud sync foundation)
        </Text>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  brandBlock: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  changelogBlock: {},
});
