import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { TrackifyLogo } from '../components/common/TrackifyLogo';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useLife } from '../context/LifeContext';
import { APP_VERSION } from '../shared/appInfo';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { BETA_DATA_DISCLAIMER } from './OnboardingScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'About'>;

export function AboutScreen({ navigation }: Props): React.JSX.Element {
  const { colors, spacing, typography } = useTheme();
  const { otaState } = useLife();
  const displayVersion = otaState.installedOtaVersion || APP_VERSION;

  return (
    <ScreenContainer>
      <AppHeader
        title="About Avora"
        showBack
        onBack={() => navigation.goBack()}
      />

      <AppCard elevated>
        <View style={[styles.brandBlock, { marginBottom: spacing.sm }]}>
          <TrackifyLogo
            size={54}
            showWordmark
            showBetaBadge
            tagline={`Version ${displayVersion}`}
          />
        </View>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Avora is your personal finance and daily organization companion,
          helping you stay on top of spending, budgets, tasks, habits, and
          personal goals with clarity.
        </Text>
      </AppCard>

      <AppCard title="Your Privacy & Data">
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {BETA_DATA_DISCLAIMER}
        </Text>
      </AppCard>

      <AppCard title="Updates & Changelog">
        <View style={styles.btnRow}>
          <AppButton
            title="Check for Updates"
            size="sm"
            icon="refresh"
            onPress={() => navigation.navigate('Updates')}
          />
          <AppButton
            title="What's New"
            size="sm"
            variant="secondary"
            icon="history"
            onPress={() => navigation.navigate('WhatsNew')}
          />
        </View>
      </AppCard>

      <AppCard title="Help & Support">
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Need assistance or want to share feedback? Contact support at
          vipulxharma@gmail.com.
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
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});
