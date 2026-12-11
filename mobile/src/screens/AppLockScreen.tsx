import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppIcon } from '../components/common/AppIcon';
import { InputField } from '../components/common/InputField';
import {
  authenticateWithDeviceCredentials,
  verifyPinHash,
} from '../services/security.service';
import { useTheme } from '../theme/ThemeContext';
import { triggerSuccessHaptic } from '../utils/haptics';

type AppLockScreenProps = {
  useDeviceAuth: boolean;
  pinHash: string | null;
  pinSalt: string | null;
  onUnlocked: () => void;
};

export function AppLockScreen({
  useDeviceAuth,
  pinHash,
  pinSalt,
  onUnlocked,
}: AppLockScreenProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (useDeviceAuth) {
      authenticateWithDeviceCredentials().then(ok => {
        if (ok) {
          triggerSuccessHaptic();
          onUnlocked();
        }
      });
    }
  }, [onUnlocked, useDeviceAuth]);

  const handlePinUnlock = async () => {
    const valid = await verifyPinHash(pin.trim(), pinSalt, pinHash);
    if (!valid) {
      setError('Incorrect PIN. Try again.');
      return;
    }
    triggerSuccessHaptic();
    onUnlocked();
  };

  return (
    <View
      style={[
        styles.overlay,
        { backgroundColor: colors.background, padding: spacing.lg },
      ]}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderRadius: radius.xl,
            padding: spacing.lg,
          },
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: colors.primarySoft,
              borderRadius: radius.pill,
              marginBottom: spacing.md,
            },
          ]}
        >
          <AppIcon name="lock" size={26} color={colors.primary} />
        </View>

        <Text
          style={[typography.title, { color: colors.text, marginBottom: 4 }]}
        >
          Avora Locked
        </Text>
        <Text
          style={[
            typography.caption,
            { color: colors.textMuted, textAlign: 'center', marginBottom: 16 },
          ]}
        >
          Verify your identity to access local financial & personal records.
        </Text>

        {pinHash ? (
          <View style={styles.fullWidth}>
            <InputField
              label="Unlock PIN"
              value={pin}
              onChangeText={val => {
                setPin(val);
                setError(null);
              }}
              placeholder="Enter 4-6 digit PIN"
              keyboardType="numeric"
              maxLength={8}
              error={error}
            />
            <AppButton
              title="Unlock with PIN"
              icon="unlock"
              fullWidth
              onPress={handlePinUnlock}
            />
          </View>
        ) : null}

        {useDeviceAuth ? (
          <View style={[styles.fullWidth, { marginTop: spacing.sm }]}>
            <AppButton
              title="Use Device Authentication"
              variant={pinHash ? 'secondary' : 'primary'}
              icon="shield"
              fullWidth
              onPress={async () => {
                const ok = await authenticateWithDeviceCredentials();
                if (ok) {
                  triggerSuccessHaptic();
                  onUnlocked();
                } else {
                  setError(
                    'Device authentication was cancelled or unavailable.',
                  );
                }
              }}
            />
          </View>
        ) : null}

        {!pinHash && !useDeviceAuth ? (
          <AppButton title="Continue" fullWidth onPress={onUnlocked} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    alignItems: 'center',
  },
  iconCircle: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { width: '100%' },
});
