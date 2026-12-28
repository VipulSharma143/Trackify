import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  dbCollection,
  type GroupStoreSnapshot,
  initializeDatabase,
  runInTransaction,
  TABLE_NAMES,
} from '../storage/database';
import type { CurrencyCode } from '../types/finance.types';
import type {
  DebtEdge,
  Group,
  GroupExpense,
  GroupMember,
  MemberBalanceSummary,
  Settlement,
  SplitMethod,
} from '../types/group.types';
import { roundMoney } from '../utils/format';
import { createId } from '../utils/id';
import {
  calculateExpenseShares,
  computeGroupBalances,
  simplifyDebts,
  type SplitInput,
  validateSplitInputs,
} from '../utils/splitCalculator';

const MEMBER_PALETTE = [
  '#0D9488',
  '#2563EB',
  '#D97706',
  '#7C3AED',
  '#DB2777',
  '#059669',
  '#EA580C',
  '#0891B2',
];

export type CreateGroupInput = {
  name: string;
  description?: string;
  currency: CurrencyCode;
  currentUserName?: string;
  memberNames: string[];
};

export type UpdateGroupInput = {
  name?: string;
  description?: string;
  currency?: CurrencyCode;
};

export type GroupExpenseInput = {
  groupId: string;
  title: string;
  totalAmount: number;
  paidByMemberId: string;
  participants: string[];
  splitMethod: SplitMethod;
  splitInputs: SplitInput[];
  occurredAtIso: string;
  categoryId?: string;
  notes?: string;
};

export type RecordSettlementInput = {
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  settledAtIso?: string;
  notes?: string;
};

export type GroupMetrics = {
  totalSpent: number;
  expenseCount: number;
  settlementCount: number;
  memberBalances: MemberBalanceSummary[];
  simplifiedDebts: DebtEdge[];
  currentUserMemberId: string | null;
  currentUserNetBalance: number;
};

export type GroupContextValue = {
  isReady: boolean;
  groups: Group[];
  groupExpenses: GroupExpense[];
  settlements: Settlement[];
  getGroupById: (groupId: string) => Group | undefined;
  getGroupExpensesForGroup: (groupId: string) => GroupExpense[];
  getGroupSettlementsForGroup: (groupId: string) => Settlement[];
  getGroupMetrics: (groupId: string) => GroupMetrics;
  createGroup: (input: CreateGroupInput) => Promise<Group>;
  updateGroup: (groupId: string, input: UpdateGroupInput) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  addGroupMember: (
    groupId: string,
    input: {
      displayName: string;
      emailOrHandle?: string | null;
      avatarColor?: string;
    },
  ) => Promise<GroupMember>;
  updateGroupMember: (
    groupId: string,
    memberId: string,
    input: {
      displayName?: string;
      emailOrHandle?: string | null;
      avatarColor?: string;
    },
  ) => Promise<void>;
  removeGroupMember: (
    groupId: string,
    memberId: string,
  ) => Promise<{ removed: boolean; reason?: string }>;
  addGroupExpense: (input: GroupExpenseInput) => Promise<GroupExpense>;
  updateGroupExpense: (
    expenseId: string,
    input: GroupExpenseInput,
  ) => Promise<void>;
  deleteGroupExpense: (expenseId: string) => Promise<void>;
  recordSettlement: (input: RecordSettlementInput) => Promise<Settlement>;
  deleteSettlement: (settlementId: string) => Promise<void>;
  refreshGroupsData: () => Promise<void>;
};

const GroupContext = createContext<GroupContextValue | null>(null);

export function GroupProvider({ children }: PropsWithChildren) {
  const [isReady, setIsReady] = useState(false);
  const [store, setStore] = useState<GroupStoreSnapshot>({
    groups: [],
    groupExpenses: [],
    settlements: [],
  });
  const storeRef = useRef<GroupStoreSnapshot>(store);
  const writeChainRef = useRef<Promise<unknown>>(Promise.resolve());

  const commitStore = useCallback(
    async (
      updater: (prev: GroupStoreSnapshot) => GroupStoreSnapshot,
    ): Promise<GroupStoreSnapshot> => {
      const task = writeChainRef.current.then(async () => {
        const next = updater(storeRef.current);
        await runInTransaction([TABLE_NAMES.groups], async () => {
          await dbCollection.saveGroupStore(next);
        });
        storeRef.current = next;
        setStore(next);
        return next;
      });
      writeChainRef.current = task.catch(() => undefined);
      return task;
    },
    [],
  );

  const refreshGroupsData = useCallback(async () => {
    const snap = await initializeDatabase();
    storeRef.current = snap.groupStore;
    setStore(snap.groupStore);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const snap = await initializeDatabase();
      if (!mounted) return;
      storeRef.current = snap.groupStore;
      setStore(snap.groupStore);
      setIsReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const groups = useMemo(
    () =>
      store.groups
        .filter(g => g.deletedAtUtc === null)
        .sort((a, b) => b.updatedAtUtc.localeCompare(a.updatedAtUtc)),
    [store.groups],
  );

  const groupExpenses = useMemo(
    () =>
      store.groupExpenses
        .filter(e => e.deletedAtUtc === null)
        .sort((a, b) => b.occurredAtIso.localeCompare(a.occurredAtIso)),
    [store.groupExpenses],
  );

  const settlements = useMemo(
    () =>
      store.settlements
        .filter(s => s.deletedAtUtc == null)
        .sort((a, b) => b.settledAtIso.localeCompare(a.settledAtIso)),
    [store.settlements],
  );

  const getGroupById = useCallback(
    (groupId: string) => groups.find(g => g.id === groupId),
    [groups],
  );

  const getGroupExpensesForGroup = useCallback(
    (groupId: string) => groupExpenses.filter(e => e.groupId === groupId),
    [groupExpenses],
  );

  const getGroupSettlementsForGroup = useCallback(
    (groupId: string) => settlements.filter(s => s.groupId === groupId),
    [settlements],
  );

  const getGroupMetrics = useCallback(
    (groupId: string): GroupMetrics => {
      const group = groups.find(g => g.id === groupId);
      const exps = groupExpenses.filter(e => e.groupId === groupId);
      const stls = settlements.filter(s => s.groupId === groupId);
      const memberIds = group ? group.members.map(m => m.id) : [];
      const memberBalances = computeGroupBalances(memberIds, exps, stls);
      const simplifiedDebts = simplifyDebts(memberBalances);
      const totalSpent = roundMoney(
        exps.reduce((sum, item) => sum + item.totalAmount, 0),
      );
      const currentUserMember =
        group?.members.find(m => m.isCurrentUser) ?? group?.members[0] ?? null;
      const currentBalanceRow = currentUserMember
        ? memberBalances.find(b => b.memberId === currentUserMember.id)
        : undefined;
      return {
        totalSpent,
        expenseCount: exps.length,
        settlementCount: stls.length,
        memberBalances,
        simplifiedDebts,
        currentUserMemberId: currentUserMember?.id ?? null,
        currentUserNetBalance: currentBalanceRow?.netBalance ?? 0,
      };
    },
    [groupExpenses, groups, settlements],
  );

  const createGroup = useCallback(
    async (input: CreateGroupInput): Promise<Group> => {
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('Group name is required.');
      }
      const now = new Date().toISOString();
      const youName = (input.currentUserName ?? 'You').trim() || 'You';
      const seenNames = new Set<string>([youName.toLowerCase()]);
      const members: GroupMember[] = [
        {
          id: createId('mem'),
          displayName: youName,
          emailOrHandle: null,
          avatarColor: MEMBER_PALETTE[0],
          isCurrentUser: true,
          joinedAtUtc: now,
        },
      ];

      input.memberNames.forEach(raw => {
        const clean = raw.trim();
        if (!clean || seenNames.has(clean.toLowerCase())) {
          return;
        }
        seenNames.add(clean.toLowerCase());
        members.push({
          id: createId('mem'),
          displayName: clean,
          emailOrHandle: null,
          avatarColor: MEMBER_PALETTE[members.length % MEMBER_PALETTE.length],
          isCurrentUser: false,
          joinedAtUtc: now,
        });
      });

      const created: Group = {
        id: createId('grp'),
        name: trimmedName,
        description: (input.description ?? '').trim(),
        imageUri: null,
        currency: input.currency || 'INR',
        members,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };

      await commitStore(prev => ({
        ...prev,
        groups: [created, ...prev.groups],
      }));
      return created;
    },
    [commitStore],
  );

  const updateGroup = useCallback(
    async (groupId: string, input: UpdateGroupInput): Promise<void> => {
      const now = new Date().toISOString();
      await commitStore(prev => ({
        ...prev,
        groups: prev.groups.map(g =>
          g.id === groupId
            ? {
                ...g,
                name:
                  input.name !== undefined
                    ? input.name.trim() || g.name
                    : g.name,
                description:
                  input.description !== undefined
                    ? input.description.trim()
                    : g.description,
                currency: input.currency ?? g.currency,
                updatedAtUtc: now,
              }
            : g,
        ),
      }));
    },
    [commitStore],
  );

  const deleteGroup = useCallback(
    async (groupId: string): Promise<void> => {
      const now = new Date().toISOString();
      await commitStore(prev => ({
        ...prev,
        groups: prev.groups.map(g =>
          g.id === groupId ? { ...g, deletedAtUtc: now, updatedAtUtc: now } : g,
        ),
        groupExpenses: prev.groupExpenses.map(e =>
          e.groupId === groupId
            ? { ...e, deletedAtUtc: now, updatedAtUtc: now }
            : e,
        ),
        settlements: prev.settlements.map(s =>
          s.groupId === groupId
            ? { ...s, deletedAtUtc: now, updatedAtUtc: now }
            : s,
        ),
      }));
    },
    [commitStore],
  );

  const addGroupMember = useCallback(
    async (
      groupId: string,
      input: {
        displayName: string;
        emailOrHandle?: string | null;
        avatarColor?: string;
      },
    ): Promise<GroupMember> => {
      const cleanName = input.displayName.trim();
      if (!cleanName) {
        throw new Error('Member name cannot be empty.');
      }
      const now = new Date().toISOString();
      let createdMember: GroupMember | null = null;

      await commitStore(prev => ({
        ...prev,
        groups: prev.groups.map(g => {
          if (g.id !== groupId) return g;
          const member: GroupMember = {
            id: createId('mem'),
            displayName: cleanName,
            emailOrHandle: input.emailOrHandle?.trim() || null,
            avatarColor:
              input.avatarColor ??
              MEMBER_PALETTE[g.members.length % MEMBER_PALETTE.length],
            isCurrentUser: false,
            joinedAtUtc: now,
          };
          createdMember = member;
          return {
            ...g,
            members: [...g.members, member],
            updatedAtUtc: now,
          };
        }),
      }));

      if (!createdMember) {
        throw new Error('Group not found.');
      }
      return createdMember;
    },
    [commitStore],
  );

  const updateGroupMember = useCallback(
    async (
      groupId: string,
      memberId: string,
      input: {
        displayName?: string;
        emailOrHandle?: string | null;
        avatarColor?: string;
      },
    ): Promise<void> => {
      const now = new Date().toISOString();
      await commitStore(prev => ({
        ...prev,
        groups: prev.groups.map(g =>
          g.id === groupId
            ? {
                ...g,
                members: g.members.map(m =>
                  m.id === memberId
                    ? {
                        ...m,
                        displayName:
                          input.displayName !== undefined
                            ? input.displayName.trim() || m.displayName
                            : m.displayName,
                        emailOrHandle:
                          input.emailOrHandle !== undefined
                            ? input.emailOrHandle?.trim() || null
                            : m.emailOrHandle,
                        avatarColor: input.avatarColor ?? m.avatarColor,
                      }
                    : m,
                ),
                updatedAtUtc: now,
              }
            : g,
        ),
      }));
    },
    [commitStore],
  );

  const removeGroupMember = useCallback(
    async (
      groupId: string,
      memberId: string,
    ): Promise<{ removed: boolean; reason?: string }> => {
      const group = storeRef.current.groups.find(g => g.id === groupId);
      if (!group) {
        return { removed: false, reason: 'Group not found.' };
      }
      if (group.members.length <= 1) {
        return {
          removed: false,
          reason: 'A group must keep at least one member.',
        };
      }
      const member = group.members.find(m => m.id === memberId);
      if (member?.isCurrentUser) {
        return {
          removed: false,
          reason: 'You cannot remove yourself from the group.',
        };
      }
      const usedInExpense = storeRef.current.groupExpenses.some(
        e =>
          e.groupId === groupId &&
          e.deletedAtUtc === null &&
          (e.paidByMemberId === memberId ||
            e.participants.includes(memberId) ||
            e.shares.some(s => s.memberId === memberId)),
      );
      if (usedInExpense) {
        return {
          removed: false,
          reason:
            'This person is part of existing group expenses. Edit or delete those expenses before removing them.',
        };
      }
      const usedInSettlement = storeRef.current.settlements.some(
        s =>
          s.groupId === groupId &&
          s.deletedAtUtc == null &&
          (s.fromMemberId === memberId || s.toMemberId === memberId),
      );
      if (usedInSettlement) {
        return {
          removed: false,
          reason:
            'This person is part of existing settlement records in this group.',
        };
      }

      const now = new Date().toISOString();
      await commitStore(prev => ({
        ...prev,
        groups: prev.groups.map(g =>
          g.id === groupId
            ? {
                ...g,
                members: g.members.filter(m => m.id !== memberId),
                updatedAtUtc: now,
              }
            : g,
        ),
      }));
      return { removed: true };
    },
    [commitStore],
  );

  const buildValidatedExpenseFields = (input: GroupExpenseInput) => {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      throw new Error('Please enter an expense title.');
    }
    const validation = validateSplitInputs(
      input.totalAmount,
      input.splitMethod,
      input.splitInputs,
    );
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid expense split.');
    }
    const shares = calculateExpenseShares(
      roundMoney(input.totalAmount),
      input.paidByMemberId,
      input.splitMethod,
      input.splitInputs,
    );
    return {
      title: cleanTitle,
      totalAmount: roundMoney(input.totalAmount),
      shares,
    };
  };

  const addGroupExpense = useCallback(
    async (input: GroupExpenseInput): Promise<GroupExpense> => {
      const validated = buildValidatedExpenseFields(input);
      const now = new Date().toISOString();
      const created: GroupExpense = {
        id: createId('gexp'),
        groupId: input.groupId,
        title: validated.title,
        totalAmount: validated.totalAmount,
        paidByMemberId: input.paidByMemberId,
        participants: [...input.participants],
        splitMethod: input.splitMethod,
        shares: validated.shares,
        occurredAtIso: input.occurredAtIso || now,
        categoryId: input.categoryId || 'cat_exp_food',
        description: '',
        notes: (input.notes ?? '').trim(),
        location: '',
        tags: [],
        attachments: [],
        context: { whereMade: '', whyMade: '', whatPurchased: '' },
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };

      await commitStore(prev => ({
        ...prev,
        groupExpenses: [created, ...prev.groupExpenses],
        groups: prev.groups.map(g =>
          g.id === input.groupId ? { ...g, updatedAtUtc: now } : g,
        ),
      }));
      return created;
    },
    [commitStore],
  );

  const updateGroupExpense = useCallback(
    async (expenseId: string, input: GroupExpenseInput): Promise<void> => {
      const validated = buildValidatedExpenseFields(input);
      const now = new Date().toISOString();
      await commitStore(prev => ({
        ...prev,
        groupExpenses: prev.groupExpenses.map(e =>
          e.id === expenseId
            ? {
                ...e,
                title: validated.title,
                totalAmount: validated.totalAmount,
                paidByMemberId: input.paidByMemberId,
                participants: [...input.participants],
                splitMethod: input.splitMethod,
                shares: validated.shares,
                occurredAtIso: input.occurredAtIso || e.occurredAtIso,
                categoryId: input.categoryId ?? e.categoryId,
                notes: input.notes !== undefined ? input.notes.trim() : e.notes,
                updatedAtUtc: now,
              }
            : e,
        ),
        groups: prev.groups.map(g =>
          g.id === input.groupId ? { ...g, updatedAtUtc: now } : g,
        ),
      }));
    },
    [commitStore],
  );

  const deleteGroupExpense = useCallback(
    async (expenseId: string): Promise<void> => {
      const now = new Date().toISOString();
      const target = storeRef.current.groupExpenses.find(
        e => e.id === expenseId,
      );
      await commitStore(prev => ({
        ...prev,
        groupExpenses: prev.groupExpenses.map(e =>
          e.id === expenseId
            ? { ...e, deletedAtUtc: now, updatedAtUtc: now }
            : e,
        ),
        groups: target
          ? prev.groups.map(g =>
              g.id === target.groupId ? { ...g, updatedAtUtc: now } : g,
            )
          : prev.groups,
      }));
    },
    [commitStore],
  );

  const recordSettlement = useCallback(
    async (input: RecordSettlementInput): Promise<Settlement> => {
      const amt = roundMoney(input.amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        throw new Error('Settlement amount must be greater than 0.');
      }
      if (input.fromMemberId === input.toMemberId) {
        throw new Error('Payer and recipient must be different people.');
      }
      const now = new Date().toISOString();
      const settlement: Settlement = {
        id: createId('gstl'),
        groupId: input.groupId,
        fromMemberId: input.fromMemberId,
        toMemberId: input.toMemberId,
        amount: amt,
        settledAtIso: input.settledAtIso || now,
        notes: (input.notes ?? '').trim(),
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      await commitStore(prev => ({
        ...prev,
        settlements: [settlement, ...prev.settlements],
        groups: prev.groups.map(g =>
          g.id === input.groupId ? { ...g, updatedAtUtc: now } : g,
        ),
      }));
      return settlement;
    },
    [commitStore],
  );

  const deleteSettlement = useCallback(
    async (settlementId: string): Promise<void> => {
      const now = new Date().toISOString();
      const target = storeRef.current.settlements.find(
        s => s.id === settlementId,
      );
      await commitStore(prev => ({
        ...prev,
        settlements: prev.settlements.map(s =>
          s.id === settlementId
            ? { ...s, deletedAtUtc: now, updatedAtUtc: now }
            : s,
        ),
        groups: target
          ? prev.groups.map(g =>
              g.id === target.groupId ? { ...g, updatedAtUtc: now } : g,
            )
          : prev.groups,
      }));
    },
    [commitStore],
  );

  const value = useMemo<GroupContextValue>(
    () => ({
      isReady,
      groups,
      groupExpenses,
      settlements,
      getGroupById,
      getGroupExpensesForGroup,
      getGroupSettlementsForGroup,
      getGroupMetrics,
      createGroup,
      updateGroup,
      deleteGroup,
      addGroupMember,
      updateGroupMember,
      removeGroupMember,
      addGroupExpense,
      updateGroupExpense,
      deleteGroupExpense,
      recordSettlement,
      deleteSettlement,
      refreshGroupsData,
    }),
    [
      addGroupExpense,
      addGroupMember,
      createGroup,
      deleteGroup,
      deleteGroupExpense,
      deleteSettlement,
      getGroupById,
      getGroupExpensesForGroup,
      getGroupMetrics,
      getGroupSettlementsForGroup,
      groupExpenses,
      groups,
      isReady,
      recordSettlement,
      refreshGroupsData,
      removeGroupMember,
      settlements,
      updateGroup,
      updateGroupExpense,
      updateGroupMember,
    ],
  );

  return (
    <GroupContext.Provider value={value}>{children}</GroupContext.Provider>
  );
}

export function useGroups(): GroupContextValue {
  const ctx = useContext(GroupContext);
  if (!ctx) {
    throw new Error('useGroups must be used within a GroupProvider');
  }
  return ctx;
}
