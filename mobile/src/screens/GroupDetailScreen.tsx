import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AmountInput } from '../components/common/AmountInput';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader, CircleIconButton } from '../components/common/AppHeader';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { DepthSurface } from '../components/common/DepthSurface';
import { StatusDot } from '../components/common/DotMatrix';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useGroups } from '../context/GroupContext';
import { useToast } from '../context/ToastContext';
import { withAlpha } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import type {
  DebtEdge,
  GroupExpense,
  GroupMember,
  Settlement,
} from '../types/group.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency, formatShortDate } from '../utils/format';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../utils/haptics';
import { getExpenseMemberImpacts } from '../utils/splitCalculator';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupDetail'>;
type DetailTab = 'expenses' | 'balances' | 'members';

export function GroupDetailScreen({
  navigation,
  route,
}: Props): React.JSX.Element {
  const { groupId } = route.params;
  const { colors, radius, spacing, typography } = useTheme();
  const {
    getGroupById,
    getGroupExpensesForGroup,
    getGroupSettlementsForGroup,
    getGroupMetrics,
    addGroupMember,
    updateGroupMember,
    removeGroupMember,
    updateGroup,
    deleteGroup,
    deleteGroupExpense,
    recordSettlement,
    deleteSettlement,
  } = useGroups();
  const { showToast } = useToast();

  const group = getGroupById(groupId);
  const expenses = getGroupExpensesForGroup(groupId);
  const settlements = getGroupSettlementsForGroup(groupId);
  const metrics = getGroupMetrics(groupId);

  const [tab, setTab] = useState<DetailTab>('expenses');
  const [selectedExpense, setSelectedExpense] = useState<GroupExpense | null>(
    null,
  );
  const [expenseToDelete, setExpenseToDelete] = useState<GroupExpense | null>(
    null,
  );
  const [settlementToDelete, setSettlementToDelete] =
    useState<Settlement | null>(null);
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);

  // Settle up modal state
  const [settleDebt, setSettleDebt] = useState<DebtEdge | null>(null);
  const [settleAmountText, setSettleAmountText] = useState('');
  const [settleNotes, setSettleNotes] = useState('');

  // Member add/edit state
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberHandle, setNewMemberHandle] = useState('');
  const [editingMember, setEditingMember] = useState<GroupMember | null>(null);
  const [editMemberName, setEditMemberName] = useState('');

  // Group edit modal state
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDesc, setEditGroupDesc] = useState('');

  const memberMap = useMemo(
    () => new Map((group?.members ?? []).map(m => [m.id, m])),
    [group?.members],
  );

  const memberName = (id: string) => memberMap.get(id)?.displayName ?? 'Member';

  if (!group) {
    return (
      <ScreenContainer>
        <AppHeader title="Group" showBack onBack={() => navigation.goBack()} />
        <AppCard>
          <EmptyState
            icon="users"
            title="Group not found"
            description="This group may have been deleted."
            actionLabel="BACK TO GROUPS"
            onAction={() => navigation.goBack()}
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  const openSettleSheet = (edge: DebtEdge) => {
    setSettleDebt(edge);
    setSettleAmountText(String(edge.amount));
    setSettleNotes('');
  };

  const handleConfirmSettlement = async () => {
    if (!settleDebt) return;
    const amt = Number.parseFloat(settleAmountText);
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast({ message: 'Enter a payment amount above 0.', kind: 'error' });
      return;
    }
    try {
      await recordSettlement({
        groupId: group.id,
        fromMemberId: settleDebt.fromMemberId,
        toMemberId: settleDebt.toMemberId,
        amount: amt,
        notes: settleNotes,
      });
      triggerSuccessHaptic();
      setSettleDebt(null);
      showToast({ message: 'Payment recorded.', kind: 'success' });
    } catch (err) {
      showToast({
        message:
          err instanceof Error ? err.message : 'Unable to record settlement.',
        kind: 'error',
      });
    }
  };

  const handleAddMember = async () => {
    if (!newMemberName.trim()) {
      showToast({ message: 'Enter a person name.', kind: 'error' });
      return;
    }
    try {
      await addGroupMember(group.id, {
        displayName: newMemberName,
        emailOrHandle: newMemberHandle,
      });
      triggerSuccessHaptic();
      setNewMemberName('');
      setNewMemberHandle('');
      showToast({ message: 'Member added to group.', kind: 'success' });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Unable to add member.',
        kind: 'error',
      });
    }
  };

  const handleSaveEditMember = async () => {
    if (!editingMember || !editMemberName.trim()) return;
    await updateGroupMember(group.id, editingMember.id, {
      displayName: editMemberName,
    });
    triggerSuccessHaptic();
    setEditingMember(null);
    showToast({ message: 'Member updated.', kind: 'success' });
  };

  const handleRemoveMember = async (member: GroupMember) => {
    const res = await removeGroupMember(group.id, member.id);
    if (!res.removed) {
      showToast({
        message: res.reason || 'Cannot remove member.',
        kind: 'warning',
      });
      return;
    }
    triggerSuccessHaptic();
    showToast({
      message: `${member.displayName} removed from group.`,
      kind: 'success',
    });
  };

  const handleSaveEditGroup = async () => {
    if (!editGroupName.trim()) {
      showToast({ message: 'Group name cannot be empty.', kind: 'error' });
      return;
    }
    await updateGroup(group.id, {
      name: editGroupName,
      description: editGroupDesc,
    });
    triggerSuccessHaptic();
    setEditGroupOpen(false);
    showToast({ message: 'Group details updated.', kind: 'success' });
  };

  const yourNet = metrics.currentUserNetBalance;
  const yourBalanceLabel =
    yourNet > 0.009
      ? `You are owed ${formatCurrency(yourNet, group.currency)}`
      : yourNet < -0.009
      ? `You owe ${formatCurrency(Math.abs(yourNet), group.currency)}`
      : 'All settled up';
  const yourBalanceColor =
    yourNet > 0.009
      ? colors.income
      : yourNet < -0.009
      ? colors.danger
      : colors.textMuted;

  return (
    <ScreenContainer>
      <AppHeader
        title={group.name}
        subtitle={`${group.members.length} members · ${
          metrics.expenseCount
        } expense${metrics.expenseCount === 1 ? '' : 's'}`}
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <View style={styles.headerActions}>
            <CircleIconButton
              icon="edit"
              accessibilityLabel="Edit group details"
              size={34}
              onPress={() => {
                setEditGroupName(group.name);
                setEditGroupDesc(group.description);
                setEditGroupOpen(true);
              }}
            />
            <AppButton
              title="Expense"
              icon="plus"
              size="sm"
              onPress={() =>
                navigation.navigate('GroupExpenseForm', { groupId: group.id })
              }
            />
          </View>
        }
      />

      {/* Group Summary Hero */}
      <DepthSurface
        depthLevel="md"
        elevated
        showGlyph
        accentTint={colors.primary}
        padding={spacing.md}
        style={{ marginBottom: spacing.md }}
      >
        <View style={styles.heroHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              TOTAL GROUP SPENDING
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[
                typography.amountHero,
                { color: colors.text, marginTop: 4 },
              ]}
            >
              {formatCurrency(metrics.totalSpent, group.currency)}
            </Text>
          </View>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: withAlpha(yourBalanceColor, 0.12),
                borderRadius: radius.pill,
              },
            ]}
          >
            <Text
              style={[
                typography.caption,
                { color: yourBalanceColor, fontWeight: '700' },
              ]}
            >
              {yourBalanceLabel}
            </Text>
          </View>
        </View>

        {group.description ? (
          <Text
            style={[
              typography.caption,
              { color: colors.textSecondary, marginTop: spacing.xs },
            ]}
          >
            {group.description}
          </Text>
        ) : null}

        <View style={[styles.heroActions, { marginTop: spacing.md }]}>
          <View style={{ flex: 1 }}>
            <AppButton
              title="Add Group Expense"
              icon="plus"
              size="sm"
              fullWidth
              onPress={() =>
                navigation.navigate('GroupExpenseForm', { groupId: group.id })
              }
            />
          </View>
          {metrics.simplifiedDebts.length > 0 ? (
            <View style={{ flex: 1 }}>
              <AppButton
                title="Settle Up"
                icon="check"
                size="sm"
                variant="secondary"
                fullWidth
                onPress={() => openSettleSheet(metrics.simplifiedDebts[0])}
              />
            </View>
          ) : null}
        </View>
      </DepthSurface>

      {/* Sub-navigation tabs */}
      <View
        style={[
          styles.segmented,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.pill,
            marginBottom: spacing.md,
          },
        ]}
      >
        {(
          [
            ['expenses', `EXPENSES (${expenses.length})`],
            ['balances', `BALANCES (${metrics.simplifiedDebts.length})`],
            ['members', `PEOPLE (${group.members.length})`],
          ] as const
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                triggerSelectionHaptic();
                setTab(id);
              }}
              style={[
                styles.segmentItem,
                {
                  borderRadius: radius.pill,
                  backgroundColor: active ? colors.primary : 'transparent',
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.micro,
                  {
                    color: active ? colors.onPrimary : colors.textSecondary,
                    fontWeight: active ? '700' : '600',
                  },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'expenses' ? (
        expenses.length === 0 ? (
          <AppCard>
            <EmptyState
              icon="transactions"
              title="No group expenses yet"
              description="Add who paid and who shared the bill to see balances and simplified settlements automatically."
              actionLabel="ADD FIRST EXPENSE"
              onAction={() =>
                navigation.navigate('GroupExpenseForm', { groupId: group.id })
              }
            />
          </AppCard>
        ) : (
          expenses.map(exp => {
            const payer = memberName(exp.paidByMemberId);
            const impacts = getExpenseMemberImpacts(exp);
            const isPayerYou =
              exp.paidByMemberId === metrics.currentUserMemberId;
            const yourShare = exp.shares.find(
              s => s.memberId === metrics.currentUserMemberId,
            );
            const yourImpactText = isPayerYou
              ? `You lent ${formatCurrency(
                  Math.max(0, exp.totalAmount - (yourShare?.amountOwed ?? 0)),
                  group.currency,
                )}`
              : yourShare
              ? `You owe ${payer} ${formatCurrency(
                  yourShare.amountOwed,
                  group.currency,
                )}`
              : 'Not involved';
            const impactColor = isPayerYou
              ? colors.income
              : yourShare
              ? colors.danger
              : colors.textMuted;

            return (
              <DepthSurface
                key={exp.id}
                depthLevel="sm"
                elevated
                padding={spacing.md}
                style={{ marginBottom: spacing.sm + 2 }}
                onPress={() => setSelectedExpense(exp)}
              >
                <View style={styles.expRow}>
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {exp.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.caption,
                        { color: colors.textSecondary, marginTop: 2 },
                      ]}
                    >
                      {payer} paid{' '}
                      {formatCurrency(exp.totalAmount, group.currency)} ·{' '}
                      {exp.participants.length} people ·{' '}
                      {exp.splitMethod.toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', marginLeft: 10 }}>
                    <Text
                      style={[typography.amountRow, { color: colors.text }]}
                    >
                      {formatCurrency(exp.totalAmount, group.currency)}
                    </Text>
                    <Text
                      style={[
                        typography.micro,
                        { color: impactColor, marginTop: 2, fontWeight: '700' },
                      ]}
                    >
                      {yourImpactText}
                    </Text>
                  </View>
                </View>

                {impacts.length > 0 ? (
                  <View
                    style={[
                      styles.impactWrap,
                      {
                        borderTopColor: colors.border,
                        marginTop: spacing.xs + 2,
                        paddingTop: spacing.xs + 2,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={2}
                      style={[typography.micro, { color: colors.textMuted }]}
                    >
                      {impacts
                        .map(
                          line =>
                            `${memberName(line.fromMemberId)} owes ${memberName(
                              line.toMemberId,
                            )} ${formatCurrency(line.amount, group.currency)}`,
                        )
                        .join(' · ')}
                    </Text>
                  </View>
                ) : null}

                <Text
                  style={[
                    typography.micro,
                    { color: colors.textMuted, marginTop: 4 },
                  ]}
                >
                  {formatShortDate(exp.occurredAtIso)}
                </Text>
              </DepthSurface>
            );
          })
        )
      ) : null}

      {tab === 'balances' ? (
        <>
          <AppCard
            title="Simplified Settlements"
            subtitle="Minimum transfers needed to clear all balances"
            elevated
          >
            {metrics.simplifiedDebts.length === 0 ? (
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                Everyone in {group.name} is completely settled up.
              </Text>
            ) : (
              metrics.simplifiedDebts.map((edge, idx) => (
                <View
                  key={`${edge.fromMemberId}-${edge.toMemberId}-${idx}`}
                  style={[
                    styles.settleRow,
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth:
                        idx < metrics.simplifiedDebts.length - 1
                          ? StyleSheet.hairlineWidth
                          : 0,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {memberName(edge.fromMemberId)} owes{' '}
                      {memberName(edge.toMemberId)}
                    </Text>
                    <Text
                      style={[
                        typography.amountRow,
                        { color: colors.primary, marginTop: 2 },
                      ]}
                    >
                      {formatCurrency(edge.amount, group.currency)}
                    </Text>
                  </View>
                  <AppButton
                    title="Settle"
                    size="sm"
                    variant="secondary"
                    onPress={() => openSettleSheet(edge)}
                  />
                </View>
              ))
            )}
          </AppCard>

          <AppCard
            title="Member Contributions & Balances"
            subtitle="Individual paid totals, shares & overall net balance"
            elevated
          >
            {metrics.memberBalances.map((bal, idx) => {
              const member = memberMap.get(bal.memberId);
              const expPaid = bal.expensePaid ?? bal.totalPaid;
              const expShare = bal.expenseShare ?? bal.totalOwed;
              const netColor =
                bal.netBalance > 0.009
                  ? colors.income
                  : bal.netBalance < -0.009
                  ? colors.danger
                  : colors.textMuted;
              const netLabel =
                bal.netBalance > 0.009
                  ? `Gets back ${formatCurrency(
                      bal.netBalance,
                      group.currency,
                    )}`
                  : bal.netBalance < -0.009
                  ? `Owes ${formatCurrency(
                      Math.abs(bal.netBalance),
                      group.currency,
                    )}`
                  : 'Settled';

              return (
                <View
                  key={bal.memberId}
                  style={[
                    styles.memberBalRow,
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth:
                        idx < metrics.memberBalances.length - 1
                          ? StyleSheet.hairlineWidth
                          : 0,
                    },
                  ]}
                >
                  <StatusDot
                    color={member?.avatarColor ?? colors.primary}
                    size={9}
                  />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {memberName(bal.memberId)}
                    </Text>
                    <Text
                      style={[typography.caption, { color: colors.textMuted }]}
                    >
                      Paid {formatCurrency(expPaid, group.currency)} · Share{' '}
                      {formatCurrency(expShare, group.currency)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.balanceBadge,
                      {
                        backgroundColor: withAlpha(netColor, 0.12),
                        borderRadius: radius.pill,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.micro,
                        { color: netColor, fontWeight: '700' },
                      ]}
                    >
                      {netLabel}
                    </Text>
                  </View>
                </View>
              );
            })}
          </AppCard>

          {settlements.length > 0 ? (
            <AppCard title="Settlement History">
              {settlements.map((stl, idx) => (
                <View
                  key={stl.id}
                  style={[
                    styles.settleRow,
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth:
                        idx < settlements.length - 1
                          ? StyleSheet.hairlineWidth
                          : 0,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {memberName(stl.fromMemberId)} paid{' '}
                      {memberName(stl.toMemberId)}{' '}
                      {formatCurrency(stl.amount, group.currency)}
                    </Text>
                    <Text
                      style={[typography.caption, { color: colors.textMuted }]}
                    >
                      {formatShortDate(stl.settledAtIso)}
                      {stl.notes ? ` · ${stl.notes}` : ''}
                    </Text>
                  </View>
                  <CircleIconButton
                    icon="trash"
                    accessibilityLabel="Delete settlement"
                    size={32}
                    onPress={() => setSettlementToDelete(stl)}
                  />
                </View>
              ))}
            </AppCard>
          ) : null}
        </>
      ) : null}

      {tab === 'members' ? (
        <>
          <AppCard
            title="Add Person to Group"
            subtitle="New members can participate in future expenses immediately"
            elevated
          >
            <InputField
              label="Person Name"
              value={newMemberName}
              onChangeText={setNewMemberName}
              placeholder="e.g. Ananya"
            />
            <InputField
              label="Phone or Handle (Optional)"
              value={newMemberHandle}
              onChangeText={setNewMemberHandle}
              placeholder="Optional note or UPI/contact label"
            />
            <AppButton
              title="Add Member"
              icon="plus"
              fullWidth
              onPress={handleAddMember}
            />
          </AppCard>

          <AppCard title={`Members (${group.members.length})`}>
            {group.members.map((member, idx) => {
              const bal = metrics.memberBalances.find(
                b => b.memberId === member.id,
              );
              return (
                <View
                  key={member.id}
                  style={[
                    styles.memberManageRow,
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth:
                        idx < group.members.length - 1
                          ? StyleSheet.hairlineWidth
                          : 0,
                    },
                  ]}
                >
                  <StatusDot color={member.avatarColor} size={10} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                    >
                      {member.displayName}
                      {member.isCurrentUser ? ' (You)' : ''}
                    </Text>
                    <Text
                      style={[typography.caption, { color: colors.textMuted }]}
                    >
                      {member.emailOrHandle ? `${member.emailOrHandle} · ` : ''}
                      Paid{' '}
                      {formatCurrency(bal?.expensePaid ?? 0, group.currency)}
                    </Text>
                  </View>
                  <CircleIconButton
                    icon="edit"
                    accessibilityLabel={`Rename ${member.displayName}`}
                    size={32}
                    onPress={() => {
                      setEditingMember(member);
                      setEditMemberName(member.displayName);
                    }}
                  />
                  {!member.isCurrentUser ? (
                    <View style={{ marginLeft: 6 }}>
                      <CircleIconButton
                        icon="trash"
                        accessibilityLabel={`Remove ${member.displayName}`}
                        size={32}
                        onPress={() => handleRemoveMember(member)}
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </AppCard>

          <AppCard title="Danger Zone">
            <AppButton
              title="Delete Group"
              variant="danger"
              icon="trash"
              fullWidth
              onPress={() => setConfirmDeleteGroup(true)}
            />
          </AppCard>
        </>
      ) : null}

      {/* Expense Details Bottom Sheet */}
      <BottomSheet
        visible={Boolean(selectedExpense)}
        title={selectedExpense?.title ?? 'Expense Details'}
        subtitle={
          selectedExpense
            ? `${formatShortDate(
                selectedExpense.occurredAtIso,
              )} · ${selectedExpense.splitMethod.toUpperCase()} SPLIT`
            : undefined
        }
        onClose={() => setSelectedExpense(null)}
      >
        {selectedExpense ? (
          <>
            <View
              style={[
                styles.detailTotalBox,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderRadius: radius.md,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                PAID BY{' '}
                {memberName(selectedExpense.paidByMemberId).toUpperCase()}
              </Text>
              <Text
                style={[
                  typography.amountHero,
                  { color: colors.text, marginTop: 4 },
                ]}
              >
                {formatCurrency(selectedExpense.totalAmount, group.currency)}
              </Text>
            </View>

            <Text
              style={[
                typography.label,
                { color: colors.textMuted, marginBottom: spacing.xs },
              ]}
            >
              SHARES BREAKDOWN
            </Text>
            {selectedExpense.shares.map(share => (
              <View
                key={share.memberId}
                style={[
                  styles.shareDetailRow,
                  { borderBottomColor: colors.border },
                ]}
              >
                <Text style={[typography.bodyStrong, { color: colors.text }]}>
                  {memberName(share.memberId)}
                  {share.memberId === selectedExpense.paidByMemberId
                    ? ' (Paid)'
                    : ''}
                </Text>
                <Text
                  style={[
                    typography.amountRow,
                    {
                      color:
                        share.memberId === selectedExpense.paidByMemberId
                          ? colors.income
                          : colors.primary,
                    },
                  ]}
                >
                  {formatCurrency(share.amountOwed, group.currency)}
                </Text>
              </View>
            ))}

            {selectedExpense.notes ? (
              <Text
                style={[
                  typography.caption,
                  { color: colors.textSecondary, marginTop: spacing.sm },
                ]}
              >
                Notes: {selectedExpense.notes}
              </Text>
            ) : null}

            <View style={[styles.heroActions, { marginTop: spacing.md }]}>
              <View style={{ flex: 1 }}>
                <AppButton
                  title="Edit Expense"
                  icon="edit"
                  fullWidth
                  onPress={() => {
                    const id = selectedExpense.id;
                    setSelectedExpense(null);
                    navigation.navigate('GroupExpenseForm', {
                      groupId: group.id,
                      expenseId: id,
                    });
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  title="Delete"
                  variant="danger"
                  icon="trash"
                  fullWidth
                  onPress={() => {
                    const target = selectedExpense;
                    setSelectedExpense(null);
                    setExpenseToDelete(target);
                  }}
                />
              </View>
            </View>
          </>
        ) : null}
      </BottomSheet>

      {/* Settle Up Bottom Sheet (Supports Full & Partial Payments) */}
      <BottomSheet
        visible={Boolean(settleDebt)}
        title="Record Settlement"
        subtitle={
          settleDebt
            ? `${memberName(settleDebt.fromMemberId)} paying ${memberName(
                settleDebt.toMemberId,
              )}`
            : undefined
        }
        onClose={() => setSettleDebt(null)}
      >
        <AmountInput
          label="Payment Amount (Full or Partial)"
          value={settleAmountText}
          onChangeValue={setSettleAmountText}
          currency={group.currency}
        />
        <InputField
          label="Notes (Optional)"
          value={settleNotes}
          onChangeText={setSettleNotes}
          placeholder="e.g. Paid via UPI, Cash"
        />
        <AppButton
          title="Save Payment"
          icon="check"
          fullWidth
          onPress={handleConfirmSettlement}
        />
      </BottomSheet>

      {/* Rename Member Sheet */}
      <BottomSheet
        visible={Boolean(editingMember)}
        title="Edit Member"
        onClose={() => setEditingMember(null)}
      >
        <InputField
          label="Member Name"
          value={editMemberName}
          onChangeText={setEditMemberName}
        />
        <AppButton
          title="Save Name"
          icon="check"
          fullWidth
          onPress={handleSaveEditMember}
        />
      </BottomSheet>

      {/* Edit Group Sheet */}
      <BottomSheet
        visible={editGroupOpen}
        title="Edit Group"
        onClose={() => setEditGroupOpen(false)}
      >
        <InputField
          label="Group Name"
          value={editGroupName}
          onChangeText={setEditGroupName}
        />
        <InputField
          label="Description"
          value={editGroupDesc}
          onChangeText={setEditGroupDesc}
        />
        <AppButton
          title="Save Changes"
          icon="check"
          fullWidth
          onPress={handleSaveEditGroup}
        />
      </BottomSheet>

      <ConfirmationDialog
        visible={Boolean(expenseToDelete)}
        title="Delete group expense?"
        message={`Remove "${
          expenseToDelete?.title ?? ''
        }"? Group balances will recalculate automatically.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setExpenseToDelete(null)}
        onConfirm={async () => {
          if (expenseToDelete) {
            await deleteGroupExpense(expenseToDelete.id);
            triggerSuccessHaptic();
            showToast({ message: 'Expense deleted.', kind: 'success' });
          }
          setExpenseToDelete(null);
        }}
      />

      <ConfirmationDialog
        visible={Boolean(settlementToDelete)}
        title="Remove settlement record?"
        message="This will revert the recorded settlement payment in group balances."
        confirmLabel="Remove"
        destructive
        onCancel={() => setSettlementToDelete(null)}
        onConfirm={async () => {
          if (settlementToDelete) {
            await deleteSettlement(settlementToDelete.id);
            triggerSuccessHaptic();
            showToast({ message: 'Settlement removed.', kind: 'success' });
          }
          setSettlementToDelete(null);
        }}
      />

      <ConfirmationDialog
        visible={confirmDeleteGroup}
        title={`Delete "${group.name}"?`}
        message="All expenses and settlement records inside this group will be removed."
        confirmLabel="Delete Group"
        destructive
        onCancel={() => setConfirmDeleteGroup(false)}
        onConfirm={async () => {
          await deleteGroup(group.id);
          setConfirmDeleteGroup(false);
          triggerSuccessHaptic();
          showToast({ message: 'Group deleted.', kind: 'success' });
          navigation.goBack();
        }}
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
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  impactWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  settleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 10,
  },
  memberBalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  balanceBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  memberManageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  detailTotalBox: {
    padding: 14,
  },
  shareDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
