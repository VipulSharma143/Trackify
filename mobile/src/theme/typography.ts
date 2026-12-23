import { Platform, type TextStyle } from 'react-native';
import type { FontScaleStyle, FontWeightMode } from './themeTypes';

export const fontFamilies = {
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  }),
} as const;

export type TypographyRole =
  | 'display'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'label'
  | 'micro'
  | 'amountHero'
  | 'amountCard'
  | 'amountRow'
  | 'amountCompact';

export type TypographyTokens = Record<TypographyRole, TextStyle>;

const BASE_TYPOGRAPHY: TypographyTokens = {
  display: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  heading: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subheading: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '400',
  },
  bodyStrong: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '600',
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '400',
  },
  label: {
    fontFamily: fontFamilies.mono,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  micro: {
    fontFamily: fontFamilies.mono,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '600',
    letterSpacing: 0.7,
  },
  amountHero: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -1.0,
    fontVariant: ['tabular-nums'],
  },
  amountCard: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  amountRow: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  amountCompact: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
};

export const typography: TypographyTokens = BASE_TYPOGRAPHY;

function adjustWeight(
  weight: TextStyle['fontWeight'],
  mode: FontWeightMode,
): TextStyle['fontWeight'] {
  if (mode === 'medium') return weight;
  const numeric = Number(weight ?? '400') || 400;
  if (mode === 'regular') {
    const shifted = Math.max(400, numeric - 100);
    return String(shifted) as TextStyle['fontWeight'];
  }
  const shifted = Math.min(800, numeric + 100);
  return String(shifted) as TextStyle['fontWeight'];
}

export function createTypographyTokens(
  fontScale: FontScaleStyle,
  weightMode: FontWeightMode,
): TypographyTokens {
  const scale =
    fontScale === 'compact'
      ? 0.92
      : fontScale === 'comfortable'
      ? 1.07
      : fontScale === 'large'
      ? 1.15
      : 1;

  if (scale === 1 && weightMode === 'medium') {
    return BASE_TYPOGRAPHY;
  }

  const out = {} as TypographyTokens;
  (Object.keys(BASE_TYPOGRAPHY) as TypographyRole[]).forEach(role => {
    const spec = BASE_TYPOGRAPHY[role];
    out[role] = {
      ...spec,
      fontSize: spec.fontSize ? Math.round(spec.fontSize * scale) : undefined,
      lineHeight: spec.lineHeight
        ? Math.round(spec.lineHeight * scale)
        : undefined,
      fontWeight: adjustWeight(spec.fontWeight, weightMode),
    };
  });
  return out;
}
