import { Image, StyleSheet, Text, View } from 'react-native';
import { logo } from '../../assets/images';
import { useTheme } from '../../theme/ThemeContext';
import { BetaBadge } from './BetaBadge';

type TrackifyLogoProps = {
  size?: number;
  showWordmark?: boolean;
  showBetaBadge?: boolean;
  tagline?: string;
};

/**
 * Avora brand mark and wordmark rendered from the application emblem.
 */
export function TrackifyLogo({
  size = 42,
  showWordmark = false,
  showBetaBadge = false,
  tagline,
}: TrackifyLogoProps): React.JSX.Element {
  const { colors, typography, spacing } = useTheme();
  const radius = Math.round(size * 0.26);

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.iconFrame,
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderColor: colors.borderStrong,
          },
        ]}
      >
        <Image
          source={logo}
          accessibilityLabel="Avora logo"
          resizeMode="cover"
          style={{
            width: size,
            height: size,
            borderRadius: radius,
          }}
        />
      </View>

      {showWordmark ? (
        <View style={{ marginLeft: spacing.sm + 2 }}>
          <View style={styles.wordmarkRow}>
            <Text
              style={[
                typography.heading,
                { color: colors.text, letterSpacing: 1.6 },
              ]}
            >
              AVORA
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
  iconFrame: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
