import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Line, Polygon, Rect } from 'react-native-svg';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import type { CurrencyCode } from '../../types/finance.types';
import { formatCurrency } from '../../utils/format';

export type BarDatum = {
  key: string;
  label: string;
  primaryValue: number;
  secondaryValue?: number;
  color?: string;
  secondaryColor?: string;
};

type InteractiveBarChartProps = {
  data: ReadonlyArray<BarDatum>;
  currency: CurrencyCode;
  height?: number;
  primaryLabel?: string;
  secondaryLabel?: string;
  selectedKey?: string | null;
  onSelectBar?: (datum: BarDatum) => void;
};

export function InteractiveBarChart({
  data,
  currency,
  height = 176,
  primaryLabel = 'Spending',
  secondaryLabel = 'Income',
  selectedKey,
  onSelectBar,
}: InteractiveBarChartProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const [internalKey, setInternalKey] = useState<string | null>(null);
  const animProgress = useRef(new Animated.Value(0)).current;
  const [progressNum, setProgressNum] = useState(1);

  useEffect(() => {
    animProgress.setValue(0.2);
    let lastCommitted = 0.2;
    const id = animProgress.addListener(({ value }) => {
      if (value >= 0.99 || Math.abs(value - lastCommitted) >= 0.05) {
        lastCommitted = value;
        setProgressNum(value);
      }
    });
    Animated.timing(animProgress, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setProgressNum(1);
    });
    return () => {
      animProgress.removeListener(id);
    };
  }, [animProgress, data]);

  const activeKey = selectedKey !== undefined ? selectedKey : internalKey;
  const activeDatum = data.find(d => d.key === activeKey) ?? null;

  const hasSecondary = data.some(d => d.secondaryValue !== undefined);
  const maxVal = Math.max(
    1,
    ...data.map(d => Math.max(d.primaryValue, d.secondaryValue ?? 0)),
  );
  const totalPrimary = data.reduce((s, d) => s + d.primaryValue, 0);

  if (data.length === 0) {
    return (
      <Text style={[typography.caption, { color: colors.textMuted }]}>
        No data recorded for this period.
      </Text>
    );
  }

  const plotHeight = height - 30;
  const svgWidth = 320;
  const stepWidth = svgWidth / data.length;

  return (
    <View>
      {activeDatum ? (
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
          <View style={styles.tooltipLeft}>
            <Text style={[typography.label, { color: colors.text }]}>
              {activeDatum.label}
            </Text>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {totalPrimary > 0
                ? `${Math.round(
                    (activeDatum.primaryValue / totalPrimary) * 100,
                  )}% of period total`
                : 'No spending'}
            </Text>
          </View>
          <View style={styles.tooltipRight}>
            <Text style={[typography.amountCompact, { color: colors.text }]}>
              {primaryLabel}:{' '}
              {formatCurrency(activeDatum.primaryValue, currency)}
            </Text>
            {activeDatum.secondaryValue !== undefined ? (
              <Text
                style={[typography.amountCompact, { color: colors.income }]}
              >
                {secondaryLabel}:{' '}
                {formatCurrency(activeDatum.secondaryValue, currency)}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      <View style={[styles.chartBox, { height }]}>
        <Svg
          width="100%"
          height={plotHeight}
          viewBox={`0 0 ${svgWidth} ${plotHeight}`}
          preserveAspectRatio="none"
        >
          {[0.25, 0.5, 0.75, 1].map(frac => {
            const y = plotHeight - frac * (plotHeight - 12);
            return (
              <Line
                key={frac}
                x1="0"
                y1={y}
                x2={svgWidth}
                y2={y}
                stroke={colors.border}
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            );
          })}

          {data.map((item, idx) => {
            const centerX = idx * stepWidth + stepWidth / 2;
            const singleBarW = Math.min(
              22,
              Math.max(8, stepWidth * (hasSecondary ? 0.34 : 0.56)),
            );
            const pHeight =
              (item.primaryValue / maxVal) * (plotHeight - 20) * progressNum;
            const sHeight =
              item.secondaryValue !== undefined
                ? (item.secondaryValue / maxVal) *
                  (plotHeight - 20) *
                  progressNum
                : 0;
            const isSelected = activeKey === item.key;
            const primaryFill = item.color ?? colors.primary;
            const secondaryFill = item.secondaryColor ?? colors.income;

            return (
              <ReactFragmentLike
                key={item.key}
                centerX={centerX}
                plotHeight={plotHeight}
                singleBarW={singleBarW}
                pHeight={pHeight}
                sHeight={sHeight}
                hasSecondary={hasSecondary}
                primaryFill={primaryFill}
                secondaryFill={secondaryFill}
                dimmed={Boolean(activeKey && !isSelected)}
              />
            );
          })}
        </Svg>

        {/* Transparent touch columns for reliable press interaction across Web & Native */}
        <View style={[styles.touchOverlay, { height }]}>
          {data.map(item => {
            const isSelected = activeKey === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}: ${formatCurrency(
                  item.primaryValue,
                  currency,
                )}`}
                onPress={() => {
                  setInternalKey(prev => (prev === item.key ? null : item.key));
                  onSelectBar?.(item);
                }}
                style={styles.touchCol}
              >
                <View style={styles.touchSpacer} />
                <Text
                  style={[
                    typography.micro,
                    {
                      color: isSelected ? colors.primary : colors.textMuted,
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function IsometricBar({
  x,
  y,
  width,
  height,
  fill,
  opacity,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  opacity: number;
}): React.JSX.Element {
  const dx = Math.min(5, Math.max(3, Math.round(width * 0.25)));
  const dy = 3.5;
  const bottom = y + height;

  return (
    <>
      <Rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={2.5}
        fill={fill}
        opacity={opacity}
      />
      {/* 3D Isometric Top Cap */}
      <Polygon
        points={`${x},${y} ${x + dx},${y - dy} ${x + width + dx},${y - dy} ${
          x + width
        },${y}`}
        fill={fill}
        opacity={opacity}
      />
      <Polygon
        points={`${x},${y} ${x + dx},${y - dy} ${x + width + dx},${y - dy} ${
          x + width
        },${y}`}
        fill={withAlpha('#FFFFFF', 0.28)}
        opacity={opacity}
      />
      {/* 3D Isometric Right Depth Face */}
      <Polygon
        points={`${x + width},${y} ${x + width + dx},${y - dy} ${
          x + width + dx
        },${bottom - dy} ${x + width},${bottom}`}
        fill={fill}
        opacity={opacity}
      />
      <Polygon
        points={`${x + width},${y} ${x + width + dx},${y - dy} ${
          x + width + dx
        },${bottom - dy} ${x + width},${bottom}`}
        fill={withAlpha('#000000', 0.26)}
        opacity={opacity}
      />
    </>
  );
}

function ReactFragmentLike({
  centerX,
  plotHeight,
  singleBarW,
  pHeight,
  sHeight,
  hasSecondary,
  primaryFill,
  secondaryFill,
  dimmed,
}: {
  centerX: number;
  plotHeight: number;
  singleBarW: number;
  pHeight: number;
  sHeight: number;
  hasSecondary: boolean;
  primaryFill: string;
  secondaryFill: string;
  dimmed: boolean;
}): React.JSX.Element {
  const opacity = dimmed ? 0.42 : 1;
  if (hasSecondary) {
    const gap = 5;
    const x1 = centerX - singleBarW - gap / 2;
    const x2 = centerX + gap / 2;
    const h1 = Math.max(2, pHeight);
    const h2 = Math.max(2, sHeight);
    return (
      <>
        <IsometricBar
          x={x1}
          y={plotHeight - h1}
          width={singleBarW}
          height={h1}
          fill={primaryFill}
          opacity={opacity}
        />
        <IsometricBar
          x={x2}
          y={plotHeight - h2}
          width={singleBarW}
          height={h2}
          fill={secondaryFill}
          opacity={opacity}
        />
      </>
    );
  }

  const h = Math.max(3, pHeight);
  return (
    <IsometricBar
      x={centerX - singleBarW / 2}
      y={plotHeight - h}
      width={singleBarW}
      height={h}
      fill={primaryFill}
      opacity={opacity}
    />
  );
}

const styles = StyleSheet.create({
  tooltip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    gap: 8,
  },
  tooltipLeft: {
    flex: 1,
  },
  tooltipRight: {
    alignItems: 'flex-end',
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
