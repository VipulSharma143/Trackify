import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import type {
  Category,
  CurrencyCode,
  PaymentMethod,
  Transaction,
} from '../../types/finance.types';
import { formatCurrency } from '../../utils/format';
import { BottomSheet } from '../common/BottomSheet';
import { EmptyState } from '../common/EmptyState';
import { TransactionItem } from '../finance/TransactionItem';

export type ChartDrilldownPayload = {
  title: string;
  subtitle: string;
  amount: number;
  percentage?: number;
  comparisonText?: string;
  transactions: Transaction[];
};

type ChartDetailSheetProps = {
  payload: ChartDrilldownPayload | null;
  currency: CurrencyCode;
  categoryMap: ReadonlyMap<string, Category>;
  paymentMethodMap: ReadonlyMap<string, PaymentMethod>;
  onClose: () => void;
  onPressTransaction: (transactionId: string) => void;
};

export function ChartDetailSheet({
  payload,
  currency,
  categoryMap,
  paymentMethodMap,
  onClose,
  onPressTransaction,
}: ChartDetailSheetProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <BottomSheet
      visible={payload !== null}
      title={payload?.title ?? ''}
      subtitle={payload?.subtitle}
      onClose={onClose}
    >
      {payload ? (
        <View>
          <View
            style={[
              styles.summaryBanner,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.md,
                marginBottom: spacing.md,
              },
            ]}
          >
            <View>
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                Total Amount
              </Text>
              <Text style={[typography.amountCard, { color: colors.text }]}>
                {formatCurrency(payload.amount, currency)}
              </Text>
            </View>
            {payload.percentage !== undefined ? (
              <View style={styles.rightStat}>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  Share
                </Text>
                <Text style={[typography.heading, { color: colors.primary }]}>
                  {payload.percentage}%
                </Text>
              </View>
            ) : null}
          </View>

          {payload.comparisonText ? (
            <Text
              style={[
                typography.caption,
                { color: colors.textSecondary, marginBottom: spacing.md },
              ]}
            >
              {payload.comparisonText}
            </Text>
          ) : null}

          <Text
            style={[
              typography.label,
              { color: colors.textSecondary, marginBottom: spacing.sm },
            ]}
          >
            Matching Transactions ({payload.transactions.length})
          </Text>

          {payload.transactions.length === 0 ? (
            <EmptyState
              icon="transactions"
              title="No matching entries"
              description="There are no recorded transactions in this slice or period."
            />
          ) : (
            payload.transactions.map(tx => (
              <TransactionItem
                key={tx.id}
                transaction={tx}
                category={categoryMap.get(tx.categoryId)}
                paymentMethod={paymentMethodMap.get(tx.paymentMethodId)}
                currency={currency}
                onPress={() => {
                  onClose();
                  onPressTransaction(tx.id);
                }}
              />
            ))
          )}
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  summaryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  rightStat: {
    alignItems: 'flex-end',
  },
});
