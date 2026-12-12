import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BetaBadge } from '../components/common/BetaBadge';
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
  normalizeHexColor,
  type AccentPresetId,
  type ThemeMode,
} from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import {
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
  type PaymentMethodKind,
} from '../types/finance.types';
import type { FirstDayOfWeek } from '../types/life.types';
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
    updatePreferences,
    addPaymentMethod,
    resetAllFinancialData,
  } = useFinance();
  const { otaState, addNote, refreshLifeData } = useLife();
  const { showToast } = useToast();

  const [settingsQuery, setSettingsQuery] = useState('');

  // Appearance draft & confirmation state
  const [draftMode, setDraftMode] = useState<ThemeMode>(mode);
  const [draftAccentId, setDraftAccentId] = useState<AccentPresetId>(accentId);
  const [hexInput, setHexInput] = useState(customAccentHex);
  const [hexError, setHexError] = useState<string | null>(null);
  const [appearanceNotice, setAppearanceNotice] = useState<string | null>(null);

  // Currency & Regional draft & confirmation state
  const [draftCurrency, setDraftCurrency] = useState<CurrencyCode>(
    preferences.currency,
  );
  const [draftFirstDay, setDraftFirstDay] = useState<FirstDayOfWeek>(
    preferences.firstDayOfWeek,
  );
  const [regionalNotice, setRegionalNotice] = useState<string | null>(null);

  // Notifications draft & confirmation state
  const [draftNotifications, setDraftNotifications] = useState<boolean>(
    preferences.notificationsEnabled,
  );
  const [draftBudgetAlerts, setDraftBudgetAlerts] = useState<boolean>(
    preferences.budgetAlertsEnabled,
  );
  const [draftRecurringAlerts, setDraftRecurringAlerts] = useState<boolean>(
    preferences.recurringRemindersEnabled,
  );
  const [notificationsNotice, setNotificationsNotice] = useState<string | null>(
    null,
  );

  // Privacy & Security draft & confirmation state
  const [draftAppLock, setDraftAppLock] = useState<boolean>(
    preferences.appLockEnabled,
  );
  const [draftDeviceAuth, setDraftDeviceAuth] = useState<boolean>(
    preferences.appLockUseDeviceAuth,
  );
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);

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
    setDraftMode(mode);
    setDraftAccentId(accentId);
    setHexInput(customAccentHex);
  }, [accentId, customAccentHex, mode]);

  useEffect(() => {
    setDraftCurrency(preferences.currency);
    setDraftFirstDay(preferences.firstDayOfWeek);
    setDraftNotifications(preferences.notificationsEnabled);
    setDraftBudgetAlerts(preferences.budgetAlertsEnabled);
    setDraftRecurringAlerts(preferences.recurringRemindersEnabled);
    setDraftAppLock(preferences.appLockEnabled);
    setDraftDeviceAuth(preferences.appLockUseDeviceAuth);
  }, [
    preferences.appLockEnabled,
    preferences.appLockUseDeviceAuth,
    preferences.budgetAlertsEnabled,
    preferences.currency,
    preferences.firstDayOfWeek,
    preferences.notificationsEnabled,
    preferences.recurringRemindersEnabled,
  ]);

  useEffect(() => {
    isDeviceAuthAvailable()
      .then(setDeviceAuthSupported)
      .catch(() => undefined);
  }, []);

  const matchesSection = (...keywords: string[]) => {
    const q = settingsQuery.trim().toLowerCase();
    if (!q) return true;
    const tokens = q.split(/\s+/).filter(Boolean);
    const haystack = keywords.join(' ').toLowerCase();
    return tokens.every(token => haystack.includes(token));
  };

  const displayVersion = otaState.installedOtaVersion || APP_VERSION;

  const appearanceDirty =
    draftMode !== mode ||
    draftAccentId !== accentId ||
    (draftAccentId === 'custom' &&
      normalizeHexColor(hexInput) !== customAccentHex);

  const regionalDirty =
    draftCurrency !== preferences.currency ||
    draftFirstDay !== preferences.firstDayOfWeek;

  const notificationsDirty =
    draftNotifications !== preferences.notificationsEnabled ||
    draftBudgetAlerts !== preferences.budgetAlertsEnabled ||
    draftRecurringAlerts !== preferences.recurringRemindersEnabled;

  const securityDirty =
    draftAppLock !== preferences.appLockEnabled ||
    draftDeviceAuth !== preferences.appLockUseDeviceAuth;

  const handleApplyAppearance = (): void => {
    if (draftAccentId === 'custom') {
      const candidate = hexInput.trim().startsWith('#')
        ? hexInput.trim()
        : `#${hexInput.trim()}`;
      if (!isValidHexColor(candidate)) {
        setHexError('Enter a valid 6-digit hex colour, e.g. #D71921');
        return;
      }
      setHexError(null);
      setCustomAccentHex(candidate);
    } else {
      setAccentId(draftAccentId);
    }
    setMode(draftMode);
    const label = `${draftMode.toUpperCase()} · ${draftAccentId.toUpperCase()}`;
    setAppearanceNotice(`Applied (${label})`);
    showToast({
      message: `Theme settings applied (${label}).`,
      kind: 'success',
    });
  };

  const handleApplyRegional = async (): Promise<void> => {
    await updatePreferences({
      currency: draftCurrency,
      firstDayOfWeek: draftFirstDay,
    });
    const info =
      SUPPORTED_CURRENCIES.find(c => c.code === draftCurrency) ??
      SUPPORTED_CURRENCIES[0];
    const summary = `${info.symbol} ${info.code} · ${
      draftFirstDay === 'monday' ? 'Monday' : 'Sunday'
    }`;
    setRegionalNotice(`Applied (${summary})`);
    showToast({
      message: `Currency & Regional applied: ${summary}`,
      kind: 'success',
    });
  };

  const handleApplyNotifications = async (): Promise<void> => {
    await updatePreferences({
      notificationsEnabled: draftNotifications,
      budgetAlertsEnabled: draftBudgetAlerts,
      recurringRemindersEnabled: draftRecurringAlerts,
    });
    setNotificationsNotice(
      draftNotifications ? 'Applied (Alerts Active)' : 'Applied (Muted)',
    );
    showToast({
      message: 'Notification & reminder preferences applied.',
      kind: 'success',
    });
  };

  const handleApplySecurity = async (): Promise<void> => {
    if (draftAppLock && !preferences.appLockPinHash && !draftDeviceAuth) {
      setPinError(null);
      setNewPin('');
      setPinSheetOpen(true);
      return;
    }
    await updatePreferences({
      appLockEnabled: draftAppLock,
      appLockUseDeviceAuth: draftDeviceAuth,
    });
    const statusText = draftAppLock
      ? 'Applied (Lock On)'
      : 'Applied (Lock Off)';
    setSecurityNotice(statusText);
    showToast({
      message: `Privacy & Security settings ${
        draftAppLock ? 'enabled' : 'updated'
      }.`,
      kind: 'success',
    });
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
    showToast({
      message: `Added payment method "${pmName.trim()}".`,
      kind: 'success',
    });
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
      {matchesSection(
        'appearance theme dark light system accent color colour',
      ) ? (
        <AppCard
          title="APPEARANCE & THEMES"
          subtitle="Select mode and accent, then tap Apply"
          elevated
          rightSlot={
            appearanceNotice && !appearanceDirty ? (
              <BetaBadge label={appearanceNotice} tone="primary" />
            ) : undefined
          }
        >
          <View style={[styles.modeRow, { marginBottom: spacing.md }]}>
            {THEME_MODES.map(item => {
              const active = draftMode === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setDraftMode(item.id);
                    setAppearanceNotice(null);
                  }}
                  style={[
                    styles.modeBtn,
                    {
                      borderRadius: radius.pill,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  <AppIcon
                    name={item.icon}
                    size={15}
                    color={active ? colors.onPrimary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      typography.micro,
                      {
                        color: active ? colors.onPrimary : colors.textSecondary,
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
              const active = draftAccentId === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${preset.label} accent`}
                  onPress={() => {
                    setDraftAccentId(preset.id);
                    setHexError(null);
                    setAppearanceNotice(null);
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
              setDraftAccentId('custom');
              setHexError(null);
              setAppearanceNotice(null);
            }}
            placeholder="#D71921"
            leftIcon="palette"
            error={hexError}
            autoCapitalize="characters"
          />

          <View style={styles.actionRow}>
            <View style={{ flex: 1 }}>
              <AppButton
                title={
                  appearanceDirty ? 'APPLY THEME CHANGES' : 'APPLY APPEARANCE'
                }
                icon="check"
                size="sm"
                onPress={handleApplyAppearance}
                fullWidth
              />
            </View>
            <AppButton
              title="RESET"
              variant="secondary"
              size="sm"
              onPress={() => {
                resetTheme();
                setDraftMode('system');
                setDraftAccentId('crimson');
                setHexInput(DEFAULT_CUSTOM_ACCENT);
                setHexError(null);
                setAppearanceNotice('Reset to Default');
                showToast({
                  message: 'Theme reset to Nothing Red default.',
                  kind: 'info',
                });
              }}
            />
          </View>
        </AppCard>
      ) : null}

      {/* Currency & Regional */}
      {matchesSection(
        'currency inr usd eur gbp cad aud jpy week first day calendar monday sunday regional',
      ) ? (
        <AppCard
          title="CURRENCY & REGIONAL"
          subtitle="Pick currency & week start, then tap Apply"
          elevated
          rightSlot={
            regionalNotice && !regionalDirty ? (
              <BetaBadge label={regionalNotice} tone="primary" />
            ) : undefined
          }
        >
          <View style={styles.currencyGrid}>
            {SUPPORTED_CURRENCIES.map(item => {
              const active = draftCurrency === item.code;
              return (
                <Pressable
                  key={item.code}
                  testID={`currency-${item.code}`}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setDraftCurrency(item.code);
                    setRegionalNotice(null);
                  }}
                  style={[
                    styles.currencyChip,
                    {
                      borderRadius: radius.pill,
                      borderWidth: 1.5,
                      borderColor: active
                        ? colors.primary
                        : colors.borderStrong,
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  {active ? (
                    <View style={{ marginRight: 6 }}>
                      <AppIcon
                        name="check"
                        size={12}
                        color={colors.onPrimary}
                      />
                    </View>
                  ) : null}
                  <Text
                    style={[
                      typography.bodyStrong,
                      {
                        fontSize: 12,
                        color: active ? colors.onPrimary : colors.text,
                      },
                    ]}
                  >
                    {`${item.symbol} ${item.code}`}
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
          <View style={[styles.currencyGrid, { marginBottom: spacing.md }]}>
            {(['monday', 'sunday'] as const).map(day => {
              const active = draftFirstDay === day;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setDraftFirstDay(day);
                    setRegionalNotice(null);
                  }}
                  style={[
                    styles.currencyChip,
                    {
                      borderRadius: radius.pill,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.label,
                      {
                        color: active ? colors.onPrimary : colors.text,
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

          <AppButton
            title={
              regionalDirty
                ? `APPLY (${draftCurrency} · ${draftFirstDay.toUpperCase()})`
                : 'APPLY CURRENCY & REGIONAL'
            }
            icon="check"
            size="sm"
            onPress={() => {
              handleApplyRegional().catch(() => undefined);
            }}
            fullWidth
          />
        </AppCard>
      ) : null}

      {/* Finance Preferences & Payment Methods */}
      {matchesSection(
        'preferences categories recurring payment methods upi card cash bank',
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
        <AppCard
          title="NOTIFICATIONS & REMINDERS"
          subtitle="Toggle alerts below and tap Apply"
          rightSlot={
            notificationsNotice && !notificationsDirty ? (
              <BetaBadge label={notificationsNotice} tone="primary" />
            ) : undefined
          }
        >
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
              value={draftNotifications}
              onValueChange={v => {
                setDraftNotifications(v);
                setNotificationsNotice(null);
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
              value={draftBudgetAlerts}
              onValueChange={v => {
                setDraftBudgetAlerts(v);
                setNotificationsNotice(null);
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
            />
          </View>
          <View
            style={[
              styles.switchRow,
              { borderBottomWidth: 0, marginBottom: spacing.sm },
            ]}
          >
            <View style={styles.switchMeta}>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                Recurring payment reminders
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Notify before scheduled bills & income
              </Text>
            </View>
            <Switch
              value={draftRecurringAlerts}
              onValueChange={v => {
                setDraftRecurringAlerts(v);
                setNotificationsNotice(null);
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
            />
          </View>

          <AppButton
            title={
              notificationsDirty
                ? 'APPLY NOTIFICATION CHANGES'
                : 'APPLY NOTIFICATIONS'
            }
            icon="check"
            size="sm"
            onPress={() => {
              handleApplyNotifications().catch(() => undefined);
            }}
            fullWidth
          />
        </AppCard>
      ) : null}

      {/* Privacy & Security */}
      {matchesSection('security privacy app lock pin biometric erase reset') ? (
        <AppCard
          title="PRIVACY & SECURITY"
          subtitle="Keep your financial records private on this device"
          rightSlot={
            securityNotice && !securityDirty ? (
              <BetaBadge label={securityNotice} tone="primary" />
            ) : undefined
          }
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
              value={draftAppLock}
              onValueChange={val => {
                setDraftAppLock(val);
                setSecurityNotice(null);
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
                value={draftDeviceAuth}
                onValueChange={val => {
                  setDraftDeviceAuth(val);
                  setSecurityNotice(null);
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
                securityDirty
                  ? 'APPLY SECURITY CHANGES'
                  : 'APPLY SECURITY SETTINGS'
              }
              icon="check"
              size="sm"
              onPress={() => {
                handleApplySecurity().catch(() => undefined);
              }}
              fullWidth
            />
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
                      ? colors.primary
                      : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.onPrimary : colors.text,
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
            .then(() => {
              showToast({
                message: 'All local records cleared.',
                kind: 'info',
              });
              return refreshLifeData();
            })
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
            setDraftAppLock(true);
            setSecurityNotice('Applied (PIN Set)');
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
