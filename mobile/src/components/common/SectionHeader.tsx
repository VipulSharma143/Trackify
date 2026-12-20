import { useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon } from './AppIcon';
import { PulseGlowDot } from './Motion';

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  dotColor?: string;
  actionLabel?: string;
  onAction?: () => void;
  marginBottom?: number;
};

/**
 * Consistent Nothing-style section header with status dot, mono eyebrow label,
 * optional subtitle, and pill action trigger.
 */
export function SectionHeader({
  title,
  subtitle,
  dotColor,
  actionLabel,
  onAction,
  marginBottom,
}: SectionHeaderProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const tint = dotColor ?? colors.primary;
  const pillScale = useRef(new Animated.Value(1)).current;
  const useNative = Platform.OS !== 'web';

  const pressPill = (toValue: number) => {
    Animated.spring(pillScale, {
      toValue,
      friction: 8,
      tension: 260,
      useNativeDriver: useNative,
    }).start();
  };

  return (
    <View
      style={[styles.row, { marginBottom: marginBottom ?? spacing.sm + 2 }]}
    >
      <View style={styles.left}>
        <View style={styles.titleLine}>
          <PulseGlowDot color={tint} size={6} />
          <Text
            numberOfLines={1}
            style={[
              typography.label,
              { color: colors.text, marginLeft: 6, flexShrink: 1 },
            ]}
          >
            {title}
          </Text>
        </View>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[
              typography.caption,
              { color: colors.textMuted, marginTop: 2 },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          onPressIn={() => pressPill(0.92)}
          onPressOut={() => pressPill(1)}
        >
          <Animated.View
            style={[
              styles.actionPill,
              {
                backgroundColor: withAlpha(tint, 0.12),
                borderColor: withAlpha(tint, 0.34),
                borderRadius: radius.pill,
                transform: [{ scale: pillScale }],
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                typography.micro,
                { color: tint, fontWeight: '700', letterSpacing: 0.6 },
              ]}
            >
              {actionLabel}
            </Text>
            <AppIcon name="chevron-right" size={12} color={tint} />
          </Animated.View>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  left: {
    flex: 1,
    minWidth: 0,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexShrink: 0,
  },
});
