import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useLife } from '../context/LifeContext';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { formatDateTime } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Updates'>;

export function UpdatesScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { otaState, checkOtaUpdates, downloadOtaUpdate, applyOtaUpdate } =
    useLife();

  const displayVersion =
    otaState.installedOtaVersion || otaState.currentVersion;
  const manifest = otaState.availableManifest;
  const pct = Math.round(otaState.downloadProgress * 100);

  const statusInfo = (() => {
    switch (otaState.status) {
      case 'checking':
        return {
          title: 'Checking for updates…',
          subtitle: 'Please wait a moment.',
          color: colors.info,
          icon: 'refresh' as const,
        };
      case 'available':
        return {
          title: `Version ${manifest?.otaVersion ?? ''} is available`,
          subtitle:
            manifest?.updateKind === 'apk'
              ? 'Downloads directly inside Avora and updates cleanly without erasing your data.'
              : 'Ready to download and apply seamlessly without touching your saved data.',
          color: colors.primary,
          icon: 'cloud-download' as const,
        };
      case 'downloading':
        return {
          title: `Downloading update (${pct}%)`,
          subtitle:
            'Verifying update package integrity. Your saved data stays untouched.',
          color: colors.primary,
          icon: 'cloud-download' as const,
        };
      case 'ready':
        return {
          title:
            manifest?.updateKind === 'apk'
              ? 'Verified APK ready to install'
              : 'Update downloaded & verified',
          subtitle:
            otaState.errorMessage ||
            (manifest?.updateKind === 'apk'
              ? 'Tap below to install directly over Avora while keeping all your data.'
              : 'Tap below to restart Avora and switch to the new version.'),
          color: colors.success,
          icon: 'check' as const,
        };
      case 'error':
        return {
          title: 'Update interrupted or unavailable',
          subtitle:
            otaState.errorMessage ||
            'Please check your internet connection and tap Retry.',
          color: colors.danger,
          icon: 'warning' as const,
        };
      case 'up_to_date':
      default:
        return {
          title: 'Avora is up to date',
          subtitle: `You are running Version ${displayVersion}.`,
          color: colors.success,
          icon: 'check' as const,
        };
    }
  })();

  return (
    <ScreenContainer>
      <AppHeader
        title="App Updates"
        subtitle={`Version ${displayVersion}`}
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton
            title="What's New"
            size="sm"
            variant="secondary"
            icon="history"
            onPress={() => navigation.navigate('WhatsNew')}
          />
        }
      />

      <AppCard elevated>
        <View style={[styles.statusHeader, { marginBottom: spacing.md }]}>
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: statusInfo.color,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon
              name={statusInfo.icon}
              size={22}
              color={statusInfo.color}
            />
          </View>
          <View style={styles.statusText}>
            <Text style={[typography.heading, { color: colors.text }]}>
              {statusInfo.title}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, marginTop: 2 },
              ]}
            >
              {statusInfo.subtitle}
            </Text>
          </View>
        </View>

        {otaState.status === 'downloading' ? (
          <View
            style={[
              styles.progressTrack,
              {
                backgroundColor: colors.surfaceMuted,
                borderRadius: radius.pill,
                marginBottom: spacing.md,
              },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${pct}%`,
                  backgroundColor: colors.primary,
                  borderRadius: radius.pill,
                },
              ]}
            />
          </View>
        ) : null}

        {otaState.lastCheckedAtUtc ? (
          <Text
            style={[
              typography.caption,
              { color: colors.textMuted, marginBottom: spacing.md },
            ]}
          >
            Last checked: {formatDateTime(otaState.lastCheckedAtUtc)}
          </Text>
        ) : null}

        <View style={styles.btnStack}>
          {otaState.status === 'available' ? (
            <AppButton
              title={
                manifest?.updateKind === 'apk'
                  ? 'Download App Update (APK)'
                  : 'Download & Install Update'
              }
              icon="cloud-download"
              fullWidth
              onPress={downloadOtaUpdate}
            />
          ) : null}

          {otaState.status === 'ready' ? (
            <AppButton
              title={
                manifest?.updateKind === 'apk'
                  ? 'Install Verified Update'
                  : 'Restart Avora to Update'
              }
              icon="check"
              fullWidth
              onPress={applyOtaUpdate}
            />
          ) : null}

          {otaState.status === 'error' && manifest ? (
            <AppButton
              title="Retry Update Download"
              icon="refresh"
              fullWidth
              onPress={downloadOtaUpdate}
            />
          ) : null}

          {otaState.status !== 'downloading' && otaState.status !== 'ready' ? (
            <AppButton
              title={
                otaState.status === 'checking'
                  ? 'Checking for Updates…'
                  : 'Check for Updates'
              }
              variant={
                otaState.status === 'available' ||
                (otaState.status === 'error' && manifest)
                  ? 'secondary'
                  : 'primary'
              }
              icon="refresh"
              disabled={otaState.status === 'checking'}
              fullWidth
              onPress={() => checkOtaUpdates(false)}
            />
          ) : null}
        </View>
        <Text
          style={[
            typography.caption,
            { color: colors.textMuted, marginTop: spacing.sm + 2 },
          ]}
        >
          Your expenses, budgets, groups, tasks, and preferences are
          automatically backed up and preserved across updates.
        </Text>
      </AppCard>

      {manifest ? (
        <AppCard
          title={`What's New in Version ${manifest.otaVersion}`}
          subtitle="Summary of improvements in this update"
        >
          {(
            [
              ['New Features', manifest.releaseNotes.newFeatures],
              ['Improvements', manifest.releaseNotes.improvements],
              ['Bug Fixes', manifest.releaseNotes.bugFixes],
              ['Performance', manifest.releaseNotes.performance],
            ] as const
          ).map(([heading, items]) =>
            items && items.length > 0 ? (
              <View key={heading} style={{ marginBottom: spacing.sm }}>
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: colors.primary, marginBottom: 4 },
                  ]}
                >
                  {heading}
                </Text>
                {items.map((item, idx) => (
                  <Text
                    key={idx}
                    style={[
                      typography.caption,
                      { color: colors.textSecondary, marginBottom: 2 },
                    ]}
                  >
                    • {item.replace(/\*\*/g, '')}
                  </Text>
                ))}
              </View>
            ) : null,
          )}
        </AppCard>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: { flex: 1 },
  progressTrack: { height: 8, overflow: 'hidden' },
  progressFill: { height: '100%' },
  btnStack: { gap: 10 },
});
