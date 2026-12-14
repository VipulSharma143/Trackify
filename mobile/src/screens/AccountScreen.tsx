import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { BetaBadge } from '../components/common/BetaBadge';
import { DepthSurface } from '../components/common/DepthSurface';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { formatDateTime } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Account'>;

export function AccountScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    session,
    syncStatus,
    isSigningIn,
    isSyncing,
    authError,
    signInWithGoogle,
    signOut,
    syncNow,
  } = useAuth();
  const { showToast } = useToast();

  const handleGoogleSignIn = async (): Promise<void> => {
    try {
      const res = await signInWithGoogle();
      showToast({
        message: `Signed in as ${res.user.name}`,
        kind: 'success',
      });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Unable to sign in.',
        kind: 'error',
      });
    }
  };

  const handleSyncNow = async (): Promise<void> => {
    try {
      const count = await syncNow();
      showToast({
        message: `Backed up ${count} items to your account.`,
        kind: 'success',
      });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Cloud backup failed.',
        kind: 'error',
      });
    }
  };

  const initialLetter =
    session?.user.name?.trim().charAt(0).toUpperCase() || 'A';

  return (
    <ScreenContainer bottomPadding={30}>
      <AppHeader
        title="Account & Cloud Backup"
        subtitle="Keep your data safe with your Google Account"
        showBack
        onBack={() => navigation.goBack()}
      />

      {session ? (
        <DepthSurface
          depthLevel="hero"
          elevated
          showGlyph
          accentTint={colors.primary}
          padding={spacing.lg}
          style={{ marginBottom: spacing.md }}
        >
          <View style={styles.profileRow}>
            {session.user.pictureUrl ? (
              <Image
                source={{ uri: session.user.pictureUrl }}
                accessibilityLabel={`${session.user.name} profile picture`}
                style={[
                  styles.avatarImg,
                  {
                    borderColor: colors.primary,
                    borderRadius: radius.pill,
                  },
                ]}
              />
            ) : (
              <View
                style={[
                  styles.avatarFallback,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text style={[typography.title, { color: colors.primary }]}>
                  {initialLetter}
                </Text>
              </View>
            )}

            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={[typography.heading, { color: colors.text }]}>
                {session.user.name}
              </Text>
              <Text
                style={[
                  typography.caption,
                  { color: colors.textSecondary, marginTop: 2 },
                ]}
              >
                {session.user.email}
              </Text>
              <View style={{ marginTop: 8 }}>
                <BetaBadge label="CONNECTED" tone="primary" />
              </View>
            </View>
          </View>

          <View
            style={[
              styles.syncSummaryBox,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.sm + 4,
                marginTop: spacing.md,
                marginBottom: spacing.md,
              },
            ]}
          >
            <Text style={[typography.label, { color: colors.textMuted }]}>
              CLOUD BACKUP
            </Text>
            <Text
              style={[
                typography.bodyStrong,
                { color: colors.text, marginTop: 4 },
              ]}
            >
              {syncStatus?.hasCloudSnapshot
                ? `${syncStatus.recordCount} items backed up safely`
                : 'Ready to back up your workspace'}
            </Text>
            <Text
              style={[
                typography.caption,
                { color: colors.textMuted, marginTop: 2 },
              ]}
            >
              {syncStatus?.lastSyncedAtUtc
                ? `Last backed up ${formatDateTime(syncStatus.lastSyncedAtUtc)}`
                : 'Tap Back Up Now to save a cloud copy'}
            </Text>
          </View>

          <View style={styles.btnStack}>
            <AppButton
              title={isSyncing ? 'BACKING UP…' : 'BACK UP NOW'}
              icon="upload"
              disabled={isSyncing}
              onPress={() => {
                handleSyncNow().catch(() => undefined);
              }}
              fullWidth
            />
            <AppButton
              title="SIGN OUT"
              variant="secondary"
              size="sm"
              onPress={() => {
                signOut()
                  .then(() =>
                    showToast({ message: 'Signed out.', kind: 'info' }),
                  )
                  .catch(() => undefined);
              }}
              fullWidth
            />
          </View>
        </DepthSurface>
      ) : (
        <AppCard
          title="SIGN IN WITH GOOGLE"
          subtitle="Save and restore your workspace securely"
          elevated
        >
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, marginBottom: spacing.md },
            ]}
          >
            Sign in with your Google account to back up your expenses, budgets,
            tasks, habits, notes, and goals. Avora only reads your name, email
            address, and profile photo.
          </Text>
          {authError ? (
            <Text
              style={[
                typography.caption,
                { color: colors.danger, marginBottom: spacing.sm },
              ]}
            >
              {authError}
            </Text>
          ) : null}
          <AppButton
            title={
              isSigningIn ? 'OPENING GOOGLE SIGN-IN…' : 'CONTINUE WITH GOOGLE'
            }
            icon="users"
            disabled={isSigningIn}
            onPress={() => {
              handleGoogleSignIn().catch(() => undefined);
            }}
            fullWidth
          />
        </AppCard>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarImg: {
    width: 64,
    height: 64,
    borderWidth: 2,
  },
  avatarFallback: {
    width: 64,
    height: 64,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncSummaryBox: {
    borderWidth: 1,
  },
  btnStack: {
    gap: 10,
  },
});
