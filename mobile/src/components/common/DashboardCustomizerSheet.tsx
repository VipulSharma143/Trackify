import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { DEFAULT_DASHBOARD_WIDGETS } from '../../storage/seedDefaults';
import { useTheme } from '../../theme/ThemeContext';
import type {
  DashboardWidgetConfig,
  DashboardWidgetId,
  WidgetAppearance,
  WidgetLayoutStyle,
  WidgetSize,
} from '../../types/life.types';
import {
  normalizeDashboardWidgets,
  WIDGET_REGISTRY,
} from '../../widgets/widgetRegistry';
import { AppButton } from './AppButton';
import { AppIcon } from './AppIcon';
import { BottomSheet } from './BottomSheet';
import { ColorPickerControl } from '../customization/ColorPickerControl';

type DashboardCustomizerSheetProps = {
  visible: boolean;
  widgets: DashboardWidgetConfig[];
  initialWidgetId?: DashboardWidgetId | null;
  onClose: () => void;
  onSave: (nextWidgets: DashboardWidgetConfig[]) => void;
};

const ROW_HEIGHT = 64;

export function DashboardCustomizerSheet({
  visible,
  widgets,
  initialWidgetId = null,
  onClose,
  onSave,
}: DashboardCustomizerSheetProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const [configuringId, setConfiguringId] = useState<DashboardWidgetId | null>(
    initialWidgetId,
  );
  useEffect(() => {
    if (visible) {
      setConfiguringId(initialWidgetId);
    }
  }, [initialWidgetId, visible]);
  const [colorTarget, setColorTarget] = useState<'bg' | 'grad' | 'accent'>(
    'bg',
  );
  const [draggingId, setDraggingId] = useState<DashboardWidgetId | null>(null);

  const sorted = useMemo(
    () => normalizeDashboardWidgets(widgets, DEFAULT_DASHBOARD_WIDGETS),
    [widgets],
  );
  const sortedRef = useRef(sorted);
  sortedRef.current = sorted;

  const activeWidgets = sorted.filter(w => w.visible);
  const hiddenWidgets = sorted.filter(w => !w.visible);

  const toggleWidget = (id: DashboardWidgetId) => {
    const next = sorted.map(w =>
      w.id === id ? { ...w, visible: !w.visible } : w,
    );
    onSave(next);
  };

  const moveWidgetById = (id: DashboardWidgetId, delta: -1 | 1) => {
    const list = [...sortedRef.current];
    const index = list.findIndex(w => w.id === id);
    const targetIdx = index + delta;
    if (index < 0 || targetIdx < 0 || targetIdx >= list.length) return;
    const [picked] = list.splice(index, 1);
    list.splice(targetIdx, 0, picked);
    onSave(list.map((w, idx) => ({ ...w, order: idx })));
  };

  const updateAppearance = (
    id: DashboardWidgetId,
    patch: Partial<WidgetAppearance>,
  ) => {
    const next = sorted.map(w =>
      w.id === id
        ? { ...w, appearance: { ...(w.appearance ?? {}), ...patch } }
        : w,
    );
    onSave(next);
  };

  const toggleElement = (id: DashboardWidgetId, elementId: string) => {
    const current =
      sorted.find(w => w.id === id)?.appearance?.hiddenElements ?? [];
    const nextHidden = current.includes(elementId)
      ? current.filter(e => e !== elementId)
      : [...current, elementId];
    updateAppearance(id, { hiddenElements: nextHidden });
  };

  const createDragResponder = (id: DashboardWidgetId) => {
    let accumulatedSteps = 0;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        accumulatedSteps = 0;
        setDraggingId(id);
      },
      onPanResponderMove: (_, gesture) => {
        const steps = Math.round(gesture.dy / ROW_HEIGHT);
        if (steps !== accumulatedSteps) {
          const delta = steps > accumulatedSteps ? 1 : -1;
          moveWidgetById(id, delta);
          accumulatedSteps = steps;
        }
      },
      onPanResponderRelease: () => setDraggingId(null),
      onPanResponderTerminate: () => setDraggingId(null),
    });
  };

  const activeConfigTarget = configuringId
    ? sorted.find(w => w.id === configuringId) ?? null
    : null;
  const activeDef = configuringId ? WIDGET_REGISTRY[configuringId] : null;

  return (
    <BottomSheet
      visible={visible}
      title={activeDef ? `Style: ${activeDef.label}` : 'Widget Studio & Layout'}
      subtitle={
        activeDef
          ? activeDef.description
          : 'Drag handles to reorder, resize, restyle, or add widgets'
      }
      onClose={() => {
        setConfiguringId(null);
        onClose();
      }}
    >
      {activeConfigTarget && activeDef ? (
        <View style={{ gap: 14 }}>
          {/* Size */}
          <View>
            <Text
              style={[
                typography.label,
                { color: colors.textMuted, marginBottom: spacing.xs + 2 },
              ]}
            >
              WIDGET SIZE
            </Text>
            <View style={styles.pillRow}>
              {activeDef.supportedSizes.map((sz: WidgetSize) => {
                const active =
                  (activeConfigTarget.appearance?.size ?? 'standard') === sz;
                return (
                  <Pressable
                    key={sz}
                    onPress={() =>
                      updateAppearance(activeConfigTarget.id, { size: sz })
                    }
                    style={[
                      styles.pill,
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
                      {sz.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Layout Style */}
          <View>
            <Text
              style={[
                typography.label,
                { color: colors.textMuted, marginBottom: spacing.xs + 2 },
              ]}
            >
              LAYOUT & DISPLAY STYLE
            </Text>
            <View style={styles.pillRow}>
              {activeDef.supportedLayouts.map((ly: WidgetLayoutStyle) => {
                const active =
                  (activeConfigTarget.appearance?.layout ?? 'card') === ly;
                return (
                  <Pressable
                    key={ly}
                    onPress={() =>
                      updateAppearance(activeConfigTarget.id, { layout: ly })
                    }
                    style={[
                      styles.pill,
                      {
                        borderRadius: radius.pill,
                        backgroundColor: active
                          ? colors.secondary
                          : colors.surfaceMuted,
                        borderColor: active ? colors.secondary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.micro,
                        {
                          color: active ? colors.onSecondary : colors.text,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {ly.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Elements Toggle */}
          {activeDef.elements.length > 0 ? (
            <View>
              <Text
                style={[
                  typography.label,
                  { color: colors.textMuted, marginBottom: spacing.xs + 2 },
                ]}
              >
                WIDGET ELEMENTS
              </Text>
              <View style={{ gap: 8 }}>
                {activeDef.elements.map(el => {
                  const shown = !(
                    activeConfigTarget.appearance?.hiddenElements ?? []
                  ).includes(el.id);
                  return (
                    <View
                      key={el.id}
                      style={[
                        styles.elementRow,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderColor: colors.border,
                          borderRadius: radius.md,
                        },
                      ]}
                    >
                      <Text
                        style={[typography.bodyStrong, { color: colors.text }]}
                      >
                        {el.label}
                      </Text>
                      <Switch
                        value={shown}
                        onValueChange={() =>
                          toggleElement(activeConfigTarget.id, el.id)
                        }
                        trackColor={{
                          false: colors.borderStrong,
                          true: colors.primary,
                        }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Widget Colors */}
          <View>
            <Text
              style={[
                typography.label,
                { color: colors.textMuted, marginBottom: spacing.xs + 2 },
              ]}
            >
              WIDGET BACKGROUND & ACCENT
            </Text>
            <View style={[styles.pillRow, { marginBottom: spacing.sm }]}>
              {(
                [
                  { id: 'bg', label: 'Background' },
                  { id: 'grad', label: 'Gradient End' },
                  { id: 'accent', label: 'Accent Color' },
                ] as const
              ).map(opt => {
                const active = colorTarget === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setColorTarget(opt.id)}
                    style={[
                      styles.pill,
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
                          color: active ? colors.primary : colors.text,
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

            <ColorPickerControl
              value={
                colorTarget === 'bg'
                  ? activeConfigTarget.appearance?.backgroundColor ??
                    colors.surface
                  : colorTarget === 'grad'
                  ? activeConfigTarget.appearance?.gradientEnd ??
                    colors.surfaceMuted
                  : activeConfigTarget.appearance?.accentColor ?? colors.primary
              }
              onChange={hex => {
                if (colorTarget === 'bg') {
                  updateAppearance(activeConfigTarget.id, {
                    backgroundColor: hex,
                  });
                } else if (colorTarget === 'grad') {
                  updateAppearance(activeConfigTarget.id, {
                    backgroundColor:
                      activeConfigTarget.appearance?.backgroundColor ??
                      colors.surface,
                    gradientEnd: hex,
                  });
                } else {
                  updateAppearance(activeConfigTarget.id, {
                    accentColor: hex,
                  });
                }
              }}
            />
          </View>

          <View style={styles.footer}>
            <AppButton
              title="Reset Style"
              variant="secondary"
              size="sm"
              onPress={() =>
                updateAppearance(activeConfigTarget.id, {
                  size: 'standard',
                  layout: 'card',
                  backgroundColor: undefined,
                  gradientEnd: undefined,
                  accentColor: undefined,
                  hiddenElements: [],
                })
              }
            />
            <AppButton
              title="Back to Widgets"
              size="sm"
              onPress={() => setConfiguringId(null)}
            />
          </View>
        </View>
      ) : (
        <View>
          <View style={styles.list}>
            {activeWidgets.map((w, idx) => {
              const dragHandlers = createDragResponder(w.id).panHandlers;
              const isDragging = draggingId === w.id;
              return (
                <View
                  key={w.id}
                  style={[
                    styles.row,
                    {
                      backgroundColor: isDragging
                        ? colors.primarySoft
                        : colors.surfaceMuted,
                      borderColor: isDragging ? colors.primary : colors.border,
                      borderRadius: radius.md,
                      paddingHorizontal: spacing.sm + 4,
                      paddingVertical: spacing.sm,
                    },
                  ]}
                >
                  <View {...dragHandlers} style={styles.dragHandle}>
                    <AppIcon
                      name="sliders"
                      size={14}
                      color={colors.textMuted}
                    />
                  </View>

                  <View style={styles.orderBtns}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Move ${w.label} up`}
                      disabled={idx === 0}
                      onPress={() => moveWidgetById(w.id, -1)}
                      style={[
                        styles.orderBtn,
                        { opacity: idx === 0 ? 0.3 : 1 },
                      ]}
                    >
                      <AppIcon
                        name="chevron-up"
                        size={14}
                        color={colors.text}
                      />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Move ${w.label} down`}
                      disabled={idx === activeWidgets.length - 1}
                      onPress={() => moveWidgetById(w.id, 1)}
                      style={[
                        styles.orderBtn,
                        {
                          opacity: idx === activeWidgets.length - 1 ? 0.3 : 1,
                        },
                      ]}
                    >
                      <AppIcon
                        name="chevron-down"
                        size={14}
                        color={colors.text}
                      />
                    </Pressable>
                  </View>

                  <View style={styles.labelCol}>
                    <Text
                      numberOfLines={1}
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {w.label}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[typography.micro, { color: colors.textMuted }]}
                    >
                      {`${(
                        w.appearance?.size ?? 'standard'
                      ).toUpperCase()} · ${(
                        w.appearance?.layout ?? 'card'
                      ).toUpperCase()}`}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Customize ${w.label}`}
                    onPress={() => setConfiguringId(w.id)}
                    style={[
                      styles.styleIconBtn,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderRadius: radius.pill,
                      },
                    ]}
                  >
                    <AppIcon name="palette" size={14} color={colors.primary} />
                  </Pressable>

                  <Switch
                    value={w.visible}
                    onValueChange={() => toggleWidget(w.id)}
                    trackColor={{
                      false: colors.borderStrong,
                      true: colors.primary,
                    }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              );
            })}
          </View>

          {hiddenWidgets.length > 0 ? (
            <View style={{ marginBottom: spacing.md }}>
              <Text
                style={[
                  typography.label,
                  { color: colors.textMuted, marginBottom: spacing.xs + 2 },
                ]}
              >
                ADD WIDGETS
              </Text>
              <View style={styles.pillRow}>
                {hiddenWidgets.map(w => (
                  <Pressable
                    key={w.id}
                    accessibilityRole="button"
                    onPress={() => toggleWidget(w.id)}
                    style={[
                      styles.addChip,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                        borderRadius: radius.pill,
                      },
                    ]}
                  >
                    <AppIcon name="plus" size={12} color={colors.primary} />
                    <Text
                      style={[
                        typography.micro,
                        { color: colors.text, fontWeight: '700' },
                      ]}
                    >
                      {w.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.footer}>
            <AppButton
              title="Reset Default"
              variant="secondary"
              size="sm"
              onPress={() =>
                onSave(DEFAULT_DASHBOARD_WIDGETS.map(w => ({ ...w })))
              }
            />
            <AppButton title="Done" size="sm" onPress={onClose} />
          </View>
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8, marginBottom: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 8,
  },
  dragHandle: { padding: 4 },
  orderBtns: { flexDirection: 'row', gap: 2 },
  orderBtn: { padding: 4 },
  labelCol: { flex: 1, minWidth: 0 },
  styleIconBtn: {
    width: 30,
    height: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  elementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
});
