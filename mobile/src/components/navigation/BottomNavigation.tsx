import { useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon, type AppIconName } from '../common/AppIcon';
import { PulseGlowDot } from '../common/Motion';

export type MainTabId = 'Dashboard' | 'Transactions' | 'Analytics' | 'Budgets';

type BottomNavigationProps = {
  activeTab: MainTabId;
  onSelectTab: (tab: MainTabId) => void;
  onQuickAdd: () => void;
};

type TabConfig = {
  id: MainTabId;
  label: string;
  icon: AppIconName;
};

const LEFT_TABS: ReadonlyArray<TabConfig> = [
  { id: 'Dashboard', label: 'HOME', icon: 'dashboard' },
  { id: 'Transactions', label: 'LOG', icon: 'transactions' },
];

const RIGHT_TABS: ReadonlyArray<TabConfig> = [
  { id: 'Analytics', label: 'CHARTS', icon: 'analytics' },
  { id: 'Budgets', label: 'LIMITS', icon: 'budgets' },
];

function AnimatedTabItem({
  tab,
  active,
  isCompact,
  tabIconSize,
  onSelect,
}: {
  tab: TabConfig;
  active: boolean;
  isCompact: boolean;
  tabIconSize: number;
  onSelect: (id: MainTabId) => void;
}): React.JSX.Element {
  const { colors, radius, typography } = useTheme();
  const useNative = Platform.OS !== 'web';
  const bounce = useRef(new Animated.Value(active ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (active) {
      bounce.setValue(0.75);
      Animated.spring(bounce, {
        toValue: 1,
        friction: 6,
        tension: 220,
        useNativeDriver: useNative,
      }).start();
    } else {
      bounce.setValue(0);
    }
  }, [active, bounce, useNative]);

  const iconScale = active
    ? bounce.interpolate({ inputRange: [0.75, 1], outputRange: [0.88, 1.06] })
    : 1;
  const tint = active ? colors.primary : colors.textMuted;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={tab.label}
      onPress={() => onSelect(tab.id)}
      onPressIn={() =>
        Animated.spring(pressScale, {
          toValue: 0.92,
          friction: 8,
          tension: 260,
          useNativeDriver: useNative,
        }).start()
      }
      onPressOut={() =>
        Animated.spring(pressScale, {
          toValue: 1,
          friction: 8,
          tension: 260,
          useNativeDriver: useNative,
        }).start()
      }
      style={styles.tabItem}
    >
      <Animated.View
        style={[
          styles.tabInner,
          active
            ? {
                backgroundColor: colors.primarySoft,
                borderColor: withAlpha(colors.primary, 0.28),
                borderWidth: 1,
                borderRadius: radius.pill,
              }
            : null,
          { transform: [{ scale: pressScale }] },
        ]}
      >
        <Animated.View style={{ transform: [{ scale: iconScale }] }}>
          <AppIcon
            name={tab.icon}
            size={tabIconSize}
            color={tint}
            strokeWidth={active ? 2.15 : 1.7}
          />
        </Animated.View>
        <Text
          style={[
            typography.micro,
            {
              color: active ? colors.text : colors.textMuted,
              fontSize: isCompact ? 9 : 10,
              fontWeight: active ? '700' : '500',
              marginTop: 2,
              letterSpacing: 0.7,
            },
          ]}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
        <View style={styles.dotSlot}>
          {active ? <PulseGlowDot color={colors.primary} size={4} /> : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}

export function BottomNavigation({
  activeTab,
  onSelectTab,
  onQuickAdd,
}: BottomNavigationProps): React.JSX.Element {
  const { colors, isDark, radius, elevation } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const addPressAnim = useRef(new Animated.Value(0)).current;
  const useNative = Platform.OS !== 'web';

  const animateAdd = (toValue: number) => {
    Animated.spring(addPressAnim, {
      toValue,
      friction: 6,
      tension: 240,
      useNativeDriver: useNative,
    }).start();
  };

  const addScale = addPressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.89],
  });
  const addTranslateY = addPressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2.5],
  });

  const isCompact = width < 360;
  const isWide = width >= 600;
  const tabIconSize = isCompact ? 15 : isWide ? 18 : 16;
  const plusIconSize = isCompact ? 18 : isWide ? 21 : 19;
  const addBtnSize = isCompact ? 40 : isWide ? 46 : 42;

  return (
    <View
      style={[
        styles.barWrap,
        {
          backgroundColor: colors.background,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View
        style={[
          styles.dock,
          elevation('lg'),
          {
            backgroundColor: colors.tabBar,
            borderColor: colors.tabBarBorder,
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.14)'
              : 'rgba(255, 255, 255, 0.95)',
            borderBottomColor: colors.borderStrong,
            borderBottomWidth: 3,
            borderRadius: radius.pill,
          },
        ]}
      >
        {LEFT_TABS.map(tab => (
          <AnimatedTabItem
            key={tab.id}
            tab={tab}
            active={activeTab === tab.id}
            isCompact={isCompact}
            tabIconSize={tabIconSize}
            onSelect={onSelectTab}
          />
        ))}

        {/* Exact center column for the raised 3D Quick-Add button */}
        <View style={styles.centerSlot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add transaction"
            onPress={onQuickAdd}
            onPressIn={() => animateAdd(1)}
            onPressOut={() => animateAdd(0)}
          >
            <Animated.View
              style={[
                styles.addButton,
                elevation('lg'),
                {
                  width: addBtnSize,
                  height: addBtnSize,
                  backgroundColor: colors.primary,
                  borderRadius: radius.pill,
                  borderWidth: 1.5,
                  borderTopColor: withAlpha('#FFFFFF', 0.45),
                  borderColor: colors.primary,
                  borderBottomColor: isDark
                    ? withAlpha('#000000', 0.55)
                    : withAlpha('#000000', 0.32),
                  borderBottomWidth: 3.5,
                  transform: [
                    { scale: addScale },
                    { translateY: addTranslateY },
                  ],
                },
              ]}
            >
              <AppIcon
                name="plus"
                size={plusIconSize}
                color={colors.onPrimary}
                strokeWidth={2.4}
              />
            </Animated.View>
          </Pressable>
        </View>

        {RIGHT_TABS.map(tab => (
          <AnimatedTabItem
            key={tab.id}
            tab={tab}
            active={activeTab === tab.id}
            isCompact={isCompact}
            tabIconSize={tabIconSize}
            onSelect={onSelectTab}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barWrap: {
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
    borderWidth: 1,
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    width: '92%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotSlot: {
    height: 8,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
