import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BetaBadge } from '../components/common/BetaBadge';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { APP_BUILD_NUMBER, APP_NAME, APP_VERSION } from '../shared/appInfo';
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
import { BETA_DATA_DISCLAIMER } from './OnboardingScreen';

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
    transactions,
    budgets,
    categories,
    paymentMethods,
    recurringRules,
    setCurrency,
    updatePreferences,
    addPaymentMethod,
    exportSnapshot,
    resetAllFinancialData,
  } = useFinance();

  const [hexInput, setHexInput] = useState(customAccentHex);
  const [hexError, setHexError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exportJson, setExportJson] = useState<string | null>(null);
  const [pmSheetOpen, setPmSheetOpen] = useState(false);
  const [pmName, setPmName] = useState('');
  const [pmKind, setPmKind] = useState<PaymentMethodKind>('upi');
  const [pmError, setPmError] = useState<string | null>(null);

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
        subtitle="APPEARANCE, PREFERENCES & LOCAL VAULT"
        showBack
        onBack={() => navigation.goBack()}
        showBetaBadge
      />

      {/* Theme & Accent */}
      <AppCard
        title="APPEARANCE"
        subtitle="Minimal monochrome theme + custom accent"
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

      {/* Currency */}
      <AppCard title="CURRENCY" subtitle="Default: Indian Rupee (₹ INR)">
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
      </AppCard>

      {/* Notifications & Alerts */}
      <AppCard title="NOTIFICATIONS & ALERTS">
        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View style={styles.switchMeta}>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              Enable alerts & reminders
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Surface budget & payment alerts in-app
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
        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View style={styles.switchMeta}>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              Budget limit alerts
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Warn when spending crosses threshold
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

      {/* Payment Methods */}
      <AppCard
        title="PAYMENT METHODS"
        subtitle={`${paymentMethods.length} active methods`}
        rightSlot={
          <AppButton
            title="ADD"
            icon="plus"
            size="sm"
            onPress={() => {
              setPmError(null);
              setPmSheetOpen(true);
            }}
          />
        }
      >
        <View style={styles.currencyGrid}>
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

      {/* Organisation */}
      <AppCard title="ORGANISATION">
        {[
          {
            label: 'Manage Categories',
            sub: `${categories.length} expense & income categories`,
            icon: 'tag' as const,
            onPress: () => navigation.navigate('CategoryManager'),
          },
          {
            label: 'Recurring Flows',
            sub: `${recurringRules.length} scheduled recurring rules`,
            icon: 'repeat' as const,
            onPress: () => navigation.navigate('RecurringManager'),
          },
          {
            label: 'Reminders & Alerts',
            sub: 'Budget alerts and custom payment reminders',
            icon: 'bell' as const,
            onPress: () => navigation.navigate('Reminders'),
          },
          {
            label: 'Group Expenses (Roadmap)',
            sub: 'Preview future collaborative split methods',
            icon: 'users' as const,
            onPress: () => navigation.navigate('GroupRoadmap'),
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
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {row.sub}
                </Text>
              </View>
            </View>
            <AppIcon name="chevron-right" size={16} color={colors.textMuted} />
          </Pressable>
        ))}
      </AppCard>

      {/* Local Storage & Beta */}
      <AppCard title="LOCAL STORAGE & BETA" rightSlot={<BetaBadge />}>
        <Text
          style={[
            typography.caption,
            { color: colors.textMuted, marginBottom: spacing.sm },
          ]}
        >
          {BETA_DATA_DISCLAIMER}
        </Text>
        <Text
          style={[
            typography.micro,
            { color: colors.textSecondary, marginBottom: spacing.md },
          ]}
        >
          ON DEVICE: {transactions.length} ENTRIES · {budgets.length} LIMITS ·{' '}
          {categories.length} CATEGORIES
        </Text>
        <View style={styles.btnStack}>
          <AppButton
            title="INSPECT JSON SNAPSHOT"
            variant="secondary"
            icon="download"
            onPress={() => {
              exportSnapshot()
                .then(setExportJson)
                .catch(() => undefined);
            }}
            fullWidth
          />
          <AppButton
            title="VIEW BETA ONBOARDING"
            variant="secondary"
            onPress={() => navigation.navigate('Onboarding')}
            fullWidth
          />
          <AppButton
            title="ERASE LOCAL DATA"
            variant="danger"
            icon="trash"
            onPress={() => setConfirmReset(true)}
            fullWidth
          />
        </View>
      </AppCard>

      {/* System Info */}
      <AppCard title="SYSTEM & DIAGNOSTICS">
        {[
          { label: 'APPLICATION', value: APP_NAME },
          {
            label: 'VERSION',
            value: `v${APP_VERSION} (Build ${APP_BUILD_NUMBER})`,
          },
          { label: 'PLATFORM', value: Platform.OS.toUpperCase() },
          { label: 'STORAGE MODE', value: 'LOCAL DEVICE (OFFLINE-FIRST)' },
        ].map(row => (
          <View
            key={row.label}
            style={[styles.infoRow, { borderBottomColor: colors.border }]}
          >
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {row.label}
            </Text>
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              {row.value}
            </Text>
          </View>
        ))}
        <View style={[styles.btnStack, { marginTop: spacing.md }]}>
          <AppButton
            title="API & MONGODB DIAGNOSTICS"
            variant="secondary"
            onPress={() => navigation.navigate('Diagnostics')}
            fullWidth
          />
          <AppButton
            title="ABOUT & CHANGELOG"
            variant="ghost"
            onPress={() => navigation.navigate('About')}
            fullWidth
          />
        </View>
      </AppCard>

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

      <BottomSheet
        visible={exportJson !== null}
        title="Local Database Snapshot"
        subtitle="Read-only JSON export of your local device records"
        onClose={() => setExportJson(null)}
      >
        <View
          style={[
            styles.jsonBox,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.sm,
            },
          ]}
        >
          <Text
            selectable
            style={[typography.micro, { color: colors.textSecondary }]}
          >
            {exportJson}
          </Text>
        </View>
      </BottomSheet>

      <ConfirmationDialog
        visible={confirmReset}
        title="Erase All Local Financial Data?"
        message="This will permanently delete all recorded transactions, budgets, recurring rules, and reminders from this device."
        confirmLabel="ERASE"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetAllFinancialData(true).catch(() => undefined);
        }}
      />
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  btnStack: {
    gap: 10,
  },
  jsonBox: {
    borderWidth: 1,
  },
});
