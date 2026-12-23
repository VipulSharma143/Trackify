import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  clamp,
  getReadableForeground,
  hexToHsl,
  hexToHsv,
  hexToRgb,
  hslToHex,
  hsvToHex,
  isValidHexColor,
  normalizeHexColor,
  rgbToHex,
} from '../../theme/colorUtils';
import { useTheme } from '../../theme/ThemeContext';

type ColorInputTab = 'hex' | 'rgb' | 'hsl';

type ColorPickerControlProps = {
  label?: string;
  value: string;
  onChange: (hex: string) => void;
  swatches?: ReadonlyArray<string>;
};

const DEFAULT_SWATCHES = [
  '#FFFFFF',
  '#F8FAFC',
  '#0F172A',
  '#000000',
  '#D71921',
  '#EA580C',
  '#059669',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#0891B2',
  '#D97706',
] as const;

const HUE_STOPS = [
  { offset: '0%', color: '#FF0000' },
  { offset: '17%', color: '#FFFF00' },
  { offset: '33%', color: '#00FF00' },
  { offset: '50%', color: '#00FFFF' },
  { offset: '67%', color: '#0000FF' },
  { offset: '83%', color: '#FF00FF' },
  { offset: '100%', color: '#FF0000' },
] as const;

/**
 * Interactive HSV 2D color canvas + Hue slider + synchronized HEX / RGB / HSL inputs.
 */
export function ColorPickerControl({
  label,
  value,
  onChange,
  swatches = DEFAULT_SWATCHES,
}: ColorPickerControlProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const uid = useId().replace(/:/g, '');
  const normalized = normalizeHexColor(value, '#FFFFFF');
  const [inputTab, setInputTab] = useState<ColorInputTab>('hex');
  const [hexDraft, setHexDraft] = useState(normalized);

  const initialHsv = useMemo(() => hexToHsv(normalized), [normalized]);
  const [hsv, setHsv] = useState(initialHsv);
  const [svSize, setSvSize] = useState({ width: 240, height: 136 });
  const [hueWidth, setHueWidth] = useState(240);

  const svSizeRef = useRef(svSize);
  svSizeRef.current = svSize;
  const hueWidthRef = useRef(hueWidth);
  hueWidthRef.current = hueWidth;
  const hsvRef = useRef(hsv);
  hsvRef.current = hsv;

  useEffect(() => {
    setHexDraft(normalized);
    const parsed = hexToHsv(normalized);
    // Keep current hue when saturation/brightness collapse to greyscale.
    setHsv(prev => ({
      h: parsed.s === 0 ? prev.h : parsed.h,
      s: parsed.s,
      v: parsed.v,
    }));
  }, [normalized]);

  const rgb = useMemo(() => hexToRgb(normalized), [normalized]);
  const hsl = useMemo(() => hexToHsl(normalized), [normalized]);

  const emitHsv = (nextH: number, nextS: number, nextV: number) => {
    const clean = {
      h: Math.round(clamp(nextH, 0, 360)),
      s: Math.round(clamp(nextS, 0, 100)),
      v: Math.round(clamp(nextV, 0, 100)),
    };
    hsvRef.current = clean;
    setHsv(clean);
    onChange(hsvToHex(clean.h, clean.s, clean.v));
  };

  const handleSvTouch = (evt: GestureResponderEvent) => {
    const { locationX, locationY } = evt.nativeEvent;
    const w = Math.max(1, svSizeRef.current.width);
    const h = Math.max(1, svSizeRef.current.height);
    const sat = clamp((locationX / w) * 100, 0, 100);
    const val = clamp(100 - (locationY / h) * 100, 0, 100);
    emitHsv(hsvRef.current.h, sat, val);
  };

  const handleHueTouch = (evt: GestureResponderEvent) => {
    const { locationX } = evt.nativeEvent;
    const w = Math.max(1, hueWidthRef.current);
    const nextHue = clamp((locationX / w) * 360, 0, 360);
    emitHsv(nextHue, hsvRef.current.s, hsvRef.current.v);
  };

  const svResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: handleSvTouch,
      onPanResponderMove: handleSvTouch,
    }),
  ).current;

  const hueResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: handleHueTouch,
      onPanResponderMove: handleHueTouch,
    }),
  ).current;

  const pureHueHex = useMemo(() => hsvToHex(hsv.h, 100, 100), [hsv.h]);
  const thumbX = (hsv.s / 100) * svSize.width;
  const thumbY = (1 - hsv.v / 100) * svSize.height;
  const hueThumbX = (hsv.h / 360) * hueWidth;

  return (
    <View style={styles.root}>
      {label ? (
        <View style={[styles.headerRow, { marginBottom: spacing.xs + 2 }]}>
          <Text style={[typography.label, { color: colors.textMuted }]}>
            {label}
          </Text>
          <View
            style={[
              styles.previewChip,
              {
                backgroundColor: normalized,
                borderColor: colors.borderStrong,
                borderRadius: radius.pill,
              },
            ]}
          >
            <Text
              style={[
                typography.micro,
                { color: getReadableForeground(normalized), fontWeight: '700' },
              ]}
            >
              {normalized}
            </Text>
          </View>
        </View>
      ) : null}

      {/* 2D Saturation / Brightness Canvas */}
      <View
        onLayout={e => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) {
            setSvSize({ width, height });
          }
        }}
        {...svResponder.panHandlers}
        style={[
          styles.svCanvas,
          {
            borderRadius: radius.md,
            borderColor: colors.border,
          },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id={`sat_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <Stop offset="100%" stopColor={pureHueHex} stopOpacity="1" />
            </LinearGradient>
            <LinearGradient id={`val_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#000000" stopOpacity="0" />
              <Stop offset="100%" stopColor="#000000" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100"
            height="100"
            fill={`url(#sat_${uid})`}
          />
          <Rect
            x="0"
            y="0"
            width="100"
            height="100"
            fill={`url(#val_${uid})`}
          />
        </Svg>
        <View
          pointerEvents="none"
          style={[
            styles.svThumb,
            {
              left: clamp(thumbX - 9, 0, Math.max(0, svSize.width - 18)),
              top: clamp(thumbY - 9, 0, Math.max(0, svSize.height - 18)),
              backgroundColor: normalized,
              borderColor: '#FFFFFF',
            },
          ]}
        />
      </View>

      {/* Hue Slider */}
      <View
        onLayout={e => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) setHueWidth(w);
        }}
        {...hueResponder.panHandlers}
        style={[
          styles.hueBar,
          {
            borderRadius: radius.pill,
            borderColor: colors.border,
            marginTop: spacing.sm,
          },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id={`hue_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              {HUE_STOPS.map(stop => (
                <Stop
                  key={stop.offset}
                  offset={stop.offset}
                  stopColor={stop.color}
                />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="10" fill={`url(#hue_${uid})`} />
        </Svg>
        <View
          pointerEvents="none"
          style={[
            styles.hueThumb,
            {
              left: clamp(hueThumbX - 9, 0, Math.max(0, hueWidth - 18)),
              backgroundColor: pureHueHex,
              borderColor: '#FFFFFF',
            },
          ]}
        />
      </View>

      {/* HEX / RGB / HSL Tabs */}
      <View style={[styles.tabRow, { marginTop: spacing.sm }]}>
        {(['hex', 'rgb', 'hsl'] as const).map(tab => {
          const active = inputTab === tab;
          return (
            <Pressable
              key={tab}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setInputTab(tab)}
              style={[
                styles.modePill,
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
                  typography.micro,
                  {
                    color: active ? colors.onPrimary : colors.textSecondary,
                    fontWeight: '700',
                  },
                ]}
              >
                {tab.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {inputTab === 'hex' ? (
        <View
          style={[
            styles.inputRow,
            {
              backgroundColor: colors.inputBackground,
              borderColor: colors.inputBorder,
              borderRadius: radius.md,
              marginTop: spacing.xs + 2,
            },
          ]}
        >
          <Text style={[typography.label, { color: colors.textMuted }]}>
            HEX
          </Text>
          <TextInput
            value={hexDraft}
            onChangeText={text => {
              setHexDraft(text.toUpperCase());
              const candidate = text.trim().startsWith('#')
                ? text.trim()
                : `#${text.trim()}`;
              if (isValidHexColor(candidate)) {
                onChange(candidate.toUpperCase());
              }
            }}
            placeholder="#FFFFFF"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            maxLength={7}
            style={[
              typography.bodyStrong,
              styles.textField,
              { color: colors.text },
            ]}
          />
        </View>
      ) : null}

      {inputTab === 'rgb' ? (
        <View style={[styles.tripleRow, { marginTop: spacing.xs + 2 }]}>
          {(
            [
              { key: 'r', label: 'R', val: rgb.r },
              { key: 'g', label: 'G', val: rgb.g },
              { key: 'b', label: 'B', val: rgb.b },
            ] as const
          ).map(ch => (
            <View
              key={ch.key}
              style={[
                styles.tripleCell,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.inputBorder,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                {ch.label}
              </Text>
              <TextInput
                value={String(ch.val)}
                keyboardType="number-pad"
                maxLength={3}
                onChangeText={txt => {
                  const num = Number(txt.replace(/[^0-9]/g, ''));
                  if (Number.isNaN(num)) return;
                  const next = { ...rgb, [ch.key]: clamp(num, 0, 255) };
                  onChange(rgbToHex(next.r, next.g, next.b));
                }}
                style={[
                  typography.bodyStrong,
                  styles.numField,
                  { color: colors.text },
                ]}
              />
            </View>
          ))}
        </View>
      ) : null}

      {inputTab === 'hsl' ? (
        <View style={[styles.tripleRow, { marginTop: spacing.xs + 2 }]}>
          {(
            [
              { key: 'h', label: 'H°', val: hsl.h, max: 360 },
              { key: 's', label: 'S%', val: hsl.s, max: 100 },
              { key: 'l', label: 'L%', val: hsl.l, max: 100 },
            ] as const
          ).map(ch => (
            <View
              key={ch.key}
              style={[
                styles.tripleCell,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.inputBorder,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                {ch.label}
              </Text>
              <TextInput
                value={String(ch.val)}
                keyboardType="number-pad"
                maxLength={3}
                onChangeText={txt => {
                  const num = Number(txt.replace(/[^0-9]/g, ''));
                  if (Number.isNaN(num)) return;
                  const next = { ...hsl, [ch.key]: clamp(num, 0, ch.max) };
                  onChange(hslToHex(next.h, next.s, next.l));
                }}
                style={[
                  typography.bodyStrong,
                  styles.numField,
                  { color: colors.text },
                ]}
              />
            </View>
          ))}
        </View>
      ) : null}

      {/* Quick Swatches */}
      <View style={[styles.swatchRow, { marginTop: spacing.sm }]}>
        {swatches.map(hex => {
          const active = hex.toUpperCase() === normalized;
          return (
            <Pressable
              key={hex}
              accessibilityRole="button"
              accessibilityLabel={`Select swatch ${hex}`}
              onPress={() => onChange(hex)}
              style={[
                styles.swatch,
                {
                  backgroundColor: hex,
                  borderColor: active ? colors.primary : colors.borderStrong,
                  borderWidth: active ? 2.5 : 1,
                },
              ]}
            >
              {active ? (
                <Svg width={12} height={12} viewBox="0 0 24 24">
                  <Circle
                    cx="12"
                    cy="12"
                    r="5"
                    fill={getReadableForeground(hex)}
                  />
                </Svg>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  svCanvas: {
    width: '100%',
    height: 136,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  svThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
  },
  hueBar: {
    width: '100%',
    height: 22,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  hueThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    gap: 10,
  },
  textField: {
    flex: 1,
    paddingVertical: 0,
  },
  tripleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tripleCell: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  numField: {
    paddingVertical: 2,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  swatch: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
