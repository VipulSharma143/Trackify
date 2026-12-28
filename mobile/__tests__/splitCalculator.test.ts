import {
  calculateExpenseShares,
  computeGroupBalances,
  getExpenseMemberImpacts,
  simplifyDebts,
  validateSplitInputs,
} from '../src/utils/splitCalculator';
import type { GroupExpense, Settlement } from '../src/types/group.types';

test('splits ₹1,000 dinner equally across A, B, C, D and computes exact balances and simplified debts', () => {
  const shares = calculateExpenseShares(1000, 'A', 'equal', [
    { memberId: 'A' },
    { memberId: 'B' },
    { memberId: 'C' },
    { memberId: 'D' },
  ]);
  expect(shares.map(s => s.amountOwed)).toEqual([250, 250, 250, 250]);

  const dinner: GroupExpense = {
    id: 'ge_dinner',
    groupId: 'g_friends',
    title: 'Dinner',
    totalAmount: 1000,
    paidByMemberId: 'A',
    participants: ['A', 'B', 'C', 'D'],
    splitMethod: 'equal',
    shares,
    occurredAtIso: '2026-12-28T19:00:00.000Z',
    categoryId: 'cat_exp_food',
    description: '',
    notes: '',
    location: '',
    tags: [],
    attachments: [],
    context: { whereMade: '', whyMade: '', whatPurchased: '' },
    createdAtUtc: '2026-12-28T19:00:00.000Z',
    updatedAtUtc: '2026-12-28T19:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  };

  expect(getExpenseMemberImpacts(dinner)).toEqual([
    { fromMemberId: 'B', toMemberId: 'A', amount: 250 },
    { fromMemberId: 'C', toMemberId: 'A', amount: 250 },
    { fromMemberId: 'D', toMemberId: 'A', amount: 250 },
  ]);

  const balances = computeGroupBalances(['A', 'B', 'C', 'D'], [dinner], []);
  expect(balances.find(b => b.memberId === 'A')?.netBalance).toBe(750);
  expect(balances.find(b => b.memberId === 'A')?.expensePaid).toBe(1000);
  expect(balances.find(b => b.memberId === 'B')?.netBalance).toBe(-250);

  const debts = simplifyDebts(balances);
  expect(debts).toEqual([
    { fromMemberId: 'B', toMemberId: 'A', amount: 250 },
    { fromMemberId: 'C', toMemberId: 'A', amount: 250 },
    { fromMemberId: 'D', toMemberId: 'A', amount: 250 },
  ]);

  // Partial payment: B settles ₹100 of ₹250
  const partialSettlement: Settlement = {
    id: 'st_partial',
    groupId: 'g_friends',
    fromMemberId: 'B',
    toMemberId: 'A',
    amount: 100,
    settledAtIso: '2026-12-28T20:00:00.000Z',
    notes: 'Partial UPI',
    createdAtUtc: '2026-12-28T20:00:00.000Z',
    updatedAtUtc: '2026-12-28T20:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  };

  const afterPartial = computeGroupBalances(
    ['A', 'B', 'C', 'D'],
    [dinner],
    [partialSettlement],
  );
  expect(afterPartial.find(b => b.memberId === 'A')?.netBalance).toBe(650);
  expect(afterPartial.find(b => b.memberId === 'B')?.netBalance).toBe(-150);
  expect(simplifyDebts(afterPartial)).toEqual([
    { fromMemberId: 'C', toMemberId: 'A', amount: 250 },
    { fromMemberId: 'D', toMemberId: 'A', amount: 250 },
    { fromMemberId: 'B', toMemberId: 'A', amount: 150 },
  ]);
});

test('validateSplitInputs enforces exact and percentage totals cleanly', () => {
  expect(
    validateSplitInputs(100, 'exact', [
      { memberId: 'A', exactAmount: 40 },
      { memberId: 'B', exactAmount: 50 },
    ]).valid,
  ).toBe(false);
  expect(
    validateSplitInputs(100, 'exact', [
      { memberId: 'A', exactAmount: 40 },
      { memberId: 'B', exactAmount: 60 },
    ]).valid,
  ).toBe(true);
  expect(
    validateSplitInputs(100, 'percentage', [
      { memberId: 'A', percentage: 60 },
      { memberId: 'B', percentage: 40 },
    ]).valid,
  ).toBe(true);
});

test('calculateExpenseShares splits equally without losing cents', () => {
  const shares = calculateExpenseShares(100, 'u1', 'equal', [
    { memberId: 'u1' },
    { memberId: 'u2' },
    { memberId: 'u3' },
  ]);
  const sum = shares.reduce((s, item) => s + item.amountOwed, 0);
  expect(Math.round(sum * 100)).toBe(10000);
  expect(shares[0].amountOwed).toBe(33.34);
  expect(shares[1].amountOwed).toBe(33.33);
});

test('calculateExpenseShares supports percentage and weighted shares', () => {
  const pctShares = calculateExpenseShares(200, 'u1', 'percentage', [
    { memberId: 'u1', percentage: 60 },
    { memberId: 'u2', percentage: 40 },
  ]);
  expect(pctShares.map(s => s.amountOwed)).toEqual([120, 80]);

  const weightShares = calculateExpenseShares(120, 'u1', 'shares', [
    { memberId: 'u1', weightShares: 2 },
    { memberId: 'u2', weightShares: 1 },
  ]);
  expect(weightShares.map(s => s.amountOwed)).toEqual([80, 40]);
});

test('computeGroupBalances and simplifyDebts settle multi-party balances', () => {
  const expense: GroupExpense = {
    id: 'ge_1',
    groupId: 'g_1',
    title: 'Dinner',
    totalAmount: 90,
    paidByMemberId: 'u1',
    participants: ['u1', 'u2', 'u3'],
    splitMethod: 'equal',
    shares: [
      { memberId: 'u1', amountOwed: 30, isSettled: true },
      { memberId: 'u2', amountOwed: 30, isSettled: false },
      { memberId: 'u3', amountOwed: 30, isSettled: false },
    ],
    occurredAtIso: '2026-12-09T19:00:00.000Z',
    categoryId: 'cat_exp_food',
    description: 'Team dinner',
    notes: '',
    location: 'Downtown',
    tags: [],
    attachments: [],
    context: {
      whereMade: 'Downtown Bistro',
      whyMade: 'Project milestone',
      whatPurchased: 'Dinner & drinks',
    },
    createdAtUtc: '2026-12-09T19:00:00.000Z',
    updatedAtUtc: '2026-12-09T19:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  };

  const settlements: Settlement[] = [
    {
      id: 'st_1',
      groupId: 'g_1',
      fromMemberId: 'u2',
      toMemberId: 'u1',
      amount: 30,
      settledAtIso: '2026-12-09T20:00:00.000Z',
      notes: 'Paid via UPI',
      createdAtUtc: '2026-12-09T20:00:00.000Z',
      updatedAtUtc: '2026-12-09T20:00:00.000Z',
      syncStatus: 'local',
    },
  ];

  const balances = computeGroupBalances(
    ['u1', 'u2', 'u3'],
    [expense],
    settlements,
  );
  const debts = simplifyDebts(balances);
  expect(debts).toEqual([{ fromMemberId: 'u3', toMemberId: 'u1', amount: 30 }]);
});
