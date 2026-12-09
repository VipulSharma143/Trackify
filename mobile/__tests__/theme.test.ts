import {
  createThemePalette,
  getReadableForeground,
  isValidHexColor,
  normalizeHexColor,
} from '../src/theme/colors';

test('validates and normalizes hex accent colours', () => {
  expect(isValidHexColor('#0ea5e9')).toBe(true);
  expect(isValidHexColor('0ea5e9')).toBe(false);
  expect(isValidHexColor('#12345')).toBe(false);
  expect(normalizeHexColor('0ea5e9')).toBe('#0EA5E9');
  expect(normalizeHexColor('invalid')).toBe('#D71921');
});

test('creates distinct light and dark palettes with custom accent', () => {
  const light = createThemePalette(false, 'custom', '#0EA5E9');
  const dark = createThemePalette(true, 'custom', '#0EA5E9');
  expect(light.background).not.toBe(dark.background);
  expect(light.primary).toBe('#0EA5E9');
  expect(dark.primary).toBe('#0EA5E9');
  expect(light.chartPalette.length).toBeGreaterThanOrEqual(6);
});

test('getReadableForeground picks dark ink on bright backgrounds and white on dark', () => {
  expect(getReadableForeground('#FBBF24')).toBe('#0A0A0C');
  expect(getReadableForeground('#0B203A')).toBe('#FFFFFF');
});
