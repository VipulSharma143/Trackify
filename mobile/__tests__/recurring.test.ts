import {
  advanceRecurringDate,
  processDueRecurringRules,
} from '../src/services/recurring.service';
import type { RecurringRule } from '../src/types/finance.types';

test('advanceRecurringDate advances daily, weekly, monthly, and yearly', () => {
  expect(advanceRecurringDate('2026-01-10T09:00:00.000Z', 'daily')).toBe(
    '2026-01-11T09:00:00.000Z',
  );
  expect(advanceRecurringDate('2026-01-10T09:00:00.000Z', 'weekly')).toBe(
    '2026-01-17T09:00:00.000Z',
  );
  expect(
    advanceRecurringDate('2026-01-10T09:00:00.000Z', 'monthly').startsWith(
      '2026-02-10',
    ),
  ).toBe(true);
  expect(
    advanceRecurringDate('2026-01-10T09:00:00.000Z', 'yearly').startsWith(
      '2027-01-10',
    ),
  ).toBe(true);
});

test('processDueRecurringRules generates transactions for due active rules', () => {
  const rule: RecurringRule = {
    id: 'rec_1',
    type: 'expense',
    title: 'Internet Bill',
    amount: 60,
    categoryId: 'cat_exp_bills',
    paymentMethodId: 'pm_bank',
    frequency: 'monthly',
    startDateIso: '2026-11-05T09:00:00.000Z',
    nextDueDateIso: '2026-12-05T09:00:00.000Z',
    merchant: 'Fiber ISP',
    notes: '',
    tags: ['internet'],
    autoPost: true,
    isActive: true,
    createdAtUtc: '2026-11-05T09:00:00.000Z',
    updatedAtUtc: '2026-11-05T09:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  };

  const { generatedTransactions, updatedRules } = processDueRecurringRules(
    [rule],
    new Date('2026-12-09T12:00:00.000Z'),
  );
  expect(generatedTransactions).toHaveLength(1);
  expect(generatedTransactions[0].recurringRuleId).toBe('rec_1');
  expect(updatedRules[0].nextDueDateIso.startsWith('2027-01-05')).toBe(true);
});
