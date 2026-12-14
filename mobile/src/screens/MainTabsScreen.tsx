import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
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
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<MainTabId>('Dashboard');
  const [quickAddOpen, setQuickAddOpen] = useState(false);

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

  const openAddTransaction = (initialType?: 'expense' | 'income'): void => {
    navigation.navigate('TransactionForm', { initialType });
  };

  const openTransactionDetail = (transactionId: string): void => {
    navigation.navigate('TransactionDetail', { transactionId });
  };

  const openSettings = (): void => {
    navigation.navigate('Settings');
  };

  const handleQuickAddSelect = (target: QuickAddTarget) => {
    if (target === 'expense') openAddTransaction('expense');
    else if (target === 'income') openAddTransaction('income');
    else if (target === 'task') navigation.navigate('Tasks');
    else if (target === 'habit') navigation.navigate('Habits');
    else if (target === 'event') navigation.navigate('Calendar');
    else if (target === 'note') navigation.navigate('Notes');
    else navigation.navigate('Goals');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.body}>
        {activeTab === 'Dashboard' ? (
          <DashboardScreen
            onOpenAddTransaction={openAddTransaction}
            onOpenTransactionDetail={openTransactionDetail}
            onNavigateTab={setActiveTab}
            onOpenReminders={() => navigation.navigate('Reminders')}
            onOpenSettings={openSettings}
            onOpenTasks={() => navigation.navigate('Tasks')}
            onOpenHabits={() => navigation.navigate('Habits')}
            onOpenCalendar={() => navigation.navigate('Calendar')}
            onOpenNotes={() => navigation.navigate('Notes')}
            onOpenGoals={() => navigation.navigate('Goals')}
            onOpenGlobalSearch={() => navigation.navigate('GlobalSearch')}
            onOpenUpdates={() => navigation.navigate('Updates')}
            onOpenAccount={() => navigation.navigate('Account')}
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
      </View>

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
