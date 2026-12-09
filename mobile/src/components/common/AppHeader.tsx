import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon } from './AppIcon';
import { BetaBadge } from './BetaBadge';

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  showBetaBadge?: boolean;
  rightSlot?: React.ReactNode;
};

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  showBetaBadge = false,
  rightSlot,
}: AppHeaderProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View style={[styles.container, { marginBottom: spacing.md }]}>
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          {showBack && onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              style={({ pressed }) => [
                styles.backBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                  marginRight: spacing.sm + 2,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <AppIcon name="arrow-left" size={15} color={colors.text} />
            </Pressable>
          ) : null}
          <View style={styles.titleBlock}>
            <View style={styles.titleRow}>
              <Text
                accessibilityRole="header"
                style={[typography.title, { color: colors.text }]}
                numberOfLines={1}
              >
                {title}
              </Text>
              {showBetaBadge ? (
                <View style={{ marginLeft: spacing.sm }}>
                  <BetaBadge />
                </View>
              ) : null}
            </View>
            {subtitle ? (
              <Text
                style={[
                  typography.micro,
                  { color: colors.textMuted, marginTop: spacing.xxs + 1 },
                ]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {rightSlot ? <View>{rightSlot}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
