import { Image, StyleSheet, Text, View } from 'react-native';
import { statusIcons } from '../../assets/icons';
import { useTheme } from '../../theme/ThemeContext';

export type StatusLevel = 'ok' | 'warning' | 'error' | 'neutral';

type StatusIndicatorProps = {
  label: string;
  status: StatusLevel;
  detail?: string;
};

const iconFor = {
  ok: statusIcons.ok,
  warning: statusIcons.pending,
  error: statusIcons.error,
  neutral: statusIcons.pending,
} as const;

export function StatusIndicator({
  label,
  status,
  detail,
}: StatusIndicatorProps): React.JSX.Element {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={[styles.row, { marginBottom: spacing.xs }]}>
      <Image
        source={iconFor[status]}
        style={[styles.icon, { marginRight: spacing.sm }]}
        accessibilityIgnoresInvertColors
      />
      <Text
        style={[
          typography.bodyStrong,
          { color: colors.text, marginRight: spacing.sm },
        ]}
      >
        {label}
      </Text>
      {detail ? (
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  icon: { width: 18, height: 18 },
});
