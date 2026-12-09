import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { StatusDot } from './DotMatrix';

type BetaBadgeProps = {
  label?: string;
};

export function BetaBadge({
  label = 'BETA',
}: BetaBadgeProps): React.JSX.Element {
  const { colors, radius, typography } = useTheme();
  return (
    <View
      accessibilityLabel="Beta version indicator"
      style={[
        styles.badge,
        {
          backgroundColor: colors.surfaceMuted,
          borderColor: colors.borderStrong,
          borderRadius: radius.pill,
        },
      ]}
    >
      <StatusDot color={colors.primary} size={5} />
      <Text
        style={[
          typography.micro,
          { color: colors.text, marginLeft: 5, letterSpacing: 0.9 },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
});
