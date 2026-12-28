import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { DepthSurface } from '../components/common/DepthSurface';
import { StatusDot } from '../components/common/DotMatrix';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { SearchBar } from '../components/common/SearchBar';
import { SummaryCard } from '../components/common/SummaryCard';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useGroups } from '../context/GroupContext';
import { useToast } from '../context/ToastContext';
import { withAlpha } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency, formatShortDate } from '../utils/format';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Groups'>;

export function GroupsScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { preferences } = useFinance();
  const { groups, getGroupMetrics, createGroup } = useGroups();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [yourName, setYourName] = useState('You');
  const [pendingMemberName, setPendingMemberName] = useState('');
  const [memberNames, setMemberNames] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const enrichedGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .map(group => ({
        group,
        metrics: getGroupMetrics(group.id),
      }))
      .filter(({ group }) => {
        if (!q) return true;
        const memberMatch = group.members.some(m =>
          m.displayName.toLowerCase().includes(q),
        );
        return (
          group.name.toLowerCase().includes(q) ||
          group.description.toLowerCase().includes(q) ||
          memberMatch
        );
      });
  }, [getGroupMetrics, groups, query]);

  const { totalYouAreOwed, totalYouOwe } = useMemo(() => {
    let owedToYou = 0;
    let youOwe = 0;
    for (const group of groups) {
      const { currentUserNetBalance } = getGroupMetrics(group.id);
      if (currentUserNetBalance > 0.009) {
        owedToYou += currentUserNetBalance;
      } else if (currentUserNetBalance < -0.009) {
        youOwe += Math.abs(currentUserNetBalance);
      }
    }
    return { totalYouAreOwed: owedToYou, totalYouOwe: youOwe };
  }, [getGroupMetrics, groups]);

  const resetForm = () => {
    setGroupName('');
    setGroupDesc('');
    setYourName('You');
    setPendingMemberName('');
    setMemberNames([]);
  };

  const handleAddMemberChip = () => {
    const clean = pendingMemberName.trim();
    if (!clean) return;
    if (
      clean.toLowerCase() === (yourName.trim() || 'you').toLowerCase() ||
      memberNames.some(m => m.toLowerCase() === clean.toLowerCase())
    ) {
      showToast({ message: `${clean} is already in the list.`, kind: 'info' });
      return;
    }
    triggerSelectionHaptic();
    setMemberNames(prev => [...prev, clean]);
    setPendingMemberName('');
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      showToast({ message: 'Enter a group name.', kind: 'error' });
      return;
    }
    // Include any unsubmitted member text typed in the field cleanly
    const finalMembers = [...memberNames];
    const leftover = pendingMemberName.trim();
    if (
      leftover &&
      !finalMembers.some(m => m.toLowerCase() === leftover.toLowerCase()) &&
      leftover.toLowerCase() !== (yourName.trim() || 'you').toLowerCase()
    ) {
      finalMembers.push(leftover);
    }

    setCreating(true);
    try {
      const created = await createGroup({
        name: groupName,
        description: groupDesc,
        currency: preferences.currency,
        currentUserName: yourName,
        memberNames: finalMembers,
      });
      triggerSuccessHaptic();
      setCreateOpen(false);
      resetForm();
      showToast({ message: `Created "${created.name}".`, kind: 'success' });
      navigation.navigate('GroupDetail', { groupId: created.id });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Unable to create group.',
        kind: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Groups & Splits"
        subtitle={`${groups.length} active group${
          groups.length === 1 ? '' : 's'
        } · stored locally`}
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton
            title="New Group"
            icon="plus"
            size="sm"
            onPress={() => {
              resetForm();
              setCreateOpen(true);
            }}
          />
        }
      />

      <View style={[styles.summaryRow, { marginBottom: spacing.md }]}>
        <SummaryCard
          title="YOU GET BACK"
          value={formatCurrency(totalYouAreOwed, preferences.currency)}
          subtitle={
            totalYouAreOwed > 0 ? 'ACROSS GROUPS' : 'NO PENDING RECEIPTS'
          }
          icon="arrow-down"
          accentColor={colors.income}
        />
        <SummaryCard
          title="YOU OWE"
          value={formatCurrency(totalYouOwe, preferences.currency)}
          subtitle={totalYouOwe > 0 ? 'TO SETTLE UP' : 'ALL CAUGHT UP'}
          icon="arrow-up"
          accentColor={totalYouOwe > 0 ? colors.danger : colors.textMuted}
        />
      </View>

      {groups.length > 0 ? (
        <View style={{ marginBottom: spacing.md }}>
          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Search groups or members…"
          />
        </View>
      ) : null}

      {enrichedGroups.length === 0 ? (
        <AppCard>
          <EmptyState
            icon="users"
            title={groups.length === 0 ? 'No groups yet' : 'No matching groups'}
            description={
              groups.length === 0
                ? 'Create a group for trips, roommates, dinners, or shared bills and split expenses offline.'
                : 'Try searching by a different group or member name.'
            }
            actionLabel={groups.length === 0 ? 'CREATE GROUP' : undefined}
            onAction={
              groups.length === 0
                ? () => {
                    resetForm();
                    setCreateOpen(true);
                  }
                : undefined
            }
          />
        </AppCard>
      ) : (
        enrichedGroups.map(({ group, metrics }) => {
          const net = metrics.currentUserNetBalance;
          const balanceText =
            net > 0.009
              ? `You get back ${formatCurrency(net, group.currency)}`
              : net < -0.009
              ? `You owe ${formatCurrency(Math.abs(net), group.currency)}`
              : 'All settled up';
          const balanceColor =
            net > 0.009
              ? colors.income
              : net < -0.009
              ? colors.danger
              : colors.textMuted;

          return (
            <DepthSurface
              key={group.id}
              depthLevel="sm"
              elevated
              padding={spacing.md}
              style={{ marginBottom: spacing.sm + 4 }}
              onPress={() =>
                navigation.navigate('GroupDetail', { groupId: group.id })
              }
            >
              <View style={styles.groupTopRow}>
                <View
                  style={[
                    styles.groupAvatar,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: withAlpha(colors.primary, 0.3),
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.heading,
                      { color: colors.primary, fontWeight: '700' },
                    ]}
                  >
                    {group.name.slice(0, 1).toUpperCase()}
                  </Text>
                </View>

                <View style={styles.groupTitleCol}>
                  <Text
                    numberOfLines={1}
                    style={[typography.subheading, { color: colors.text }]}
                  >
                    {group.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {group.members.length} member
                    {group.members.length === 1 ? '' : 's'} ·{' '}
                    {metrics.expenseCount} expense
                    {metrics.expenseCount === 1 ? '' : 's'} · Total{' '}
                    {formatCurrency(metrics.totalSpent, group.currency)}
                  </Text>
                </View>

                <AppIcon
                  name="chevron-right"
                  size={18}
                  color={colors.textMuted}
                />
              </View>

              {group.description ? (
                <Text
                  numberOfLines={2}
                  style={[
                    typography.caption,
                    {
                      color: colors.textSecondary,
                      marginTop: spacing.xs + 2,
                    },
                  ]}
                >
                  {group.description}
                </Text>
              ) : null}

              <View
                style={[
                  styles.groupFooter,
                  {
                    borderTopColor: colors.border,
                    marginTop: spacing.sm,
                    paddingTop: spacing.sm,
                  },
                ]}
              >
                <View style={styles.memberStrip}>
                  {group.members.slice(0, 4).map(m => (
                    <View
                      key={m.id}
                      style={[
                        styles.memberMiniPill,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderRadius: radius.pill,
                        },
                      ]}
                    >
                      <StatusDot color={m.avatarColor} size={6} />
                      <Text
                        numberOfLines={1}
                        style={[
                          typography.micro,
                          { color: colors.textSecondary, marginLeft: 4 },
                        ]}
                      >
                        {m.displayName}
                      </Text>
                    </View>
                  ))}
                  {group.members.length > 4 ? (
                    <Text
                      style={[typography.micro, { color: colors.textMuted }]}
                    >
                      +{group.members.length - 4}
                    </Text>
                  ) : null}
                </View>

                <View
                  style={[
                    styles.balancePill,
                    {
                      backgroundColor: withAlpha(balanceColor, 0.12),
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.micro,
                      { color: balanceColor, fontWeight: '700' },
                    ]}
                  >
                    {balanceText}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  typography.micro,
                  { color: colors.textMuted, marginTop: 6 },
                ]}
              >
                Updated {formatShortDate(group.updatedAtUtc)}
              </Text>
            </DepthSurface>
          );
        })
      )}

      <BottomSheet
        visible={createOpen}
        title="Create Group"
        subtitle="Add people to start splitting shared expenses offline"
        onClose={() => setCreateOpen(false)}
      >
        <InputField
          label="Group Name"
          value={groupName}
          onChangeText={setGroupName}
          placeholder="e.g. Goa Trip, Flatmates, Friday Dinner"
        />

        <InputField
          label="Description (Optional)"
          value={groupDesc}
          onChangeText={setGroupDesc}
          placeholder="Short note about what this group tracks"
        />

        <InputField
          label="Your Name in Group"
          value={yourName}
          onChangeText={setYourName}
          placeholder="You"
        />

        <View style={styles.addMemberRow}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Add Other People"
              value={pendingMemberName}
              onChangeText={setPendingMemberName}
              placeholder="e.g. Rahul, Priya"
              onSubmitEditing={handleAddMemberChip}
              returnKeyType="done"
            />
          </View>
          <View style={styles.addMemberBtn}>
            <AppButton
              title="Add"
              icon="plus"
              size="sm"
              variant="secondary"
              onPress={handleAddMemberChip}
            />
          </View>
        </View>

        {memberNames.length > 0 ? (
          <View style={[styles.chipList, { marginBottom: spacing.md }]}>
            {memberNames.map(name => (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${name}`}
                onPress={() =>
                  setMemberNames(prev => prev.filter(n => n !== name))
                }
                style={[
                  styles.memberChip,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: withAlpha(colors.primary, 0.3),
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: colors.primary, fontWeight: '600' },
                  ]}
                >
                  {name}
                </Text>
                <AppIcon name="close" size={12} color={colors.primary} />
              </Pressable>
            ))}
          </View>
        ) : (
          <Text
            style={[
              typography.caption,
              { color: colors.textMuted, marginBottom: spacing.md },
            ]}
          >
            You can also add or edit group members later anytime.
          </Text>
        )}

        <AppButton
          title={creating ? 'Creating Group…' : 'Create Group'}
          icon="check"
          fullWidth
          disabled={creating}
          onPress={handleCreateGroup}
        />
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  groupTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  groupAvatar: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupTitleCol: {
    flex: 1,
  },
  groupFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  memberStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  memberMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  balancePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  addMemberRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  addMemberBtn: {
    marginBottom: 14,
  },
  chipList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});
