import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { StatusDot } from '../components/common/DotMatrix';
import { EmptyState } from '../components/common/EmptyState';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency, formatDateTime } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionDetail'>;

export function TransactionDetailScreen({
  navigation,
  route,
}: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    transactions,
    categoryMap,
    paymentMethodMap,
    deleteTransaction,
    duplicateTransaction,
  } = useFinance();

  const [confirmDelete, setConfirmDelete] = useState(false);

  const tx = transactions.find(t => t.id === route.params.transactionId);
  if (!tx) {
    return (
      <ScreenContainer>
        <AppHeader title="Entry" showBack onBack={() => navigation.goBack()} />
        <EmptyState
          icon="transactions"
          title="Transaction not found"
          description="This entry may have been deleted."
          actionLabel="Go Back"
          onAction={() => navigation.goBack()}
        />
      </ScreenContainer>
    );
  }

  const category = categoryMap.get(tx.categoryId);
  const paymentMethod = paymentMethodMap.get(tx.paymentMethodId);
  const isIncome = tx.type === 'income';
  const accent = isIncome ? colors.income : colors.primary;

  const detailRows: Array<{ label: string; value: string }> = [
    { label: 'TYPE', value: isIncome ? 'INCOME RECEIVED' : 'EXPENSE SPENT' },
    { label: 'CATEGORY', value: category?.name ?? 'Uncategorized' },
    { label: 'METHOD', value: paymentMethod?.name ?? 'Other' },
    { label: 'DATE & TIME', value: formatDateTime(tx.occurredAtIso) },
    ...(tx.merchant ? [{ label: 'MERCHANT', value: tx.merchant }] : []),
    ...(tx.notes ? [{ label: 'NOTES', value: tx.notes }] : []),
  ];

  return (
    <ScreenContainer>
      <AppHeader
        title="Entry Detail"
        subtitle={isIncome ? 'INCOME RECORD' : 'EXPENSE RECORD'}
        showBack
        onBack={() => navigation.goBack()}
      />

      <AppCard>
        <View style={styles.heroCenter}>
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.borderStrong,
                borderRadius: radius.pill,
                marginBottom: spacing.md,
              },
            ]}
          >
            <AppIcon
              name={category?.icon ?? (isIncome ? 'arrow-down' : 'tag')}
              size={24}
              color={colors.text}
            />
          </View>

          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                borderRadius: radius.pill,
                marginBottom: spacing.sm,
              },
            ]}
          >
            <StatusDot color={accent} size={6} />
            <Text
              style={[typography.micro, { color: colors.text, marginLeft: 6 }]}
            >
              {isIncome ? 'INCOME' : 'SPENT'}
            </Text>
          </View>

          <Text style={[typography.heading, { color: colors.text }]}>
            {tx.title}
          </Text>
          <Text
            style={[
              typography.amountHero,
              {
                color: isIncome ? colors.income : colors.text,
                marginTop: spacing.xs,
              },
            ]}
          >
            {formatCurrency(tx.amount, preferences.currency, {
              signed: isIncome,
            })}
          </Text>

          {tx.tags.length > 0 ? (
            <View style={[styles.tagsRow, { marginTop: spacing.sm }]}>
              {tx.tags.map(tag => (
                <View
                  key={tag}
                  style={[
                    styles.tagPill,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <Text style={[typography.micro, { color: colors.textMuted }]}>
                    #{tag}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </AppCard>

      <AppCard title="METADATA">
        {detailRows.map((row, idx) => (
          <View
            key={row.label}
            style={[
              styles.detailRow,
              {
                borderBottomColor: colors.border,
                borderBottomWidth:
                  idx === detailRows.length - 1 ? 0 : StyleSheet.hairlineWidth,
              },
            ]}
          >
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {row.label}
            </Text>
            <Text
              style={[
                typography.bodyStrong,
                { color: colors.text, flexShrink: 1, textAlign: 'right' },
              ]}
            >
              {row.value}
            </Text>
          </View>
        ))}
      </AppCard>

      <View style={styles.actions}>
        <AppButton
          title="EDIT ENTRY"
          icon="edit"
          onPress={() =>
            navigation.navigate('TransactionForm', { transactionId: tx.id })
          }
          fullWidth
        />
        <AppButton
          title="DUPLICATE ENTRY"
          icon="copy"
          variant="secondary"
          onPress={() => {
            duplicateTransaction(tx.id)
              .then(() => navigation.goBack())
              .catch(() => undefined);
          }}
          fullWidth
        />
        <AppButton
          title="DELETE ENTRY"
          icon="trash"
          variant="danger"
          onPress={() => setConfirmDelete(true)}
          fullWidth
        />
      </View>

      <ConfirmationDialog
        visible={confirmDelete}
        title="Delete Entry?"
        message={`This will permanently remove "${tx.title}" from your local ledger.`}
        confirmLabel="DELETE"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deleteTransaction(tx.id)
            .then(() => navigation.goBack())
            .catch(() => undefined);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroCenter: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  tagPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 10,
    gap: 16,
  },
  actions: {
    gap: 10,
  },
});
