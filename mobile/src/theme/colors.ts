export type ThemeMode = 'system' | 'light' | 'dark';

export type AccentPresetId =
  | 'crimson'
  | 'signal-orange'
  | 'emerald'
  | 'cobalt'
  | 'cyber-cyan'
  | 'amber'
  | 'custom';

export type AccentPreset = {
  id: Exclude<AccentPresetId, 'custom'>;
  label: string;
  light: string;
  dark: string;
};

export const ACCENT_PRESETS: ReadonlyArray<AccentPreset> = [
  {
    id: 'crimson',
    label: 'Nothing Red',
    light: '#D71921',
    dark: '#FF2A3A',
  },
  {
    id: 'signal-orange',
    label: 'Signal',
    light: '#EA580C',
    dark: '#FF6B2C',
  },
  { id: 'emerald', label: 'Emerald', light: '#059669', dark: '#10B981' },
  { id: 'cobalt', label: 'Cobalt', light: '#2563EB', dark: '#3B82F6' },
  { id: 'cyber-cyan', label: 'Cyan', light: '#0891B2', dark: '#22D3EE' },
  { id: 'amber', label: 'Amber', light: '#D97706', dark: '#FBBF24' },
];

export const DEFAULT_CUSTOM_ACCENT = '#D71921';

export function isValidHexColor(input: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(input.trim());
}

export function normalizeHexColor(input: string): string {
  const trimmed = input.trim();
  const prefixed = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return isValidHexColor(prefixed)
    ? prefixed.toUpperCase()
    : DEFAULT_CUSTOM_ACCENT;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = normalizeHexColor(hex).slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

/** Picks dark or white foreground text based on WCAG relative luminance. */
export function getReadableForeground(backgroundHex: string): string {
  const [r, g, b] = parseHexRgb(backgroundHex).map(channel => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.44 ? '#0A0A0C' : '#FFFFFF';
}

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  income: string;
  incomeSoft: string;
  expense: string;
  expenseSoft: string;
  success: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  neutral: string;
  tabBar: string;
  tabBarBorder: string;
  cardShadow: string;
  overlay: string;
  dotInactive: string;
  chartPalette: ReadonlyArray<string>;
};

export function resolveAccentHex(
  accentId: AccentPresetId,
  isDark: boolean,
  customAccentHex?: string,
): string {
  if (accentId === 'custom') {
    return normalizeHexColor(customAccentHex ?? DEFAULT_CUSTOM_ACCENT);
  }
  const preset =
    ACCENT_PRESETS.find(item => item.id === accentId) ?? ACCENT_PRESETS[0];
  return isDark ? preset.dark : preset.light;
}

/**
 * Minimal monochrome + sharp accent palette.
 */
export function createThemePalette(
  isDark: boolean,
  accentId: AccentPresetId = 'crimson',
  customAccentHex?: string,
): ThemeColors {
  const primary = resolveAccentHex(accentId, isDark, customAccentHex);
  const onPrimary = getReadableForeground(primary);
  const primarySoft = withAlpha(primary, isDark ? 0.18 : 0.11);

  if (isDark) {
    return {
      background: '#000000',
      surface: '#0C0C0E',
      surfaceElevated: '#141418',
      surfaceMuted: '#1B1B21',
      border: '#26262F',
      borderStrong: '#40404E',
      text: '#FAFAFC',
      textSecondary: '#D0D0D8',
      textMuted: '#8E8E98',
      textInverse: '#000000',
      primary,
      primarySoft,
      onPrimary,
      income: '#22C55E',
      incomeSoft: 'rgba(34, 197, 94, 0.16)',
      expense: primary,
      expenseSoft: primarySoft,
      success: '#22C55E',
      warning: '#F59E0B',
      warningSoft: 'rgba(245, 158, 11, 0.18)',
      danger: '#EF4444',
      dangerSoft: 'rgba(239, 68, 68, 0.18)',
      info: '#38BDF8',
      infoSoft: 'rgba(56, 189, 248, 0.16)',
      neutral: '#52525B',
      tabBar: '#0B0B0E',
      tabBarBorder: '#2C2C36',
      cardShadow: '#000000',
      overlay: 'rgba(0, 0, 0, 0.80)',
      dotInactive: '#2A2A34',
      chartPalette: [
        primary,
        '#F4F4F5',
        '#94A3B8',
        '#22C55E',
        '#F59E0B',
        '#38BDF8',
        '#A78BFA',
        '#FB7185',
      ],
    };
  }

  return {
    background: '#F6F6F4',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#ECECE8',
    border: '#DCDCD6',
    borderStrong: '#B4B4AC',
    text: '#09090B',
    textSecondary: '#27272D',
    textMuted: '#666670',
    textInverse: '#FFFFFF',
    primary,
    primarySoft,
    onPrimary,
    income: '#15803D',
    incomeSoft: 'rgba(21, 128, 61, 0.12)',
    expense: primary,
    expenseSoft: primarySoft,
    success: '#15803D',
    warning: '#B45309',
    warningSoft: 'rgba(180, 83, 9, 0.12)',
    danger: '#DC2626',
    dangerSoft: 'rgba(220, 38, 38, 0.12)',
    info: '#0284C7',
    infoSoft: 'rgba(2, 132, 199, 0.12)',
    neutral: '#8A8A92',
    tabBar: '#FFFFFF',
    tabBarBorder: '#D4D4CE',
    cardShadow: '#09090B',
    overlay: 'rgba(10, 10, 12, 0.56)',
    dotInactive: '#D4D4CE',
    chartPalette: [
      primary,
      '#18181B',
      '#71717A',
      '#15803D',
      '#D97706',
      '#0284C7',
      '#7C3AED',
      '#E11D48',
    ],
  };
}

/** Default palette fallback. */
export const colors: ThemeColors = createThemePalette(true, 'crimson');

export type ColorName = keyof ThemeColors;
