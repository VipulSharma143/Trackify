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
  const { colors, radius, typography, motion } = useTheme();
  const useNative = Platform.OS !== 'web';
  const bounce = useRef(new Animated.Value(active ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!motion.enabled) {
      bounce.setValue(active ? 1 : 0);
      return;
    }
    if (active) {
      bounce.setValue(0.75);
      Animated.spring(bounce, {
        toValue: 1,
        friction: motion.springFriction,
        tension: motion.springTension,
        useNativeDriver: useNative,
      }).start();
    } else {
      bounce.setValue(0);
    }
  }, [
    active,
    bounce,
    motion.enabled,
    motion.springFriction,
    motion.springTension,
    useNative,
  ]);

  const iconScale =
    active && motion.enabled
      ? bounce.interpolate({ inputRange: [0.75, 1], outputRange: [0.88, 1.06] })
      : 1;
  const activeColor = colors.navActiveTint;
  const tint = active ? activeColor : colors.textMuted;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={tab.label}
      onPress={() => onSelect(tab.id)}
      onPressIn={() =>
        motion.enabled &&
        Animated.spring(pressScale, {
          toValue: 0.92,
          friction: motion.springFriction,
          tension: motion.springTension + 50,
          useNativeDriver: useNative,
        }).start()
      }
      onPressOut={() =>
        motion.enabled &&
        Animated.spring(pressScale, {
          toValue: 1,
          friction: motion.springFriction,
          tension: motion.springTension + 50,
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
                backgroundColor: withAlpha(activeColor, 0.12),
                borderColor: withAlpha(activeColor, 0.28),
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
          {active ? <PulseGlowDot color={activeColor} size={4} /> : null}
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
  const { colors, isDark, radius, elevation, motion } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const addPressAnim = useRef(new Animated.Value(0)).current;
  const useNative = Platform.OS !== 'web';

  const animateAdd = (toValue: number) => {
    if (!motion.enabled) {
      addPressAnim.setValue(toValue);
      return;
    }
    Animated.spring(addPressAnim, {
      toValue,
      friction: motion.springFriction,
      tension: motion.springTension + 30,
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
          backgroundColor: 'transparent',
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View
        style={[
          styles.dock,
          elevation('lg'),
          {
            backgroundColor: colors.navBackground,
            borderColor: colors.navBorder,
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.14)'
              : 'rgba(255, 255, 255, 0.95)',
            borderBottomColor: colors.borderStrong,
            borderBottomWidth: 2.5,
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
                  backgroundColor: colors.buttonPrimaryBg,
                  borderRadius: radius.pill,
                  borderWidth: 1.5,
                  borderTopColor: withAlpha('#FFFFFF', 0.45),
                  borderColor: colors.buttonPrimaryBg,
                  borderBottomColor: isDark
                    ? withAlpha('#000000', 0.55)
                    : withAlpha('#000000', 0.32),
                  borderBottomWidth: 3,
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
                color={colors.onButtonPrimary}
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
