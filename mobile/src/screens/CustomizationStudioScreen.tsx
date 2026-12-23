import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BackgroundSurface } from '../components/common/BackgroundSurface';
import { BackgroundCustomizer } from '../components/customization/BackgroundCustomizer';
import { ColorPickerControl } from '../components/customization/ColorPickerControl';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useToast } from '../context/ToastContext';
import { DEFAULT_THEME_PROFILE } from '../theme/presets';
import { createRadiusTokens, createSpacingTokens } from '../theme/spacing';
import { resolveProfilePalette, useTheme } from '../theme/ThemeContext';
import type {
  AnimationStyle,
  BackgroundSpec,
  ButtonVisualStyle,
  ColorTokenSet,
  CornerStyle,
  CustomizableScreenId,
  CustomThemeProfile,
  DensityStyle,
  FontScaleStyle,
  FontWeightMode,
  ShadowDepthMode,
} from '../theme/themeTypes';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'CustomizationStudio'>;

type StudioTab = 'themes' | 'background' | 'colors' | 'style';
type PreviewTab = 'dashboard' | 'controls' | 'navigation' | 'chart';

type ColorRoleOption = {
  key: keyof Omit<ColorTokenSet, 'background' | 'chartPalette'>;
  label: string;
  group: string;
};

const COLOR_ROLE_OPTIONS: ReadonlyArray<ColorRoleOption> = [
  { key: 'primary', label: 'Primary Action', group: 'Actions' },
  { key: 'secondary', label: 'Secondary Action', group: 'Actions' },
  { key: 'tertiary', label: 'Tertiary Accent', group: 'Actions' },
  { key: 'surface', label: 'Card Surface', group: 'Surfaces' },
  { key: 'surfaceElevated', label: 'Elevated Surface', group: 'Surfaces' },
  { key: 'surfaceMuted', label: 'Muted Surface', group: 'Surfaces' },
  { key: 'cardBorder', label: 'Card Border', group: 'Surfaces' },
  { key: 'textPrimary', label: 'Primary Text', group: 'Typography' },
  { key: 'textSecondary', label: 'Secondary Text', group: 'Typography' },
  { key: 'textMuted', label: 'Muted Text', group: 'Typography' },
  { key: 'buttonPrimaryBg', label: 'Primary Button', group: 'Buttons' },
  { key: 'buttonSecondaryBg', label: 'Secondary Button', group: 'Buttons' },
  { key: 'navBackground', label: 'Nav Dock Bg', group: 'Navigation' },
  { key: 'navBorder', label: 'Nav Dock Border', group: 'Navigation' },
  { key: 'navActiveTint', label: 'Nav Active Tint', group: 'Navigation' },
  { key: 'headerBackground', label: 'Top Bar Bg', group: 'Navigation' },
  { key: 'headerText', label: 'Top Bar Text', group: 'Navigation' },
  { key: 'inputBackground', label: 'Input Field Bg', group: 'Forms' },
  { key: 'inputBorder', label: 'Input Border', group: 'Forms' },
  { key: 'iconColor', label: 'Icons Color', group: 'Accents' },
  { key: 'dividerColor', label: 'Divider Line', group: 'Accents' },
  { key: 'shadowColor', label: 'Shadow Tint', group: 'Accents' },
  { key: 'incomeColor', label: 'Positive / Income', group: 'Semantic' },
  { key: 'warningColor', label: 'Warning Alert', group: 'Semantic' },
  { key: 'dangerColor', label: 'Error / Danger', group: 'Semantic' },
  { key: 'infoColor', label: 'Info Accent', group: 'Semantic' },
];

export function CustomizationStudioScreen({
  navigation,
}: Props): React.JSX.Element {
  const {
    activeProfile,
    savedThemes,
    isDark: appIsDark,
    colors,
    radius,
    spacing,
    typography,
    applyThemeProfile,
    saveNewThemeProfile,
    duplicateThemeProfile,
    deleteThemeProfile,
    selectThemeProfile,
    resetTheme,
  } = useTheme();
  const { showToast } = useToast();

  // Draft sandbox keeps user experimentation isolated until Apply is pressed.
  const [draft, setDraft] = useState<CustomThemeProfile>(
    () => JSON.parse(JSON.stringify(activeProfile)) as CustomThemeProfile,
  );
  const [previewDark, setPreviewDark] = useState(appIsDark);
  const [studioTab, setStudioTab] = useState<StudioTab>('themes');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('dashboard');
  const [selectedColorRole, setSelectedColorRole] = useState<
    ColorRoleOption['key'] | 'appAccentAll'
  >('appAccentAll');
  const [selectedChartSlot, setSelectedChartSlot] = useState(0);
  const [editingChart, setEditingChart] = useState(false);
  const [newThemeName, setNewThemeName] = useState('');

  const previewPalette = useMemo(
    () => resolveProfilePalette(draft, previewDark),
    [draft, previewDark],
  );
  const previewRadius = useMemo(
    () => createRadiusTokens(draft.style.cornerStyle),
    [draft.style.cornerStyle],
  );
  const previewSpacing = useMemo(
    () => createSpacingTokens(draft.style.density),
    [draft.style.density],
  );

  const activeVariantKey = previewDark ? 'dark' : 'light';
  const activeTokens = draft[activeVariantKey];

  const patchVariantTokens = (patch: Partial<ColorTokenSet>) => {
    setDraft(prev => ({
      ...prev,
      [activeVariantKey]: {
        ...prev[activeVariantKey],
        ...patch,
      },
    }));
  };

  const patchStyle = (patch: Partial<CustomThemeProfile['style']>) => {
    setDraft(prev => ({
      ...prev,
      style: { ...prev.style, ...patch },
    }));
  };

  const handleGlobalBgChange = (spec: BackgroundSpec) => {
    patchVariantTokens({ background: spec });
  };

  const handleScreenBgChange = (
    screenId: CustomizableScreenId,
    spec: BackgroundSpec | null,
  ) => {
    setDraft(prev => {
      const nextScreens = { ...prev.screenBackgrounds };
      if (spec === null) {
        delete nextScreens[screenId];
      } else {
        nextScreens[screenId] = spec;
      }
      return { ...prev, screenBackgrounds: nextScreens };
    });
  };

  const handleApplyDraft = () => {
    applyThemeProfile(draft, 'custom', previewDark ? 'dark' : 'light');
    showToast({
      message: 'Custom appearance applied across Avora.',
      kind: 'success',
    });
  };

  const handleDiscardDraft = () => {
    setDraft(JSON.parse(JSON.stringify(activeProfile)) as CustomThemeProfile);
    showToast({ message: 'Pending changes discarded.', kind: 'info' });
  };

  const handleSaveAsNew = () => {
    const created = saveNewThemeProfile(
      newThemeName.trim() || `${draft.name} Mix`,
      draft,
    );
    setDraft(JSON.parse(JSON.stringify(created)) as CustomThemeProfile);
    setNewThemeName('');
    showToast({
      message: `Saved theme "${created.name}".`,
      kind: 'success',
    });
  };

  const handleRestoreDefaults = () => {
    resetTheme();
    setDraft(
      JSON.parse(JSON.stringify(DEFAULT_THEME_PROFILE)) as CustomThemeProfile,
    );
    setPreviewDark(false);
    showToast({
      message: 'Restored default Pure White (#FFFFFF) appearance.',
      kind: 'success',
    });
  };

  const renderStylePills = <T extends string>(
    label: string,
    current: T,
    options: ReadonlyArray<{ id: T; label: string }>,
    onPick: (val: T) => void,
  ) => (
    <View style={{ marginBottom: spacing.md }}>
      <Text
        style={[
          typography.label,
          { color: colors.textMuted, marginBottom: spacing.xs + 2 },
        ]}
      >
        {label}
      </Text>
      <View style={styles.pillGrid}>
        {options.map(opt => {
          const active = current === opt.id;
          return (
            <Pressable
              key={opt.id}
              accessibilityRole="button"
              onPress={() => onPick(opt.id)}
              style={[
                styles.chip,
                {
                  borderRadius: radius.pill,
                  backgroundColor: active
                    ? colors.primary
                    : colors.surfaceMuted,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  {
                    color: active ? colors.onPrimary : colors.text,
                    fontWeight: '700',
                  },
                ]}
              >
                {opt.label.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScreenContainer screenId="settings" bottomPadding={32}>
      <AppHeader
        title="Customization Studio"
        subtitle="Live theme builder · Solid & gradient surfaces · Pure white default"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Live Preview Canvas */}
      <AppCard
        title="LIVE PREVIEW"
        subtitle={`Editing ${previewDark ? 'Dark' : 'Light'} variant · ${
          draft.name
        }`}
        elevated
        rightSlot={
          <View style={styles.variantToggleRow}>
            {(['light', 'dark'] as const).map(v => {
              const active = (v === 'dark') === previewDark;
              return (
                <Pressable
                  key={v}
                  accessibilityRole="button"
                  onPress={() => setPreviewDark(v === 'dark')}
                  style={[
                    styles.miniToggle,
                    {
                      borderRadius: radius.pill,
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceMuted,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <AppIcon
                    name={v === 'light' ? 'sun' : 'moon'}
                    size={12}
                    color={active ? colors.onPrimary : colors.text}
                  />
                </Pressable>
              );
            })}
          </View>
        }
      >
        <View style={[styles.previewTabsRow, { marginBottom: spacing.sm }]}>
          {(
            [
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'controls', label: 'Controls' },
              { id: 'navigation', label: 'Bars' },
              { id: 'chart', label: 'Charts' },
            ] as const
          ).map(item => {
            const active = previewTab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setPreviewTab(item.id)}
                style={[
                  styles.previewTabChip,
                  {
                    borderRadius: radius.pill,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.micro,
                    {
                      color: active ? colors.primary : colors.textMuted,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {item.label.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[
            styles.previewFrame,
            {
              borderRadius: previewRadius.lg,
              borderColor: previewPalette.border,
              padding: previewSpacing.md,
            },
          ]}
        >
          <BackgroundSurface
            spec={previewPalette.backgroundSpec}
            borderRadius={previewRadius.lg}
          />

          {previewTab === 'dashboard' ? (
            <View>
              <View
                style={[
                  styles.previewCard,
                  {
                    backgroundColor: previewPalette.surfaceElevated,
                    borderColor: previewPalette.border,
                    borderRadius: previewRadius.md,
                    padding: previewSpacing.md,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.micro,
                    { color: previewPalette.primary, fontWeight: '700' },
                  ]}
                >
                  MONTHLY OVERVIEW
                </Text>
                <Text
                  style={[
                    typography.amountCard,
                    { color: previewPalette.text, marginTop: 4 },
                  ]}
                >
                  ₹42,850.00
                </Text>
                <Text
                  style={[
                    typography.caption,
                    { color: previewPalette.textMuted, marginTop: 2 },
                  ]}
                >
                  Saved 24% more than last month
                </Text>
              </View>
              <View style={[styles.previewRow, { marginTop: spacing.sm }]}>
                <View
                  style={[
                    styles.previewBtn,
                    {
                      backgroundColor: previewPalette.buttonPrimaryBg,
                      borderRadius:
                        draft.style.buttonStyle === 'pill'
                          ? 999
                          : previewRadius.md,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.micro,
                      {
                        color: previewPalette.onButtonPrimary,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    PRIMARY
                  </Text>
                </View>
                <View
                  style={[
                    styles.previewBtn,
                    {
                      backgroundColor: previewPalette.buttonSecondaryBg,
                      borderColor: previewPalette.borderStrong,
                      borderWidth: 1,
                      borderRadius:
                        draft.style.buttonStyle === 'pill'
                          ? 999
                          : previewRadius.md,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.micro,
                      {
                        color: previewPalette.onButtonSecondary,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    SECONDARY
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {previewTab === 'controls' ? (
            <View style={{ gap: 10 }}>
              <View
                style={[
                  styles.previewInput,
                  {
                    backgroundColor: previewPalette.inputBackground,
                    borderColor: previewPalette.inputBorder,
                    borderRadius: previewRadius.md,
                  },
                ]}
              >
                <AppIcon
                  name="search"
                  size={14}
                  color={previewPalette.iconColor}
                />
                <Text
                  style={[
                    typography.caption,
                    { color: previewPalette.textMuted },
                  ]}
                >
                  Sample input field…
                </Text>
              </View>
              <View style={styles.previewRow}>
                <View
                  style={[
                    styles.previewBadge,
                    {
                      backgroundColor: previewPalette.secondarySoft,
                      borderRadius: previewRadius.pill,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.micro,
                      { color: previewPalette.secondary, fontWeight: '700' },
                    ]}
                  >
                    SECONDARY
                  </Text>
                </View>
                <View
                  style={[
                    styles.previewBadge,
                    {
                      backgroundColor: previewPalette.tertiarySoft,
                      borderRadius: previewRadius.pill,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.micro,
                      { color: previewPalette.tertiary, fontWeight: '700' },
                    ]}
                  >
                    TERTIARY
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {previewTab === 'navigation' ? (
            <View style={{ gap: 12 }}>
              <View
                style={[
                  styles.previewTopBar,
                  {
                    backgroundColor: previewPalette.headerBackground,
                    borderColor: previewPalette.border,
                    borderRadius: previewRadius.md,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: previewPalette.headerText },
                  ]}
                >
                  Avora Workspace
                </Text>
                <AppIcon
                  name="settings"
                  size={15}
                  color={previewPalette.iconColor}
                />
              </View>
              <View
                style={[
                  styles.previewNavDock,
                  {
                    backgroundColor: previewPalette.navBackground,
                    borderColor: previewPalette.navBorder,
                    borderRadius: previewRadius.pill,
                  },
                ]}
              >
                {(['HOME', 'LOG', 'CHARTS', 'LIMITS'] as const).map(
                  (lbl, i) => (
                    <Text
                      key={lbl}
                      style={[
                        typography.micro,
                        {
                          color:
                            i === 0
                              ? previewPalette.navActiveTint
                              : previewPalette.textMuted,
                          fontWeight: i === 0 ? '700' : '500',
                        },
                      ]}
                    >
                      {lbl}
                    </Text>
                  ),
                )}
              </View>
            </View>
          ) : null}

          {previewTab === 'chart' ? (
            <View style={styles.previewChartRow}>
              {[68, 92, 46, 80, 56].map((h, i) => (
                <View key={i} style={styles.previewBarCol}>
                  <View
                    style={[
                      styles.previewBar,
                      {
                        height: h * 0.72,
                        backgroundColor:
                          previewPalette.chartPalette[
                            i % previewPalette.chartPalette.length
                          ],
                        borderRadius: previewRadius.sm,
                      },
                    ]}
                  />
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Apply / Discard Actions */}
        <View style={[styles.actionBar, { marginTop: spacing.md }]}>
          <View style={{ flex: 1 }}>
            <AppButton
              title="Discard"
              variant="secondary"
              size="sm"
              onPress={handleDiscardDraft}
              fullWidth
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppButton
              title="Apply Theme"
              icon="check"
              size="sm"
              onPress={handleApplyDraft}
              fullWidth
            />
          </View>
        </View>
      </AppCard>

      {/* Studio Section Tabs */}
      <View style={[styles.studioTabsRow, { marginBottom: spacing.md }]}>
        {(
          [
            { id: 'themes', label: 'Themes' },
            { id: 'background', label: 'Background' },
            { id: 'colors', label: 'Colors' },
            { id: 'style', label: 'Shape & Type' },
          ] as const
        ).map(tab => {
          const active = studioTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="button"
              onPress={() => setStudioTab(tab.id)}
              style={[
                styles.studioTab,
                {
                  borderRadius: radius.pill,
                  backgroundColor: active
                    ? colors.primary
                    : colors.surfaceMuted,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.micro,
                  {
                    color: active ? colors.onPrimary : colors.text,
                    fontWeight: '700',
                  },
                ]}
              >
                {tab.label.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {studioTab === 'themes' ? (
        <AppCard
          title="SAVED & PRESET THEMES"
          subtitle="Select, save, duplicate, or restore default Pure White"
          elevated
        >
          <View style={styles.themeList}>
            {savedThemes.map(item => {
              const isSelected = draft.id === item.id;
              return (
                <View
                  key={item.id}
                  style={[
                    styles.themeRow,
                    {
                      backgroundColor: isSelected
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                      borderColor: isSelected ? colors.primary : colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Pressable
                    style={styles.themeInfo}
                    onPress={() => {
                      setDraft(
                        JSON.parse(JSON.stringify(item)) as CustomThemeProfile,
                      );
                      selectThemeProfile(item.id);
                    }}
                  >
                    <View style={styles.themeDots}>
                      <View
                        style={[
                          styles.swatchDot,
                          {
                            backgroundColor: item.light.background.solidColor,
                            borderColor: colors.borderStrong,
                          },
                        ]}
                      />
                      <View
                        style={[
                          styles.swatchDot,
                          {
                            backgroundColor: item.light.primary,
                            borderColor: colors.borderStrong,
                          },
                        ]}
                      />
                      <View
                        style={[
                          styles.swatchDot,
                          {
                            backgroundColor: item.dark.primary,
                            borderColor: colors.borderStrong,
                          },
                        ]}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[typography.bodyStrong, { color: colors.text }]}
                      >
                        {item.name}
                      </Text>
                      <Text
                        style={[typography.micro, { color: colors.textMuted }]}
                      >
                        {item.isPreset ? 'PRESET' : 'CUSTOM THEME'}
                      </Text>
                    </View>
                  </Pressable>

                  <View style={styles.themeActions}>
                    <Pressable
                      accessibilityLabel={`Duplicate ${item.name}`}
                      onPress={() => {
                        const copy = duplicateThemeProfile(item.id);
                        if (copy) {
                          setDraft(
                            JSON.parse(
                              JSON.stringify(copy),
                            ) as CustomThemeProfile,
                          );
                          showToast({
                            message: `Duplicated as "${copy.name}".`,
                            kind: 'success',
                          });
                        }
                      }}
                      style={styles.iconAction}
                    >
                      <AppIcon name="copy" size={15} color={colors.text} />
                    </Pressable>
                    {!item.isPreset ? (
                      <Pressable
                        accessibilityLabel={`Delete ${item.name}`}
                        onPress={() => {
                          deleteThemeProfile(item.id);
                          showToast({
                            message: `Deleted "${item.name}".`,
                            kind: 'info',
                          });
                        }}
                        style={styles.iconAction}
                      >
                        <AppIcon name="trash" size={15} color={colors.danger} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          <View
            style={[
              styles.saveRow,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.inputBorder,
                borderRadius: radius.md,
                marginTop: spacing.md,
                marginBottom: spacing.sm,
              },
            ]}
          >
            <TextInput
              value={newThemeName}
              onChangeText={setNewThemeName}
              placeholder="New theme name…"
              placeholderTextColor={colors.textMuted}
              style={[
                typography.body,
                { flex: 1, color: colors.text, paddingVertical: 8 },
              ]}
            />
            <AppButton
              title="Save As New"
              size="sm"
              onPress={handleSaveAsNew}
            />
          </View>

          <AppButton
            title="Restore Pure White Default"
            variant="secondary"
            size="sm"
            onPress={handleRestoreDefaults}
            fullWidth
          />
        </AppCard>
      ) : null}

      {studioTab === 'background' ? (
        <AppCard
          title="BACKGROUND ENGINE"
          subtitle={`Customize ${
            previewDark ? 'Dark' : 'Light'
          } solid & gradient backgrounds`}
          elevated
        >
          <BackgroundCustomizer
            globalBackground={activeTokens.background}
            screenBackgrounds={draft.screenBackgrounds}
            onChangeGlobal={handleGlobalBgChange}
            onChangeScreen={handleScreenBgChange}
          />
        </AppCard>
      ) : null}

      {studioTab === 'colors' ? (
        <AppCard
          title="INDEPENDENT COLOR TOKENS"
          subtitle={`Editing ${previewDark ? 'Dark' : 'Light'} variant roles`}
          elevated
        >
          <View style={[styles.pillGrid, { marginBottom: spacing.md }]}>
            <Pressable
              onPress={() => {
                setEditingChart(false);
                setSelectedColorRole('appAccentAll');
              }}
              style={[
                styles.roleChip,
                {
                  borderRadius: radius.pill,
                  backgroundColor:
                    !editingChart && selectedColorRole === 'appAccentAll'
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                  borderColor:
                    !editingChart && selectedColorRole === 'appAccentAll'
                      ? colors.primary
                      : colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.roleDot,
                  {
                    backgroundColor: activeTokens.primary,
                    borderColor: colors.borderStrong,
                  },
                ]}
              />
              <Text
                style={[
                  typography.micro,
                  {
                    color:
                      !editingChart && selectedColorRole === 'appAccentAll'
                        ? colors.primary
                        : colors.text,
                    fontWeight: '700',
                  },
                ]}
              >
                App Accent (All)
              </Text>
            </Pressable>
            {COLOR_ROLE_OPTIONS.map(opt => {
              const active = !editingChart && selectedColorRole === opt.key;
              const currentHex = activeTokens[opt.key];
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    setEditingChart(false);
                    setSelectedColorRole(opt.key);
                  }}
                  style={[
                    styles.roleChip,
                    {
                      borderRadius: radius.pill,
                      backgroundColor: active
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.roleDot,
                      {
                        backgroundColor: currentHex,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      typography.micro,
                      {
                        color: active ? colors.primary : colors.text,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
            {[0, 1, 2, 3].map(slot => {
              const active = editingChart && selectedChartSlot === slot;
              const currentHex =
                activeTokens.chartPalette[slot] ?? activeTokens.primary;
              return (
                <Pressable
                  key={`chart_${slot}`}
                  onPress={() => {
                    setEditingChart(true);
                    setSelectedChartSlot(slot);
                  }}
                  style={[
                    styles.roleChip,
                    {
                      borderRadius: radius.pill,
                      backgroundColor: active
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.roleDot,
                      {
                        backgroundColor: currentHex,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      typography.micro,
                      {
                        color: active ? colors.primary : colors.text,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {`Chart #${slot + 1}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ColorPickerControl
            label={
              editingChart
                ? `CHART SERIES #${selectedChartSlot + 1}`
                : selectedColorRole === 'appAccentAll'
                ? 'YOUR APP ACCENT COLOR (PRIMARY, BUTTONS, NAV & CHART #1)'
                : COLOR_ROLE_OPTIONS.find(o => o.key === selectedColorRole)
                    ?.label ?? 'COLOR'
            }
            value={
              editingChart
                ? activeTokens.chartPalette[selectedChartSlot] ??
                  activeTokens.primary
                : selectedColorRole === 'appAccentAll'
                ? activeTokens.primary
                : activeTokens[selectedColorRole]
            }
            onChange={hex => {
              if (editingChart) {
                const nextPalette = [...activeTokens.chartPalette];
                nextPalette[selectedChartSlot] = hex;
                patchVariantTokens({ chartPalette: nextPalette });
              } else if (selectedColorRole === 'appAccentAll') {
                const nextPalette = [...activeTokens.chartPalette];
                nextPalette[0] = hex;
                patchVariantTokens({
                  primary: hex,
                  buttonPrimaryBg: hex,
                  navActiveTint: hex,
                  chartPalette: nextPalette,
                });
              } else {
                patchVariantTokens({ [selectedColorRole]: hex });
              }
            }}
          />
        </AppCard>
      ) : null}

      {studioTab === 'style' ? (
        <AppCard
          title="TYPOGRAPHY, SHAPE & MOTION"
          subtitle="Fine-tune corner geometry, density, shadows & animations"
          elevated
        >
          {renderStylePills<CornerStyle>(
            'CORNER RADIUS',
            draft.style.cornerStyle,
            [
              { id: 'sharp', label: 'Sharp' },
              { id: 'rounded', label: 'Rounded' },
              { id: 'soft', label: 'Soft' },
              { id: 'pill', label: 'Pill' },
            ],
            cornerStyle => patchStyle({ cornerStyle }),
          )}

          {renderStylePills<ButtonVisualStyle>(
            'BUTTON STYLE',
            draft.style.buttonStyle,
            [
              { id: 'pill', label: 'Pill' },
              { id: 'filled', label: 'Filled' },
              { id: 'outlined', label: 'Outlined' },
              { id: 'soft', label: 'Soft' },
            ],
            buttonStyle => patchStyle({ buttonStyle }),
          )}

          {renderStylePills<DensityStyle>(
            'SPACING DENSITY',
            draft.style.density,
            [
              { id: 'compact', label: 'Compact' },
              { id: 'balanced', label: 'Balanced' },
              { id: 'spacious', label: 'Spacious' },
            ],
            density => patchStyle({ density }),
          )}

          {renderStylePills<FontScaleStyle>(
            'FONT SIZE',
            draft.style.fontScale,
            [
              { id: 'compact', label: 'Compact' },
              { id: 'standard', label: 'Standard' },
              { id: 'comfortable', label: 'Large' },
              { id: 'large', label: 'XL' },
            ],
            fontScale => patchStyle({ fontScale }),
          )}

          {renderStylePills<FontWeightMode>(
            'FONT WEIGHT',
            draft.style.fontWeightMode,
            [
              { id: 'regular', label: 'Light' },
              { id: 'medium', label: 'Medium' },
              { id: 'bold', label: 'Bold' },
            ],
            fontWeightMode => patchStyle({ fontWeightMode }),
          )}

          {renderStylePills<ShadowDepthMode>(
            'SHADOW DEPTH',
            draft.style.shadowDepth,
            [
              { id: 'flat', label: 'Flat' },
              { id: 'subtle', label: 'Subtle' },
              { id: 'elevated', label: 'Elevated' },
              { id: 'intense', label: 'Intense' },
            ],
            shadowDepth => patchStyle({ shadowDepth }),
          )}

          {renderStylePills<AnimationStyle>(
            'ANIMATION STYLE',
            draft.style.animationStyle,
            [
              { id: 'snappy', label: 'Snappy' },
              { id: 'fluid', label: 'Fluid' },
              { id: 'gentle', label: 'Gentle' },
              { id: 'reduced', label: 'Reduced' },
            ],
            animationStyle => patchStyle({ animationStyle }),
          )}
        </AppCard>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  variantToggleRow: { flexDirection: 'row', gap: 6 },
  miniToggle: {
    width: 30,
    height: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  previewTabChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  previewFrame: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    minHeight: 132,
    justifyContent: 'center',
  },
  previewCard: { borderWidth: 1 },
  previewRow: { flexDirection: 'row', gap: 8 },
  previewBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
  },
  previewBadge: { paddingHorizontal: 12, paddingVertical: 5 },
  previewTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  previewNavDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    paddingVertical: 10,
  },
  previewChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 82,
    paddingHorizontal: 12,
  },
  previewBarCol: { alignItems: 'center', width: 28 },
  previewBar: { width: 20 },
  actionBar: { flexDirection: 'row', gap: 10 },
  studioTabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  studioTab: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  themeList: { gap: 8 },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  themeInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  themeDots: { flexDirection: 'row', gap: 4 },
  swatchDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  themeActions: { flexDirection: 'row', gap: 10 },
  iconAction: { padding: 4 },
  saveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 6,
    gap: 8,
  },
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  roleDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
});
