import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import type { CurrencyCode } from '../../types/finance.types';
import { formatCurrency } from '../../utils/format';

export type DonutSlice = {
  id: string;
  label: string;
  amount: number;
  percentage: number;
  color: string;
  count?: number;
};

type InteractiveDonutChartProps = {
  slices: ReadonlyArray<DonutSlice>;
  currency: CurrencyCode;
  centerLabel?: string;
  onSelectSlice?: (slice: DonutSlice) => void;
};

export function InteractiveDonutChart({
  slices,
  currency,
  centerLabel = 'Total',
  onSelectSlice,
}: InteractiveDonutChartProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const total = slices.reduce((sum, s) => sum + s.amount, 0);
  const activeSlice = slices.find(s => s.id === selectedId) ?? null;

  if (slices.length === 0 || total <= 0) {
    return (
      <Text style={[typography.caption, { color: colors.textMuted }]}>
        Record transactions to view distribution.
      </Text>
    );
  }

  const size = 160;
  const strokeWidth = 22;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;

  let cumulativeOffset = 0;

  return (
    <View style={styles.container}>
      <View style={styles.ringWrap}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.surfaceMuted}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            {slices.map(slice => {
              const fraction = slice.amount / total;
              const segLen = Math.max(0, fraction * circumference);
              const dashArray = `${segLen} ${circumference}`;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += segLen;
              const isSelected = selectedId === slice.id;
              return (
                <Circle
                  key={slice.id}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={slice.color}
                  strokeWidth={isSelected ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  fill="none"
                  opacity={selectedId && !isSelected ? 0.45 : 1}
                  onPress={() => {
                    setSelectedId(prev =>
                      prev === slice.id ? null : slice.id,
                    );
                    onSelectSlice?.(slice);
                  }}
                />
              );
            })}
          </G>
        </Svg>
        <View style={styles.centerOverlay} pointerEvents="none">
          <Text
            style={[typography.micro, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {activeSlice ? activeSlice.label : centerLabel}
          </Text>
          <Text
            style={[typography.amountRow, { color: colors.text }]}
            numberOfLines={1}
          >
            {formatCurrency(
              activeSlice ? activeSlice.amount : total,
              currency,
              {
                compact: true,
              },
            )}
          </Text>
          {activeSlice ? (
            <Text style={[typography.micro, { color: activeSlice.color }]}>
              {activeSlice.percentage}%
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.legendList}>
        {slices.map(slice => {
          const isSelected = selectedId === slice.id;
          return (
            <Pressable
              key={slice.id}
              accessibilityRole="button"
              onPress={() => {
                setSelectedId(prev => (prev === slice.id ? null : slice.id));
                onSelectSlice?.(slice);
              }}
              style={[
                styles.sliceRow,
                {
                  borderRadius: radius.md,
                  backgroundColor: isSelected
                    ? colors.surfaceMuted
                    : 'transparent',
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs + 2,
                },
              ]}
            >
              <View style={styles.sliceLeft}>
                <View style={[styles.dot, { backgroundColor: slice.color }]} />
                <Text
                  style={[
                    typography.caption,
                    {
                      color: colors.text,
                      fontWeight: isSelected ? '700' : '500',
                      flexShrink: 1,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {slice.label}
                </Text>
              </View>
              <View style={styles.sliceRight}>
                <Text
                  style={[typography.amountCompact, { color: colors.text }]}
                >
                  {formatCurrency(slice.amount, currency)}
                </Text>
                <Text
                  style={[
                    typography.micro,
                    { color: colors.textMuted, marginLeft: 6 },
                  ]}
                >
                  {slice.percentage}%
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
  },
  ringWrap: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  centerOverlay: {
    position: 'absolute',
    width: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendList: {
    flex: 1,
    minWidth: 180,
    gap: 4,
  },
  sliceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sliceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  sliceRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
});
