import type { ViewStyle } from 'react-native';
import type { CornerStyle, DensityStyle, ShadowDepthMode } from './themeTypes';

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

export type SpacingTokens = {
  xxs: number;
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
};

export type RadiusTokens = {
  sm: number;
  md: number;
  lg: number;
  xl: number;
  pill: number;
};

export function createSpacingTokens(density: DensityStyle): SpacingTokens {
  const factor =
    density === 'compact' ? 0.85 : density === 'spacious' ? 1.18 : 1;
  return {
    xxs: Math.max(2, Math.round(spacing.xxs * factor)),
    xs: Math.max(3, Math.round(spacing.xs * factor)),
    sm: Math.max(6, Math.round(spacing.sm * factor)),
    md: Math.max(12, Math.round(spacing.md * factor)),
    lg: Math.max(18, Math.round(spacing.lg * factor)),
    xl: Math.max(24, Math.round(spacing.xl * factor)),
    xxl: Math.max(36, Math.round(spacing.xxl * factor)),
  };
}

export function createRadiusTokens(cornerStyle: CornerStyle): RadiusTokens {
  switch (cornerStyle) {
    case 'sharp':
      return { sm: 4, md: 6, lg: 8, xl: 10, pill: 12 };
    case 'soft':
      return { sm: 12, md: 18, lg: 24, xl: 30, pill: 999 };
    case 'pill':
      return { sm: 16, md: 22, lg: 28, xl: 34, pill: 999 };
    case 'rounded':
    default:
      return { ...radius };
  }
}

/** Content never grows wider than this, so wide browser windows stay readable. */
export const maxContentWidth = 840;

export type ElevationLevel = 'none' | 'sm' | 'md' | 'lg';

/**
 * Computes consistent platform shadows calibrated by the active shadowDepth token.
 */
export function getElevationStyle(
  level: ElevationLevel,
  shadowColor: string,
  isDark: boolean,
  shadowDepth: ShadowDepthMode = 'elevated',
): ViewStyle {
  if (level === 'none' || shadowDepth === 'flat') {
    return {};
  }
  if (level === 'sm' && shadowDepth === 'subtle') {
    return {};
  }

  const depthMultiplier =
    shadowDepth === 'subtle' ? 0.55 : shadowDepth === 'intense' ? 1.35 : 1;
  const baseOpacity = (isDark ? 0.52 : 0.08) * depthMultiplier;

  if (level === 'sm') {
    return {
      shadowColor,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: baseOpacity * 0.65,
      shadowRadius: 6,
      elevation: 2,
    };
  }
  if (level === 'md') {
    return {
      shadowColor,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: baseOpacity,
      shadowRadius: 14,
      elevation: Math.round(4 * depthMultiplier),
    };
  }
  return {
    shadowColor,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: baseOpacity * 1.45,
    shadowRadius: 24,
    elevation: Math.round(9 * depthMultiplier),
  };
}
