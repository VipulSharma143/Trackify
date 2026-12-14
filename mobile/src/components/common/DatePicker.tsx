import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import {
  combineDateAndTimeIso,
  formatDateTime,
  toDateInputValue,
  toTimeInputValue,
} from '../../utils/format';
import { AppButton } from './AppButton';
import { AppIcon } from './AppIcon';
import { BottomSheet } from './BottomSheet';
import { InputField } from './InputField';

type DatePickerProps = {
  label?: string;
  valueIso: string;
  onChangeIso: (nextIso: string) => void;
  includeTime?: boolean;
};

const WEEK_DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = [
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

/**
 * Cross-platform interactive calendar + time picker using BottomSheet.
 */
export function DatePicker({
  label = 'Date & Time',
  valueIso,
  onChangeIso,
  includeTime = true,
}: DatePickerProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);

  const parsed = new Date(valueIso);
  const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  const [viewYear, setViewYear] = useState(safeDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(safeDate.getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState(
    toDateInputValue(safeDate),
  );
  const [timeStr, setTimeStr] = useState(toTimeInputValue(safeDate));
  const [timeError, setTimeError] = useState<string | null>(null);

  const openPicker = (): void => {
    const base = Number.isNaN(new Date(valueIso).getTime())
      ? new Date()
      : new Date(valueIso);
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    setSelectedDateStr(toDateInputValue(base));
    setTimeStr(toTimeInputValue(base));
    setTimeError(null);
    setOpen(true);
  };

  const firstDay = new Date(viewYear, viewMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: Array<number | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const weekRows: Array<Array<number | null>> = [];
  for (let i = 0; i < cells.length; i += 7) {
    weekRows.push(cells.slice(i, i + 7));
  }

  const shiftMonth = (delta: number): void => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleConfirm = (): void => {
    const effectiveTime = includeTime ? timeStr : '12:00';
    const combined = combineDateAndTimeIso(selectedDateStr, effectiveTime);
    if (!combined) {
      setTimeError('Enter time as HH:MM (24-hour, e.g. 14:30)');
      return;
    }
    onChangeIso(combined);
    setOpen(false);
  };

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text
        style={[
          typography.label,
          { color: colors.textSecondary, marginBottom: spacing.xs + 2 },
        ]}
      >
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={openPicker}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: colors.surfaceMuted,
            borderColor: colors.border,
            borderRadius: radius.md,
            paddingHorizontal: spacing.sm + 4,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <View style={styles.triggerLeft}>
          <AppIcon name="calendar" size={18} color={colors.primary} />
          <Text
            style={[
              typography.body,
              { color: colors.text, marginLeft: spacing.sm },
            ]}
          >
            {includeTime
              ? formatDateTime(safeDate.toISOString())
              : toDateInputValue(safeDate)}
          </Text>
        </View>
        <AppIcon name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>

      <BottomSheet
        visible={open}
        title="Select Date & Time"
        onClose={() => setOpen(false)}
      >
        <View style={[styles.monthBar, { marginBottom: spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => shiftMonth(-1)}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceMuted, borderRadius: radius.md },
            ]}
          >
            <AppIcon name="arrow-left" size={16} color={colors.text} />
          </Pressable>
          <Text style={[typography.subheading, { color: colors.text }]}>
            {MONTHS[viewMonth]} {viewYear}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => shiftMonth(1)}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceMuted, borderRadius: radius.md },
            ]}
          >
            <AppIcon name="arrow-right" size={16} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {WEEK_DAYS.map(wd => (
            <View key={wd} style={styles.weekLabelCell}>
              <Text
                numberOfLines={1}
                style={[typography.micro, { color: colors.textMuted }]}
              >
                {wd}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.grid, { marginBottom: spacing.md }]}>
          {weekRows.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.dayRow}>
              {row.map((day, colIdx) => {
                if (day === null) {
                  return (
                    <View
                      key={`empty_${rowIdx}_${colIdx}`}
                      style={styles.dayCell}
                    />
                  );
                }
                const cellDate = toDateInputValue(
                  new Date(viewYear, viewMonth, day),
                );
                const isSelected = cellDate === selectedDateStr;
                const isToday = cellDate === toDateInputValue(new Date());
                return (
                  <Pressable
                    key={cellDate}
                    accessibilityRole="button"
                    onPress={() => setSelectedDateStr(cellDate)}
                    style={[
                      styles.dayCell,
                      {
                        borderRadius: radius.md,
                        backgroundColor: isSelected
                          ? colors.primary
                          : isToday
                          ? colors.primarySoft
                          : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.caption,
                        {
                          color: isSelected
                            ? colors.onPrimary
                            : isToday
                            ? colors.primary
                            : colors.text,
                          fontWeight: isSelected || isToday ? '700' : '400',
                        },
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        {includeTime ? (
          <InputField
            label="Time (24-hour HH:MM)"
            value={timeStr}
            onChangeText={text => {
              setTimeStr(text);
              setTimeError(null);
            }}
            placeholder="14:30"
            leftIcon="clock"
            error={timeError}
          />
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.footerBtn}>
            <AppButton
              title="Today"
              variant="secondary"
              onPress={() => {
                const now = new Date();
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                setSelectedDateStr(toDateInputValue(now));
                setTimeStr(toTimeInputValue(now));
              }}
              fullWidth
            />
          </View>
          <View style={styles.footerBtn}>
            <AppButton title="Apply" onPress={handleConfirm} fullWidth />
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    minHeight: 48,
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekLabelCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    gap: 4,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  dayCell: {
    flex: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
  },
  footerBtn: {
    flex: 1,
  },
});
