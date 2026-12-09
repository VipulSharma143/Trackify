import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import {
  StatusIndicator,
  type StatusLevel,
} from '../components/common/StatusIndicator';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { API_BASE_URL } from '../constants/config';
import { useApiHealth, type CheckState } from '../hooks/useApiHealth';
import { APP_VERSION } from '../shared/appInfo';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { formatTime } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Diagnostics'>;

const errorText = {
  timeout: 'Request timed out',
  network: 'Unreachable (offline mode active)',
  http: 'Unexpected response',
  'invalid-response': 'Invalid response',
} as const;

function describe<T extends { status: string }>(
  check: CheckState<T>,
): { level: StatusLevel; detail: string } {
  if (check.status === 'loading') {
    return { level: 'neutral', detail: 'Checking…' };
  }
  if (check.status === 'error') {
    return { level: 'error', detail: errorText[check.kind] };
  }
  const healthy = ['healthy', 'ok'].includes(check.data.status.toLowerCase());
  return { level: healthy ? 'ok' : 'error', detail: check.data.status };
}

export function DiagnosticsScreen({ navigation }: Props): React.JSX.Element {
  const { colors, typography } = useTheme();
  const { api, database, system, lastSuccessAt, refresh } = useApiHealth();
  const apiView = describe(api);
  const dbView = describe(database);
  const backendName =
    system.status === 'success'
      ? `${system.data.applicationName} ${system.data.version}`
      : null;

  return (
    <ScreenContainer>
      <AppHeader
        title="System Diagnostics"
        subtitle="Future cloud sync API & MongoDB health probe"
        showBack
        onBack={() => navigation.goBack()}
      />

      <AppCard
        title="Live Service Checks"
        subtitle={`Endpoint: ${API_BASE_URL}`}
      >
        <StatusIndicator
          label="Local Device Ledger"
          status="ok"
          detail="Active (offline-ready)"
        />
        <StatusIndicator
          label="Backend API"
          status={apiView.level}
          detail={apiView.detail}
        />
        <StatusIndicator
          label="MongoDB Database"
          status={dbView.level}
          detail={dbView.detail}
        />
        {backendName ? (
          <Text style={[typography.body, { color: colors.textMuted }]}>
            Backend: {backendName}
          </Text>
        ) : null}
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Last successful check: {formatTime(lastSuccessAt)}
        </Text>
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Version {APP_VERSION} · Platform {Platform.OS}
        </Text>
      </AppCard>

      <View style={styles.actions}>
        <AppButton
          title="Refresh Status"
          variant="secondary"
          onPress={refresh}
          fullWidth
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: 8,
  },
});
