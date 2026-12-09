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

export function computeGroupBalances(
  memberIds: ReadonlyArray<string>,
  expenses: ReadonlyArray<GroupExpense>,
  settlements: ReadonlyArray<Settlement>,
): MemberBalanceSummary[] {
  const paid = new Map<string, number>();
  const owed = new Map<string, number>();

  for (const id of memberIds) {
    paid.set(id, 0);
    owed.set(id, 0);
  }

  for (const exp of expenses) {
    if (exp.deletedAtUtc !== null) continue;
    paid.set(
      exp.paidByMemberId,
      roundMoney((paid.get(exp.paidByMemberId) ?? 0) + exp.totalAmount),
    );
    for (const share of exp.shares) {
      owed.set(
        share.memberId,
        roundMoney((owed.get(share.memberId) ?? 0) + share.amountOwed),
      );
    }
  }

  for (const settlement of settlements) {
    // Paying a settlement increases payer's net credit and reduces receiver's net credit
    paid.set(
      settlement.fromMemberId,
      roundMoney((paid.get(settlement.fromMemberId) ?? 0) + settlement.amount),
    );
    owed.set(
      settlement.toMemberId,
      roundMoney((owed.get(settlement.toMemberId) ?? 0) + settlement.amount),
    );
  }

  return memberIds.map(memberId => {
    const totalPaid = roundMoney(paid.get(memberId) ?? 0);
    const totalOwed = roundMoney(owed.get(memberId) ?? 0);
    return {
      memberId,
      totalPaid,
      totalOwed,
      netBalance: roundMoney(totalPaid - totalOwed),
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
