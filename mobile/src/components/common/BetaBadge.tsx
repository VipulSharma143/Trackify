import { StyleSheet, Text, View } from 'react-native';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import { StatusDot } from './DotMatrix';

type BetaBadgeProps = {
  label?: string;
  tone?: 'default' | 'primary';
};

export function BetaBadge({
  label = 'BETA',
  tone = 'default',
}: BetaBadgeProps): React.JSX.Element {
  const { colors, radius, typography } = useTheme();
  const isPrimary = tone === 'primary';
  return (
    <View
      accessibilityLabel={label}
      style={[
        styles.badge,
        {
          backgroundColor: isPrimary ? colors.primarySoft : colors.surfaceMuted,
          borderColor: isPrimary
            ? withAlpha(colors.primary, 0.55)
            : colors.borderStrong,
          borderRadius: radius.pill,
        },
      ]}
    >
      <StatusDot color={isPrimary ? colors.success : colors.primary} size={5} />
      <Text
        style={[
          typography.micro,
          {
            color: isPrimary ? colors.primary : colors.text,
            marginLeft: 5,
            letterSpacing: 0.9,
          },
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
