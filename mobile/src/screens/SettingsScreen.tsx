import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { InputField } from '../components/common/InputField';
import { SearchBar } from '../components/common/SearchBar';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { useToast } from '../context/ToastContext';
import {
  createPinHash,
  isDeviceAuthAvailable,
} from '../services/security.service';
import { APP_VERSION } from '../shared/appInfo';
import {
  ACCENT_PRESETS,
  DEFAULT_CUSTOM_ACCENT,
  isValidHexColor,
  type ThemeMode,
} from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import {
  SUPPORTED_CURRENCIES,
  type PaymentMethodKind,
} from '../types/finance.types';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const THEME_MODES: ReadonlyArray<{
  id: ThemeMode;
  label: string;
  icon: 'settings' | 'sun' | 'moon';
}> = [
  { id: 'system', label: 'SYSTEM', icon: 'settings' },
  { id: 'light', label: 'LIGHT', icon: 'sun' },
  { id: 'dark', label: 'DARK', icon: 'moon' },
];

const PAYMENT_KINDS: ReadonlyArray<{
  id: PaymentMethodKind;
  label: string;
  icon: 'wallet' | 'card' | 'cash' | 'bank';
}> = [
  { id: 'upi', label: 'UPI', icon: 'wallet' },
  { id: 'debit_card', label: 'Debit Card', icon: 'card' },
  { id: 'credit_card', label: 'Credit Card', icon: 'card' },
  { id: 'cash', label: 'Cash', icon: 'cash' },
  { id: 'bank_transfer', label: 'Bank', icon: 'bank' },
  { id: 'wallet', label: 'Wallet', icon: 'wallet' },
];

export function SettingsScreen({ navigation }: Props): React.JSX.Element {
  const {
    mode,
    accentId,
    customAccentHex,
    colors,
    radius,
    spacing,
    typography,
    setMode,
    setAccentId,
    setCustomAccentHex,
    resetTheme,
  } = useTheme();
  const {
    preferences,
    categories,
    paymentMethods,
    recurringRules,
    setCurrency,
    updatePreferences,
    addPaymentMethod,
    resetAllFinancialData,
  } = useFinance();
  const { otaState, addNote, refreshLifeData } = useLife();
  const { showToast } = useToast();

  const [settingsQuery, setSettingsQuery] = useState('');
  const [hexInput, setHexInput] = useState(customAccentHex);
  const [hexError, setHexError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pmSheetOpen, setPmSheetOpen] = useState(false);
  const [pmName, setPmName] = useState('');
  const [pmKind, setPmKind] = useState<PaymentMethodKind>('upi');
  const [pmError, setPmError] = useState<string | null>(null);
  const [pinSheetOpen, setPinSheetOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [deviceAuthSupported, setDeviceAuthSupported] = useState(false);
  const [helpSheetOpen, setHelpSheetOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');

  useEffect(() => {
    isDeviceAuthAvailable()
      .then(setDeviceAuthSupported)
      .catch(() => undefined);
  }, []);

  const matchesSection = (...keywords: string[]) => {
    const q = settingsQuery.trim().toLowerCase();
    if (!q) return true;
    return keywords.some(k => k.toLowerCase().includes(q));
  };

  const displayVersion = otaState.installedOtaVersion || APP_VERSION;

  const handleApplyHex = (): void => {
    const candidate = hexInput.trim().startsWith('#')
      ? hexInput.trim()
      : `#${hexInput.trim()}`;
    if (!isValidHexColor(candidate)) {
      setHexError('Enter a valid 6-digit hex colour, e.g. #D71921');
      return;
    }
    setHexError(null);
    setCustomAccentHex(candidate);
  };

  const handleAddPaymentMethod = async (): Promise<void> => {
    if (!pmName.trim()) {
      setPmError('Enter a payment method name.');
      return;
    }
    const kindMeta =
      PAYMENT_KINDS.find(k => k.id === pmKind) ?? PAYMENT_KINDS[0];
    await addPaymentMethod({
      name: pmName,
      kind: pmKind,
      icon: kindMeta.icon,
      color: colors.primary,
    });
    setPmName('');
    setPmError(null);
    setPmSheetOpen(false);
  };

  return (
    <ScreenContainer bottomPadding={28}>
      <AppHeader
        title="Settings"
        subtitle="Preferences, themes, privacy & backup"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={{ marginBottom: spacing.md }}>
        <SearchBar
          value={settingsQuery}
          onChangeText={setSettingsQuery}
          placeholder="Search settings…"
        />
      </View>

      {/* Appearance & Themes */}
      {matchesSection('appearance theme dark light accent color colour') ? (
        <AppCard
          title="APPEARANCE & THEMES"
          subtitle="Choose light or dark look and accent colour"
        >
          <View style={[styles.modeRow, { marginBottom: spacing.md }]}>
            {THEME_MODES.map(item => {
              const active = mode === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setMode(item.id)}
                  style={[
                    styles.modeBtn,
                    {
                      borderRadius: radius.pill,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  <AppIcon
                    name={item.icon}
                    size={15}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      typography.micro,
                      {
                        color: active ? colors.primary : colors.textSecondary,
                        fontWeight: active ? '700' : '600',
                        marginLeft: 6,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text
            style={[
              typography.label,
              { color: colors.textMuted, marginBottom: spacing.sm },
            ]}
          >
            ACCENT COLOUR
          </Text>
          <View style={[styles.swatchRow, { marginBottom: spacing.md }]}>
            {ACCENT_PRESETS.map(preset => {
              const active = accentId === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${preset.label} accent`}
                  onPress={() => {
                    setAccentId(preset.id);
                    setHexError(null);
                  }}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: preset.light,
                      borderWidth: active ? 3 : 0,
                      borderColor: colors.text,
                    },
                  ]}
                >
                  {active ? (
                    <AppIcon name="check" size={14} color="#FFFFFF" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <InputField
            label="CUSTOM HEX ACCENT"
            value={hexInput}
            onChangeText={text => {
              setHexInput(text);
              setHexError(null);
            }}
            placeholder="#D71921"
            leftIcon="palette"
            error={hexError}
            autoCapitalize="characters"
            rightSlot={
              <AppButton title="APPLY" size="sm" onPress={handleApplyHex} />
            }
          />

          <AppButton
            title="RESET THEME TO DEFAULT"
            variant="ghost"
            size="sm"
            onPress={() => {
              resetTheme();
              setHexInput(DEFAULT_CUSTOM_ACCENT);
              setHexError(null);
            }}
          />
        </AppCard>
      ) : null}

      {/* Currency & Regional */}
      {matchesSection('currency inr week calendar monday sunday regional') ? (
        <AppCard
          title="CURRENCY & REGIONAL"
          subtitle="Currency format and week start day"
        >
          <View style={styles.currencyGrid}>
            {SUPPORTED_CURRENCIES.map(item => {
              const active = preferences.currency === item.code;
              return (
                <Pressable
                  key={item.code}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setCurrency(item.code).catch(() => undefined);
                  }}
                  style={[
                    styles.currencyChip,
                    {
                      borderRadius: radius.pill,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.label,
                      { color: active ? colors.primary : colors.text },
                    ]}
                  >
                    {item.symbol} {item.code}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text
            style={[
              typography.label,
              {
                color: colors.textMuted,
                marginTop: spacing.md,
                marginBottom: spacing.xs + 2,
              },
            ]}
          >
            FIRST DAY OF WEEK
          </Text>
          <View style={styles.currencyGrid}>
            {(['monday', 'sunday'] as const).map(day => {
              const active = preferences.firstDayOfWeek === day;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  onPress={() => {
                    updatePreferences({ firstDayOfWeek: day }).catch(
                      () => undefined,
                    );
                  }}
                  style={[
                    styles.currencyChip,
                    {
                      borderRadius: radius.pill,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.label,
                      {
                        color: active ? colors.primary : colors.text,
                        textTransform: 'capitalize',
                      },
                    ]}
                  >
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </AppCard>
      ) : null}

      {/* Finance Preferences & Payment Methods */}
      {matchesSection(
        'preferences categories recurring payment methods upi card cash',
      ) ? (
        <AppCard
          title="PREFERENCES & ORGANISATION"
          subtitle="Categories, recurring items & payment methods"
        >
          {[
            {
              label: 'Categories',
              sub: `${categories.length} expense & income categories`,
              icon: 'tag' as const,
              onPress: () => navigation.navigate('CategoryManager'),
            },
            {
              label: 'Recurring Payments & Income',
              sub: `${recurringRules.length} scheduled items`,
              icon: 'repeat' as const,
              onPress: () => navigation.navigate('RecurringManager'),
            },
            {
              label: 'Reminders & Alerts',
              sub: 'Payment reminders & daily alerts',
              icon: 'bell' as const,
              onPress: () => navigation.navigate('Reminders'),
            },
          ].map((row, idx, arr) => (
            <Pressable
              key={row.label}
              accessibilityRole="button"
              onPress={row.onPress}
              style={[
                styles.navRow,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth:
                    idx === arr.length - 1 ? 0 : StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View style={styles.navLeft}>
                <View
                  style={[
                    styles.navIcon,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <AppIcon name={row.icon} size={15} color={colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>
                    {row.label}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {row.sub}
                  </Text>
                </View>
              </View>
              <AppIcon
                name="chevron-right"
                size={16}
                color={colors.textMuted}
              />
            </Pressable>
          ))}

          <View style={[styles.pmHeader, { marginTop: spacing.md }]}>
            <Text style={[typography.label, { color: colors.textMuted }]}>
              PAYMENT METHODS ({paymentMethods.length})
            </Text>
            <AppButton
              title="ADD"
              icon="plus"
              size="sm"
              onPress={() => {
                setPmError(null);
                setPmSheetOpen(true);
              }}
            />
          </View>
          <View style={[styles.currencyGrid, { marginTop: spacing.sm }]}>
            {paymentMethods.map(pm => (
              <View
                key={pm.id}
                style={[
                  styles.pmBadge,
                  {
                    borderRadius: radius.pill,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceMuted,
                  },
                ]}
              >
                <AppIcon name={pm.icon} size={13} color={colors.text} />
                <Text
                  style={[
                    typography.caption,
                    { color: colors.text, marginLeft: 6, fontWeight: '600' },
                  ]}
                >
                  {pm.name}
                </Text>
              </View>
            ))}
          </View>
        </AppCard>
      ) : null}

      {/* Notifications & Reminders */}
      {matchesSection('notifications reminders alerts budget') ? (
        <AppCard title="NOTIFICATIONS & REMINDERS">
          <View
            style={[styles.switchRow, { borderBottomColor: colors.border }]}
          >
            <View style={styles.switchMeta}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                Enable alerts & reminders
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Show budget, task & payment alerts in-app
              </Text>
            </View>
            <Switch
              value={preferences.notificationsEnabled}
              onValueChange={v => {
                updatePreferences({ notificationsEnabled: v }).catch(
                  () => undefined,
                );
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
            />
          </View>
          <View
            style={[styles.switchRow, { borderBottomColor: colors.border }]}
          >
            <View style={styles.switchMeta}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                Budget limit alerts
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Warn when spending approaches your limit
              </Text>
            </View>
            <Switch
              value={preferences.budgetAlertsEnabled}
              onValueChange={v => {
                updatePreferences({ budgetAlertsEnabled: v }).catch(
                  () => undefined,
                );
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
            />
          </View>
          <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
            <View style={styles.switchMeta}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                Recurring payment reminders
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Notify before scheduled bills & income
              </Text>
            </View>
            <Switch
              value={preferences.recurringRemindersEnabled}
              onValueChange={v => {
                updatePreferences({ recurringRemindersEnabled: v }).catch(
                  () => undefined,
                );
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
            />
          </View>
        </AppCard>
      ) : null}

      {/* Privacy & Security */}
      {matchesSection('security privacy app lock pin biometric erase reset') ? (
        <AppCard
          title="PRIVACY & SECURITY"
          subtitle="Keep your financial records private on this device"
        >
          <View
            style={[styles.switchRow, { borderBottomColor: colors.border }]}
          >
            <View style={styles.switchMeta}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                App Lock
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Require PIN or device unlock when opening Avora
              </Text>
            </View>
            <Switch
              value={preferences.appLockEnabled}
              onValueChange={val => {
                if (
                  val &&
                  !preferences.appLockPinHash &&
                  !preferences.appLockUseDeviceAuth
                ) {
                  setPinError(null);
                  setNewPin('');
                  setPinSheetOpen(true);
                  return;
                }
                updatePreferences({ appLockEnabled: val }).catch(
                  () => undefined,
                );
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
            />
          </View>

          {deviceAuthSupported ? (
            <View
              style={[styles.switchRow, { borderBottomColor: colors.border }]}
            >
              <View style={styles.switchMeta}>
                <Text style={[typography.bodyStrong, { color: colors.text }]}>
                  Device Authentication
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Unlock with fingerprint, face, or screen lock
                </Text>
              </View>
              <Switch
                value={preferences.appLockUseDeviceAuth}
                onValueChange={val => {
                  updatePreferences({ appLockUseDeviceAuth: val }).catch(
                    () => undefined,
                  );
                }}
                trackColor={{
                  false: colors.borderStrong,
                  true: colors.primary,
                }}
              />
            </View>
          ) : null}

          <View style={[styles.btnStack, { marginTop: spacing.md }]}>
            <AppButton
              title={
                preferences.appLockPinHash
                  ? 'Change App Lock PIN'
                  : 'Set App Lock PIN'
              }
              size="sm"
              variant="secondary"
              icon="lock"
              onPress={() => {
                setNewPin('');
                setPinError(null);
                setPinSheetOpen(true);
              }}
              fullWidth
            />
            <AppButton
              title="Erase All Local Data"
              size="sm"
              variant="danger"
              icon="trash"
              onPress={() => setConfirmReset(true)}
              fullWidth
            />
          </View>
        </AppCard>
      ) : null}

      {/* Data Backup, App Updates, What's New & Help */}
      {matchesSection(
        'backup restore export trash updates version changelog whats new about help support onboarding',
      ) ? (
        <AppCard title="DATA, UPDATES & SUPPORT">
          {[
            {
              label: 'Data Backup & Restore',
              sub: 'Export data, restore from backup & recover deleted items',
              icon: 'backup' as const,
              onPress: () => navigation.navigate('Backup'),
            },
            {
              label: 'App Updates',
              sub:
                otaState.status === 'available' || otaState.status === 'ready'
                  ? `Update ${
                      otaState.availableManifest?.otaVersion ?? ''
                    } available`
                  : `Version ${displayVersion} • Up to date`,
              icon: 'cloud-download' as const,
              onPress: () => navigation.navigate('Updates'),
            },
            {
              label: "What's New",
              sub: 'Latest features & release improvements',
              icon: 'history' as const,
              onPress: () => navigation.navigate('WhatsNew'),
            },
            {
              label: 'About Avora',
              sub: `Version ${displayVersion} • Privacy & data policy`,
              icon: 'info' as const,
              onPress: () => navigation.navigate('About'),
            },
            {
              label: 'Help & Support',
              sub: 'Welcome tour, backup tips & feedback',
              icon: 'sparkles' as const,
              onPress: () => setHelpSheetOpen(true),
            },
          ].map((row, idx, arr) => (
            <Pressable
              key={row.label}
              accessibilityRole="button"
              onPress={row.onPress}
              style={[
                styles.navRow,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth:
                    idx === arr.length - 1 ? 0 : StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View style={styles.navLeft}>
                <View
                  style={[
                    styles.navIcon,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <AppIcon name={row.icon} size={15} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>
                    {row.label}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {row.sub}
                  </Text>
                </View>
              </View>
              <AppIcon
                name="chevron-right"
                size={16}
                color={colors.textMuted}
              />
            </Pressable>
          ))}
        </AppCard>
      ) : null}

      {/* Add Payment Method Sheet */}
      <BottomSheet
        visible={pmSheetOpen}
        title="Add Payment Method"
        onClose={() => setPmSheetOpen(false)}
      >
        <InputField
          label="METHOD NAME"
          value={pmName}
          onChangeText={t => {
            setPmName(t);
            setPmError(null);
          }}
          placeholder="e.g. HDFC Credit Card, GPay"
          error={pmError}
        />
        <Text
          style={[
            typography.label,
            { color: colors.textMuted, marginBottom: spacing.xs + 2 },
          ]}
        >
          TYPE
        </Text>
        <View style={[styles.currencyGrid, { marginBottom: spacing.lg }]}>
          {PAYMENT_KINDS.map(item => {
            const active = pmKind === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => setPmKind(item.id)}
                style={[
                  styles.currencyChip,
                  {
                    borderRadius: radius.pill,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.primary : colors.text,
                      fontWeight: active ? '700' : '500',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <AppButton
          title="SAVE PAYMENT METHOD"
          onPress={() => {
            handleAddPaymentMethod().catch(() => undefined);
          }}
          fullWidth
        />
      </BottomSheet>

      <ConfirmationDialog
        visible={confirmReset}
        title="Erase All Data?"
        message="This will permanently remove your transactions, budgets, tasks, habits, notes, events, and goals from this device."
        confirmLabel="Erase"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetAllFinancialData(true)
            .then(() => refreshLifeData())
            .catch(() => undefined);
        }}
      />

      <BottomSheet
        visible={pinSheetOpen}
        title="Configure App Lock PIN"
        subtitle="Protect access to your Avora records"
        onClose={() => setPinSheetOpen(false)}
      >
        <InputField
          label="New PIN (4-8 digits)"
          value={newPin}
          onChangeText={t => {
            setNewPin(t.replace(/\D/g, ''));
            setPinError(null);
          }}
          placeholder="••••"
          keyboardType="numeric"
          maxLength={8}
          secureTextEntry
          error={pinError}
        />
        <AppButton
          title="Save PIN & Enable Lock"
          fullWidth
          onPress={async () => {
            const clean = newPin.trim();
            if (!/^\d{4,8}$/.test(clean)) {
              setPinError('Enter 4 to 8 numeric digits.');
              return;
            }
            const secret = await createPinHash(clean);
            await updatePreferences({
              appLockEnabled: true,
              appLockPinHash: secret.hash,
              appLockPinSalt: secret.salt,
            });
            setPinSheetOpen(false);
            showToast({ message: 'App Lock PIN saved.', kind: 'success' });
          }}
        />
      </BottomSheet>

      <BottomSheet
        visible={helpSheetOpen}
        title="Help & Support"
        subtitle="Getting started, backups & feedback"
        onClose={() => setHelpSheetOpen(false)}
      >
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, marginBottom: spacing.md },
          ]}
        >
          Your data stays safely on this device. Use Data Backup & Restore
          regularly to save a copy before changing phones. For help, reach out
          at vipulxharma@gmail.com.
        </Text>
        <AppButton
          title="Replay Welcome Guide"
          variant="secondary"
          fullWidth
          onPress={() => {
            setHelpSheetOpen(false);
            navigation.navigate('Onboarding');
          }}
        />
        <View style={{ marginTop: spacing.md }}>
          <InputField
            label="Save a Feedback Note"
            value={feedbackText}
            onChangeText={setFeedbackText}
            placeholder="Share suggestions or things you'd like improved…"
            multiline
            numberOfLines={3}
          />
          <AppButton
            title="Save Feedback"
            fullWidth
            onPress={async () => {
              if (!feedbackText.trim()) return;
              await addNote({
                title: `Feedback (${displayVersion})`,
                content: feedbackText.trim(),
                category: 'Planning',
                tags: ['feedback'],
                isPinned: false,
              });
              setFeedbackText('');
              setHelpSheetOpen(false);
              showToast({
                message: 'Saved to your Notes.',
                kind: 'success',
              });
            }}
          />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderWidth: 1,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyChip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  switchMeta: {
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
    marginRight: 8,
  },
  navIcon: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnStack: {
    gap: 10,
  },
});
