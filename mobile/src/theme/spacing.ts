import type { ViewStyle } from 'react-native';

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

/** Content never grows wider than this, so wide browser windows stay readable. */
export const maxContentWidth = 820;

export type ElevationLevel = 'none' | 'sm' | 'md' | 'lg';

/**
 * Minimal surfaces stay flat with hairline borders; subtle elevation only for floating docks/sheets.
 */
export function getElevationStyle(
  level: ElevationLevel,
  shadowColor: string,
  isDark: boolean,
): ViewStyle {
  if (level === 'none' || level === 'sm') {
    return {};
  }
  const opacityScale = isDark ? 0.56 : 0.11;
  if (level === 'md') {
    return {
      shadowColor,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: opacityScale,
      shadowRadius: 14,
      elevation: 5,
    };
  }
  return {
    shadowColor,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: opacityScale * 1.45,
    shadowRadius: 24,
    elevation: 10,
  };
}
