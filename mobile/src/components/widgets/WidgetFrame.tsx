import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import type { BackgroundSpec } from '../../theme/themeTypes';
import type { WidgetAppearance } from '../../types/life.types';
import { AppIcon } from '../common/AppIcon';
import { DepthSurface } from '../common/DepthSurface';

type WidgetFrameProps = PropsWithChildren<{
  title?: string;
  appearance?: WidgetAppearance;
  editMode?: boolean;
  onConfigure?: () => void;
}>;

/**
 * Reusable wrapper for dashboard widgets applying per-widget size, layout style,
 * custom solid/gradient background, accent color, and inline edit-mode trigger.
 */
export function WidgetFrame({
  title,
  appearance,
  editMode = false,
  onConfigure,
  children,
}: WidgetFrameProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const size = appearance?.size ?? 'standard';
  const layout = appearance?.layout ?? 'card';
  const padding =
    size === 'compact'
      ? spacing.sm
      : size === 'expanded'
      ? spacing.lg
      : undefined;

  const customBgSpec: BackgroundSpec | undefined =
    appearance?.backgroundColor && appearance?.gradientEnd
      ? {
          mode: 'gradient',
          solidColor: appearance.backgroundColor,
          gradientStart: appearance.backgroundColor,
          gradientEnd: appearance.gradientEnd,
          gradientDirection: 'diagonal',
        }
      : appearance?.backgroundColor
      ? {
          mode: 'solid',
          solidColor: appearance.backgroundColor,
          gradientStart: appearance.backgroundColor,
          gradientEnd: appearance.backgroundColor,
          gradientDirection: 'diagonal',
        }
      : undefined;

  const editHeader = editMode ? (
    <View style={[styles.editBar, { marginBottom: spacing.xs + 2 }]}>
      <Text style={[typography.micro, { color: colors.textMuted }]}>
        {`${(
          title ?? 'WIDGET'
        ).toUpperCase()} · ${size.toUpperCase()} · ${layout.toUpperCase()}`}
      </Text>
      {onConfigure ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Configure ${title ?? 'widget'}`}
          onPress={onConfigure}
          style={[
            styles.editBtn,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primary,
              borderRadius: radius.pill,
            },
          ]}
        >
          <AppIcon name="sliders" size={12} color={colors.primary} />
          <Text
            style={[
              typography.micro,
              { color: colors.primary, fontWeight: '700' },
            ]}
          >
            STYLE
          </Text>
        </Pressable>
      ) : null}
    </View>
  ) : null;

  if (layout === 'minimal' && !customBgSpec && !editMode) {
    return (
      <View
        style={{
          marginBottom: spacing.md,
          paddingVertical: size === 'compact' ? 2 : 6,
        }}
      >
        {children}
      </View>
    );
  }

  const hasCustomWrapper = Boolean(
    customBgSpec || layout === 'accented' || padding !== undefined,
  );

  return (
    <View style={{ marginBottom: hasCustomWrapper ? spacing.md : 0 }}>
      {editHeader}
      {hasCustomWrapper ? (
        <DepthSurface
          depthLevel={layout === 'accented' ? 'hero' : 'sm'}
          elevated={layout !== 'minimal'}
          accentTint={
            appearance?.accentColor ??
            (layout === 'accented' ? colors.primary : undefined)
          }
          backgroundSpecOverride={customBgSpec}
          padding={padding ?? spacing.sm}
          style={
            layout === 'minimal'
              ? { borderWidth: 0, backgroundColor: 'transparent' }
              : undefined
          }
        >
          {children}
        </DepthSurface>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  editBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
