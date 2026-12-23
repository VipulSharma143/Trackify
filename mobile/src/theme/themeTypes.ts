export type ThemeMode = 'system' | 'light' | 'dark' | 'custom';
export type CustomThemeVariant = 'system' | 'light' | 'dark';

export type BackgroundMode = 'solid' | 'gradient';
export type GradientDirection = 'vertical' | 'horizontal' | 'diagonal';

export type BackgroundSpec = {
  mode: BackgroundMode;
  solidColor: string;
  gradientStart: string;
  gradientEnd: string;
  gradientDirection: GradientDirection;
};

export type ButtonVisualStyle = 'filled' | 'outlined' | 'soft' | 'pill';
export type CornerStyle = 'sharp' | 'rounded' | 'soft' | 'pill';
export type DensityStyle = 'compact' | 'balanced' | 'spacious';
export type FontScaleStyle = 'compact' | 'standard' | 'comfortable' | 'large';
export type FontWeightMode = 'regular' | 'medium' | 'bold';
export type ShadowDepthMode = 'flat' | 'subtle' | 'elevated' | 'intense';
export type AnimationStyle = 'snappy' | 'fluid' | 'gentle' | 'reduced';

export type CustomizableScreenId =
  | 'dashboard'
  | 'transactions'
  | 'analytics'
  | 'budgets'
  | 'life'
  | 'settings';

export type ColorTokenSet = {
  background: BackgroundSpec;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  cardBorder: string;
  cardBorderStrong: string;
  primary: string;
  secondary: string;
  tertiary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  buttonPrimaryBg: string;
  buttonSecondaryBg: string;
  navBackground: string;
  navBorder: string;
  navActiveTint: string;
  headerBackground: string;
  headerText: string;
  inputBackground: string;
  inputBorder: string;
  iconColor: string;
  dividerColor: string;
  shadowColor: string;
  incomeColor: string;
  dangerColor: string;
  warningColor: string;
  infoColor: string;
  chartPalette: string[];
};

export type DesignStyleTokens = {
  cornerStyle: CornerStyle;
  buttonStyle: ButtonVisualStyle;
  density: DensityStyle;
  fontScale: FontScaleStyle;
  fontWeightMode: FontWeightMode;
  shadowDepth: ShadowDepthMode;
  animationStyle: AnimationStyle;
};

export type CustomThemeProfile = {
  id: string;
  name: string;
  isPreset: boolean;
  light: ColorTokenSet;
  dark: ColorTokenSet;
  style: DesignStyleTokens;
  screenBackgrounds: Partial<Record<CustomizableScreenId, BackgroundSpec>>;
  updatedAtUtc: string;
};

export type MotionTokens = {
  style: AnimationStyle;
  enabled: boolean;
  springTension: number;
  springFriction: number;
  transitionMs: number;
  entranceDistance: number;
};

export const SCREEN_CUSTOMIZATION_LABELS: ReadonlyArray<{
  id: CustomizableScreenId;
  label: string;
}> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'life', label: 'Life Hub' },
  { id: 'settings', label: 'Settings' },
];
