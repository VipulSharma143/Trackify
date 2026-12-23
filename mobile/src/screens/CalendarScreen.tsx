import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { DatePicker } from '../components/common/DatePicker';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { SectionHeader } from '../components/common/SectionHeader';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { useToast } from '../context/ToastContext';
import {
  buildMonthGrid,
  getCombinedCalendarAgenda,
  toDateKey,
} from '../services/lifeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type { CalendarEventKind } from '../types/life.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatShortDate } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Calendar'>;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const EVENT_COLORS = ['#2563EB', '#D71921', '#059669', '#D97706', '#7C3AED'];

export function CalendarScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { preferences, transactions, recurringRules } = useFinance();
  const { events, tasks, addEvent, deleteEvent } = useLife();
  const { showToast } = useToast();

  const now = new Date();
  const [cursorYear, setCursorYear] = useState(now.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(now.getMonth());
  const [selectedKey, setSelectedKey] = useState(toDateKey(now));
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [sheetOpen, setSheetOpen] = useState(false);

  // Add event form
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [kind, setKind] = useState<CalendarEventKind>('event');
  const [dateIso, setDateIso] = useState(new Date().toISOString());
  const [color, setColor] = useState(EVENT_COLORS[0]);
  const [errorText, setErrorText] = useState<string | null>(null);

  const dayHeaders =
    preferences.firstDayOfWeek === 'monday'
      ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
      : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const monthCells = useMemo(
    () => buildMonthGrid(cursorYear, cursorMonth, preferences.firstDayOfWeek),
    [cursorMonth, cursorYear, preferences.firstDayOfWeek],
  );

  const activeCells = useMemo(() => {
    if (viewMode === 'month') return monthCells;
    const idx = monthCells.findIndex(c => c.dateKey === selectedKey);
    const weekStart = idx >= 0 ? Math.floor(idx / 7) * 7 : 0;
    return monthCells.slice(weekStart, weekStart + 7);
  }, [monthCells, selectedKey, viewMode]);

  const weekRows = useMemo(() => {
    const rows: Array<typeof activeCells> = [];
    for (let i = 0; i < activeCells.length; i += 7) {
      rows.push(activeCells.slice(i, i + 7));
    }
    return rows;
  }, [activeCells]);

  const todayKey = toDateKey(new Date());

  const busyDates = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of events) {
      const k = toDateKey(e.dateIso);
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    for (const t of tasks) {
      if (t.dueAtIso) {
        const k = toDateKey(t.dueAtIso);
        map.set(k, (map.get(k) ?? 0) + 1);
      }
    }
    for (const r of recurringRules) {
      if (r.isActive) {
        const k = toDateKey(r.nextDueDateIso);
        map.set(k, (map.get(k) ?? 0) + 1);
      }
    }
    return map;
  }, [events, recurringRules, tasks]);

  const agenda = useMemo(
    () =>
      getCombinedCalendarAgenda({
        dateKey: selectedKey,
        events,
        tasks,
        recurringRules,
        transactions,
      }),
    [events, recurringRules, selectedKey, tasks, transactions],
  );

  const shiftMonth = (delta: number) => {
    const next = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(next.getFullYear());
    setCursorMonth(next.getMonth());
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setErrorText('Enter an event title.');
      return;
    }
    await addEvent({
      title: title.trim(),
      notes: notes.trim(),
      dateIso,
      kind,
      category: kind === 'important' ? 'Milestone' : 'Schedule',
      color,
      allDay: true,
    });
    showToast({ message: 'Event saved.', kind: 'success' });
    setTitle('');
    setNotes('');
    setSheetOpen(false);
  };

  return (
    <ScreenContainer screenId="life">
      <AppHeader
        title="Calendar"
        subtitle="Events, task deadlines & bills"
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton
            title="Event"
            size="sm"
            icon="plus"
            onPress={() => {
              setDateIso(`${selectedKey}T09:00:00.000Z`);
              setErrorText(null);
              setSheetOpen(true);
            }}
          />
        }
      />

      <AppCard elevated>
        <View style={[styles.calTop, { marginBottom: spacing.md }]}>
          <View style={styles.monthNav}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              onPress={() => shiftMonth(-1)}
              style={[
                styles.navBtn,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <AppIcon name="arrow-left" size={14} color={colors.text} />
            </Pressable>
            <Text
              numberOfLines={1}
              style={[
                typography.subheading,
                { color: colors.text, flexShrink: 1 },
              ]}
            >
              {MONTH_NAMES[cursorMonth]} {cursorYear}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              onPress={() => shiftMonth(1)}
              style={[
                styles.navBtn,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <AppIcon name="arrow-right" size={14} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.calRightControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Jump to today"
              onPress={() => {
                const t = new Date();
                setCursorYear(t.getFullYear());
                setCursorMonth(t.getMonth());
                setSelectedKey(toDateKey(t));
              }}
              style={[
                styles.todayBtn,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[typography.micro, { color: colors.text }]}
              >
                TODAY
              </Text>
            </Pressable>

            <View
              style={[
                styles.viewSwitch,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              {(['month', 'week'] as const).map(m => {
                const active = viewMode === m;
                return (
                  <Pressable
                    key={m}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setViewMode(m)}
                    style={[
                      styles.modeChip,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : 'transparent',
                        borderRadius: radius.pill,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.micro,
                        {
                          color: active
                            ? colors.onPrimary
                            : colors.textSecondary,
                          fontWeight: active ? '700' : '600',
                          textTransform: 'uppercase',
                        },
                      ]}
                    >
                      {m}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View
          style={[
            styles.gridRow,
            {
              borderBottomColor: colors.border,
              paddingBottom: spacing.xs + 2,
              marginBottom: spacing.xs + 2,
            },
          ]}
        >
          {dayHeaders.map(d => (
            <View key={d} style={styles.gridHeaderCell}>
              <Text
                numberOfLines={1}
                style={[typography.micro, { color: colors.textMuted }]}
              >
                {d}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.gridBody}>
          {weekRows.map((row, rIdx) => (
            <View key={rIdx} style={styles.weekRow}>
              {row.map(cell => {
                const isSelected = cell.dateKey === selectedKey;
                const isToday = cell.dateKey === todayKey;
                const hasActivity = (busyDates.get(cell.dateKey) ?? 0) > 0;
                return (
                  <Pressable
                    key={cell.dateKey}
                    accessibilityRole="button"
                    accessibilityLabel={cell.dateKey}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelectedKey(cell.dateKey)}
                    style={[
                      styles.dayCell,
                      {
                        backgroundColor: isSelected
                          ? colors.primary
                          : isToday
                          ? colors.primarySoft
                          : 'transparent',
                        borderColor:
                          isToday && !isSelected
                            ? colors.primary
                            : 'transparent',
                        borderWidth: isToday && !isSelected ? 1 : 0,
                        borderRadius: radius.md,
                        opacity: cell.inCurrentMonth ? 1 : 0.35,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.bodyStrong,
                        {
                          color: isSelected
                            ? colors.onPrimary
                            : isToday
                            ? colors.primary
                            : colors.text,
                          lineHeight: 18,
                        },
                      ]}
                    >
                      {cell.dayNumber}
                    </Text>
                    <View
                      style={[
                        styles.dot,
                        {
                          backgroundColor: hasActivity
                            ? isSelected
                              ? colors.onPrimary
                              : colors.primary
                            : 'transparent',
                        },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </AppCard>

      <SectionHeader
        title="TIMELINE"
        subtitle={formatShortDate(`${selectedKey}T00:00:00.000Z`)}
        actionLabel={`${agenda.length} ITEM${agenda.length === 1 ? '' : 'S'}`}
        onAction={() => {
          setDateIso(`${selectedKey}T09:00:00.000Z`);
          setErrorText(null);
          setSheetOpen(true);
        }}
      />

      {agenda.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="Open day"
          description="No events, due tasks, or recurring bills scheduled on this date."
          actionLabel="Add Event"
          onAction={() => {
            setDateIso(`${selectedKey}T09:00:00.000Z`);
            setSheetOpen(true);
          }}
        />
      ) : (
        agenda.map(item => (
          <AppCard key={item.id}>
            <View style={styles.agendaRow}>
              <View
                style={[styles.agendaBar, { backgroundColor: item.color }]}
              />
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong, { color: colors.text }]}>
                  {item.title}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {item.subtitle}
                </Text>
              </View>
              {item.source === 'event' ? (
                <Pressable
                  onPress={() => {
                    const realId = item.id.replace(/^ev:/, '');
                    deleteEvent(realId);
                  }}
                  style={{ padding: 6 }}
                >
                  <AppIcon name="trash" size={15} color={colors.danger} />
                </Pressable>
              ) : null}
            </View>
          </AppCard>
        ))
      )}

      <BottomSheet
        visible={sheetOpen}
        title="Add Calendar Event"
        subtitle="Milestones, appointments, and reminders"
        onClose={() => setSheetOpen(false)}
      >
        <InputField
          label="Event Title"
          value={title}
          onChangeText={val => {
            setTitle(val);
            setErrorText(null);
          }}
          placeholder="e.g. Insurance renewal due"
          error={errorText}
        />

        <DatePicker
          label="Event Date"
          valueIso={dateIso}
          onChangeIso={setDateIso}
          includeTime={false}
        />

        <Text
          style={[
            typography.label,
            { color: colors.textSecondary, marginVertical: 6 },
          ]}
        >
          EVENT TYPE
        </Text>
        <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
          {(['event', 'important', 'reminder'] as const).map(k => (
            <Pressable
              key={k}
              onPress={() => setKind(k)}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    kind === k ? colors.primarySoft : colors.surfaceMuted,
                  borderColor: kind === k ? colors.primary : colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  {
                    color: kind === k ? colors.primary : colors.textSecondary,
                    textTransform: 'capitalize',
                  },
                ]}
              >
                {k}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
          {EVENT_COLORS.map(hex => (
            <Pressable
              key={hex}
              onPress={() => setColor(hex)}
              style={[
                styles.swatch,
                {
                  backgroundColor: hex,
                  borderColor: color === hex ? colors.text : 'transparent',
                },
              ]}
            />
          ))}
        </View>

        <InputField
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional location or details…"
          multiline
          numberOfLines={2}
        />

        <AppButton title="Save Event" fullWidth onPress={handleSave} />
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  calTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  navBtn: {
    width: 30,
    height: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  todayBtn: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  viewSwitch: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  modeChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  gridHeaderCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridBody: {
    gap: 4,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  dayCell: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 3,
  },
  agendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  agendaBar: {
    width: 4,
    alignSelf: 'stretch',
    minHeight: 34,
    borderRadius: 2,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  swatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 2 },
});
