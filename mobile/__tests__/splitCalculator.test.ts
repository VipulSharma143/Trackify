import {
  calculateExpenseShares,
  computeGroupBalances,
  simplifyDebts,
} from '../src/utils/splitCalculator';
import type { GroupExpense, Settlement } from '../src/types/group.types';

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
