import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { BackgroundSurface } from '../components/common/BackgroundSurface';
import {
  QuickAddSheet,
  type QuickAddTarget,
} from '../components/common/QuickAddSheet';
import {
  BottomNavigation,
  type MainTabId,
} from '../components/navigation/BottomNavigation';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { AnalyticsScreen } from './AnalyticsScreen';
import { BudgetsScreen } from './BudgetsScreen';
import { DashboardScreen } from './DashboardScreen';
import { TransactionsScreen } from './TransactionsScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'MainTabs'>;

export function MainTabsScreen({ navigation }: Props): React.JSX.Element {
  const { getScreenBackground } = useTheme();
  const [activeTab, setActiveTab] = useState<MainTabId>('Dashboard');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const useNative = Platform.OS !== 'web';
  const tabAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    tabAnim.setValue(0);
    Animated.timing(tabAnim, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: useNative,
    }).start();
  }, [activeTab, tabAnim, useNative]);

  const tabOpacity = tabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1],
  });
  const tabTranslateY = tabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeTab !== 'Dashboard') {
        setActiveTab('Dashboard');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeTab]);

  const openAddTransaction = useCallback(
    (initialType?: 'expense' | 'income'): void => {
      navigation.navigate('TransactionForm', { initialType });
    },
    [navigation],
  );

  const openTransactionDetail = useCallback(
    (transactionId: string): void => {
      navigation.navigate('TransactionDetail', { transactionId });
    },
    [navigation],
  );

  const openSettings = useCallback((): void => {
    navigation.navigate('Settings');
  }, [navigation]);

  const handleQuickAddSelect = useCallback(
    (target: QuickAddTarget) => {
      if (target === 'expense') openAddTransaction('expense');
      else if (target === 'income') openAddTransaction('income');
      else if (target === 'group') navigation.navigate('Groups');
      else if (target === 'task') navigation.navigate('Tasks');
      else if (target === 'habit') navigation.navigate('Habits');
      else if (target === 'event') navigation.navigate('Calendar');
      else if (target === 'note') navigation.navigate('Notes');
      else navigation.navigate('Goals');
    },
    [navigation, openAddTransaction],
  );

  const activeScreenId =
    activeTab === 'Dashboard'
      ? 'dashboard'
      : activeTab === 'Transactions'
      ? 'transactions'
      : activeTab === 'Analytics'
      ? 'analytics'
      : 'budgets';
  const activeBgSpec = getScreenBackground(activeScreenId);

  return (
    <View
      style={[styles.container, { backgroundColor: activeBgSpec.solidColor }]}
    >
      <BackgroundSurface spec={activeBgSpec} />
      <Animated.View
        style={[
          styles.body,
          {
            opacity: tabOpacity,
            transform: [{ translateY: tabTranslateY }],
          },
        ]}
      >
        {activeTab === 'Dashboard' ? (
          <DashboardScreen
            onOpenAddTransaction={openAddTransaction}
            onOpenTransactionDetail={openTransactionDetail}
            onNavigateTab={setActiveTab}
            onOpenReminders={() => navigation.navigate('Reminders')}
            onOpenSettings={openSettings}
            onOpenGroups={() => navigation.navigate('Groups')}
            onOpenTasks={() => navigation.navigate('Tasks')}
            onOpenHabits={() => navigation.navigate('Habits')}
            onOpenCalendar={() => navigation.navigate('Calendar')}
            onOpenNotes={() => navigation.navigate('Notes')}
            onOpenGoals={() => navigation.navigate('Goals')}
            onOpenGlobalSearch={() => navigation.navigate('GlobalSearch')}
            onOpenUpdates={() => navigation.navigate('Updates')}
            onOpenAccount={() => navigation.navigate('Account')}
            onOpenStudio={() => navigation.navigate('CustomizationStudio')}
          />
        ) : null}

        {activeTab === 'Transactions' ? (
          <TransactionsScreen
            onOpenAddTransaction={() => openAddTransaction('expense')}
            onOpenTransactionDetail={openTransactionDetail}
            onOpenRecurring={() => navigation.navigate('RecurringManager')}
            onOpenCategories={() => navigation.navigate('CategoryManager')}
            onOpenSettings={openSettings}
          />
        ) : null}

        {activeTab === 'Analytics' ? (
          <AnalyticsScreen
            onOpenTransactionDetail={openTransactionDetail}
            onOpenAddTransaction={() => openAddTransaction('expense')}
            onOpenSettings={openSettings}
          />
        ) : null}

        {activeTab === 'Budgets' ? (
          <BudgetsScreen
            onOpenReminders={() => navigation.navigate('Reminders')}
            onOpenSettings={openSettings}
          />
        ) : null}
      </Animated.View>

      <BottomNavigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickAdd={() => setQuickAddOpen(true)}
      />

      <QuickAddSheet
        visible={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSelect={handleQuickAddSelect}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
});
