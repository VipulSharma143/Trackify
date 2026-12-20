import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { withAlpha } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeContext';
import type {
  Category,
  CurrencyCode,
  PaymentMethod,
  Transaction,
} from '../../types/finance.types';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { AppIcon } from '../common/AppIcon';
import { DepthSurface } from '../common/DepthSurface';
import { StatusDot } from '../common/DotMatrix';

type TransactionItemProps = {
  transaction: Transaction;
  category?: Category;
  paymentMethod?: PaymentMethod;
  currency: CurrencyCode;
  onPress?: () => void;
};

export const TransactionItem = memo(function TransactionItem({
  transaction,
  category,
  paymentMethod,
  currency,
  onPress,
}: TransactionItemProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const isIncome = transaction.type === 'income';
  const dotColor = isIncome ? colors.income : colors.primary;

  return (
    <DepthSurface
      depthLevel="sm"
      borderRadius={radius.md}
      padding={spacing.sm + 4}
      accessibilityLabel={`${transaction.title}: ${formatCurrency(
        transaction.amount,
        currency,
      )}`}
      onPress={onPress}
      containerStyle={{ marginBottom: spacing.sm }}
    >
      <View style={styles.row}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: withAlpha(dotColor, 0.12),
              borderColor: withAlpha(dotColor, 0.3),
              borderRadius: radius.pill,
              marginRight: spacing.sm + 4,
            },
          ]}
        >
          <AppIcon
            name={category?.icon ?? (isIncome ? 'arrow-down' : 'tag')}
            size={15}
            color={dotColor}
          />
        </View>

        <View style={styles.meta}>
          <View style={styles.titleLine}>
            <Text
              style={[
                typography.bodyStrong,
                { color: colors.text, flexShrink: 1 },
              ]}
              numberOfLines={1}
            >
              {transaction.title}
            </Text>
            {transaction.recurringRuleId ? (
              <View style={{ marginLeft: 6 }}>
                <AppIcon name="repeat" size={12} color={colors.primary} />
              </View>
            ) : null}
          </View>
          <Text
            style={[
              typography.caption,
              { color: colors.textMuted, marginTop: 2 },
            ]}
            numberOfLines={1}
          >
            {category?.name ?? 'Uncategorized'}
            {paymentMethod ? ` · ${paymentMethod.name}` : ''}
            {transaction.merchant ? ` · ${transaction.merchant}` : ''}
          </Text>
          <Text
            style={[
              typography.micro,
              { color: colors.textMuted, marginTop: 2 },
            ]}
          >
            {formatDateTime(transaction.occurredAtIso)}
          </Text>
        </View>

        <View style={styles.amountCol}>
          <Text
            style={[
              typography.amountRow,
              { color: isIncome ? colors.income : colors.text },
            ]}
          >
            {formatCurrency(transaction.amount, currency, {
              signed: isIncome,
            })}
          </Text>
          <View style={styles.typePill}>
            <StatusDot color={dotColor} size={5} />
            <Text
              style={[
                typography.micro,
                { color: colors.textMuted, marginLeft: 4 },
              ]}
            >
              {isIncome ? 'IN' : 'SPENT'}
            </Text>
          </View>
        </View>
      </View>
    </DepthSurface>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  meta: {
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
});
