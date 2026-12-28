import type {
  DebtEdge,
  GroupExpense,
  MemberBalanceSummary,
  ParticipantShare,
  Settlement,
  SplitMethod,
} from '../types/group.types';
import { roundMoney } from './format';

export type SplitInput = {
  memberId: string;
  exactAmount?: number;
  percentage?: number;
  weightShares?: number;
};

/**
 * Computes exact 2-decimal participant shares for any supported split method
 * while ensuring the sum of shares matches totalAmount to the cent.
 */
export function calculateExpenseShares(
  totalAmount: number,
  paidByMemberId: string,
  method: SplitMethod,
  inputs: ReadonlyArray<SplitInput>,
): ParticipantShare[] {
  if (inputs.length === 0 || totalAmount <= 0) {
    return [];
  }

  const totalCents = Math.round(totalAmount * 100);
  const rawCents: number[] = [];

  if (method === 'equal') {
    const base = Math.floor(totalCents / inputs.length);
    let remainder = totalCents - base * inputs.length;
    for (let i = 0; i < inputs.length; i++) {
      rawCents.push(base + (remainder > 0 ? 1 : 0));
      if (remainder > 0) remainder--;
    }
  } else if (method === 'percentage') {
    let allocated = 0;
    for (let i = 0; i < inputs.length; i++) {
      const pct = inputs[i].percentage ?? 0;
      if (i === inputs.length - 1) {
        rawCents.push(Math.max(0, totalCents - allocated));
      } else {
        const cents = Math.round((totalCents * pct) / 100);
        rawCents.push(cents);
        allocated += cents;
      }
    }
  } else if (method === 'shares') {
    const totalWeight = inputs.reduce(
      (sum, item) => sum + Math.max(0, item.weightShares ?? 1),
      0,
    );
    if (totalWeight <= 0) {
      return calculateExpenseShares(
        totalAmount,
        paidByMemberId,
        'equal',
        inputs,
      );
    }
    let allocated = 0;
    for (let i = 0; i < inputs.length; i++) {
      const weight = Math.max(0, inputs[i].weightShares ?? 1);
      if (i === inputs.length - 1) {
        rawCents.push(Math.max(0, totalCents - allocated));
      } else {
        const cents = Math.round((totalCents * weight) / totalWeight);
        rawCents.push(cents);
        allocated += cents;
      }
    }
  } else {
    // 'unequal' or 'exact'
    for (const item of inputs) {
      rawCents.push(Math.round((item.exactAmount ?? 0) * 100));
    }
  }

  return inputs.map((item, idx) => ({
    memberId: item.memberId,
    amountOwed: roundMoney(rawCents[idx] / 100),
    percentage: item.percentage,
    weightShares: item.weightShares,
    isSettled: item.memberId === paidByMemberId,
  }));
}

export type SplitValidationResult = {
  valid: boolean;
  error?: string;
  assignedTotal: number;
  remaining: number;
};

/**
 * Validates user-supplied split inputs before saving a group expense.
 */
export function validateSplitInputs(
  totalAmount: number,
  method: SplitMethod,
  inputs: ReadonlyArray<SplitInput>,
): SplitValidationResult {
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    return {
      valid: false,
      error: 'Enter a valid expense total greater than 0.',
      assignedTotal: 0,
      remaining: 0,
    };
  }
  if (inputs.length === 0) {
    return {
      valid: false,
      error: 'Select at least one participant to share this expense.',
      assignedTotal: 0,
      remaining: roundMoney(totalAmount),
    };
  }

  if (method === 'equal') {
    return {
      valid: true,
      assignedTotal: roundMoney(totalAmount),
      remaining: 0,
    };
  }

  if (method === 'exact' || method === 'unequal') {
    let sum = 0;
    for (const item of inputs) {
      const val = item.exactAmount ?? 0;
      if (!Number.isFinite(val) || val < 0) {
        return {
          valid: false,
          error: 'Split amounts cannot be negative.',
          assignedTotal: roundMoney(sum),
          remaining: roundMoney(totalAmount - sum),
        };
      }
      sum += val;
    }
    const diff = roundMoney(totalAmount - sum);
    if (Math.abs(diff) > 0.01) {
      return {
        valid: false,
        error:
          diff > 0
            ? `Exact shares are short by ${diff.toFixed(2)}.`
            : `Exact shares exceed total by ${Math.abs(diff).toFixed(2)}.`,
        assignedTotal: roundMoney(sum),
        remaining: diff,
      };
    }
    return { valid: true, assignedTotal: roundMoney(sum), remaining: 0 };
  }

  if (method === 'percentage') {
    let pctSum = 0;
    for (const item of inputs) {
      const pct = item.percentage ?? 0;
      if (!Number.isFinite(pct) || pct < 0) {
        return {
          valid: false,
          error: 'Percentages cannot be negative.',
          assignedTotal: roundMoney(pctSum),
          remaining: roundMoney(100 - pctSum),
        };
      }
      pctSum += pct;
    }
    const diff = roundMoney(100 - pctSum);
    if (Math.abs(diff) > 0.01) {
      return {
        valid: false,
        error:
          diff > 0
            ? `Percentages total ${pctSum.toFixed(1)}% (${diff.toFixed(
                1,
              )}% remaining).`
            : `Percentages exceed 100% by ${Math.abs(diff).toFixed(1)}%.`,
        assignedTotal: roundMoney(pctSum),
        remaining: diff,
      };
    }
    return { valid: true, assignedTotal: 100, remaining: 0 };
  }

  // 'shares'
  const totalShares = inputs.reduce(
    (s, item) => s + Math.max(0, item.weightShares ?? 0),
    0,
  );
  if (totalShares <= 0) {
    return {
      valid: false,
      error: 'Assign at least 1 share to a participant.',
      assignedTotal: 0,
      remaining: 1,
    };
  }
  return { valid: true, assignedTotal: totalShares, remaining: 0 };
}

export type ExpenseImpactLine = {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
};

/**
 * Returns direct member-to-payer obligations for a single expense
 * (for example: B owes A ₹250, C owes A ₹250, D owes A ₹250).
 */
export function getExpenseMemberImpacts(
  expense: GroupExpense,
): ExpenseImpactLine[] {
  return expense.shares
    .filter(
      s =>
        s.memberId !== expense.paidByMemberId && roundMoney(s.amountOwed) > 0,
    )
    .map(s => ({
      fromMemberId: s.memberId,
      toMemberId: expense.paidByMemberId,
      amount: roundMoney(s.amountOwed),
    }));
}

export function computeGroupBalances(
  memberIds: ReadonlyArray<string>,
  expenses: ReadonlyArray<GroupExpense>,
  settlements: ReadonlyArray<Settlement>,
): MemberBalanceSummary[] {
  const orderedIds: string[] = [];
  const seen = new Set<string>();
  const ensureId = (id: string) => {
    if (id && !seen.has(id)) {
      seen.add(id);
      orderedIds.push(id);
    }
  };

  for (const id of memberIds) {
    ensureId(id);
  }
  for (const exp of expenses) {
    if (exp.deletedAtUtc !== null) continue;
    ensureId(exp.paidByMemberId);
    for (const share of exp.shares) {
      ensureId(share.memberId);
    }
  }
  for (const s of settlements) {
    if (s.deletedAtUtc != null) continue;
    ensureId(s.fromMemberId);
    ensureId(s.toMemberId);
  }

  const expensePaid = new Map<string, number>();
  const expenseShare = new Map<string, number>();
  const settledPaid = new Map<string, number>();
  const settledReceived = new Map<string, number>();

  for (const id of orderedIds) {
    expensePaid.set(id, 0);
    expenseShare.set(id, 0);
    settledPaid.set(id, 0);
    settledReceived.set(id, 0);
  }

  for (const exp of expenses) {
    if (exp.deletedAtUtc !== null) continue;
    expensePaid.set(
      exp.paidByMemberId,
      roundMoney((expensePaid.get(exp.paidByMemberId) ?? 0) + exp.totalAmount),
    );
    for (const share of exp.shares) {
      expenseShare.set(
        share.memberId,
        roundMoney((expenseShare.get(share.memberId) ?? 0) + share.amountOwed),
      );
    }
  }

  for (const settlement of settlements) {
    if (settlement.deletedAtUtc != null) continue;
    // Paying a settlement increases payer's net credit and reduces receiver's net credit
    settledPaid.set(
      settlement.fromMemberId,
      roundMoney(
        (settledPaid.get(settlement.fromMemberId) ?? 0) + settlement.amount,
      ),
    );
    settledReceived.set(
      settlement.toMemberId,
      roundMoney(
        (settledReceived.get(settlement.toMemberId) ?? 0) + settlement.amount,
      ),
    );
  }

  return orderedIds.map(memberId => {
    const expPaid = roundMoney(expensePaid.get(memberId) ?? 0);
    const expShare = roundMoney(expenseShare.get(memberId) ?? 0);
    const stlPaid = roundMoney(settledPaid.get(memberId) ?? 0);
    const stlRecv = roundMoney(settledReceived.get(memberId) ?? 0);
    const totalPaid = roundMoney(expPaid + stlPaid);
    const totalOwed = roundMoney(expShare + stlRecv);
    const rawNet = roundMoney(totalPaid - totalOwed);
    const netBalance = Math.abs(rawNet) < 0.005 ? 0 : rawNet;
    return {
      memberId,
      totalPaid,
      totalOwed,
      netBalance,
      expensePaid: expPaid,
      expenseShare: expShare,
      settledPaid: stlPaid,
      settledReceived: stlRecv,
    };
  });
}

/** Greedy creditor/debtor matching to minimize settlement transfers. */
export function simplifyDebts(
  balances: ReadonlyArray<MemberBalanceSummary>,
): DebtEdge[] {
  const debtors = balances
    .filter(b => b.netBalance < -0.009)
    .map(b => ({ memberId: b.memberId, amount: Math.abs(b.netBalance) }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter(b => b.netBalance > 0.009)
    .map(b => ({ memberId: b.memberId, amount: b.netBalance }))
    .sort((a, b) => b.amount - a.amount);

  const edges: DebtEdge[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = roundMoney(Math.min(debtor.amount, creditor.amount));

    if (transfer > 0) {
      edges.push({
        fromMemberId: debtor.memberId,
        toMemberId: creditor.memberId,
        amount: transfer,
      });
    }

    debtor.amount = roundMoney(debtor.amount - transfer);
    creditor.amount = roundMoney(creditor.amount - transfer);

    if (debtor.amount <= 0.009) i++;
    if (creditor.amount <= 0.009) j++;
  }

  return edges;
}
