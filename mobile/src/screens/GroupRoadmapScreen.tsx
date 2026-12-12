import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AmountInput } from '../components/common/AmountInput';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { BetaBadge } from '../components/common/BetaBadge';
import { InputField } from '../components/common/InputField';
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
];

export function GroupRoadmapScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { preferences } = useFinance();
  const [amountText, setAmountText] = useState('');
  const [memberCountText, setMemberCountText] = useState('2');
  const [method, setMethod] = useState<SplitMethod>('equal');

  const total = Number.parseFloat(amountText) || 0;
  const memberCount = Math.max(
    2,
    Math.min(10, Number.parseInt(memberCountText, 10) || 2),
  );

  const members = useMemo(() => {
    const pctEach = Math.floor(100 / memberCount);
    const pctRemainder = 100 - pctEach * memberCount;
    return Array.from({ length: memberCount }).map((_, idx) => ({
      id: `member_${idx + 1}`,
      name: idx === 0 ? 'You' : `Participant ${idx + 1}`,
      pct: idx === 0 ? pctEach + pctRemainder : pctEach,
      weightShares: idx === 0 ? 2 : 1,
    }));
  }, [memberCount]);

  const shares = useMemo(() => {
    if (total <= 0) {
      return [];
    }
    return calculateExpenseShares(
      total,
      members[0].id,
      method,
      members.map(m => ({
        memberId: m.id,
        percentage: m.pct,
        weightShares: m.weightShares,
      })),
    );
  }, [members, method, total]);

  return (
    <ScreenContainer>
      <AppHeader
        title="Group Expenses Roadmap"
        subtitle="Future collaborative engine architecture"
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={<BetaBadge label="COMING SOON" />}
      />

      <AppCard title="Planned Collaborative Capabilities" elevated>
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, marginBottom: spacing.sm },
          ]}
        >
          This release prioritizes private offline personal finance on your
          device. The domain models, storage namespaces, and split engine are
          prepared for:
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
        title="Split Calculator"
        subtitle="Test split math with your own numbers"
        elevated
      >
        <AmountInput
          label="Bill Total"
          value={amountText}
          onChangeValue={setAmountText}
          currency={preferences.currency}
        />

        <InputField
          label="Participants (2 - 10)"
          value={memberCountText}
          onChangeText={t => setMemberCountText(t.replace(/\D/g, ''))}
          keyboardType="numeric"
          placeholder="2"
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
                      ? colors.primary
                      : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.onPrimary : colors.textSecondary,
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

        {shares.length === 0 ? (
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Enter a bill total above to calculate individual participant shares.
          </Text>
        ) : (
          shares.map(share => {
            const member = members.find(m => m.id === share.memberId);
            return (
              <View
                key={share.memberId}
                style={[styles.shareRow, { borderBottomColor: colors.border }]}
              >
                <Text style={[typography.bodyStrong, { color: colors.text }]}>
                  {member?.name}
                  {method === 'percentage' ? ` (${member?.pct}%)` : ''}
                  {method === 'shares' ? ` (${member?.weightShares}x)` : ''}
                </Text>
                <Text style={[typography.amountRow, { color: colors.primary }]}>
                  {formatCurrency(share.amountOwed, preferences.currency)}
                </Text>
              </View>
            );
          })
        )}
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
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  shareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
