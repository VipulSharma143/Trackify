import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import type { CurrencyCode } from '../../types/finance.types';
import { formatCurrency } from '../../utils/format';

export type LineDatum = {
  key: string;
  label: string;
  value: number;
};

type InteractiveLineChartProps = {
  data: ReadonlyArray<LineDatum>;
  currency: CurrencyCode;
  lineColor?: string;
  height?: number;
  onSelectPoint?: (datum: LineDatum) => void;
};

export function InteractiveLineChart({
  data,
  currency,
  lineColor,
  height = 176,
  onSelectPoint,
}: InteractiveLineChartProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const stroke = lineColor ?? colors.primary;

  if (data.length === 0) {
    return (
      <Text style={[typography.caption, { color: colors.textMuted }]}>
        No trend data available yet.
      </Text>
    );
  }

  const values = data.map(d => d.value);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(1, ...values);
  const span = Math.max(1, maxVal - minVal);

  const svgWidth = 320;
  const plotHeight = height - 30;
  const padTop = 14;
  const padBottom = 10;
  const usableH = plotHeight - padTop - padBottom;

  const coords = data.map((d, idx) => {
    const x =
      data.length === 1
        ? svgWidth / 2
        : 16 + (idx / (data.length - 1)) * (svgWidth - 32);
    const y = padTop + usableH - ((d.value - minVal) / span) * usableH;
    return { ...d, x, y };
  });

  const linePath = coords
    .map(
      (pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`,
    )
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(
          1,
        )} ${plotHeight} L ${coords[0].x.toFixed(1)} ${plotHeight} Z`
      : '';

  const zeroY = padTop + usableH - ((0 - minVal) / span) * usableH;
  const selected = coords.find(c => c.key === selectedKey) ?? null;

  return (
    <View>
      {selected ? (
        <View
          style={[
            styles.tooltip,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              borderRadius: radius.md,
              paddingHorizontal: spacing.sm + 4,
              paddingVertical: spacing.xs + 4,
              marginBottom: spacing.sm,
            },
          ]}
        >
          <Text style={[typography.label, { color: colors.text }]}>
            {selected.label}
          </Text>
          <Text
            style={[
              typography.amountCompact,
              {
                color: selected.value >= 0 ? colors.income : colors.expense,
              },
            ]}
          >
            {formatCurrency(selected.value, currency, { signed: true })}
          </Text>
        </View>
      ) : null}

      <View style={[styles.chartBox, { height }]}>
        <Svg
          width="100%"
          height={plotHeight}
          viewBox={`0 0 ${svgWidth} ${plotHeight}`}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="lineAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
              <Stop offset="100%" stopColor={stroke} stopOpacity="0.02" />
            </LinearGradient>
          </Defs>

          <Line
            x1="0"
            y1={zeroY}
            x2={svgWidth}
            y2={zeroY}
            stroke={colors.borderStrong}
            strokeDasharray="4 4"
            strokeWidth="1"
          />

          {areaPath ? <Path d={areaPath} fill="url(#lineAreaGrad)" /> : null}
          {linePath ? (
            <Path
              d={linePath}
              stroke={stroke}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ) : null}

          {coords.map(pt => {
            const isSel = selectedKey === pt.key;
            return (
              <Circle
                key={pt.key}
                cx={pt.x}
                cy={pt.y}
                r={isSel ? 5.5 : 3.5}
                fill={isSel ? colors.surface : stroke}
                stroke={stroke}
                strokeWidth={isSel ? 2.5 : 1.5}
              />
            );
          })}
        </Svg>

        <View style={[styles.touchOverlay, { height }]}>
          {coords.map((pt, idx) => {
            const isSel = selectedKey === pt.key;
            const showLabel =
              data.length <= 8 || idx % 2 === 0 || idx === data.length - 1;
            return (
              <Pressable
                key={pt.key}
                accessibilityRole="button"
                accessibilityLabel={`${pt.label}: ${formatCurrency(
                  pt.value,
                  currency,
                )}`}
                onPress={() => {
                  setSelectedKey(prev => (prev === pt.key ? null : pt.key));
                  onSelectPoint?.(pt);
                }}
                style={styles.touchCol}
              >
                <View style={styles.touchSpacer} />
                <Text
                  style={[
                    typography.micro,
                    {
                      color: isSel ? stroke : colors.textMuted,
                      fontWeight: isSel ? '700' : '500',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {showLabel ? pt.label : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tooltip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  chartBox: {
    position: 'relative',
    width: '100%',
  },
  touchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
  },
  touchCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
  },
  touchSpacer: {
    flex: 1,
  },
});
