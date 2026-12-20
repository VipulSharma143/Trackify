import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon, type AppIconName } from './AppIcon';
import { DepthSurface } from './DepthSurface';
import { PulseGlowDot } from './Motion';

type SummaryCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  icon: AppIconName;
  accentColor?: string;
  softBackground?: string;
  onPress?: () => void;
  style?: ViewStyle;
};

export function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  accentColor,
  softBackground,
  onPress,
  style,
}: SummaryCardProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const tint = accentColor ?? colors.primary;

  return (
    <DepthSurface
      onPress={onPress}
      accessibilityLabel={`${title}: ${value}`}
      elevated
      depthLevel="md"
      accentTint={tint}
      containerStyle={[styles.outerCard, ...(style ? [style] : [])]}
      style={styles.card}
    >
      <View style={[styles.topRow, { marginBottom: spacing.sm + 2 }]}>
        <View style={styles.labelRow}>
          <PulseGlowDot color={tint} size={6} active={false} />
          <Text
            style={[
              typography.label,
              { color: colors.textMuted, marginLeft: 5, flexShrink: 1 },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: softBackground ?? withAlpha(tint, 0.14),
              borderColor: withAlpha(tint, 0.35),
              borderBottomWidth: 2,
              borderRadius: radius.pill,
            },
          ]}
        >
          <AppIcon name={icon} size={13} color={tint} />
        </View>
      </View>

      <Text
        style={[typography.amountCard, { color: colors.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {value}
      </Text>

      <Text
        style={[
          typography.micro,
          { color: subtitle ? tint : 'transparent', marginTop: spacing.xs + 2 },
        ]}
        numberOfLines={1}
      >
        {subtitle ?? ' '}
      </Text>
    </DepthSurface>
  );
}

const styles = StyleSheet.create({
  outerCard: {
    flex: 1,
    minWidth: 132,
  },
  card: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
