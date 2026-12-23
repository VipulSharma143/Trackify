import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Appearance, useColorScheme, type ViewStyle } from 'react-native';
import { storageDriver } from '../storage/storageDriver';
import {
  ACCENT_PRESETS,
  DEFAULT_CUSTOM_ACCENT,
  normalizeHexColor,
  resolveThemeColorsFromTokenSet,
  type AccentPresetId,
  type ThemeColors,
} from './colors';
import { DEFAULT_THEME_PROFILE, PRESET_THEMES } from './presets';
import {
  createRadiusTokens,
  createSpacingTokens,
  getElevationStyle,
  type ElevationLevel,
  type RadiusTokens,
  type SpacingTokens,
} from './spacing';
import type {
  AnimationStyle,
  BackgroundSpec,
  ButtonVisualStyle,
  CustomizableScreenId,
  CustomThemeProfile,
  CustomThemeVariant,
  DesignStyleTokens,
  MotionTokens,
  ThemeMode,
} from './themeTypes';
import { createTypographyTokens, type TypographyTokens } from './typography';

const STUDIO_STORAGE_KEY = 'avora.theme.studio.v1';
const LEGACY_THEME_STORAGE_KEY = 'trackify.theme.v2';

type PersistedStudioState = {
  mode: ThemeMode;
  customVariant: CustomThemeVariant;
  accentId: AccentPresetId;
  customAccentHex: string;
  accentOverrideEnabled: boolean;
  activeThemeId: string;
  customThemes: CustomThemeProfile[];
};

const DEFAULT_PERSISTED_STATE: PersistedStudioState = {
  mode: 'system',
  customVariant: 'system',
  accentId: 'crimson',
  customAccentHex: DEFAULT_CUSTOM_ACCENT,
  accentOverrideEnabled: true,
  activeThemeId: DEFAULT_THEME_PROFILE.id,
  customThemes: [],
};

export function createMotionTokens(style: AnimationStyle): MotionTokens {
  switch (style) {
    case 'snappy':
      return {
        style,
        enabled: true,
        springTension: 280,
        springFriction: 9,
        transitionMs: 140,
        entranceDistance: 8,
      };
    case 'gentle':
      return {
        style,
        enabled: true,
        springTension: 140,
        springFriction: 11,
        transitionMs: 260,
        entranceDistance: 10,
      };
    case 'reduced':
      return {
        style,
        enabled: false,
        springTension: 400,
        springFriction: 40,
        transitionMs: 0,
        entranceDistance: 0,
      };
    case 'fluid':
    default:
      return {
        style: 'fluid',
        enabled: true,
        springTension: 210,
        springFriction: 10,
        transitionMs: 185,
        entranceDistance: 8,
      };
  }
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object';
}

function sanitizeProfile(
  raw: unknown,
  fallback: CustomThemeProfile = DEFAULT_THEME_PROFILE,
): CustomThemeProfile | null {
  if (
    !isRecord(raw) ||
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string'
  ) {
    return null;
  }
  const lightRaw = isRecord(raw.light) ? raw.light : {};
  const darkRaw = isRecord(raw.dark) ? raw.dark : {};
  const styleRaw = isRecord(raw.style) ? raw.style : {};
  const screensRaw = isRecord(raw.screenBackgrounds)
    ? raw.screenBackgrounds
    : {};

  return {
    id: raw.id,
    name: raw.name,
    isPreset: Boolean(raw.isPreset),
    light: { ...fallback.light, ...lightRaw },
    dark: { ...fallback.dark, ...darkRaw },
    style: { ...fallback.style, ...styleRaw },
    screenBackgrounds: {
      ...screensRaw,
    } as CustomThemeProfile['screenBackgrounds'],
    updatedAtUtc:
      typeof raw.updatedAtUtc === 'string'
        ? raw.updatedAtUtc
        : fallback.updatedAtUtc,
  };
}

function parseStudioState(raw: string | null): PersistedStudioState {
  if (!raw) {
    return DEFAULT_PERSISTED_STATE;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    const mode: ThemeMode =
      parsed.mode === 'light' ||
      parsed.mode === 'dark' ||
      parsed.mode === 'system' ||
      parsed.mode === 'custom'
        ? parsed.mode
        : 'system';
    const customVariant: CustomThemeVariant =
      parsed.customVariant === 'light' ||
      parsed.customVariant === 'dark' ||
      parsed.customVariant === 'system'
        ? parsed.customVariant
        : 'system';
    const validAccents: ReadonlyArray<AccentPresetId> = [
      'crimson',
      'signal-orange',
      'emerald',
      'cobalt',
      'cyber-cyan',
      'amber',
      'custom',
    ];
    const accentId: AccentPresetId =
      parsed.accentId && validAccents.includes(parsed.accentId)
        ? parsed.accentId
        : 'crimson';
    const customAccentHex = parsed.customAccentHex
      ? normalizeHexColor(parsed.customAccentHex)
      : DEFAULT_CUSTOM_ACCENT;

    const customThemes: CustomThemeProfile[] = Array.isArray(
      parsed.customThemes,
    )
      ? parsed.customThemes
          .map(item => sanitizeProfile(item))
          .filter((item): item is CustomThemeProfile => item !== null)
      : [];

    const activeThemeId =
      typeof parsed.activeThemeId === 'string' && parsed.activeThemeId.trim()
        ? parsed.activeThemeId
        : DEFAULT_THEME_PROFILE.id;

    return {
      mode,
      customVariant,
      accentId,
      customAccentHex,
      accentOverrideEnabled:
        typeof parsed.accentOverrideEnabled === 'boolean'
          ? parsed.accentOverrideEnabled
          : true,
      activeThemeId,
      customThemes,
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

function applyAccentToProfile(
  profile: CustomThemeProfile,
  accentId: AccentPresetId,
  customAccentHex: string,
): CustomThemeProfile {
  const preset = ACCENT_PRESETS.find(a => a.id === accentId);
  const lightPrimary =
    accentId === 'custom'
      ? normalizeHexColor(customAccentHex)
      : preset?.light ?? profile.light.primary;
  const darkPrimary =
    accentId === 'custom'
      ? normalizeHexColor(customAccentHex)
      : preset?.dark ?? profile.dark.primary;

  const lightChart = [...profile.light.chartPalette];
  lightChart[0] = lightPrimary;
  const darkChart = [...profile.dark.chartPalette];
  darkChart[0] = darkPrimary;

  return {
    ...profile,
    light: {
      ...profile.light,
      primary: lightPrimary,
      buttonPrimaryBg: lightPrimary,
      navActiveTint: lightPrimary,
      chartPalette: lightChart,
    },
    dark: {
      ...profile.dark,
      primary: darkPrimary,
      buttonPrimaryBg: darkPrimary,
      navActiveTint: darkPrimary,
      chartPalette: darkChart,
    },
  };
}

export function resolveProfilePalette(
  profile: CustomThemeProfile,
  isDark: boolean,
): ThemeColors {
  return resolveThemeColorsFromTokenSet(
    isDark ? profile.dark : profile.light,
    isDark,
  );
}

export type ThemeContextValue = {
  mode: ThemeMode;
  customVariant: CustomThemeVariant;
  accentId: AccentPresetId;
  customAccentHex: string;
  isDark: boolean;
  systemScheme: 'light' | 'dark';
  isReady: boolean;
  activeThemeId: string;
  activeProfile: CustomThemeProfile;
  savedThemes: CustomThemeProfile[];
  colors: ThemeColors;
  typography: TypographyTokens;
  spacing: SpacingTokens;
  radius: RadiusTokens;
  styleTokens: DesignStyleTokens;
  buttonStyle: ButtonVisualStyle;
  motion: MotionTokens;
  elevation: (level: ElevationLevel) => ViewStyle;
  getScreenBackground: (screenId?: CustomizableScreenId) => BackgroundSpec;
  setMode: (mode: ThemeMode) => void;
  setCustomVariant: (variant: CustomThemeVariant) => void;
  setAccentId: (accentId: AccentPresetId) => void;
  setCustomAccentHex: (hex: string) => void;
  selectThemeProfile: (id: string) => void;
  applyThemeProfile: (
    profile: CustomThemeProfile,
    nextMode?: ThemeMode,
    nextVariant?: CustomThemeVariant,
  ) => void;
  saveNewThemeProfile: (
    name: string,
    profile: CustomThemeProfile,
  ) => CustomThemeProfile;
  duplicateThemeProfile: (id: string) => CustomThemeProfile | null;
  deleteThemeProfile: (id: string) => void;
  resetTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const hookScheme = useColorScheme();
  const [liveSystemScheme, setLiveSystemScheme] = useState<'light' | 'dark'>(
    hookScheme === 'dark' ? 'dark' : 'light',
  );
  const [state, setState] = useState<PersistedStudioState>(
    DEFAULT_PERSISTED_STATE,
  );
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setLiveSystemScheme(hookScheme === 'dark' ? 'dark' : 'light');
  }, [hookScheme]);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setLiveSystemScheme(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      storageDriver.getItem(STUDIO_STORAGE_KEY),
      storageDriver.getItem(LEGACY_THEME_STORAGE_KEY),
    ])
      .then(([studioRaw, legacyRaw]) => {
        if (!active) return;
        if (studioRaw) {
          setState(parseStudioState(studioRaw));
        } else if (legacyRaw) {
          const migrated = parseStudioState(legacyRaw);
          setState(migrated);
        }
        setIsReady(true);
      })
      .catch(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((next: PersistedStudioState): void => {
    storageDriver
      .setItem(STUDIO_STORAGE_KEY, JSON.stringify(next))
      .catch(() => undefined);
  }, []);

  const savedThemes = useMemo<CustomThemeProfile[]>(
    () => [...PRESET_THEMES, ...state.customThemes],
    [state.customThemes],
  );

  const activeProfile = useMemo<CustomThemeProfile>(() => {
    const found =
      savedThemes.find(t => t.id === state.activeThemeId) ??
      DEFAULT_THEME_PROFILE;
    return state.accentOverrideEnabled
      ? applyAccentToProfile(found, state.accentId, state.customAccentHex)
      : found;
  }, [
    savedThemes,
    state.activeThemeId,
    state.accentOverrideEnabled,
    state.accentId,
    state.customAccentHex,
  ]);

  const setMode = useCallback(
    (mode: ThemeMode): void => {
      setState(prev => {
        const next = { ...prev, mode };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const setCustomVariant = useCallback(
    (customVariant: CustomThemeVariant): void => {
      setState(prev => {
        const next = { ...prev, customVariant };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const setAccentId = useCallback(
    (accentId: AccentPresetId): void => {
      setState(prev => {
        const next = { ...prev, accentId, accentOverrideEnabled: true };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const setCustomAccentHex = useCallback(
    (hex: string): void => {
      const normalized = normalizeHexColor(hex);
      setState(prev => {
        const next: PersistedStudioState = {
          ...prev,
          accentId: 'custom',
          customAccentHex: normalized,
          accentOverrideEnabled: true,
        };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const selectThemeProfile = useCallback(
    (id: string): void => {
      setState(prev => {
        const target = [...PRESET_THEMES, ...prev.customThemes].find(
          t => t.id === id,
        );
        if (!target) return prev;
        const next: PersistedStudioState = {
          ...prev,
          activeThemeId: target.id,
          accentOverrideEnabled: false,
          mode: target.isPreset ? prev.mode : 'custom',
        };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const applyThemeProfile = useCallback(
    (
      profile: CustomThemeProfile,
      nextMode?: ThemeMode,
      nextVariant?: CustomThemeVariant,
    ): void => {
      setState(prev => {
        const stamp = new Date().toISOString();
        const isExistingCustom = prev.customThemes.some(
          t => t.id === profile.id,
        );
        let nextCustomThemes = prev.customThemes;
        let resolvedId = profile.id;

        if (profile.isPreset) {
          // Editing a preset creates/updates a custom profile automatically so presets stay pristine.
          const customId = `${profile.id}-custom`;
          const customCopy: CustomThemeProfile = {
            ...profile,
            id: customId,
            name: profile.name.endsWith('Custom')
              ? profile.name
              : `${profile.name} Custom`,
            isPreset: false,
            updatedAtUtc: stamp,
          };
          const idx = prev.customThemes.findIndex(t => t.id === customId);
          nextCustomThemes =
            idx >= 0
              ? prev.customThemes.map((t, i) => (i === idx ? customCopy : t))
              : [...prev.customThemes, customCopy];
          resolvedId = customId;
        } else {
          const updated: CustomThemeProfile = {
            ...profile,
            isPreset: false,
            updatedAtUtc: stamp,
          };
          nextCustomThemes = isExistingCustom
            ? prev.customThemes.map(t => (t.id === profile.id ? updated : t))
            : [...prev.customThemes, updated];
        }

        const next: PersistedStudioState = {
          ...prev,
          mode: nextMode ?? 'custom',
          customVariant: nextVariant ?? prev.customVariant,
          accentOverrideEnabled: false,
          activeThemeId: resolvedId,
          customThemes: nextCustomThemes,
        };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const saveNewThemeProfile = useCallback(
    (name: string, profile: CustomThemeProfile): CustomThemeProfile => {
      const cleanName = name.trim() || 'Custom Theme';
      const created: CustomThemeProfile = {
        ...profile,
        id: `theme_${Date.now().toString(36)}`,
        name: cleanName,
        isPreset: false,
        updatedAtUtc: new Date().toISOString(),
      };
      setState(prev => {
        const next: PersistedStudioState = {
          ...prev,
          mode: 'custom',
          activeThemeId: created.id,
          customThemes: [...prev.customThemes, created],
        };
        persist(next);
        return next;
      });
      return created;
    },
    [persist],
  );

  const duplicateThemeProfile = useCallback(
    (id: string): CustomThemeProfile | null => {
      const source = savedThemes.find(t => t.id === id);
      if (!source) return null;
      return saveNewThemeProfile(`${source.name} Copy`, source);
    },
    [saveNewThemeProfile, savedThemes],
  );

  const deleteThemeProfile = useCallback(
    (id: string): void => {
      setState(prev => {
        const remaining = prev.customThemes.filter(t => t.id !== id);
        const nextActiveId =
          prev.activeThemeId === id
            ? DEFAULT_THEME_PROFILE.id
            : prev.activeThemeId;
        const nextMode =
          prev.activeThemeId === id && prev.mode === 'custom'
            ? 'system'
            : prev.mode;
        const next: PersistedStudioState = {
          ...prev,
          mode: nextMode,
          activeThemeId: nextActiveId,
          customThemes: remaining,
        };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const resetTheme = useCallback((): void => {
    setState(DEFAULT_PERSISTED_STATE);
    persist(DEFAULT_PERSISTED_STATE);
  }, [persist]);

  const isDark = useMemo(() => {
    if (state.mode === 'dark') return true;
    if (state.mode === 'light') return false;
    if (state.mode === 'custom') {
      if (state.customVariant === 'dark') return true;
      if (state.customVariant === 'light') return false;
    }
    return liveSystemScheme === 'dark';
  }, [liveSystemScheme, state.customVariant, state.mode]);

  const palette = useMemo(
    () => resolveProfilePalette(activeProfile, isDark),
    [activeProfile, isDark],
  );

  const resolvedTypography = useMemo(
    () =>
      createTypographyTokens(
        activeProfile.style.fontScale,
        activeProfile.style.fontWeightMode,
      ),
    [activeProfile.style.fontScale, activeProfile.style.fontWeightMode],
  );

  const resolvedSpacing = useMemo(
    () => createSpacingTokens(activeProfile.style.density),
    [activeProfile.style.density],
  );

  const resolvedRadius = useMemo(
    () => createRadiusTokens(activeProfile.style.cornerStyle),
    [activeProfile.style.cornerStyle],
  );

  const motion = useMemo(
    () => createMotionTokens(activeProfile.style.animationStyle),
    [activeProfile.style.animationStyle],
  );

  const elevation = useCallback(
    (level: ElevationLevel): ViewStyle =>
      getElevationStyle(
        level,
        palette.cardShadow,
        isDark,
        activeProfile.style.shadowDepth,
      ),
    [activeProfile.style.shadowDepth, isDark, palette.cardShadow],
  );

  const getScreenBackground = useCallback(
    (screenId?: CustomizableScreenId): BackgroundSpec => {
      if (screenId && activeProfile.screenBackgrounds[screenId]) {
        return activeProfile.screenBackgrounds[screenId]!;
      }
      return palette.backgroundSpec;
    },
    [activeProfile.screenBackgrounds, palette.backgroundSpec],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode: state.mode,
      customVariant: state.customVariant,
      accentId: state.accentId,
      customAccentHex: state.customAccentHex,
      isDark,
      systemScheme: liveSystemScheme,
      isReady,
      activeThemeId: activeProfile.id,
      activeProfile,
      savedThemes,
      colors: palette,
      typography: resolvedTypography,
      spacing: resolvedSpacing,
      radius: resolvedRadius,
      styleTokens: activeProfile.style,
      buttonStyle: activeProfile.style.buttonStyle,
      motion,
      elevation,
      getScreenBackground,
      setMode,
      setCustomVariant,
      setAccentId,
      setCustomAccentHex,
      selectThemeProfile,
      applyThemeProfile,
      saveNewThemeProfile,
      duplicateThemeProfile,
      deleteThemeProfile,
      resetTheme,
    }),
    [
      state.mode,
      state.customVariant,
      state.accentId,
      state.customAccentHex,
      isDark,
      liveSystemScheme,
      isReady,
      activeProfile,
      savedThemes,
      palette,
      resolvedTypography,
      resolvedSpacing,
      resolvedRadius,
      motion,
      elevation,
      getScreenBackground,
      setMode,
      setCustomVariant,
      setAccentId,
      setCustomAccentHex,
      selectThemeProfile,
      applyThemeProfile,
      saveNewThemeProfile,
      duplicateThemeProfile,
      deleteThemeProfile,
      resetTheme,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
}
