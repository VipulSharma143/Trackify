import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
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
        onQuickAdd={() => openAddTransaction('expense')}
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
