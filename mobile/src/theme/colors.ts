import {
  DEFAULT_ACCENT_HEX,
  getReadableForeground,
  isValidHexColor,
  normalizeHexColor,
  withAlpha,
} from './colorUtils';
import { makeDarkTokenSet, makeLightTokenSet } from './presets';
import type { BackgroundSpec, ColorTokenSet, ThemeMode } from './themeTypes';

export {
  DEFAULT_ACCENT_HEX,
  getReadableForeground,
  isValidHexColor,
  normalizeHexColor,
  withAlpha,
};
export type { ThemeMode };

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

export const DEFAULT_CUSTOM_ACCENT = DEFAULT_ACCENT_HEX;

export type ThemeColors = {
  background: string;
  backgroundSpec: BackgroundSpec;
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
  secondary: string;
  secondarySoft: string;
  onSecondary: string;
  tertiary: string;
  tertiarySoft: string;
  buttonPrimaryBg: string;
  onButtonPrimary: string;
  buttonSecondaryBg: string;
  onButtonSecondary: string;
  navBackground: string;
  navBorder: string;
  navActiveTint: string;
  headerBackground: string;
  headerText: string;
  inputBackground: string;
  inputBorder: string;
  iconColor: string;
  dividerColor: string;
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

/** Resolves a full `ThemeColors` runtime object from an independent `ColorTokenSet`. */
export function resolveThemeColorsFromTokenSet(
  tokens: ColorTokenSet,
  isDark: boolean,
): ThemeColors {
  const primary = normalizeHexColor(tokens.primary);
  const secondary = normalizeHexColor(tokens.secondary, '#2563EB');
  const tertiary = normalizeHexColor(tokens.tertiary, primary);
  const buttonPrimaryBg = normalizeHexColor(tokens.buttonPrimaryBg, primary);
  const buttonSecondaryBg = normalizeHexColor(
    tokens.buttonSecondaryBg,
    tokens.surfaceMuted,
  );
  const primarySoft = withAlpha(primary, isDark ? 0.18 : 0.1);
  const secondarySoft = withAlpha(secondary, isDark ? 0.18 : 0.1);
  const tertiarySoft = withAlpha(tertiary, isDark ? 0.18 : 0.1);

  return {
    background: tokens.background.solidColor,
    backgroundSpec: tokens.background,
    surface: tokens.surface,
    surfaceElevated: tokens.surfaceElevated,
    surfaceMuted: tokens.surfaceMuted,
    border: tokens.cardBorder,
    borderStrong: tokens.cardBorderStrong,
    text: tokens.textPrimary,
    textSecondary: tokens.textSecondary,
    textMuted: tokens.textMuted,
    textInverse: getReadableForeground(tokens.textPrimary),
    primary,
    primarySoft,
    onPrimary: getReadableForeground(primary),
    secondary,
    secondarySoft,
    onSecondary: getReadableForeground(secondary),
    tertiary,
    tertiarySoft,
    buttonPrimaryBg,
    onButtonPrimary: getReadableForeground(buttonPrimaryBg),
    buttonSecondaryBg,
    onButtonSecondary: getReadableForeground(buttonSecondaryBg),
    navBackground: tokens.navBackground,
    navBorder: tokens.navBorder,
    navActiveTint: normalizeHexColor(tokens.navActiveTint, primary),
    headerBackground: tokens.headerBackground,
    headerText: tokens.headerText,
    inputBackground: tokens.inputBackground,
    inputBorder: tokens.inputBorder,
    iconColor: tokens.iconColor,
    dividerColor: tokens.dividerColor,
    income: tokens.incomeColor,
    incomeSoft: withAlpha(tokens.incomeColor, isDark ? 0.16 : 0.12),
    expense: primary,
    expenseSoft: primarySoft,
    success: tokens.incomeColor,
    warning: tokens.warningColor,
    warningSoft: withAlpha(tokens.warningColor, isDark ? 0.18 : 0.12),
    danger: tokens.dangerColor,
    dangerSoft: withAlpha(tokens.dangerColor, isDark ? 0.18 : 0.12),
    info: tokens.infoColor,
    infoSoft: withAlpha(tokens.infoColor, isDark ? 0.16 : 0.12),
    neutral: isDark ? '#52525B' : '#94A3B8',
    tabBar: tokens.navBackground,
    tabBarBorder: tokens.navBorder,
    cardShadow: tokens.shadowColor,
    overlay: isDark ? 'rgba(0, 0, 0, 0.80)' : 'rgba(9, 9, 11, 0.48)',
    dotInactive: isDark ? '#2A2A34' : '#E2E8F0',
    chartPalette:
      tokens.chartPalette.length > 0 ? tokens.chartPalette : [primary],
  };
}

/**
 * Minimal pure-white (#FFFFFF) default light theme and OLED dark theme palette.
 */
export function createThemePalette(
  isDark: boolean,
  accentId: AccentPresetId = 'crimson',
  customAccentHex?: string,
): ThemeColors {
  const primary = resolveAccentHex(accentId, isDark, customAccentHex);
  const base = isDark
    ? makeDarkTokenSet({
        primary,
        buttonPrimaryBg: primary,
        navActiveTint: primary,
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
      })
    : makeLightTokenSet({
        primary,
        buttonPrimaryBg: primary,
        navActiveTint: primary,
        chartPalette: [
          primary,
          '#18181B',
          '#64748B',
          '#15803D',
          '#D97706',
          '#0284C7',
          '#7C3AED',
          '#E11D48',
        ],
      });

  return resolveThemeColorsFromTokenSet(base, isDark);
}

/** Default pure-white palette fallback. */
export const colors: ThemeColors = createThemePalette(false, 'crimson');

export type ColorName = keyof ThemeColors;
