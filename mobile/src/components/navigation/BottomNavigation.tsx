import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon, type AppIconName } from '../common/AppIcon';
import { StatusDot } from '../common/DotMatrix';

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

export function BottomNavigation({
  activeTab,
  onSelectTab,
  onQuickAdd,
}: BottomNavigationProps): React.JSX.Element {
  const { colors, radius, typography, elevation } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const isCompact = width < 360;
  const isWide = width >= 600;
  const tabIconSize = isCompact ? 15 : isWide ? 18 : 16;
  const plusIconSize = isCompact ? 17 : isWide ? 20 : 18;
  const addBtnSize = isCompact ? 38 : isWide ? 44 : 40;

  const renderTab = (tab: TabConfig) => {
    const active = activeTab === tab.id;
    const tint = active ? colors.text : colors.textMuted;
    return (
      <Pressable
        key={tab.id}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={tab.label}
        onPress={() => onSelectTab(tab.id)}
        style={({ pressed }) => [
          styles.tabItem,
          { opacity: pressed ? 0.72 : 1 },
        ]}
      >
        <AppIcon
          name={tab.icon}
          size={tabIconSize}
          color={tint}
          strokeWidth={active ? 2 : 1.7}
        />
        <Text
          style={[
            typography.micro,
            {
              color: tint,
              fontSize: isCompact ? 9 : 10,
              fontWeight: active ? '700' : '500',
              marginTop: 3,
              letterSpacing: 0.7,
            },
          ]}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
        <View style={styles.dotSlot}>
          {active ? <StatusDot color={colors.primary} size={4} /> : null}
        </View>
      </Pressable>
    );
  };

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
          elevation('md'),
          {
            backgroundColor: colors.tabBar,
            borderColor: colors.tabBarBorder,
            borderRadius: radius.pill,
          },
        ]}
      >
        {LEFT_TABS.map(renderTab)}

        {/* Exact center column for the Quick-Add button */}
        <View style={styles.centerSlot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add transaction"
            onPress={onQuickAdd}
            style={({ pressed }) => [
              styles.addButton,
              {
                width: addBtnSize,
                height: addBtnSize,
                backgroundColor: colors.primary,
                borderRadius: radius.pill,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <AppIcon
              name="plus"
              size={plusIconSize}
              color={colors.onPrimary}
              strokeWidth={2.2}
            />
          </Pressable>
        </View>

        {RIGHT_TABS.map(renderTab)}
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
    minHeight: 42,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotSlot: {
    height: 6,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
