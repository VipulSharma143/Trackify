import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppIcon } from '../components/common/AppIcon';
import { TrackifyLogo } from '../components/common/TrackifyLogo';
import {
  authenticateWithDeviceCredentials,
  verifyPinHash,
} from '../services/security.service';
import { useTheme } from '../theme/ThemeContext';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../utils/haptics';

type AppLockScreenProps = {
  useDeviceAuth: boolean;
  pinHash: string | null;
  pinSalt: string | null;
  onUnlocked: () => void;
};

const KEYPAD_ROWS: ReadonlyArray<ReadonlyArray<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['CLEAR', '0', 'BACK'],
];

export function AppLockScreen({
  useDeviceAuth,
  pinHash,
  pinSalt,
  onUnlocked,
}: AppLockScreenProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const hasAutoPromptedRef = useRef(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const useNative = Platform.OS !== 'web';

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 70,
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim, useNative]);

  const unlockWithFade = useCallback(() => {
    triggerSuccessHaptic();
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: useNative,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1.03,
        duration: 180,
        useNativeDriver: useNative,
      }),
    ]).start(() => {
      onUnlocked();
    });
  }, [fadeAnim, onUnlocked, scaleAnim, useNative]);

  const triggerShake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: useNative,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 50,
        useNativeDriver: useNative,
      }),
      Animated.timing(shakeAnim, {
        toValue: 7,
        duration: 45,
        useNativeDriver: useNative,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 45,
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [shakeAnim, useNative]);

  const promptDeviceUnlock = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await authenticateWithDeviceCredentials();
      if (ok) {
        unlockWithFade();
      }
    } finally {
      setBusy(false);
    }
  }, [busy, unlockWithFade]);

  useEffect(() => {
    if (useDeviceAuth && !hasAutoPromptedRef.current) {
      hasAutoPromptedRef.current = true;
      const t = setTimeout(() => {
        promptDeviceUnlock().catch(() => undefined);
      }, 220);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [promptDeviceUnlock, useDeviceAuth]);

  const verifyCurrentPin = useCallback(
    async (candidate: string, showErrorOnFail: boolean) => {
      if (!pinHash || !pinSalt || candidate.length < 4) return;
      const valid = await verifyPinHash(candidate, pinSalt, pinHash);
      if (valid) {
        unlockWithFade();
      } else if (showErrorOnFail) {
        triggerShake();
        setError('Incorrect PIN. Try again.');
        setPin('');
      }
    },
    [pinHash, pinSalt, triggerShake, unlockWithFade],
  );

  const handleDigitPress = (key: string) => {
    if (busy) return;
    triggerSelectionHaptic();
    setError(null);

    if (key === 'CLEAR') {
      setPin('');
      return;
    }
    if (key === 'BACK') {
      setPin(prev => prev.slice(0, -1));
      return;
    }
    if (pin.length >= 8) {
      return;
    }
    const nextPin = `${pin}${key}`;
    setPin(nextPin);
    if (nextPin.length >= 4) {
      verifyCurrentPin(nextPin, false).catch(() => undefined);
    }
  };

  const dotCount = Math.max(4, Math.min(8, Math.max(4, pin.length)));

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          backgroundColor: colors.background,
          padding: spacing.lg,
          opacity: fadeAnim,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderRadius: radius.xl,
            padding: spacing.lg,
            transform: [{ scale: scaleAnim }, { translateX: shakeAnim }],
          },
        ]}
      >
        <View style={{ marginBottom: spacing.sm }}>
          <TrackifyLogo size={54} />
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
          {pinHash
            ? 'Enter your PIN to access your workspace'
            : 'Unlock with your device credentials'}
        </Text>

        {pinHash ? (
          <View style={styles.fullWidth}>
            <View style={styles.dotsRow}>
              {Array.from({ length: dotCount }).map((_, idx) => {
                const filled = idx < pin.length;
                return (
                  <View
                    key={idx}
                    style={[
                      styles.pinDot,
                      {
                        borderColor: error
                          ? colors.danger
                          : filled
                          ? colors.primary
                          : colors.borderStrong,
                        backgroundColor: filled
                          ? colors.primary
                          : 'transparent',
                      },
                    ]}
                  />
                );
              })}
            </View>

            {error ? (
              <Text
                style={[
                  typography.caption,
                  {
                    color: colors.danger,
                    textAlign: 'center',
                    marginBottom: spacing.sm,
                  },
                ]}
              >
                {error}
              </Text>
            ) : null}

            <View style={styles.keypad}>
              {KEYPAD_ROWS.map((row, rowIdx) => (
                <View key={rowIdx} style={styles.keypadRow}>
                  {row.map(key => {
                    const isSpecial = key === 'CLEAR' || key === 'BACK';
                    return (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        accessibilityLabel={
                          key === 'CLEAR'
                            ? 'Clear PIN'
                            : key === 'BACK'
                            ? 'Backspace'
                            : `Digit ${key}`
                        }
                        onPress={() => handleDigitPress(key)}
                        style={({ pressed }) => [
                          styles.keyCell,
                          {
                            backgroundColor: isSpecial
                              ? 'transparent'
                              : colors.surfaceMuted,
                            borderColor: isSpecial
                              ? 'transparent'
                              : colors.border,
                            borderRadius: radius.lg,
                            opacity: pressed ? 0.65 : 1,
                          },
                        ]}
                      >
                        {key === 'BACK' ? (
                          <AppIcon
                            name="arrow-left"
                            size={18}
                            color={colors.textSecondary}
                          />
                        ) : (
                          <Text
                            style={[
                              isSpecial ? typography.micro : typography.heading,
                              {
                                color: isSpecial
                                  ? colors.textMuted
                                  : colors.text,
                              },
                            ]}
                          >
                            {key}
                          </Text>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={{ marginTop: spacing.sm }}>
              <AppButton
                title="Unlock"
                icon="unlock"
                fullWidth
                disabled={pin.length < 4}
                onPress={() => {
                  verifyCurrentPin(pin, true).catch(() => undefined);
                }}
              />
            </View>
          </View>
        ) : null}

        {useDeviceAuth ? (
          <View style={[styles.fullWidth, { marginTop: spacing.sm }]}>
            <AppButton
              title={busy ? 'Verifying…' : 'Use Fingerprint / Screen Lock'}
              variant={pinHash ? 'secondary' : 'primary'}
              icon="shield"
              disabled={busy}
              fullWidth
              onPress={() => {
                promptDeviceUnlock().catch(() => undefined);
              }}
            />
          </View>
        ) : null}
      </Animated.View>
    </Animated.View>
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
    maxWidth: 360,
    borderWidth: 1,
    alignItems: 'center',
  },
  fullWidth: { width: '100%' },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 14,
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
  },
  keypad: {
    gap: 8,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  keyCell: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
