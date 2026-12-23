import { DEFAULT_DASHBOARD_WIDGETS } from '../src/storage/seedDefaults';
import {
  createThemePalette,
  getReadableForeground,
  isValidHexColor,
  normalizeHexColor,
} from '../src/theme/colors';
import {
  hexToHsl,
  hexToHsv,
  hexToRgb,
  hslToHex,
  hsvToHex,
  mixColors,
  rgbToHex,
} from '../src/theme/colorUtils';
import { DEFAULT_THEME_PROFILE, PRESET_THEMES } from '../src/theme/presets';
import { resolveProfilePalette } from '../src/theme/ThemeContext';
import {
  isElementVisible,
  normalizeDashboardWidgets,
  WIDGET_REGISTRY,
} from '../src/widgets/widgetRegistry';

test('validates and normalizes hex accent colours', () => {
  expect(isValidHexColor('#0ea5e9')).toBe(true);
  expect(isValidHexColor('0ea5e9')).toBe(false);
  expect(isValidHexColor('#12345')).toBe(false);
  expect(normalizeHexColor('0ea5e9')).toBe('#0EA5E9');
  expect(normalizeHexColor('invalid')).toBe('#D71921');
});

test('defaults light background to pure white #FFFFFF and creates distinct palettes', () => {
  const light = createThemePalette(false, 'custom', '#0EA5E9');
  const dark = createThemePalette(true, 'custom', '#0EA5E9');
  expect(light.background).toBe('#FFFFFF');
  expect(light.background).not.toBe(dark.background);
  expect(light.primary).toBe('#0EA5E9');
  expect(dark.primary).toBe('#0EA5E9');
  expect(light.chartPalette.length).toBeGreaterThanOrEqual(6);
});

test('getReadableForeground picks dark ink on bright backgrounds and white on dark', () => {
  expect(getReadableForeground('#FBBF24')).toBe('#0A0A0C');
  expect(getReadableForeground('#0B203A')).toBe('#FFFFFF');
});

test('converts cleanly between HEX, RGB, HSL, and HSV color models', () => {
  expect(hexToRgb('#2563EB')).toEqual({ r: 37, g: 99, b: 235 });
  expect(rgbToHex(37, 99, 235)).toBe('#2563EB');

  const hsl = hexToHsl('#10B981');
  expect(hsl.h).toBeGreaterThan(150);
  expect(hslToHex(hsl.h, hsl.s, hsl.l)).toMatch(/^#[0-9A-F]{6}$/);

  const hsv = hexToHsv('#D71921');
  expect(hsvToHex(hsv.h, hsv.s, hsv.v)).toMatch(/^#[0-9A-F]{6}$/);

  expect(mixColors('#000000', '#FFFFFF', 0.5)).toBe('#808080');
});

test('resolves preset light and dark theme profiles including gradients', () => {
  expect(DEFAULT_THEME_PROFILE.light.background.solidColor).toBe('#FFFFFF');
  const cobalt = PRESET_THEMES.find(t => t.id === 'cobalt-horizon')!;
  const light = resolveProfilePalette(cobalt, false);
  const dark = resolveProfilePalette(cobalt, true);
  expect(light.backgroundSpec.mode).toBe('gradient');
  expect(dark.backgroundSpec.mode).toBe('gradient');
  expect(light.primary).not.toBe(dark.primary);
});

test('normalizes modular widgets and toggles inner elements', () => {
  const normalized = normalizeDashboardWidgets(
    [{ id: 'todayOverview', label: 'Old', visible: true, order: 0 }],
    DEFAULT_DASHBOARD_WIDGETS,
  );
  expect(normalized.length).toBe(Object.keys(WIDGET_REGISTRY).length);
  expect(normalized[0].label).toBe(WIDGET_REGISTRY.todayOverview.label);
  expect(
    isElementVisible({ hiddenElements: ['progressBar'] }, 'progressBar'),
  ).toBe(false);
  expect(
    isElementVisible({ hiddenElements: ['progressBar'] }, 'subtitle'),
  ).toBe(true);
});
