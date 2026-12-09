import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { EmptyState } from '../components/common/EmptyState';
import { SearchBar } from '../components/common/SearchBar';
import { FilterPanel } from '../components/finance/FilterPanel';
import { TransactionItem } from '../components/finance/TransactionItem';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { queryTransactions } from '../services/financeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type { TransactionFilter } from '../types/finance.types';
import { formatCurrency } from '../utils/format';

type TransactionsScreenProps = {
  onOpenAddTransaction: () => void;
  onOpenTransactionDetail: (transactionId: string) => void;
  onOpenRecurring: () => void;
  onOpenCategories: () => void;
  onOpenSettings: () => void;
};

const DEFAULT_FILTER: TransactionFilter = {
  searchQuery: '',
  type: 'all',
  categoryId: null,
  paymentMethodId: null,
  dateFromIso: null,
  dateToIso: null,
  sortBy: 'date',
  sortDirection: 'desc',
};

const PAGE_SIZE = 25;

export function TransactionsScreen({
  onOpenAddTransaction,
  onOpenTransactionDetail,
  onOpenRecurring,
  onOpenCategories,
  onOpenSettings,
}: TransactionsScreenProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    transactions,
    categories,
    paymentMethods,
    categoryMap,
    paymentMethodMap,
  } = useFinance();

  const [filter, setFilter] = useState<TransactionFilter>(DEFAULT_FILTER);
  const [filterVisible, setFilterVisible] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const results = useMemo(
    () =>
      queryTransactions(transactions, filter, categoryMap, paymentMethodMap),
    [transactions, filter, categoryMap, paymentMethodMap],
  );

  const pagedResults = useMemo(
    () => results.slice(0, visibleCount),
    [results, visibleCount],
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filter.type !== 'all') count++;
    if (filter.categoryId) count++;
    if (filter.paymentMethodId) count++;
    if (filter.dateFromIso || filter.dateToIso) count++;
    return count;
  }, [filter]);

  const { totalSpent, totalIncome } = useMemo(() => {
    let spent = 0;
    let income = 0;
    for (const tx of results) {
      if (tx.type === 'expense') spent += tx.amount;
      else income += tx.amount;
    }
    return { totalSpent: spent, totalIncome: income };
  }, [results]);

  return (
    <ScreenContainer scrollable={false} bottomPadding={0}>
      <AppHeader
        title="Activity Log"
        subtitle={`${results.length} ENTRIES · SPENT ${formatCurrency(
          totalSpent,
          preferences.currency,
        )} · IN ${formatCurrency(totalIncome, preferences.currency)}`}
        rightSlot={
          <View style={styles.headerActions}>
            <AppButton
              title="ADD"
              icon="plus"
              size="sm"
              onPress={onOpenAddTransaction}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              onPress={onOpenSettings}
              style={[
                styles.settingsBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <AppIcon name="settings" size={15} color={colors.text} />
            </Pressable>
          </View>
        }
      />

      <View style={[styles.searchRow, { marginBottom: spacing.sm }]}>
        <View style={{ flex: 1 }}>
          <SearchBar
            value={filter.searchQuery}
            onChangeText={q => setFilter(prev => ({ ...prev, searchQuery: q }))}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filter transactions"
          onPress={() => setFilterVisible(true)}
          style={[
            styles.filterBtn,
            {
              backgroundColor:
                activeFilterCount > 0 ? colors.primarySoft : colors.surface,
              borderColor:
                activeFilterCount > 0 ? colors.primary : colors.border,
              borderRadius: radius.pill,
            },
          ]}
        >
          <AppIcon
            name="filter"
            size={16}
            color={activeFilterCount > 0 ? colors.primary : colors.text}
          />
          {activeFilterCount > 0 ? (
            <Text
              style={[
                typography.micro,
                { color: colors.primary, marginLeft: 4 },
              ]}
            >
              {activeFilterCount}
            </Text>
          ) : null}
        </Pressable>
      </View>

      <View style={[styles.quickRow, { marginBottom: spacing.md }]}>
        <Pressable
          accessibilityRole="button"
          onPress={onOpenRecurring}
          style={[
            styles.utilChip,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.pill,
            },
          ]}
        >
          <AppIcon name="repeat" size={13} color={colors.primary} />
          <Text style={[typography.micro, { color: colors.text }]}>
            RECURRING
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onOpenCategories}
          style={[
            styles.utilChip,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.pill,
            },
          ]}
        >
          <AppIcon name="tag" size={13} color={colors.primary} />
          <Text style={[typography.micro, { color: colors.text }]}>
            CATEGORIES
          </Text>
        </Pressable>
        {activeFilterCount > 0 || filter.searchQuery ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setFilter(DEFAULT_FILTER)}
            style={[
              styles.utilChip,
              {
                backgroundColor: colors.dangerSoft,
                borderColor: colors.danger,
                borderRadius: radius.pill,
              },
            ]}
          >
            <AppIcon name="close" size={12} color={colors.danger} />
            <Text style={[typography.micro, { color: colors.danger }]}>
              RESET
            </Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={pagedResults}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        initialNumToRender={15}
        maxToRenderPerBatch={15}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        renderItem={({ item }) => (
          <TransactionItem
            transaction={item}
            category={categoryMap.get(item.categoryId)}
            paymentMethod={paymentMethodMap.get(item.paymentMethodId)}
            currency={preferences.currency}
            onPress={() => onOpenTransactionDetail(item.id)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="transactions"
            title={
              transactions.length === 0
                ? 'No entries yet'
                : 'No matching entries'
            }
            description={
              transactions.length === 0
                ? 'Add an expense or income to start your local ledger.'
                : 'Try clearing your search or filter selections.'
            }
            actionLabel={
              transactions.length === 0 ? 'ADD ENTRY' : 'CLEAR FILTERS'
            }
            onAction={
              transactions.length === 0
                ? onOpenAddTransaction
                : () => setFilter(DEFAULT_FILTER)
            }
          />
        }
        ListFooterComponent={
          results.length > visibleCount ? (
            <View style={{ marginTop: spacing.sm }}>
              <AppButton
                title={`LOAD MORE (${results.length - visibleCount} LEFT)`}
                variant="secondary"
                onPress={() => setVisibleCount(prev => prev + PAGE_SIZE)}
                fullWidth
              />
            </View>
          ) : undefined
        }
      />

      <FilterPanel
        visible={filterVisible}
        filter={filter}
        categories={categories}
        paymentMethods={paymentMethods}
        onChangeFilter={setFilter}
        onReset={() => setFilter(DEFAULT_FILTER)}
        onClose={() => setFilterVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  filterBtn: {
    minWidth: 44,
    height: 44,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  utilChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
