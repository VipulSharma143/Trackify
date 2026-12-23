import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BACKGROUND_SWATCH_PALETTES } from '../../theme/presets';
import { useTheme } from '../../theme/ThemeContext';
import {
  SCREEN_CUSTOMIZATION_LABELS,
  type BackgroundSpec,
  type CustomizableScreenId,
  type GradientDirection,
} from '../../theme/themeTypes';
import { AppButton } from '../common/AppButton';
import { BackgroundSurface } from '../common/BackgroundSurface';
import { ColorPickerControl } from './ColorPickerControl';

type BackgroundCustomizerProps = {
  globalBackground: BackgroundSpec;
  screenBackgrounds: Partial<Record<CustomizableScreenId, BackgroundSpec>>;
  onChangeGlobal: (next: BackgroundSpec) => void;
  onChangeScreen: (
    screenId: CustomizableScreenId,
    next: BackgroundSpec | null,
  ) => void;
};

const DIRECTIONS: ReadonlyArray<{ id: GradientDirection; label: string }> = [
  { id: 'vertical', label: 'Vertical' },
  { id: 'horizontal', label: 'Horizontal' },
  { id: 'diagonal', label: 'Diagonal' },
];

export function BackgroundCustomizer({
  globalBackground,
  screenBackgrounds,
  onChangeGlobal,
  onChangeScreen,
}: BackgroundCustomizerProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const [target, setTarget] = useState<'global' | CustomizableScreenId>(
    'global',
  );
  const [gradientStop, setGradientStop] = useState<'start' | 'end'>('start');

  const selectedScreen: CustomizableScreenId | null =
    target === 'global' ? null : target;
  const activeSpec: BackgroundSpec = selectedScreen
    ? screenBackgrounds[selectedScreen] ?? globalBackground
    : globalBackground;

  const updateActive = (patch: Partial<BackgroundSpec>) => {
    const next: BackgroundSpec = { ...activeSpec, ...patch };
    if (target === 'global') {
      onChangeGlobal(next);
    } else {
      onChangeScreen(target, next);
    }
  };

  return (
    <View style={styles.root}>
      {/* Global vs Individual Screen Selector */}
      <Text
        style={[
          typography.label,
          { color: colors.textMuted, marginBottom: spacing.xs + 2 },
        ]}
      >
        TARGET SURFACE
      </Text>
      <View style={[styles.chipWrap, { marginBottom: spacing.md }]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setTarget('global')}
          style={[
            styles.chip,
            {
              borderRadius: radius.pill,
              backgroundColor:
                target === 'global' ? colors.primary : colors.surfaceMuted,
              borderColor: target === 'global' ? colors.primary : colors.border,
            },
          ]}
        >
          <Text
            style={[
              typography.micro,
              {
                color: target === 'global' ? colors.onPrimary : colors.text,
                fontWeight: '700',
              },
            ]}
          >
            GLOBAL
          </Text>
        </Pressable>
        {SCREEN_CUSTOMIZATION_LABELS.map(screen => {
          const active = target === screen.id;
          const hasOverride = Boolean(screenBackgrounds[screen.id]);
          return (
            <Pressable
              key={screen.id}
              accessibilityRole="button"
              onPress={() => setTarget(screen.id)}
              style={[
                styles.chip,
                {
                  borderRadius: radius.pill,
                  backgroundColor: active
                    ? colors.primary
                    : colors.surfaceMuted,
                  borderColor: active
                    ? colors.primary
                    : hasOverride
                    ? colors.secondary
                    : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  {
                    color: active ? colors.onPrimary : colors.text,
                    fontWeight: '700',
                  },
                ]}
              >
                {screen.label.toUpperCase()}
                {hasOverride ? ' •' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {selectedScreen && screenBackgrounds[selectedScreen] ? (
        <View style={{ marginBottom: spacing.sm }}>
          <AppButton
            title="Reset Screen to Global Background"
            variant="secondary"
            size="sm"
            onPress={() => onChangeScreen(selectedScreen, null)}
          />
        </View>
      ) : null}

      {/* Predefined Background Palettes */}
      <Text
        style={[
          typography.label,
          { color: colors.textMuted, marginBottom: spacing.xs + 2 },
        ]}
      >
        BACKGROUND PALETTES
      </Text>
      <View style={[styles.paletteRow, { marginBottom: spacing.md }]}>
        {BACKGROUND_SWATCH_PALETTES.map(item => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            accessibilityLabel={`Apply ${item.label} background`}
            onPress={() => updateActive(item.spec)}
            style={styles.paletteItem}
          >
            <View
              style={[
                styles.palettePreview,
                {
                  borderRadius: radius.md,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <BackgroundSurface spec={item.spec} borderRadius={radius.md} />
            </View>
            <Text
              numberOfLines={1}
              style={[
                typography.micro,
                { color: colors.textMuted, marginTop: 4 },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Solid vs Gradient Toggle */}
      <View style={[styles.modeRow, { marginBottom: spacing.sm }]}>
        {(['solid', 'gradient'] as const).map(mode => {
          const active = activeSpec.mode === mode;
          return (
            <Pressable
              key={mode}
              accessibilityRole="button"
              onPress={() => updateActive({ mode })}
              style={[
                styles.modeBtn,
                {
                  borderRadius: radius.pill,
                  backgroundColor: active
                    ? colors.primary
                    : colors.surfaceMuted,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.label,
                  { color: active ? colors.onPrimary : colors.text },
                ]}
              >
                {mode === 'solid' ? 'SOLID COLOR' : 'GRADIENT'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeSpec.mode === 'solid' ? (
        <ColorPickerControl
          label="SOLID BACKGROUND COLOR"
          value={activeSpec.solidColor}
          onChange={hex =>
            updateActive({ solidColor: hex, gradientStart: hex })
          }
        />
      ) : (
        <View>
          <View style={[styles.modeRow, { marginBottom: spacing.sm }]}>
            {DIRECTIONS.map(dir => {
              const active = activeSpec.gradientDirection === dir.id;
              return (
                <Pressable
                  key={dir.id}
                  accessibilityRole="button"
                  onPress={() => updateActive({ gradientDirection: dir.id })}
                  style={[
                    styles.modeBtn,
                    {
                      borderRadius: radius.pill,
                      backgroundColor: active
                        ? colors.secondary
                        : colors.surfaceMuted,
                      borderColor: active ? colors.secondary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.micro,
                      {
                        color: active ? colors.onSecondary : colors.text,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {dir.label.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.modeRow, { marginBottom: spacing.sm }]}>
            {(['start', 'end'] as const).map(stop => {
              const active = gradientStop === stop;
              const swatch =
                stop === 'start'
                  ? activeSpec.gradientStart
                  : activeSpec.gradientEnd;
              return (
                <Pressable
                  key={stop}
                  accessibilityRole="button"
                  onPress={() => setGradientStop(stop)}
                  style={[
                    styles.stopBtn,
                    {
                      borderRadius: radius.md,
                      backgroundColor: active
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.stopDot,
                      {
                        backgroundColor: swatch,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  />
                  <Text style={[typography.micro, { color: colors.text }]}>
                    {stop === 'start' ? 'START COLOR' : 'END COLOR'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ColorPickerControl
            label={
              gradientStop === 'start'
                ? 'GRADIENT START COLOR'
                : 'GRADIENT END COLOR'
            }
            value={
              gradientStop === 'start'
                ? activeSpec.gradientStart
                : activeSpec.gradientEnd
            }
            onChange={hex =>
              updateActive(
                gradientStop === 'start'
                  ? { gradientStart: hex, solidColor: hex }
                  : { gradientEnd: hex },
              )
            }
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%' },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
  },
  paletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  paletteItem: {
    width: 68,
    alignItems: 'center',
  },
  palettePreview: {
    width: 68,
    height: 40,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  stopBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    paddingVertical: 9,
  },
  stopDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
});
