import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { DepthSurface } from './DepthSurface';
import { StatusDot } from './DotMatrix';

type AppCardProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  elevated?: boolean;
  accentTint?: string;
  showDot?: boolean;
  showGlyph?: boolean;
}>;

export function AppCard({
  title,
  subtitle,
  rightSlot,
  onPress,
  style,
  elevated = false,
  accentTint,
  showDot = false,
  showGlyph = false,
  children,
}: AppCardProps): React.JSX.Element {
  const { colors, spacing, typography } = useTheme();
  const dotTint = accentTint ?? colors.primary;

  const header =
    title || subtitle || rightSlot ? (
      <View
        style={[
          styles.headerRow,
          { marginBottom: children ? spacing.sm + 4 : 0 },
        ]}
      >
        <View style={styles.headerText}>
          {title ? (
            <View style={styles.titleRow}>
              {showDot ? (
                <View style={{ marginRight: 7 }}>
                  <StatusDot color={dotTint} size={6} />
                </View>
              ) : null}
              <Text
                numberOfLines={1}
                style={[
                  typography.label,
                  { color: colors.text, flexShrink: 1 },
                ]}
              >
                {title}
              </Text>
            </View>
          ) : null}
          {subtitle ? (
            <Text
              numberOfLines={2}
              style={[
                typography.caption,
                { color: colors.textMuted, marginTop: spacing.xxs + 1 },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightSlot ? <View style={styles.rightWrap}>{rightSlot}</View> : null}
      </View>
    ) : null;

  return (
    <DepthSurface
      onPress={onPress}
      accessibilityLabel={title}
      elevated={elevated}
      depthLevel={elevated ? 'md' : 'sm'}
      accentTint={accentTint}
      showGlyph={showGlyph}
      style={[{ marginBottom: spacing.md }, ...(style ? [style] : [])]}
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
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightWrap: {
    flexShrink: 0,
  },
});
