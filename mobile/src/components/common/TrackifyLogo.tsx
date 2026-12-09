import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import { BetaBadge } from './BetaBadge';

type TrackifyLogoProps = {
  size?: number;
  showWordmark?: boolean;
  showBetaBadge?: boolean;
  tagline?: string;
};

/**
 * Minimal Nothing-style geometric dot-matrix Trackify mark.
 */
export function TrackifyLogo({
  size = 42,
  showWordmark = false,
  showBetaBadge = false,
  tagline,
}: TrackifyLogoProps): React.JSX.Element {
  const { colors, typography, spacing, isDark } = useTheme();
  const frameBg = isDark ? '#111114' : '#0B0B0D';
  const strokeCol = '#FFFFFF';

  return (
    <View style={styles.row}>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        accessibilityLabel="Trackify logo"
      >
        <Rect
          x="3"
          y="3"
          width="94"
          height="94"
          rx="26"
          fill={frameBg}
          stroke={colors.borderStrong}
          strokeWidth="2"
        />
        {/* Dot-matrix T */}
        <Circle cx="28" cy="30" r="5" fill={strokeCol} />
        <Circle cx="42.5" cy="30" r="5" fill={strokeCol} />
        <Circle cx="57.5" cy="30" r="5" fill={strokeCol} />
        <Circle cx="72" cy="30" r="5" fill={strokeCol} />
        <Circle cx="50" cy="44" r="5" fill={strokeCol} />
        <Circle cx="50" cy="58" r="5" fill={strokeCol} />
        <Circle cx="50" cy="72" r="5" fill={strokeCol} />
        {/* Signature Nothing accent pulse node */}
        <Path
          d="M27 70 L39 60 M61 54 L73 43"
          stroke={colors.primary}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <Circle cx="73" cy="43" r="6" fill={colors.primary} />
      </Svg>

      {showWordmark ? (
        <View style={{ marginLeft: spacing.sm + 2 }}>
          <View style={styles.wordmarkRow}>
            <Text
              style={[
                typography.heading,
                { color: colors.text, letterSpacing: 1.4 },
              ]}
            >
              TRACKIFY
            </Text>
            {showBetaBadge ? (
              <View style={{ marginLeft: spacing.xs + 2 }}>
                <BetaBadge />
              </View>
            ) : null}
          </View>
          {tagline ? (
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {tagline}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
