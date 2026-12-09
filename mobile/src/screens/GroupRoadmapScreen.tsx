import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AmountInput } from '../components/common/AmountInput';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { BetaBadge } from '../components/common/BetaBadge';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../theme/ThemeContext';
import type { SplitMethod } from '../types/group.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency } from '../utils/format';
import { calculateExpenseShares } from '../utils/splitCalculator';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupRoadmap'>;

const SPLIT_METHODS: ReadonlyArray<{ id: SplitMethod; label: string }> = [
  { id: 'equal', label: 'Equal' },
  { id: 'percentage', label: 'Percentage' },
  { id: 'shares', label: 'Shares' },
  { id: 'exact', label: 'Exact' },
];

const DEMO_MEMBERS = [
  { id: 'you', name: 'You', pct: 50, shares: 2, exact: 60 },
  { id: 'alex', name: 'Member A', pct: 30, shares: 1, exact: 40 },
  { id: 'sam', name: 'Member B', pct: 20, shares: 1, exact: 20 },
];

export function GroupRoadmapScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { preferences } = useFinance();
  const [amountText, setAmountText] = useState('120');
  const [method, setMethod] = useState<SplitMethod>('equal');

  const total = Number.parseFloat(amountText) || 0;

  const shares = useMemo(
    () =>
      calculateExpenseShares(
        total,
        'you',
        method,
        DEMO_MEMBERS.map(m => ({
          memberId: m.id,
          percentage: m.pct,
          weightShares: m.shares,
          exactAmount: m.exact,
        })),
      ),
    [total, method],
  );

  return (
    <ScreenContainer>
      <AppHeader
        title="Group Expenses Roadmap"
        subtitle="Future collaborative engine architecture"
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={<BetaBadge label="COMING SOON" />}
      />

      <AppCard title="Planned Collaborative Capabilities">
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, marginBottom: spacing.sm },
          ]}
        >
          This beta prioritizes individual personal finance offline on your
          device. The domain models, storage namespaces, and split calculator
          are already built to support:
        </Text>
        {[
          'Groups with custom names, avatars, descriptions, and member rosters',
          'Rich group expenses: paid-by, participants, category, location, tags, and receipt attachments',
          'Context metadata explaining where, why, and what was purchased',
          'Equal, unequal, percentage, exact-amount, and weighted share splits',
          'Simplified settlement plans and outstanding balance tracking',
        ].map(line => (
          <Text
            key={line}
            style={[
              typography.caption,
              { color: colors.textMuted, marginBottom: 6 },
            ]}
          >
            • {line}
          </Text>
        ))}
      </AppCard>

      <AppCard
        title="Split Engine Preview"
        subtitle="Live calculation using src/utils/splitCalculator.ts"
      >
        <AmountInput
          label="Sample Group Bill Total"
          value={amountText}
          onChangeValue={setAmountText}
          currency={preferences.currency}
        />

        <View style={[styles.methodRow, { marginBottom: spacing.md }]}>
          {SPLIT_METHODS.map(m => {
            const active = m.id === method;
            return (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                onPress={() => setMethod(m.id)}
                style={[
                  styles.methodChip,
                  {
                    borderRadius: radius.pill,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surfaceMuted,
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
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {shares.map(share => {
          const member = DEMO_MEMBERS.find(m => m.id === share.memberId);
          return (
            <View
              key={share.memberId}
              style={[styles.shareRow, { borderBottomColor: colors.border }]}
            >
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                {member?.name}
                {method === 'percentage' ? ` (${member?.pct}%)` : ''}
                {method === 'shares' ? ` (${member?.shares}x)` : ''}
              </Text>
              <Text style={[typography.amountRow, { color: colors.primary }]}>
                {formatCurrency(share.amountOwed, preferences.currency)}
              </Text>
            </View>
          );
        })}
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  methodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  methodChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  shareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
