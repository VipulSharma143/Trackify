import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import type {
  Category,
  PaymentMethod,
  TransactionFilter,
} from '../../types/finance.types';
import { AppButton } from '../common/AppButton';
import { BottomSheet } from '../common/BottomSheet';
import { DatePicker } from '../common/DatePicker';

type FilterPanelProps = {
  visible: boolean;
  filter: TransactionFilter;
  categories: ReadonlyArray<Category>;
  paymentMethods: ReadonlyArray<PaymentMethod>;
  onChangeFilter: (next: TransactionFilter) => void;
  onReset: () => void;
  onClose: () => void;
};

export function FilterPanel({
  visible,
  filter,
  categories,
  paymentMethods,
  onChangeFilter,
  onReset,
  onClose,
}: FilterPanelProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  const renderChip = (
    label: string,
    active: boolean,
    onPress: () => void,
    key?: string,
  ) => (
    <Pressable
      key={key ?? label}
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderRadius: radius.pill,
          backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={[
          typography.caption,
          {
            color: active ? colors.primary : colors.textSecondary,
            fontWeight: active ? '700' : '500',
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <BottomSheet
      visible={visible}
      title="Filter & Sort Transactions"
      onClose={onClose}
    >
      <Text
        style={[
          typography.label,
          { color: colors.textSecondary, marginBottom: spacing.xs + 2 },
        ]}
      >
        Transaction Type
      </Text>
      <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
        {renderChip('All', filter.type === 'all', () =>
          onChangeFilter({ ...filter, type: 'all' }),
        )}
        {renderChip('Expenses', filter.type === 'expense', () =>
          onChangeFilter({ ...filter, type: 'expense' }),
        )}
        {renderChip('Income', filter.type === 'income', () =>
          onChangeFilter({ ...filter, type: 'income' }),
        )}
      </View>

      <Text
        style={[
          typography.label,
          { color: colors.textSecondary, marginBottom: spacing.xs + 2 },
        ]}
      >
        Sort By
      </Text>
      <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
        {renderChip(
          'Newest First',
          filter.sortBy === 'date' && filter.sortDirection === 'desc',
          () =>
            onChangeFilter({
              ...filter,
              sortBy: 'date',
              sortDirection: 'desc',
            }),
        )}
        {renderChip(
          'Oldest First',
          filter.sortBy === 'date' && filter.sortDirection === 'asc',
          () =>
            onChangeFilter({ ...filter, sortBy: 'date', sortDirection: 'asc' }),
        )}
        {renderChip(
          'Highest Amount',
          filter.sortBy === 'amount' && filter.sortDirection === 'desc',
          () =>
            onChangeFilter({
              ...filter,
              sortBy: 'amount',
              sortDirection: 'desc',
            }),
        )}
        {renderChip(
          'Lowest Amount',
          filter.sortBy === 'amount' && filter.sortDirection === 'asc',
          () =>
            onChangeFilter({
              ...filter,
              sortBy: 'amount',
              sortDirection: 'asc',
            }),
        )}
      </View>

      <Text
        style={[
          typography.label,
          { color: colors.textSecondary, marginBottom: spacing.xs + 2 },
        ]}
      >
        Category
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: spacing.md }}
      >
        <View style={styles.chipRow}>
          {renderChip('All Categories', filter.categoryId === null, () =>
            onChangeFilter({ ...filter, categoryId: null }),
          )}
          {categories.map(cat =>
            renderChip(
              cat.name,
              filter.categoryId === cat.id,
              () => onChangeFilter({ ...filter, categoryId: cat.id }),
              cat.id,
            ),
          )}
        </View>
      </ScrollView>

      <Text
        style={[
          typography.label,
          { color: colors.textSecondary, marginBottom: spacing.xs + 2 },
        ]}
      >
        Payment Method
      </Text>
      <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
        {renderChip('All Methods', filter.paymentMethodId === null, () =>
          onChangeFilter({ ...filter, paymentMethodId: null }),
        )}
        {paymentMethods.map(pm =>
          renderChip(
            pm.name,
            filter.paymentMethodId === pm.id,
            () => onChangeFilter({ ...filter, paymentMethodId: pm.id }),
            pm.id,
          ),
        )}
      </View>

      <View style={styles.dateRow}>
        <View style={styles.dateCol}>
          <DatePicker
            label="From Date"
            valueIso={filter.dateFromIso ?? new Date().toISOString()}
            includeTime={false}
            onChangeIso={iso => onChangeFilter({ ...filter, dateFromIso: iso })}
          />
        </View>
        <View style={styles.dateCol}>
          <DatePicker
            label="To Date"
            valueIso={filter.dateToIso ?? new Date().toISOString()}
            includeTime={false}
            onChangeIso={iso => onChangeFilter({ ...filter, dateToIso: iso })}
          />
        </View>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.footerBtn}>
          <AppButton
            title="Reset All"
            variant="secondary"
            onPress={onReset}
            fullWidth
          />
        </View>
        <View style={styles.footerBtn}>
          <AppButton title="Done" onPress={onClose} fullWidth />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateCol: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  footerBtn: {
    flex: 1,
  },
});
