import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { useColorScheme, type ViewStyle } from 'react-native';
import { storageDriver } from '../storage/storageDriver';
import {
  createThemePalette,
  DEFAULT_CUSTOM_ACCENT,
  normalizeHexColor,
  type AccentPresetId,
  type ThemeColors,
  type ThemeMode,
} from './colors';
import {
  getElevationStyle,
  radius,
  spacing,
  type ElevationLevel,
} from './spacing';
import { typography } from './typography';

const THEME_STORAGE_KEY = 'trackify.theme.v2';

type PersistedTheme = {
  mode: ThemeMode;
  accentId: AccentPresetId;
  customAccentHex: string;
};

const DEFAULT_PERSISTED_THEME: PersistedTheme = {
  mode: 'system',
  accentId: 'crimson',
  customAccentHex: DEFAULT_CUSTOM_ACCENT,
};

export type ThemeContextValue = {
  mode: ThemeMode;
  accentId: AccentPresetId;
  customAccentHex: string;
  isDark: boolean;
  isReady: boolean;
  colors: ThemeColors;
  typography: typeof typography;
  spacing: typeof spacing;
  radius: typeof radius;
  elevation: (level: ElevationLevel) => ViewStyle;
  setMode: (mode: ThemeMode) => void;
  setAccentId: (accentId: AccentPresetId) => void;
  setCustomAccentHex: (hex: string) => void;
  resetTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function parsePersistedTheme(raw: string | null): PersistedTheme {
  if (!raw) {
    return DEFAULT_PERSISTED_THEME;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedTheme>;
    const mode: ThemeMode =
      parsed.mode === 'light' ||
      parsed.mode === 'dark' ||
      parsed.mode === 'system'
        ? parsed.mode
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
    return { mode, accentId, customAccentHex };
  } catch {
    return DEFAULT_PERSISTED_THEME;
  }
}

export function ThemeProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const systemScheme = useColorScheme();
  const [settings, setSettings] = useState<PersistedTheme>(
    DEFAULT_PERSISTED_THEME,
  );
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    storageDriver
      .getItem(THEME_STORAGE_KEY)
      .then(raw => {
        if (!active) return;
        setSettings(parsePersistedTheme(raw));
        setIsReady(true);
      })
      .catch(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((next: PersistedTheme): void => {
    storageDriver
      .setItem(THEME_STORAGE_KEY, JSON.stringify(next))
      .catch(() => undefined);
  }, []);

  const setMode = useCallback(
    (mode: ThemeMode): void => {
      setSettings(prev => {
        const next = { ...prev, mode };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const setAccentId = useCallback(
    (accentId: AccentPresetId): void => {
      setSettings(prev => {
        const next = { ...prev, accentId };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const setCustomAccentHex = useCallback(
    (hex: string): void => {
      const normalized = normalizeHexColor(hex);
      setSettings(prev => {
        const next: PersistedTheme = {
          ...prev,
          accentId: 'custom',
          customAccentHex: normalized,
        };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const resetTheme = useCallback((): void => {
    setSettings(DEFAULT_PERSISTED_THEME);
    persist(DEFAULT_PERSISTED_THEME);
  }, [persist]);

  const isDark =
    settings.mode === 'dark' ||
    (settings.mode === 'system' && systemScheme === 'dark');

  const palette = useMemo(
    () =>
      createThemePalette(isDark, settings.accentId, settings.customAccentHex),
    [isDark, settings.accentId, settings.customAccentHex],
  );

  const elevation = useCallback(
    (level: ElevationLevel): ViewStyle =>
      getElevationStyle(level, palette.cardShadow, isDark),
    [palette.cardShadow, isDark],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode: settings.mode,
      accentId: settings.accentId,
      customAccentHex: settings.customAccentHex,
      isDark,
      isReady,
      colors: palette,
      typography,
      spacing,
      radius,
      elevation,
      setMode,
      setAccentId,
      setCustomAccentHex,
      resetTheme,
    }),
    [
      settings,
      isDark,
      isReady,
      palette,
      elevation,
      setMode,
      setAccentId,
      setCustomAccentHex,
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
