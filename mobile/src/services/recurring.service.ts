import type {
  RecurringFrequency,
  RecurringRule,
  Transaction,
} from '../types/finance.types';
import { createId } from '../utils/id';

export function advanceRecurringDate(
  isoDate: string,
  frequency: RecurringFrequency,
): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString();
  }
  switch (frequency) {
    case 'daily':
      d.setDate(d.getDate() + 1);
      break;
    case 'weekly':
      d.setDate(d.getDate() + 7);
      break;
    case 'monthly':
      d.setMonth(d.getMonth() + 1);
      break;
    case 'yearly':
      d.setFullYear(d.getFullYear() + 1);
      break;
  }
  return d.toISOString();
}

/**
 * Evaluates active auto-post recurring rules that are due on or before `now`
 * and returns newly generated transactions plus updated recurring rules.
 */
export function processDueRecurringRules(
  rules: ReadonlyArray<RecurringRule>,
  now: Date = new Date(),
): {
  generatedTransactions: Transaction[];
  updatedRules: RecurringRule[];
} {
  const nowIso = now.toISOString();
  const nowMs = now.getTime();
  const generatedTransactions: Transaction[] = [];

  const updatedRules = rules.map(rule => {
    if (rule.deletedAtUtc !== null || !rule.isActive || !rule.autoPost) {
      return rule;
    }

    let nextDue = rule.nextDueDateIso;
    let safetyCounter = 0;
    let changed = false;

    while (new Date(nextDue).getTime() <= nowMs && safetyCounter < 12) {
      generatedTransactions.push({
        id: createId('tx'),
        type: rule.type,
        title: rule.title,
        amount: rule.amount,
        categoryId: rule.categoryId,
        paymentMethodId: rule.paymentMethodId,
        occurredAtIso: nextDue,
        notes: rule.notes,
        merchant: rule.merchant,
        tags: [...rule.tags, 'recurring'],
        recurringRuleId: rule.id,
        createdAtUtc: nowIso,
        updatedAtUtc: nowIso,
        deletedAtUtc: null,
        syncStatus: 'local',
      });
      nextDue = advanceRecurringDate(nextDue, rule.frequency);
      changed = true;
      safetyCounter += 1;
    }

    if (!changed) {
      return rule;
    }

    return {
      ...rule,
      nextDueDateIso: nextDue,
      updatedAtUtc: nowIso,
    };
  });

  return { generatedTransactions, updatedRules };
}
