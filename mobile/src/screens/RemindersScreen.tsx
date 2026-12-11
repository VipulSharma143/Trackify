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
import { AmountInput } from '../components/common/AmountInput';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { DatePicker } from '../components/common/DatePicker';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { getHabitStats, toDateKey } from '../services/lifeCalculations';
import { requestNotificationPermission } from '../services/notification.service';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency, formatDateTime } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Reminders'>;

export function RemindersScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    alerts,
    reminders,
    addReminder,
    toggleReminderCompleted,
    deleteReminder,
    updatePreferences,
  } = useFinance();
  const { tasks, habits, habitLogs, events, otaState } = useLife();

  const todayKey = toDateKey(new Date());
  const dueTasks = tasks.filter(
    t =>
      t.status === 'pending' && t.dueAtIso && toDateKey(t.dueAtIso) <= todayKey,
  );
  const pendingHabitsToday = habits.filter(
    h => !getHabitStats(h, habitLogs).todayCompleted,
  );
  const todayEvents = events.filter(e => toDateKey(e.dateIso) === todayKey);

  const combinedAlerts = [
    ...alerts,
    ...(otaState.status === 'available' || otaState.status === 'ready'
      ? [
          {
            id: 'ota-alert',
            kind: 'ota' as const,
            severity: 'info' as const,
            title: `Update ${
              otaState.availableManifest?.otaVersion ?? ''
            } Available`,
            message:
              'Open Settings → App Updates to install the latest version.',
            createdAtIso: new Date().toISOString(),
          },
        ]
      : []),
    ...dueTasks.map(t => ({
      id: `task-alert-${t.id}`,
      kind: 'task' as const,
      severity: (t.dueAtIso && toDateKey(t.dueAtIso) < todayKey
        ? 'danger'
        : 'warning') as 'danger' | 'warning',
      title: `Task Due: ${t.title}`,
      message: `${t.category} • Priority: ${t.priority}`,
      createdAtIso: t.dueAtIso ?? t.createdAtUtc,
    })),
    ...(pendingHabitsToday.length > 0
      ? [
          {
            id: 'habits-daily-alert',
            kind: 'habit' as const,
            severity: 'info' as const,
            title: `${pendingHabitsToday.length} Daily Habit(s) Remaining`,
            message: pendingHabitsToday
              .map(h => h.title)
              .slice(0, 3)
              .join(', '),
            createdAtIso: new Date().toISOString(),
          },
        ]
      : []),
    ...todayEvents.map(ev => ({
      id: `event-alert-${ev.id}`,
      kind: 'event' as const,
      severity: 'info' as const,
      title: `Today's Event: ${ev.title}`,
      message: ev.category,
      createdAtIso: ev.dateIso,
    })),
  ];

  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [dueAtIso, setDueAtIso] = useState(new Date().toISOString());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [permissionMessage, setPermissionMessage] = useState<string | null>(
    null,
  );

  const handleSave = async (): Promise<void> => {
    if (!title.trim()) {
      setError('Enter a reminder title.');
      return;
    }
    const parsedAmt = amountText.trim() ? Number.parseFloat(amountText) : null;
    await addReminder({
      title,
      amount:
        parsedAmt !== null && Number.isFinite(parsedAmt) && parsedAmt > 0
          ? parsedAmt
          : null,
      dueAtIso,
      notes,
    });
    setTitle('');
    setAmountText('');
    setNotes('');
    setError(null);
    setSheetOpen(false);
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Reminders & Alerts"
        subtitle="Budget limits, recurring due dates, and custom reminders"
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton
            title="Add"
            icon="plus"
            size="sm"
            onPress={() => setSheetOpen(true)}
          />
        }
      />

      <AppCard title="Alert Preferences">
        <View style={[styles.prefRow, { borderBottomColor: colors.border }]}>
          <Text style={[typography.body, { color: colors.text }]}>
            Enable notifications & alerts
          </Text>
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
        <View style={[styles.prefRow, { borderBottomColor: colors.border }]}>
          <Text style={[typography.body, { color: colors.text }]}>
            Budget limit alerts
          </Text>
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
        <View style={[styles.prefRow, { borderBottomWidth: 0 }]}>
          <Text style={[typography.body, { color: colors.text }]}>
            Recurring payment reminders
          </Text>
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
        {Platform.OS === 'web' ? (
          <View style={{ marginTop: spacing.sm }}>
            <AppButton
              title="Enable Browser Push Alerts"
              variant="secondary"
              size="sm"
              onPress={() => {
                requestNotificationPermission()
                  .then(granted => {
                    setPermissionMessage(
                      granted
                        ? 'Browser notifications enabled.'
                        : 'Browser notification permission not granted; alerts remain visible inside Avora.',
                    );
                  })
                  .catch(() => undefined);
              }}
            />
            {permissionMessage ? (
              <Text
                style={[
                  typography.caption,
                  { color: colors.textMuted, marginTop: spacing.xs },
                ]}
              >
                {permissionMessage}
              </Text>
            ) : null}
          </View>
        ) : null}
      </AppCard>

      <AppCard title={`Notification Center (${combinedAlerts.length})`}>
        {combinedAlerts.length === 0 ? (
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            No active budget, task, habit, event, or OTA notifications right
            now.
          </Text>
        ) : (
          combinedAlerts.map(alert => {
            const color =
              alert.severity === 'danger'
                ? colors.danger
                : alert.severity === 'warning'
                ? colors.warning
                : colors.info;
            return (
              <View
                key={alert.id}
                style={[
                  styles.alertItem,
                  {
                    borderColor: color,
                    backgroundColor: colors.surfaceMuted,
                    borderRadius: radius.md,
                    padding: spacing.sm + 2,
                    marginBottom: spacing.sm,
                  },
                ]}
              >
                <AppIcon name="bell" size={17} color={color} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[typography.bodyStrong, { color: colors.text }]}>
                    {alert.title}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {alert.message}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </AppCard>

      <Text
        style={[
          typography.label,
          { color: colors.textSecondary, marginBottom: spacing.sm },
        ]}
      >
        Custom Payment & Spending Reminders ({reminders.length})
      </Text>

      {reminders.length === 0 ? (
        <EmptyState
          icon="bell"
          title="No custom reminders"
          description="Schedule bill payment reminders or personal spending check-ins."
          actionLabel="Create Reminder"
          onAction={() => setSheetOpen(true)}
        />
      ) : (
        reminders.map(item => (
          <AppCard key={item.id}>
            <View style={styles.remRow}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.isCompleted }}
                onPress={() => {
                  toggleReminderCompleted(item.id).catch(() => undefined);
                }}
                style={[
                  styles.checkbox,
                  {
                    borderColor: item.isCompleted
                      ? colors.primary
                      : colors.borderStrong,
                    backgroundColor: item.isCompleted
                      ? colors.primary
                      : 'transparent',
                    borderRadius: radius.sm,
                  },
                ]}
              >
                {item.isCompleted ? (
                  <AppIcon name="check" size={14} color={colors.onPrimary} />
                ) : null}
              </Pressable>
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Text
                  style={[
                    typography.bodyStrong,
                    {
                      color: item.isCompleted ? colors.textMuted : colors.text,
                      textDecorationLine: item.isCompleted
                        ? 'line-through'
                        : 'none',
                    },
                  ]}
                >
                  {item.title}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Due {formatDateTime(item.dueAtIso)}
                  {item.amount !== null
                    ? ` · ${formatCurrency(item.amount, preferences.currency)}`
                    : ''}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  deleteReminder(item.id).catch(() => undefined);
                }}
                hitSlop={8}
              >
                <AppIcon name="trash" size={17} color={colors.danger} />
              </Pressable>
            </View>
          </AppCard>
        ))
      )}

      <BottomSheet
        visible={sheetOpen}
        title="New Payment Reminder"
        onClose={() => setSheetOpen(false)}
      >
        <InputField
          label="Reminder Title"
          value={title}
          onChangeText={t => {
            setTitle(t);
            setError(null);
          }}
          placeholder="e.g. Pay Credit Card Bill"
          error={error}
        />
        <AmountInput
          label="Expected Amount (Optional)"
          value={amountText}
          onChangeValue={setAmountText}
          currency={preferences.currency}
        />
        <DatePicker
          label="Due Date & Time"
          valueIso={dueAtIso}
          onChangeIso={setDueAtIso}
        />
        <InputField
          label="Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Account or billing note…"
        />
        <AppButton
          title="Save Reminder"
          onPress={() => {
            handleSave().catch(() => undefined);
          }}
          fullWidth
        />
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  remRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
