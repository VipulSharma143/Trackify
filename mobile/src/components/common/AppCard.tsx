import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { DepthSurface } from './DepthSurface';

type AppCardProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  elevated?: boolean;
  accentTint?: string;
}>;

export function AppCard({
  title,
  subtitle,
  rightSlot,
  onPress,
  style,
  elevated = false,
  accentTint,
  children,
}: AppCardProps): React.JSX.Element {
  const { colors, spacing, typography } = useTheme();

  const header =
    title || subtitle || rightSlot ? (
      <View
        style={[
          styles.headerRow,
          { marginBottom: children ? spacing.sm + 2 : 0 },
        ]}
      >
        <View style={styles.headerText}>
          {title ? (
            <Text style={[typography.label, { color: colors.text }]}>
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text
              style={[
                typography.caption,
                { color: colors.textMuted, marginTop: spacing.xxs + 1 },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightSlot ? <View>{rightSlot}</View> : null}
      </View>
    ) : null;

  return (
    <DepthSurface
      onPress={onPress}
      accessibilityLabel={title}
      elevated={elevated}
      depthLevel={elevated ? 'md' : 'sm'}
      accentTint={accentTint}
      style={[{ marginBottom: spacing.sm + 4 }, ...(style ? [style] : [])]}
    >
      {header}
      {children}
    </DepthSurface>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
});
