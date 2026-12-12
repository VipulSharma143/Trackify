import { StyleSheet, View } from 'react-native';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';

type DotMatrixProgressProps = {
  percent: number;
  dots?: number;
  activeColor?: string;
  size?: number;
};

/**
 * Nothing-style discrete dot-matrix progress gauge.
 */
export function DotMatrixProgress({
  percent,
  dots = 18,
  activeColor,
  size = 7,
}: DotMatrixProgressProps): React.JSX.Element {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, percent));
  const filledCount = Math.round((clamped / 100) * dots);
  const tint = activeColor ?? colors.primary;

  return (
    <View style={styles.row}>
      {Array.from({ length: dots }).map((_, idx) => {
        const active = idx < filledCount;
        return (
          <View
            key={idx}
            style={[
              styles.dot,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: active ? tint : colors.dotInactive,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

export function DotMatrixDivider(): React.JSX.Element {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.dividerRow, { marginVertical: spacing.sm }]}>
      {Array.from({ length: 24 }).map((_, idx) => (
        <View
          key={idx}
          style={[styles.microDot, { backgroundColor: colors.border }]}
        />
      ))}
    </View>
  );
}

/**
 * Subtle Nothing OS 5.0 3x2 micro dot-matrix glyph accent for elevated panels.
 */
export function DotMatrixGlyph({
  color,
  rows = 2,
  cols = 4,
}: {
  color?: string;
  rows?: number;
  cols?: number;
}): React.JSX.Element {
  const { colors } = useTheme();
  const dotColor = color ?? colors.primary;
  return (
    <View style={styles.glyphWrap} pointerEvents="none">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <View key={rIdx} style={styles.glyphRow}>
          {Array.from({ length: cols }).map((__, cIdx) => {
            const lit = (rIdx + cIdx) % 2 === 0;
            return (
              <View
                key={cIdx}
                style={{
                  width: 3,
                  height: 3,
                  borderRadius: 1.5,
                  backgroundColor: lit
                    ? withAlpha(dotColor, 0.72)
                    : colors.dotInactive,
                }}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function StatusDot({
  color,
  size = 7,
}: {
  color: string;
  size?: number;
}): React.JSX.Element {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    width: '100%',
  },
  dot: {},
  dividerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    overflow: 'hidden',
  },
  microDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  glyphWrap: {
    gap: 3,
  },
  glyphRow: {
    flexDirection: 'row',
    gap: 3,
  },
});
